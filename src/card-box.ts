import type {Cartao,Conta,Lancamento,Recorrencia,Reserva} from './db.ts';
import {invoiceMonth,projectRecurrences,shiftMonth} from './finance.ts';
import {installmentDueDate} from './control-start.ts';
import type {Database} from './storage/types.ts';
import {boxBalance,moveReserve} from './reserve-boxes.ts';

// Caixinha da fatura: o que for guardado para o cartão fica numa caixinha fora da
// reserva (igual a separar o dinheiro no banco). Pagar a fatura confirma as compras
// e devolve o valor da caixinha para o saldo corrente.
// Modo manual (padrão): a pessoa marca em cada compra do cartão se já guardou
// (`guardadoCaixinha`, data em que marcou). Modo automático
// (`Conta.caixinhaFaturaAutomatica`): guarda na data da compra ou ao separar a fatura.
type AccountLike=Pick<Conta,'id'|'inicioControle'|'cartoes'|'nome'|'conjunta'|'padrao'|'caixinhaFaturaAutomatica'>;
export const cardBox=(account:Pick<Conta,'caixinhas'>,card:Pick<Cartao,'caixinhaId'>)=>card.caixinhaId?account.caixinhas?.find(c=>c.id===card.caixinhaId&&c.foraDaReserva):undefined;
export const autoCardBox=(account?:Pick<Conta,'caixinhaFaturaAutomatica'>)=>Boolean(account?.caixinhaFaturaAutomatica);
// Mês da fatura do lançamento no cartão.
export const entryInvoice=(card:Pick<Cartao,'fechamento'|'vencimento'>,e:Pick<Lancamento,'faturaMes'|'data'|'dataPrevista'|'parcial'>)=>e.faturaMes||invoiceMonth(e.parcial?.dataPrevista??e.dataPrevista??e.data,card as Cartao);
export const keptInBox=(card:Cartao,e:Lancamento,today:string,auto=false)=>auto?e.data<=today||Boolean(card.separadoAte&&entryInvoice(card,e)<=card.separadoAte):Boolean(e.guardadoCaixinha);
const cardProjections=(card:Cartao,entries:readonly Lancamento[],today:string,recurrences:readonly Recorrencia[],account:AccountLike)=>{
 const month=today.slice(0,7);
 return [-2,-1,0,1,2].flatMap(n=>projectRecurrences(shiftMonth(month,n),account.id,[...recurrences],[...entries],account.cartoes??[])).filter(e=>e.tipo==='despesa'&&e.cartaoId===card.id&&(!account.inicioControle||installmentDueDate(account as Conta,e)>=account.inicioControle.data));
};
// Quanto deveria estar na caixinha. No automático, recorrências do cartão entram no
// dia da cobrança mesmo antes de virar lançamento.
export function cardOwed(card:Cartao,entries:readonly Lancamento[],today:string,recurrences:readonly Recorrencia[]=[],account?:AccountLike){
 const auto=autoCardBox(account);
 const stored=entries.filter(e=>(e.id??0)>0&&e.tipo==='despesa'&&e.status==='previsto'&&e.cartaoId===card.id&&keptInBox(card,e,today,auto)).reduce((s,e)=>s+e.valorCentavos,0);
 if(!auto||!account?.id||!recurrences.length)return stored;
 return stored+cardProjections(card,entries,today,recurrences,account).filter(e=>keptInBox(card,e,today,true)).reduce((s,e)=>s+e.valorCentavos,0);
}
// Positivo: falta guardar; negativo: sobra na caixinha (fatura paga ou desmarcado).
export function cardBoxGap(account:Pick<Conta,'caixinhas'>&Partial<AccountLike>,card:Cartao,entries:readonly Lancamento[],reserves:readonly Reserva[],today:string,recurrences:readonly Recorrencia[]=[]){
 const box=cardBox(account,card);if(!box)return 0;
 return cardOwed(card,entries,today,recurrences,account as AccountLike)-Math.max(0,boxBalance(reserves,box.id,today));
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
   await moveReserve(db,accountId,{caixinhaId:box.id,operacao:gap>0?'deposito':'retirada',descricao:(gap>0?`Guardado para a fatura · ${card.nome}`:`Saiu da caixinha da fatura · ${card.nome}`).slice(0,80),valorCentavos:Math.abs(gap),data:today});made++;
  }
  return made;
 });
 return running;
}
// Modo manual: marca (ou desmarca) que o valor desta compra do cartão já foi guardado.
// Uma recorrência ainda prevista vira lançamento previsto para guardar a marca.
export async function markKept(db:Store,accountId:string,entry:Lancamento,kept:boolean,today:string){
 if(entry.tipo!=='despesa'||entry.status!=='previsto'||!entry.cartaoId)throw Error('Só compras previstas no cartão podem ser marcadas.');
 await db.transaction([db.lancamentos],async tx=>{
  if((entry.id??0)<0){if(!kept)return;const {id:_,...rest}=entry;void _;await tx.lancamentos.add({...rest,contaId:accountId,dataPrevista:entry.dataPrevista??entry.data,guardadoCaixinha:today});return;}
  const stored=await tx.lancamentos.get(entry.id!);if(!stored||stored.contaId!==accountId)throw Error('Lançamento não encontrado.');
  const next={...stored};if(kept)next.guardadoCaixinha=today;else delete next.guardadoCaixinha;await tx.lancamentos.put(next);
 });
 return syncCardBoxes(db,accountId,today);
}
// Separa de uma vez tudo o que vai cair na fatura `month`. No manual, marca cada
// compra e recorrência da fatura; no automático, guarda pela fatura (`separadoAte`).
export async function separateInvoice(db:Store,accountId:string,cardId:string,month:string|undefined,today:string,undoMonth?:string){
 const account=await db.contas.get(accountId),card=account?.cartoes?.find(c=>c.id===cardId);
 if(!account||!card)throw Error('Cartão não encontrado.');if(!cardBox(account,card))throw Error('Ligue o cartão a uma caixinha da fatura primeiro.');
 if(!autoCardBox(account)){
  const target=month??undoMonth;if(!target)return 0;
  const [entries,recurrences]=await Promise.all([db.lancamentos.where('contaId').equals(accountId).toArray(),db.recorrencias.where('contaId').equals(accountId).toArray()]);
  await db.transaction([db.lancamentos],async tx=>{
   for(const e of entries)if(e.tipo==='despesa'&&e.status==='previsto'&&e.cartaoId===cardId&&entryInvoice(card,e)===target){const next={...e};if(month){if(next.guardadoCaixinha)continue;next.guardadoCaixinha=today;}else delete next.guardadoCaixinha;await tx.lancamentos.put(next);}
   if(month)for(const p of cardProjections(card,entries,today,recurrences,account))if(entryInvoice(card,p)===month){const {id:_,...rest}=p;void _;await tx.lancamentos.add({...rest,contaId:accountId,dataPrevista:p.data,guardadoCaixinha:today});}
  });
  return syncCardBoxes(db,accountId,today);
 }
 await db.transaction([db.contas],async tx=>{const fresh=await tx.contas.get(accountId);if(!fresh)return;
  await tx.contas.update(accountId,{cartoes:(fresh.cartoes??[]).map(c=>{if(c.id!==cardId)return c;const next={...c};if(month)next.separadoAte=month;else if(undoMonth&&shiftMonth(undoMonth,-1)>=today.slice(0,7))next.separadoAte=shiftMonth(undoMonth,-1);else delete next.separadoAte;return next;})});});
 return syncCardBoxes(db,accountId,today);
}
// Fatura inteira marcada? (para o botão Separar/Desfazer)
export function invoiceKept(account:Pick<Conta,'caixinhaFaturaAutomatica'>,card:Cartao,items:readonly Lancamento[],month:string){
 if(autoCardBox(account))return (card.separadoAte??'')>=month;
 const open=items.filter(e=>e.tipo==='despesa'&&e.status==='previsto'&&e.cartaoId===card.id);
 return open.length>0&&open.every(e=>e.guardadoCaixinha);
}
