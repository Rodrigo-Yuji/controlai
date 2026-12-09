import type {Lancamento} from './db.ts';
import type {Database} from './storage/types.ts';
import {invoiceMonth} from './finance.ts';
import {ensureOpenMonth} from './account-guards.ts';

// Paguei no cartão: a conta prevista (ex.: cabeleireiro, gasolina) vira uma compra
// no cartão na data do pagamento. Ela fica prevista até a fatura ser paga e, com a
// caixinha da fatura, o valor já é guardado na hora.
type Store=Pick<Database,'transaction'|'contas'|'lancamentos'|'fechamentos'>;
export async function payOnCard(db:Store,accountId:string,entry:Lancamento,cardId:string,value:number,date:string){
 if(entry.tipo!=='despesa'||entry.status!=='previsto'||entry.parcial||entry.gestao||entry.estorno)throw Error('Só uma despesa prevista inteira pode ser paga no cartão.');
 if(!Number.isSafeInteger(value)||value<=0)throw Error('Informe um valor maior que zero.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Informe a data do pagamento.');
 return db.transaction([db.contas,db.lancamentos,db.fechamentos],async tx=>{
  const account=await tx.contas.get(accountId),card=account?.cartoes?.find(c=>c.id===cardId&&!c.arquivado);
  if(!account||!card)throw Error('Cartão não encontrado.');
  await ensureOpenMonth(tx,accountId,date);
  const fields={status:'previsto' as const,cartaoId:card.id,faturaMes:invoiceMonth(date,card),data:date,valorCentavos:value,dataPrevista:entry.dataPrevista??entry.data,pagoNoCartao:true as const};
  if((entry.id??0)<0){const {id:_,...rest}=entry;void _;return Number(await tx.lancamentos.add({...rest,contaId:accountId,...fields}));}
  const stored=entry.id===undefined?undefined:await tx.lancamentos.get(entry.id);
  if(!stored||stored.contaId!==accountId||stored.status!=='previsto')throw Error('Lançamento não encontrado ou já pago.');
  await tx.lancamentos.update(entry.id!,fields);return entry.id!;
 });
}
