import test from 'node:test';
import assert from 'node:assert/strict';
import {cardBoxGap,cardOwed} from './card-box.ts';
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
