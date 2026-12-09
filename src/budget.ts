import type { Lancamento } from './db.ts';

// Permanent recurrences, finite repeats and installments are monthly commitments,
// regardless of the category's fixed/variable classification or payment status.
export function isMonthlyCommitment(entry: Lancamento): boolean {
  return entry.tipo === 'despesa' && (entry.recorrenciaId !== undefined || Boolean(entry.grupoRecorrencia) || Boolean(entry.parcela));
}

// Pagamento adiantado: mês de referência (ou, sem ele, o do vencimento original de uma previsão paga antes) posterior ao do pagamento. Ele conta nos limites do
// mês de referência; contas com referência anterior (ex.: água do mês passado) seguem o vencimento.
export function prepaidMonth(entry:Pick<Lancamento,'competencia'|'data'|'dataPrevista'|'parcial'>){const ref=entry.competencia??(entry.parcial?.dataPrevista??entry.dataPrevista)?.slice(0,7);return ref&&ref>entry.data.slice(0,7)?ref:undefined;}
// Data em que o gasto conta no controle semanal. Compra no cartão conta na data da
// compra, já prevista (antes de pagar a fatura); depois de paga, pela data original
// guardada no pagamento, para não contar de novo. Demais gastos só quando confirmados.
export function spendingDate(entry:Lancamento):string|undefined{
 if(entry.tipo!=='despesa')return undefined;
 if(entry.cartaoId)return entry.status==='confirmado'?(entry.parcial?.dataPrevista??entry.dataPrevista??entry.data):(entry.id??0)>0?entry.data:undefined;
 return entry.status==='confirmado'?entry.data:undefined;
}
export function budgetMonth(entry:Lancamento){const own=(entry.parcial?.dataPrevista??entry.dataPrevista??entry.data).slice(0,7);return entry.competencia&&entry.competencia>own?entry.competencia:own;}

// Entries include the month's projections; the caller suppresses projections
// already represented by a recorded recurrence, including paid occurrences.
export function monthlyFixedBudget(entries: Lancamento[], baseCentavos: number, month?:string) {
  const totalCentavos = entries.filter(entry=>isMonthlyCommitment(entry)&&(!month||budgetMonth(entry)===month)).reduce((sum, entry) => sum + entry.valorCentavos, 0);
  const percentage = baseCentavos > 0 ? Math.round(totalCentavos / baseCentavos * 10000) / 100 : null;
  return { totalCentavos, percentage };
}

export function limitUsageText(spent:number,limit:number){
 if(limit<=0&&spent>0)return 'Limite zero excedido';
 const percent=limit>0?spent/limit*100:0;
 return new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(percent)+'% utilizado';
}
