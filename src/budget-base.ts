import type {Conta,Lancamento,Recorrencia} from './db.ts';
import {inControlPeriod,installmentDueDate} from './control-start.ts';
import {projectRecurrences,shiftMonth} from './finance.ts';
import {incomeForMonth} from './income-base.ts';
import {monthlyFixedBudget} from './budget.ts';

// Base de renda "Atual" e fixos do mês (contas Solo e Casal). A tela e o salvamento da
// distribuição usam estas mesmas funções, para que os valores revisados sempre batam.
export function accountProjections(account:Conta,entries:Lancamento[],recurrences:Recorrencia[],month:string){
 return projectRecurrences(month,account.id,recurrences,entries,account.cartoes).filter(e=>!account.inicioControle||installmentDueDate(account,e)>=account.inicioControle.data);
}
const index=(month:string)=>Number(month.slice(0,4))*12+Number(month.slice(5,7));
export function incomeBaseEntries(account:Conta,entries:Lancamento[],recurrences:Recorrencia[],month:string){
 const near=entries.filter(e=>Math.abs(index(e.data.slice(0,7))-index(month))<=1);
 const projected=[-1,0,1].flatMap(delta=>accountProjections(account,entries,recurrences,shiftMonth(month,delta)));
 return incomeForMonth([...near,...projected].filter(e=>inControlPeriod(account,e)),month);
}
export const incomeBase=(account:Conta,entries:Lancamento[],recurrences:Recorrencia[],month:string)=>incomeBaseEntries(account,entries,recurrences,month).reduce((s,e)=>s+e.valorCentavos,0);
export function fixedCommitments(account:Conta,entries:Lancamento[],recurrences:Recorrencia[],month:string,base:number){
 return monthlyFixedBudget([...entries,...accountProjections(account,entries,recurrences,month)].filter(e=>inControlPeriod(account,e)),base,month);
}
