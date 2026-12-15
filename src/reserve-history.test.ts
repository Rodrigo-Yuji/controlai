import test from 'node:test';
import assert from 'node:assert/strict';
import {matchesReserveRow} from './reserve-history.ts';
import type {Reserva} from './db.ts';
const account={caixinhas:[{id:'v',nome:'Viagem'}]} as never;
const spent:Reserva={id:1,contaId:'A',descricao:'Conserto do carro',valorCentavos:-123456,data:'2026-03-05',gasto:true,categoria:'Transporte',observacao:'Trocou a embreagem\nOficina do Zé',caixinhaId:'v'};
const saved:Reserva={id:2,contaId:'A',descricao:'Guardado',valorCentavos:30000,data:'2026-12-15'};
test('finds a reserve row by any of its data',()=>{
 for(const q of ['conserto','EMBREAGEM','ze','transporte','viagem','gasto da reserva','1.234,56','1234,56','1234.56','R$ 1.234,56','05/03','05/03/2026','2026-03-05','março','marco 2026','carro oficina'])assert.equal(matchesReserveRow(account,spent,q),true,q);
 for(const q of ['Depósito','reserva principal','300','15/12'])assert.equal(matchesReserveRow(account,saved,q),true,q);
});
test('every word must match and a blank query matches everything',()=>{
 assert.equal(matchesReserveRow(account,spent,'carro dezembro'),false);
 assert.equal(matchesReserveRow(account,saved,'embreagem'),false);
 assert.equal(matchesReserveRow(account,saved,'  '),true);
});
