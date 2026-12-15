import {boxName,boxOf} from './reserve-boxes.ts';
import {dataBR,moeda} from './utils.ts';
import type {Conta,Reserva} from './db.ts';

// Quantos movimentos o histórico mostra de cada vez.
export const HISTORY_PAGE=10;
const MONTHS=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const plain=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();

export const reserveRowLabel=(row:Reserva)=>row.gasto?'Gasto da reserva':row.implantacao?'Implantação de saldo':row.rendimento?'Rendimento':row.emprestimoId?(row.valorCentavos<0?'Empréstimo':'Devolução de empréstimo'):row.valorCentavos<0?'Resgate':'Depósito';

// Pesquisa por título, observação, categoria, tipo, reserva, valor ou data. Com várias palavras, todas precisam aparecer.
export function matchesReserveRow(account:Pick<Conta,'caixinhas'|'reservaPrincipal'>,row:Reserva,query:string){
 const value=(row.valorCentavos/100).toFixed(2),[year,month]=row.data.split('-');
 const text=plain([row.descricao,row.observacao,row.categoria,reserveRowLabel(row),boxName(account,boxOf(row)),moeda(row.valorCentavos),value,value.replace('.',','),dataBR(row.data),row.data,`${MONTHS[Number(month)-1]} de ${year}`].filter(Boolean).join(' '));
 return plain(query).split(' ').every(word=>text.includes(word));
}
