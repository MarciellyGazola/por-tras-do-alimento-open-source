/**
 * Lógica pura — financeiro recorrente, CSV para o contador e resumo do
 * período (onda §75, frente C).
 *
 * Caso real que motiva o recorrente: contrato de assessoria/RT com
 * cobrança mensal fixa (ex.: 10h/mês) gera um lançamento por competência
 * sem redigitação. O contrato é um registro simples e serializável
 * (só string/number/boolean/null), desenhado para viver como JSON na
 * coleção operacional genérica — nada de Date, Map ou função aqui dentro.
 *
 * Convenções do restante do financeiro (financeiroLogic.ts):
 * - datas como string 'YYYY-MM-DD', competências como 'YYYY-MM';
 * - valores em reais (number), arredondados para 2 casas ao gerar/somar;
 * - número de recibo NUNCA nasce aqui: lançamento gerado é sempre
 *   `pago: false`, `pagoEm: null`, `numero: null` (CONTRATO §3.4 — o
 *   número só existe ao marcar como pago/recebido, no repository).
 *
 * Este arquivo é lógica pura: não importa React nem Supabase.
 */

import type { Financeiro, FinanceiroTipo } from '../types/domain';
import { celulaCsvSegura } from './segurancaLogic';

// ---------------------------------------------------------------------------
// Contrato recorrente
// ---------------------------------------------------------------------------

export interface ContratoRecorrente {
  id: string;
  /** Cliente do contrato; null = sem cliente (ex.: despesa fixa própria). */
  estabId: string | null;
  tipo: FinanceiroTipo;
  descricao: string;
  /** Valor mensal em reais. */
  valor: number;
  /** Dia do vencimento, 1–31; meses mais curtos clampam p/ o último dia. */
  diaVencimento: number;
  /** Primeira competência, 'YYYY-MM' (inclusiva). */
  inicio: string;
  /** Última competência, 'YYYY-MM' (inclusiva); null = sem fim previsto. */
  fim: string | null;
  ativo: boolean;
  formaPagamento: string | null;
  obs: string | null;
}

/** Lançamento gerado + a competência que o originou (metadado p/ a UI/log). */
export interface LancamentoRecorrenteGerado {
  /** 'YYYY-MM' */
  competencia: string;
  /**
   * Lançamento completo, pronto p/ persistir. Se a integração passar por
   * `repository.createFinanceiro(input)`, basta mapear para
   * `FinanceiroInput` descartando id/pago/pagoEm/numero/criadoEm/
   * atualizadoEm — o repository regenera id e timestamps.
   */
  lancamento: Financeiro;
}

// ---------------------------------------------------------------------------
// Competências e vencimento
// ---------------------------------------------------------------------------

const COMPETENCIA_RE = /^(\d{4})-(\d{2})$/;

/** Extrai 'YYYY-MM' de 'YYYY-MM' ou 'YYYY-MM-DD'; null se inválido. */
function competenciaDe(dataISO: string | null | undefined): string | null {
  if (typeof dataISO !== 'string') return null;
  const match = COMPETENCIA_RE.exec(dataISO.trim().slice(0, 7));
  if (!match) return null;
  const mes = Number(match[2]);
  if (mes < 1 || mes > 12) return null;
  return `${match[1]}-${match[2]}`;
}

/** Índice absoluto do mês (ano*12 + mês-1) p/ comparar/iterar competências. */
function indiceCompetencia(competencia: string): number {
  const [ano, mes] = competencia.split('-').map(Number);
  return ano * 12 + (mes - 1);
}

function competenciaDoIndice(indice: number): string {
  const ano = Math.floor(indice / 12);
  const mes = (indice % 12) + 1;
  return `${String(ano).padStart(4, '0')}-${String(mes).padStart(2, '0')}`;
}

/** Teto de segurança da iteração: 100 anos de competências. */
const MAX_COMPETENCIAS = 1200;

/**
 * Competências 'YYYY-MM' do contrato dentro da janela [deISO, ateISO]
 * (aceita 'YYYY-MM' ou 'YYYY-MM-DD' nos dois limites), respeitando
 * `inicio`, `fim` e `ativo`. Contrato inativo ou janela inválida/vazia
 * retorna []. Ordenadas da mais antiga p/ a mais recente.
 */
