import type {Cartao,Conta,Lancamento,Reserva} from './db.ts';
import type {Database} from './storage/types.ts';
import {boxBalance,moveReserve} from './reserve-boxes.ts';

// Caixinha da fatura: cada compra no cartão já feita e ainda não paga fica guardada
// numa caixinha fora da reserva (igual a separar o dinheiro no banco). Pagar a
// fatura confirma as compras e devolve o valor da caixinha para o saldo corrente.
export const cardBox=(account:Pick<Conta,'caixinhas'>,card:Pick<Cartao,'caixinhaId'>)=>card.caixinhaId?account.caixinhas?.find(c=>c.id===card.caixinhaId&&c.foraDaReserva):undefined;
export const cardOwed=(card:Pick<Cartao,'id'>,entries:readonly Lancamento[],today:string)=>entries.filter(e=>(e.id??0)>0&&e.tipo==='despesa'&&e.status==='previsto'&&e.cartaoId===card.id&&e.data<=today).reduce((s,e)=>s+e.valorCentavos,0);
// Positivo: falta guardar; negativo: sobra na caixinha (fatura paga).
export function cardBoxGap(account:Pick<Conta,'caixinhas'>,card:Cartao,entries:readonly Lancamento[],reserves:readonly Reserva[],today:string){
 const box=cardBox(account,card);if(!box)return 0;
 return cardOwed(card,entries,today)-Math.max(0,boxBalance(reserves,box.id,today));
}
type Store=Pick<Database,'transaction'|'contas'|'reservas'|'fechamentos'|'lancamentos'>;
let running:Promise<number>=Promise.resolve(0);
// Acerta as caixinhas de todos os cartões ligados a uma. Retorna quantos movimentos criou.
export function syncCardBoxes(db:Store,accountId:string,today:string){
 running=running.catch(()=>0).then(async()=>{
  const account=await db.contas.get(accountId);if(!account)return 0;
  let made=0;
  for(const card of account.cartoes??[]){
   const box=cardBox(account,card);if(!box)continue;
   const [entries,reserves]=await Promise.all([db.lancamentos.where('contaId').equals(accountId).toArray(),db.reservas.where('contaId').equals(accountId).toArray()]);
   const gap=cardBoxGap(account,card,entries,reserves,today);if(!gap)continue;
   await moveReserve(db,accountId,{caixinhaId:box.id,operacao:gap>0?'deposito':'retirada',descricao:gap>0?`Compras no cartão ${card.nome}`.slice(0,80):`Fatura paga · ${card.nome}`.slice(0,80),valorCentavos:Math.abs(gap),data:today});made++;
  }
  return made;
 });
 return running;
}
