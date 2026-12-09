import test from 'node:test';
import assert from 'node:assert/strict';
import {installmentGroups,planInstallments} from './installments.ts';
import type {Lancamento} from './db.ts';
const part=(n:number,status:'confirmado'|'previsto',data:string,extra:Partial<Lancamento>={}):Lancamento=>({id:n,contaId:'A',descricao:`Notebook (${n}/4)`,valorCentavos:25000,tipo:'despesa',natureza:'variavel',categoria:'Compras',data,status,parcela:{grupo:'g1',numero:n,total:4},...extra});
test('installment purchases show paid, remaining, next due and late parts',()=>{
 const rows=[part(1,'confirmado','2026-09-10'),part(2,'confirmado','2026-10-10'),part(3,'previsto','2026-11-10'),part(4,'previsto','2026-12-10')];
 const [g]=installmentGroups(rows,[],'2026-11-20');
 assert.equal(g.nome,'Notebook');assert.equal(g.pagas,2);assert.equal(g.total,4);assert.equal(g.falta,50000);assert.equal(g.pago,50000);assert.equal(g.proxima?.parcela?.numero,3);assert.equal(g.atrasadas,1);assert.equal(g.ultima,'2026-12');
 const [done]=installmentGroups(rows.map(r=>({...r,status:'confirmado' as const})),[{id:'c',nome:'Itaú',fechamento:1,vencimento:10}],'2026-11-20');assert.equal(done.falta,0);assert.equal(done.proxima,undefined);
 const [card]=installmentGroups(rows.map(r=>({...r,cartaoId:'c'})),[{id:'c',nome:'Itaú',fechamento:1,vencimento:10}],'2026-11-01');assert.equal(card.cartao,'Itaú');assert.equal(card.atrasadas,0);
});
test('in-progress purchase keeps the original numbering and counts earlier parcels as paid',()=>{
 const plan=planInstallments({valor:21167,porParcela:true,total:12,inicio:8,primeiraData:'2027-01-16',primeiraFatura:'2027-01'});
 assert.deepEqual(plan.map(p=>[p.numero,p.data,p.valorCentavos,p.faturaMes]),[[8,'2027-01-16',21167,'2027-01'],[9,'2027-02-16',21167,'2027-02'],[10,'2027-03-16',21167,'2027-03'],[11,'2027-04-16',21167,'2027-04'],[12,'2027-05-16',21167,'2027-05']]);
 const fromTotal=planInstallments({valor:1000,porParcela:false,total:3,inicio:1,primeiraData:'2026-01-31'});
 assert.deepEqual(fromTotal.map(p=>[p.data,p.valorCentavos]),[['2026-01-31',334],['2026-02-28',333],['2026-03-31',333]]);
 assert.throws(()=>planInstallments({valor:100,porParcela:true,total:12,inicio:13,primeiraData:'2027-01-16'}));
 const group=installmentGroups(plan.map((p,i)=>({id:i+1,contaId:'A',descricao:`Dentista (${p.numero}/12)`,valorCentavos:p.valorCentavos,tipo:'despesa',natureza:'variavel',categoria:'Saúde',data:p.data,status:'previsto',parcela:{grupo:'g',numero:p.numero,total:12}})),[],'2026-12-09')[0];
 assert.equal(group.pagas,7);assert.equal(group.registradas,5);
});