export function competenciasDoContrato(
  contrato: ContratoRecorrente,
  deISO: string,
  ateISO: string
): string[] {
  if (!contrato.ativo) return [];
  const inicio = competenciaDe(contrato.inicio);
  const fim = contrato.fim === null ? null : competenciaDe(contrato.fim);
  const de = competenciaDe(deISO);
  const ate = competenciaDe(ateISO);
  if (!inicio || !de || !ate) return [];
  if (contrato.fim !== null && !fim) return [];

  const primeiro = Math.max(indiceCompetencia(inicio), indiceCompetencia(de));
  let ultimo = indiceCompetencia(ate);
  if (fim) ultimo = Math.min(ultimo, indiceCompetencia(fim));
  if (ultimo < primeiro) return [];

  const competencias: string[] = [];
  for (
    let i = primeiro;
    i <= ultimo && competencias.length < MAX_COMPETENCIAS;
    i++
  ) {
    competencias.push(competenciaDoIndice(i));
  }
  return competencias;
}

/**
 * Vencimento 'YYYY-MM-DD' de uma competência: `diaVencimento` clampado
 * ao último dia do mês (dia 31 em fevereiro → 28, ou 29 em ano
 * bissexto; dia 31 em abril → 30). Dia fora de 1–31 também clampa.
 * Competência inválida retorna null.
 */
export function vencimentoDaCompetencia(
  diaVencimento: number,
  competencia: string
): string | null {
  const comp = competenciaDe(competencia);
  if (!comp) return null;
  const [ano, mes] = comp.split('-').map(Number);
  // Dia 0 do mês seguinte = último dia deste mês (UTC, sem fuso).
  const ultimoDia = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  const diaPedido = Number.isFinite(diaVencimento)
    ? Math.floor(diaVencimento)
    : 1;
  const dia = Math.min(Math.max(diaPedido, 1), ultimoDia);
  return `${comp}-${String(dia).padStart(2, '0')}`;
}

// ---------------------------------------------------------------------------
// Geração idempotente de lançamentos
// ---------------------------------------------------------------------------

function arredondar2(valor: number): number {
  return Math.round(valor * 100) / 100;
}

/**
 * Chave única de idempotência do recorrente (§78): contrato +
 * competência. É a chave gravada no lançamento
 * (`origemContratoId` + `competencia`, migração 040 com índice único
 * parcial) — reexecutar a geração nunca duplica a competência, mesmo
 * se descrição, valor ou dia de vencimento do contrato mudarem depois.
 */
export function chaveCompetenciaRecorrente(
  contratoId: string,
  competencia: string
): string {
  return `${contratoId}|${competencia}`;
}

/**
 * Chave legada de dedupe (pré-§78): (estabId, tipo, descrição
 * normalizada, vencimento). Mantida só como fallback para reconhecer
 * lançamentos gerados antes da chave contrato+competência existir —
 * sem ela, a primeira geração pós-§78 duplicaria o histórico.
 * O VALOR fica fora de propósito (reajuste não duplica competência).
 */
function chaveDedupeLegada(
  estabId: string,
  tipo: FinanceiroTipo,
  descricao: string,
  vencimento: string | null
): string {
  const descricaoNormalizada = descricao.trim().replace(/\s+/g, ' ').toLowerCase();
  return [estabId, tipo, descricaoNormalizada, vencimento ?? ''].join('|');
}

/**
 * Gera os lançamentos das competências do contrato já vencidas até
 * `ateISO` ('YYYY-MM-DD') que ainda não existem em `existentes`.
 *
 * - Só competências com vencimento <= ateISO: a competência do mês
 *   corrente só entra depois do dia do vencimento. P/ gerar adiantado,
 *   o chamador passa uma data futura (ex.: fim do mês) como `ateISO`.
 * - Idempotente: rodar de novo com os gerados incluídos em `existentes`
 *   retorna [] — chave única contrato+competência (§78), com fallback
 *   legado p/ lançamentos anteriores à chave.
 * - Contrato inativo, encerrado (`fim` passado) ou com valor inválido
 *   (não finito ou negativo) gera [].
 * - Contrato sem cliente (`estabId: null`) gera `estabId: ''`, porque
 *   `Financeiro.estabId` é string obrigatória no domínio — a integração
 *   decide se aceita lançamento sem cliente ou exige vínculo antes.
 * - `cpfCnpjPagador` nasce null: dado pessoal do pagador não é copiado
 *   p/ dentro do contrato recorrente nem replicado mês a mês.
 */
