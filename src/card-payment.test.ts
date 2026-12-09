import test from 'node:test';
import assert from 'node:assert/strict';
import {payOnCard} from './card-payment.ts';
import {recurringMonth} from './recurring-status.ts';
import {projectRecurrences} from './finance.ts';
import type {Conta,Lancamento,Recorrencia} from './db.ts';
function fakeDb(account:Conta,entries:Lancamento[]=[]){
 const rows=[...entries];let next=100;
 const lancamentos={get:async(id:number)=>rows.find(r=>r.id===id),add:async(r:Lancamento)=>{const id=next++;rows.push({...r,id});return id;},update:async(id:number,f:Partial<Lancamento>)=>{Object.assign(rows.find(r=>r.id===id)!,f);return 1;}};
 const fechamentos={where:()=>({equals:()=>({toArray:async()=>[]})})};
 const contas={get:async()=>account};
 return {rows,db:{transaction:async(_t:unknown,fn:(tx:unknown)=>unknown)=>fn({contas,lancamentos,fechamentos}),contas,lancamentos,fechamentos} as never};
}
test('paying a forecast bill on the card turns it into a card purchase and the bill counts as paid',async()=>{
 const account={id:'c',nome:'Casal',conjunta:true,padrao:true,cartoes:[{id:'nu',nome:'Nubank',fechamento:9,vencimento:16}]} as Conta;
 const r={id:5,contaId:'c',descricao:'Cabeleireiro',valorCentavos:6000,categoria:'Cuidados',natureza:'variavel',tipo:'despesa',inicio:'2026-10-20',dia:20,ativa:true} as Recorrencia;
 const forecast=projectRecurrences('2026-12','c',[r],[])[0];
 const {rows,db}=fakeDb(account);
 await payOnCard(db,'c',forecast,'nu',7000,'2026-12-12');
 assert.equal(rows.length,1);
 assert.deepEqual([rows[0].status,rows[0].cartaoId,rows[0].faturaMes,rows[0].data,rows[0].valorCentavos,rows[0].dataPrevista,rows[0].recorrenciaId],['previsto','nu','2027-01','2026-12-12',7000,'2026-12-20',5]);
 assert.equal(projectRecurrences('2026-12','c',[r],rows).length,0);
 const month=recurringMonth(r,'2026-12',rows,'2026-12-13');
 assert.equal(month?.state,'pago');assert.equal(month?.paid,7000);
 await assert.rejects(payOnCard(db,'c',{...forecast,tipo:'receita'},'nu',100,'2026-12-12'));
});
