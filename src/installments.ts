import type {Cartao,Lancamento} from './db.ts';
import {shiftMonth} from './finance.ts';

export interface InstallmentGroup{grupo:string;nome:string;total:number;registradas:number;pagas:number;valorTotal:number;pago:number;falta:number;parcela:number;proxima?:Lancamento;ultima:string;cartao?:string;atrasadas:number}
// Groups installment entries by purchase (parcela.grupo) with paid/remaining figures.
export function installmentGroups(entries:readonly Lancamento[],cards:readonly Cartao[],today:string):InstallmentGroup[]{
 const groups=new Map<string,Lancamento[]>();
 for(const e of entries)if(e.parcela)groups.set(e.parcela.grupo,[...(groups.get(e.parcela.grupo)??[]),e]);
 return [...groups.entries()].map(([grupo,items])=>{
  const open=items.filter(e=>e.status==='previsto').sort((a,b)=>a.data.localeCompare(b.data));
  const before=Math.max(0,Math.min(...items.map(e=>e.parcela!.numero))-1),paidNumbers=new Set(items.filter(e=>e.status==='confirmado'&&!open.some(o=>o.parcela?.numero===e.parcela?.numero)).map(e=>e.parcela!.numero));
  const pago=items.filter(e=>e.status==='confirmado').reduce((s,e)=>s+e.valorCentavos,0),falta=open.reduce((s,e)=>s+e.valorCentavos,0);
  const first=items[0],card=first.cartaoId?cards.find(c=>c.id===first.cartaoId)?.nome:undefined;
  return {grupo,nome:first.descricao.replace(/ \(\d+\/\d+\)$/,''),total:first.parcela!.total,registradas:new Set(items.map(e=>e.parcela!.numero)).size,pagas:paidNumbers.size+before,valorTotal:pago+falta,pago,falta,
   parcela:Math.round((pago+falta)/Math.max(1,items.length)),proxima:open[0],ultima:items.reduce((m,e)=>(e.faturaMes??e.data.slice(0,7))>m?(e.faturaMes??e.data.slice(0,7)):m,''),...(card?{cartao:card}:{}),atrasadas:open.filter(e=>e.data<today).length};
 }).sort((a,b)=>(a.proxima?.data??'9999').localeCompare(b.proxima?.data??'9999')||a.nome.localeCompare(b.nome,'pt-BR'));
}
// Parcelas a gerar. `inicio` > 1 é uma compra em andamento: só gera da parcela `inicio`
// até a última, com a numeração original (8/12, 9/12...). `primeiraData` e
// `primeiraFatura` são da parcela `inicio`. `porParcela`: `valor` é de cada parcela;
// senão é o total da compra, dividido em centavos sem diferença de arredondamento.
export interface InstallmentPlanInput{valor:number;porParcela:boolean;total:number;inicio:number;primeiraData:string;primeiraFatura?:string}
export function planInstallments({valor,porParcela,total,inicio,primeiraData,primeiraFatura}:InstallmentPlanInput){
 if(!Number.isSafeInteger(valor)||valor<=0)throw Error('Informe um valor maior que zero.');
 if(!Number.isInteger(total)||total<2||total>120)throw Error('Informe entre 2 e 120 parcelas.');
 if(!Number.isInteger(inicio)||inicio<1||inicio>total)throw Error(`A parcela inicial deve ficar entre 1 e ${total}.`);
 const [ano,mes,dia]=primeiraData.split('-').map(Number);if(!ano||!mes||!dia)throw Error('Informe a data da primeira parcela.');
 const base=Math.floor(valor/total),resto=valor%total;
 return Array.from({length:total-inicio+1},(_,k)=>{const i=inicio-1+k,dt=new Date(Date.UTC(ano,mes-1+k,1)),ultimo=new Date(Date.UTC(dt.getUTCFullYear(),dt.getUTCMonth()+1,0)).getUTCDate();
  return {numero:i+1,data:`${dt.getUTCFullYear()}-${String(dt.getUTCMonth()+1).padStart(2,'0')}-${String(Math.min(dia,ultimo)).padStart(2,'0')}`,valorCentavos:porParcela?valor:base+(i<resto?1:0),...(primeiraFatura?{faturaMes:shiftMonth(primeiraFatura,k)}:{})};});
}