export function gerarLancamentosRecorrentes(
  contrato: ContratoRecorrente,
  existentes: Financeiro[],
  ateISO: string,
  gerarId: () => string,
  agoraISO: string
): LancamentoRecorrenteGerado[] {
  if (!contrato.ativo) return [];
  if (!Number.isFinite(contrato.valor) || contrato.valor < 0) return [];
  const ate = typeof ateISO === 'string' ? ateISO.trim().slice(0, 10) : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ate)) return [];

  const estabId = contrato.estabId ?? '';
  const descricao = contrato.descricao.trim();
  const chavesCompetencia = new Set(
    existentes
      .filter((l) => l.origemContratoId && l.competencia)
      .map((l) => chaveCompetenciaRecorrente(l.origemContratoId!, l.competencia!))
  );
  const chavesLegadas = new Set(
    existentes.map((l) =>
      chaveDedupeLegada(l.estabId, l.tipo, l.descricao, l.vencimento)
    )
  );

  const gerados: LancamentoRecorrenteGerado[] = [];
  for (const competencia of competenciasDoContrato(contrato, contrato.inicio, ate)) {
    const vencimento = vencimentoDaCompetencia(contrato.diaVencimento, competencia);
    if (!vencimento || vencimento > ate) continue;
    const chave = chaveCompetenciaRecorrente(contrato.id, competencia);
    if (chavesCompetencia.has(chave)) continue;
    // Fallback legado: lançamento pré-§78 sem chave gravada.
    const chaveLegada = chaveDedupeLegada(
      estabId, contrato.tipo, descricao, vencimento
    );
    if (chavesLegadas.has(chaveLegada)) continue;
    chavesCompetencia.add(chave);
    chavesLegadas.add(chaveLegada);
    gerados.push({
      competencia,
      lancamento: {
        id: gerarId(),
        estabId,
        tipo: contrato.tipo,
        descricao,
        valor: arredondar2(contrato.valor),
        vencimento,
        pago: false,
        pagoEm: null,
        numero: null,
        formaPagamento: contrato.formaPagamento,
        cpfCnpjPagador: null,
        origemContratoId: contrato.id,
        competencia,
        criadoEm: agoraISO,
        atualizadoEm: agoraISO,
      },
    });
  }
  return gerados;
}

// ---------------------------------------------------------------------------
// CSV p/ o contador
// ---------------------------------------------------------------------------

export interface PeriodoFinanceiro {
  /** 'YYYY-MM-DD' inclusivo; null = sem limite inferior. */
  de: string | null;
  /** 'YYYY-MM-DD' inclusivo; null = sem limite superior. */
  ate: string | null;
}

const CSV_CABECALHO = [
  'Data vencimento',
  'Data pagamento',
  'Tipo',
  'Cliente',
  'Descrição',
  'Valor',
  'Status',
  'Forma de pagamento',
  'Nº recibo',
];

