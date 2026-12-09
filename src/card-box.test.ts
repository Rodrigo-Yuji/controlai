import test from 'node:test';
import assert from 'node:assert/strict';
import {cardBoxGap,cardOwed,keptInBox} from './card-box.ts';
const account={caixinhas:[{id:'fat',nome:'Fatura',foraDaReserva:true as const},{id:'viagem',nome:'Viagem'}]};
const card={id:'nu',nome:'Nubank',fechamento:25,vencimento:5,caixinhaId:'fat'};
const e=(id:number,valor:number,data:string,status:'previsto'|'confirmado'='previsto',cartaoId='nu')=>({id,contaId:'c',descricao:'x',valorCentavos:valor,tipo:'despesa',natureza:'variavel',categoria:'Mercado',data,status,cartaoId}) as never;
test('card box keeps unpaid card purchases apart and gives back after payment',()=>{
 const entries=[e(1,3286,'2026-12-01'),e(2,2490,'2026-12-02'),e(3,5000,'2026-12-20'),e(4,1000,'2026-12-01','confirmado'),e(5,700,'2026-12-01','previsto','outro')];
 assert.equal(cardOwed(card,entries,'2026-12-09'),5776);
 assert.equal(cardBoxGap(account,card,entries,[],'2026-12-09'),5776);
 const kept=[{contaId:'c',descricao:'x',valorCentavos:5776,data:'2026-12-09',caixinhaId:'fat'}];
 assert.equal(cardBoxGap(account,card,entries,kept,'2026-12-09'),0);
 assert.equal(cardBoxGap(account,card,[],kept,'2026-12-09'),-5776);
 assert.equal(cardBoxGap(account,{...card,caixinhaId:'viagem'},entries,[],'2026-12-09'),0);
});
test('card recurrences count from the charge date until the invoice is paid',()=>{
 const full={id:'c',nome:'Casal',conjunta:true,padrao:true,caixinhas:account.caixinhas,cartoes:[card]} as never;
 const rec=[{id:7,contaId:'c',descricao:'Streaming',valorCentavos:5000,categoria:'Lazer',natureza:'fixo',tipo:'despesa',inicio:'2026-10-10',dia:10,ativa:true,cartaoId:'nu'}] as never;
 assert.equal(cardBoxGap(full,card,[],[],'2026-12-09',rec),10000);
 assert.equal(cardBoxGap(full,card,[],[],'2026-12-10',rec),15000);
 const paidNov=[{...(e(20,5000,'2026-11-10','confirmado') as object),recorrenciaId:7,dataPrevista:'2026-11-10'},{...(e(21,5000,'2026-10-10','confirmado') as object),recorrenciaId:7,dataPrevista:'2026-10-10'}] as never[];
 assert.equal(cardBoxGap(full,card,paidNov,[],'2026-12-09',rec),0);
 assert.equal(cardBoxGap(full,card,paidNov,[],'2026-12-10',rec),5000);
});
test('separating an invoice in advance keeps its future items in the box',()=>{
 const nu={id:'nu',nome:'Nubank',fechamento:9,vencimento:16,caixinhaId:'fat'};
 const parcela={...(e(30,21167,'2027-01-16') as object),faturaMes:'2027-01'} as never,next={...(e(31,21167,'2027-02-16') as object),faturaMes:'2027-02'} as never;
 assert.equal(keptInBox(nu,parcela,'2027-01-05'),false);
 assert.equal(cardOwed(nu,[parcela,next],'2027-01-05'),0);
 const separated={...nu,separadoAte:'2027-01'};
 assert.equal(keptInBox(separated,parcela,'2027-01-05'),true);
 assert.equal(cardOwed(separated,[parcela,next],'2027-01-05'),21167);
 assert.equal(cardBoxGap(account,separated,[parcela,next],[],'2027-01-05'),21167);
});
