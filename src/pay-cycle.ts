import {hoje} from './utils.ts';
import type { Lancamento } from './db.ts';
import {spendingDate, isMonthlyCommitment, prepaidMonth } from './budget.ts';
const iso = (date: Date) => date.toISOString().slice(0,10);
const advance = (date: Date, days: number) => new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate()+days));
// Salary-payment convention: Saturdays count; Sundays and fixed national
// holidays do not. State/municipal holidays need a local calendar.
export function fifthBusinessDay(month: string): string {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('Mês inválido.');
  const [year,number]=month.split('-').map(Number);
  const holidays=new Set(['01-01','04-21','05-01','09-07','10-12','11-02','11-15','12-25',...(year>=2024?['11-20']:[])]);
  let count=0;
  for(let day=1;day<=31;day++) {
    const date=new Date(Date.UTC(year,number-1,day));
    if(date.getUTCDay()!==0&&!holidays.has(iso(date).slice(5))) count++;
    if(count===5) return iso(date);
  }
  throw new Error('Não foi possível calcular o pagamento.');
}
// Actual payroll rule: a Saturday due date is paid on the preceding Friday.
export function salaryPayday(month:string):string{
 const due=new Date(`${fifthBusinessDay(month)}T00:00:00Z`);
 return iso(due.getUTCDay()===6?advance(due,-1):due);
}
export function payCycleWeeks(month:string, entries:Lancamento[], budgetCentavos:number,today=hoje()) {
  const start=salaryPayday(month);
  const [year,number]=month.split('-').map(Number);
  const nextMonth=iso(new Date(Date.UTC(year,number,1))).slice(0,7);
  const end=iso(advance(new Date(`${salaryPayday(nextMonth)}T00:00:00Z`),-1));
  const weeks:{inicio:string;fim:string;gasto:number;limite:number;limiteBase:number;saldoAnterior:number;excessoAnterior:number}[]=[];
  for(let current=new Date(`${start}T00:00:00Z`);iso(current)<=end;) {
    const inicio=iso(current),sunday=iso(advance(current,(7-current.getUTCDay())%7)),fim=sunday<end?sunday:end;
    // Pagamento adiantado (referência posterior) sai da semana em que foi pago e entra na primeira semana do ciclo de referência.
    const gasto=entries.filter(entry=>{const date=spendingDate(entry);if(!date||isMonthlyCommitment(entry))return false;const prepaid=entry.cartaoId?undefined:prepaidMonth(entry);return prepaid?prepaid===month&&!weeks.length:date>=inicio&&date<=fim;}).reduce((sum,entry)=>sum+entry.valorCentavos,0);
    weeks.push({inicio,fim,gasto,limite:0,limiteBase:0,saldoAnterior:0,excessoAnterior:0});
    current=advance(new Date(`${fim}T00:00:00Z`),1);
  }
  const budget=Math.max(0,Math.round(budgetCentavos));
  const totalDays=Math.round((Date.parse(end)-Date.parse(start))/86400000)+1;
  // Cumulative rounding prorates partial weeks and conserves every cent.
  let daysPassed=0,allocated=0;
  for(const week of weeks){
    daysPassed+=Math.round((Date.parse(week.fim)-Date.parse(week.inicio))/86400000)+1;
    const cumulative=Number(BigInt(budget)*BigInt(daysPassed)/BigInt(totalDays));
    week.limiteBase=cumulative-allocated;week.limite=week.limiteBase;allocated=cumulative;
  }
  // Savings become available only when their week has ended. Excess spending
  // continues to reduce later allowances immediately, without double counting.
  let carry=0;
  for(const week of weeks){
    week.saldoAnterior=carry;
    week.excessoAnterior=Math.max(0,-carry);
    week.limite+=carry;
    const remaining=week.limite-week.gasto;
    carry=week.fim<today?remaining:Math.min(0,remaining);
  }
  return {inicio:start,fim:end,semanas:weeks};
}
export const percentageText = (value:number) => new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(value);

export function weeklyDailyReference(week:{inicio:string;fim:string;limite:number}){
 const days=Math.round((Date.parse(`${week.fim}T00:00:00Z`)-Date.parse(`${week.inicio}T00:00:00Z`))/86400000)+1;
 return {dias:days,centavos:days>0?Math.floor(Math.max(0,week.limite)/days):0};
}