/** 'YYYY-MM-DD' → 'DD/MM/AAAA'; qualquer outra coisa vira ''. */
function dataBR(dataISO: string | null | undefined): string {
  if (typeof dataISO !== 'string') return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dataISO.trim());
  if (!match) return '';
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/** 1234.5 → '1.234,50' (pt-BR, sem símbolo — planilha lê como número). */
function valorCsv(valor: number): string {
  const seguro = Number.isFinite(valor) ? valor : 0;
  return seguro.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Escape CSV + §83 anti CSV-injection (fórmula =,+,-,@ neutralizada). */
function campoCsv(valor: string): string {
  return celulaCsvSegura(valor);
}

function dentroDoPeriodo(
  vencimento: string | null,
  periodo: PeriodoFinanceiro
): boolean {
  // Sem vencimento não dá p/ atribuir a um período filtrado: fica fora
  // quando há filtro; sem filtro nenhum, entra (ordenado por último).
  if (!vencimento) return periodo.de === null && periodo.ate === null;
  if (periodo.de !== null && vencimento < periodo.de) return false;
  if (periodo.ate !== null && vencimento > periodo.ate) return false;
  return true;
}

/**
 * CSV pt-BR p/ enviar ao contador: separador ';', decimal com vírgula,
 * BOM UTF-8 (p/ o Excel abrir acentos certos), linhas CRLF, ordenado
 * por vencimento (sem vencimento por último, desempate por descrição).
 *
 * LGPD/minimização: `cpfCnpjPagador` NÃO é exportado — o contador
 * recebe cliente, descrição, valor, status, forma de pagamento e nº do
 * recibo, que bastam p/ a escrituração; o documento do pagador fica só
 * no recibo individual, onde ele é necessário.
 */
export function exportarFinanceiroCsv(
  lancamentos: Financeiro[],
  periodo: PeriodoFinanceiro,
  nomeClientePorId: (estabId: string) => string | null | undefined
): string {
  const filtrados = lancamentos
    .filter((l) => dentroDoPeriodo(l.vencimento, periodo))
    .sort((a, b) => {
      if (a.vencimento === null && b.vencimento !== null) return 1;
      if (a.vencimento !== null && b.vencimento === null) return -1;
      if (a.vencimento !== b.vencimento) {
        return (a.vencimento ?? '') < (b.vencimento ?? '') ? -1 : 1;
      }
      return a.descricao.localeCompare(b.descricao, 'pt-BR');
    });

  const linhas = [CSV_CABECALHO.join(';')];
  for (const l of filtrados) {
    const status =
      l.tipo === 'receber'
        ? l.pago
          ? 'Recebido'
          : 'Pendente'
        : l.pago
          ? 'Pago'
          : 'Pendente';
    linhas.push(
      [
        dataBR(l.vencimento),
        dataBR(l.pagoEm),
        l.tipo === 'receber' ? 'A receber' : 'A pagar',
        l.estabId ? (nomeClientePorId(l.estabId) ?? '') : '',
        l.descricao,
        valorCsv(l.valor),
        status,
        l.formaPagamento ?? '',
        l.numero ?? '',
      ]
        .map(campoCsv)
        .join(';')
    );
  }
  return '\uFEFF' + linhas.join('\r\n') + '\r\n';
}

// ---------------------------------------------------------------------------
// Resumo do período (painel)
// ---------------------------------------------------------------------------

export interface ResumoPeriodo {
  /** Receber já recebido (pago) no período. */
  recebido: number;
  /** Receber ainda pendente no período. */
  aReceber: number;
  /** Pagar já pago no período. */
  pago: number;
  /** Pagar ainda pendente no período. */
  aPagar: number;
  /** recebido − pago (o que de fato entrou/saiu). */
  saldoRealizado: number;
  /** (recebido + aReceber) − (pago + aPagar) (se tudo se realizar). */
  saldoPrevisto: number;
}

/**
 * Totais do período pelo VENCIMENTO (competência), não pela data de
 * pagamento — é o recorte do painel mensal. Lançamento sem vencimento
 * fica fora quando há filtro de período (mesma regra do CSV). Soma em
 * centavos inteiros p/ não acumular erro de ponto flutuante.
 */
export function resumoPeriodo(
  lancamentos: Financeiro[],
  de: string | null,
  ate: string | null
): ResumoPeriodo {
  const centavos = { recebido: 0, aReceber: 0, pago: 0, aPagar: 0 };
  for (const l of lancamentos) {
    if (!dentroDoPeriodo(l.vencimento, { de, ate })) continue;
    if (!Number.isFinite(l.valor)) continue;
    const c = Math.round(l.valor * 100);
    if (l.tipo === 'receber') {
      if (l.pago) centavos.recebido += c;
      else centavos.aReceber += c;
    } else {
      if (l.pago) centavos.pago += c;
      else centavos.aPagar += c;
    }
  }
  const recebido = centavos.recebido / 100;
  const aReceber = centavos.aReceber / 100;
  const pago = centavos.pago / 100;
  const aPagar = centavos.aPagar / 100;
  return {
    recebido,
    aReceber,
    pago,
    aPagar,
    saldoRealizado: (centavos.recebido - centavos.pago) / 100,
    saldoPrevisto:
      (centavos.recebido + centavos.aReceber - centavos.pago - centavos.aPagar) /
      100,
  };
}
