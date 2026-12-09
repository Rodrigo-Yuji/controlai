import type {Cartao,Conta,Lancamento,Recorrencia,Reserva} from './db.ts';
import {projectRecurrences,shiftMonth} from './finance.ts';
import {installmentDueDate} from './control-start.ts';
import type {Database} from './storage/types.ts';
import {boxBalance,moveReserve} from './reserve-boxes.ts';

// Caixinha da fatura: cada compra no cartão já feita e ainda não paga fica guardada
// numa caixinha fora da reserva (igual a separar o dinheiro no banco). Pagar a
// fatura confirma as compras e devolve o valor da caixinha para o saldo corrente.
export const cardBox=(account:Pick<Conta,'caixinhas'>,card:Pick<Cartao,'caixinhaId'>)=>card.caixinhaId?account.caixinhas?.find(c=>c.id===card.caixinhaId&&c.foraDaReserva):undefined;
// Recorrências do cartão entram no dia da cobrança, mesmo antes de virar lançamento
// (previsões dos últimos 3 meses, sem as já registradas ou pagas).
export function cardOwed(card:Cartao,entries:readonly Lancamento[],today:string,recurrences:readonly Recorrencia[]=[],account?:Pick<Conta,'id'|'inicioControle'|'cartoes'|'nome'|'conjunta'|'padrao'>){
 const stored=entries.filter(e=>(e.id??0)>0&&e.tipo==='despesa'&&e.status==='previsto'&&e.cartaoId===card.id&&e.data<=today).reduce((s,e)=>s+e.valorCentavos,0);
 if(!account||!recurrences.length)return stored;
 const month=today.slice(0,7),projected=[-2,-1,0].flatMap(n=>projectRecurrences(shiftMonth(month,n),account.id,[...recurrences],[...entries],account.cartoes??[])).filter(e=>e.tipo==='despesa'&&e.cartaoId===card.id&&e.data<=today&&(!account.inicioControle||installmentDueDate(account as Conta,e)>=account.inicioControle.data));
 return stored+projected.reduce((s,e)=>s+e.valorCentavos,0);
}
// Positivo: falta guardar; negativo: sobra na caixinha (fatura paga).
export function cardBoxGap(account:Pick<Conta,'caixinhas'>&Partial<Pick<Conta,'id'|'inicioControle'|'cartoes'|'nome'|'conjunta'|'padrao'>>,card:Cartao,entries:readonly Lancamento[],reserves:readonly Reserva[],today:string,recurrences:readonly Recorrencia[]=[]){
 const box=cardBox(account,card);if(!box)return 0;
 return cardOwed(card,entries,today,recurrences,account.id?account as Conta:undefined)-Math.max(0,boxBalance(reserves,box.id,today));
}
type Store=Pick<Database,'transaction'|'contas'|'reservas'|'fechamentos'|'lancamentos'|'recorrencias'>;
let running:Promise<number>=Promise.resolve(0);
// Acerta as caixinhas de todos os cartões ligados a uma. Retorna quantos movimentos criou.
export function syncCardBoxes(db:Store,accountId:string,today:string){
 running=running.catch(()=>0).then(async()=>{
  const account=await db.contas.get(accountId);if(!account)return 0;
  let made=0;
  for(const card of account.cartoes??[]){
   const box=cardBox(account,card);if(!box)continue;
   const [entries,reserves,recurrences]=await Promise.all([db.lancamentos.where('contaId').equals(accountId).toArray(),db.reservas.where('contaId').equals(accountId).toArray(),db.recorrencias.where('contaId').equals(accountId).toArray()]);
   const gap=cardBoxGap(account,card,entries,reserves,today,recurrences);if(!gap)continue;
   await moveReserve(db,accountId,{caixinhaId:box.id,operacao:gap>0?'deposito':'retirada',descricao:gap>0?`Compras no cartão ${card.nome}`.slice(0,80):`Fatura paga · ${card.nome}`.slice(0,80),valorCentavos:Math.abs(gap),data:today});made++;
  }
  return made;
 });
 return running;
}
