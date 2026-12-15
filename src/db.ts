export type Tipo = 'receita' | 'despesa';
export type Natureza = 'fixo' | 'variavel';
export type Status = 'previsto' | 'confirmado';
export interface Lancamento {estorno?:true; pagoNoCartao?:true; guardadoCaixinha?:string; competencia?:string; horario?:string; dataPrevista?:string; extratoIds?:string[];solicitacaoId?:string;  contaId?: string; id?: number; descricao: string; valorCentavos: number; tipo: Tipo; natureza: Natureza; categoria: string; data: string; status: Status; observacao?: string; origemImportacao?: string; grupoRecorrencia?: string; recorrenciaId?: number; parcela?: Parcela; cartaoId?:string; faturaMes?:string; gestao?:MovimentoGestao; parcial?:{grupo:string;papel:'saldo'|'pagamento';dataPrevista:string}; }
export interface Categoria { contaId?: string; id?: number; nome: string; tipo: Tipo; natureza: Natureza; }
export interface Recorrencia { contaId?: string; id?: number; descricao: string; valorCentavos: number; categoria: string; natureza: Natureza; tipo: Tipo; inicio: string; dia: number; ativa: boolean; observacao?: string; cartaoId?:string; referenciaAnterior?: boolean; referenciaSeguinte?: boolean; ultimoDiaSemana?: number; pulados?: string[]; }
export interface Salario { id: string; contaId?: string; titular?: string; liquido: number; refeicao: number; beneficio: number; adicional: number; }
export interface PlanejamentoMensal {valoresDistribuicao?:{variaveis:number;reserva:number};mes:string;baseReceita:'atual'|'prevista';baseCentavos:number;fixosCentavos:number;variaveisCentavos:number;reservaCentavos:number;fixos:number;variaveis:number;reserva:number;travadoEm:string}
export interface Configuracao {valoresDistribuicao?:{variaveis:number;reserva:number}; planejamentos?:PlanejamentoMensal[]; id: string; contaId?: string; baseReceita?: 'atual'|'prevista'; fixos: number; variaveis: number; reserva: number; }
export interface Reserva { contaId?: string; id?: number; descricao: string; valorCentavos: number; data: string; emprestimoId?: string; devolucaoId?: string; gasto?: true; categoria?: string; observacao?: string; caixinhaId?: string; implantacao?: true; rendimento?: true; }
export interface ReservaPrincipal { nome?: string; metaCentavos?: number; }
export interface Caixinha { id: string; nome: string; metaCentavos?: number; foraDaReserva?: true; }
export interface DevolucaoEmprestimo { id: string; data: string; valorCentavos: number; acrescimoCentavos?: number; }
export interface EmprestimoReserva { id: string; pessoa: string; data: string; valorCentavos: number; observacao?: string; devolucoes: DevolucaoEmprestimo[]; anterior?: true; parcelamento?: ParcelamentoEmprestimo; caixinhaId?: string; }
export interface ParcelamentoEmprestimo { parcelas: number; primeiroVencimento: string; }
export interface Fechamento { id: string; contaId: string; mes: string; fechadoEm: string; }
export interface Parcela { grupo: string; numero: number; total: number; }
export type TipoConta='solo'|'casal'|'gestora';
export interface Cartao {id:string;nome:string;fechamento:number;vencimento:number;pessoaId?:string;arquivado?:boolean;caixinhaId?:string;separadoAte?:string}
export interface PessoaGestora {id:string;nome:string;inicioMes:string;fimMes?:string;contribuicoes:{desde:string;valorCentavos:number}[]}
export interface ItemMercado {id:string;descricao:string;pessoaId:string;valorCentavos:number}
export interface CompraMercado {solicitacaoId?:string;categoria?:string;natureza?:Natureza;observacao?:string;id:string;descricao:string;data:string;cartaoId?:string;pagadorPessoaId?:string;faturaMes?:string;totalCentavos:number;itens:ItemMercado[]}
export interface MovimentoGestao {tipo:'contribuicao'|'compraMercado'|'reembolsoMercado'|'repasseMercado'|'receitaPessoa';pessoaId?:string;mesReferencia?:string;compraId?:string}
export interface DistribuicaoCasal {valorPessoalCentavos?:number;mes:string;totalCentavos:number;comumCentavos:number;pessoais:[number,number];percentuaisPessoais?:[number,number];percentualPessoal?:number;confirmadaEm:string}
export interface TransferenciaPessoal {id:string;titular:1|2;data:string;valorCentavos:number}
export interface InicioControle {data:string;saldoCentavos:number;configuradoEm:string}
export interface Conta {caixinhaFaturaAutomatica?:true; inicioControle?:InicioControle; atividades?:unknown[]; lembretes?:{ativo:boolean;antecedenciaDias:number;hora:number;contribuicaoDia:number;reembolsoDias:number}; pagamentosFatura?:{id:string;cartaoId:string;mes:string;data:string;valorCentavos:number}[]; valorPessoalCasalCentavos?:number; id: string; nome: string; conjunta: boolean; padrao: boolean; tipo?:TipoConta; cor?:string; percentualPessoalCasal?:number; percentuaisPessoaisCasal?:[number,number]; distribuicoesCasal?:DistribuicaoCasal[]; transferenciasPessoais?:TransferenciaPessoal[]; emprestimosReserva?:EmprestimoReserva[]; caixinhas?:Caixinha[]; reservaPrincipal?:ReservaPrincipal; cartoes?:Cartao[]; pessoas?:PessoaGestora[]; mercados?:CompraMercado[]; }
export { db, initializeStorage, storageKind } from './storage/index';
export const categoriasDespesa = ['Moradia','Alimentação','Transporte','Saúde','Educação','Lazer','Assinaturas','Pets','Compras','Outros'];
export const categoriasReceita = ['Salário','Freelance','Rendimentos','Reembolso','Outras receitas'];
