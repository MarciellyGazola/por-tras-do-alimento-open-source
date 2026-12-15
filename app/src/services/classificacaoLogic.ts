// ============================================================================
// CLASSIFICAÇÃO DE CONTEÚDO DO CHECKLIST — lógica pura (sem browser/React)
// CONTRATO (v1.5) §3 regra 1; DECISOES-ONDA2 §29 (Rodada 5, Q7/Q8);
// PLANO-ONDA3 §4. NENHUM dado real de cliente em testes/seeds — só
// documentos fictícios/anonimizados (ver calibracaoClassificacao.ts).
//
// REGRAS DE DECISÃO (determinísticas):
// - Confiança é função OBJETIVA de evidências encontradas no texto, NÃO
//   nota subjetiva: >= 2 marcadores fortes distintos → 0.95; 1 forte +
//   >= 1 outra palavra-chave → 0.92; 1 forte apenas → 0.90; 0 fortes +
//   >= 3 palavras-chave distintas → 0.85; 0 fortes + 1–2 palavras-chave
//   → 0.70; nenhuma evidência → null (sem item). "Outra palavra-chave"
//   = palavra-chave distinta dos marcadores fortes já contados (a mesma
//   frase não conta duas vezes — ex.: "potabilidade" é forte E palavra-
//   chave do laudo, mas vale como 1 evidência).
// - ASO (DECISOES §29 Q8): se a chave sugerida for 'aso_manipuladores'
//   OU o texto contiver marcador forte de ASO, a decisão é SEMPRE
//   'aRevisar' com motivo 'aso_dado_sensivel' — nunca marca automático
//   e nunca vai para IA (dado sensível de saúde de terceiros, LGPD).
// - 'marcarTem' SOMENTE se: chave encontrada E confiança >= 0.90 E as
//   4 checagens passarem E não for ASO. Qualquer falha ou ambiguidade →
//   'aRevisar' com o motivo da primeira checagem que falhou (ordem:
//   legibilidade, cnpj, validade, finalEApto) ou 'confianca_baixa' se
//   só a confiança ficou abaixo de 0.90. Sem chave → 'semItem', motivo
//   'sem_item_correspondente'.
// - A checagem de legibilidade vem ANTES da classificação: um documento
//   ilegível (texto vazio / foto borrada) não é "sem item" — vai para
//   'aRevisar' com motivo 'ilegivel', para a RT ver o que chegou.
// - A classificação usa palavrasChave + marcadoresFortes do CAT_DOCS
//   sobre o TEXTO extraído (nunca o nome do arquivo).
// - Normalização: sem acento, minúsculas (normalizeSearch). Palavras
//   isoladas casam por token inteiro ('aso' não casa com 'caso';
//   'sif' não casa com 'classificação'); frases casam por substring
//   no texto normalizado com espaços colapsados.
// ============================================================================

import { CAT_DOCS } from '../utils/catDocs';
import { normalizeSearch } from '../utils/search';
import type { FonteLeitura } from '../types/domain';

export interface DocumentoLido {
  texto: string;
  paginas: number;
  paginasComTexto: number;
  fonte: FonteLeitura;
}

export interface Checagem {
  passou: boolean;
  motivo: string | null;
}

// ---------------------------------------------------------------------------
// Normalização e casamento de evidências
// ---------------------------------------------------------------------------

/** Texto normalizado com espaços colapsados (índices preservados em
 *  relação ao original para acentos pré-compostos: NFD + remoção dos
 *  diacríticos mantém 1 caractere por caractere original). */
export function normalizarTexto(texto: string): string {
  return normalizeSearch(texto).replace(/\s+/g, ' ');
}

function tokensDoTexto(textoNormalizado: string): Set<string> {
  return new Set(textoNormalizado.split(/[^a-z0-9]+/).filter(Boolean));
}

/** Um marcador casa se: frase (com espaço) aparece no texto, ou palavra
 *  isolada aparece como token inteiro. */
function marcadorCasa(marcador: string, textoNormalizado: string, tokens: Set<string>): boolean {
  const norm = normalizarTexto(marcador);
  if (!norm) return false;
  if (norm.includes(' ')) return textoNormalizado.includes(norm);
  return tokens.has(norm);
}

// ---------------------------------------------------------------------------
// CNPJ
// ---------------------------------------------------------------------------

const CNPJ_FORMATADO = /\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/g;
const CNPJ_DIGITOS = /\b\d{14}\b/g;

/** Sequências de 14 dígitos, com ou sem formatação, normalizadas para
 *  só dígitos, sem repetição, na ordem em que aparecem. */
export function extrairCnpjs(texto: string): string[] {
  const encontrados: string[] = [];
  const vistos = new Set<string>();
  const candidatos = [
    ...(texto.match(CNPJ_FORMATADO) ?? []),
    ...(texto.match(CNPJ_DIGITOS) ?? []),
  ];
  for (const candidato of candidatos) {
    const digitos = candidato.replace(/\D/g, '');
    if (digitos.length === 14 && !vistos.has(digitos)) {
      vistos.add(digitos);
      encontrados.push(digitos);
    }
  }
  return encontrados;
}

/** Passa se o CNPJ do cliente (só dígitos) aparece no texto. */
export function checarCnpj(doc: DocumentoLido, cnpjCliente: string): Checagem {
  const cliente = cnpjCliente.replace(/\D/g, '');
  const cnpjs = extrairCnpjs(doc.texto);
  if (cliente && cnpjs.includes(cliente)) {
    return { passou: true, motivo: null };
  }
  if (cnpjs.length > 0) {
    return { passou: false, motivo: 'cnpj_divergente' };
  }
  return { passou: false, motivo: 'cnpj_nao_encontrado' };
}

// ---------------------------------------------------------------------------
// Legibilidade
// ---------------------------------------------------------------------------

/** Passa se o texto extraído tem >= 40 caracteres E >= 1 página com texto. */
export function checarLegibilidade(doc: DocumentoLido): Checagem {
  if (doc.texto.length >= 40 && doc.paginasComTexto >= 1) {
    return { passou: true, motivo: null };
  }
  return { passou: false, motivo: 'ilegivel' };
}

// ---------------------------------------------------------------------------
// Datas e validade
// ---------------------------------------------------------------------------

const DATA_BR = /\b\d{2}\/\d{2}\/\d{4}\b/g;
const DATA_ISO = /\b\d{4}-\d{2}-\d{2}\b/g;

export function extrairDatas(texto: string): { data: string; contexto: string }[] {
  const resultado: { data: string; contexto: string }[] = [];
  const padroes = [DATA_BR, DATA_ISO];
  for (const padrao of padroes) {
    padrao.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = padrao.exec(texto)) !== null) {
      const inicio = Math.max(0, m.index - 50);
      const fim = Math.min(texto.length, m.index + m[0].length + 50);
      resultado.push({ data: m[0], contexto: texto.slice(inicio, fim) });
    }
  }
  resultado.sort((a, b) => texto.indexOf(a.data) - texto.indexOf(b.data));
  return resultado;
}

/** Converte 'DD/MM/AAAA' ou 'AAAA-MM-DD' em Date local à meia-noite. */
export function parseData(data: string): Date | null {
  const br = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(data);
  if (br) {
    const d = new Date(Number(br[3]), Number(br[2]) - 1, Number(br[1]));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data);
  if (iso) {
    const d = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

const CONTEXTO_VALIDADE = ['valid', 'vencimento', 'vigencia', 'valido ate'];

/** Datas que aparecem em contexto de validade no texto (ex.: "válido até
 *  12/03/2030"). Uso interno de checarValidade e de
 *  extrairValidadeDocumento. */
function extrairDatasValidade(texto: string): Date[] {
  const datasValidade: Date[] = [];
  for (const { data, contexto } of extrairDatas(texto)) {
    const contextoNorm = normalizarTexto(contexto);
    if (!CONTEXTO_VALIDADE.some((kw) => contextoNorm.includes(kw))) continue;
    const parsed = parseData(data);
    if (parsed) datasValidade.push(parsed);
  }
  return datasValidade;
}

/** Maior data de validade encontrada no texto, em 'AAAA-MM-DD', ou null
 *  quando o documento não traz nenhuma data em contexto de validade.
 *  PLANO-ONDA3 §4: a validade extraída alimenta `checklist.validade`
 *  quando o classificador marca "Tem (automático)". */
export function extrairValidadeDocumento(texto: string): string | null {
  const datas = extrairDatasValidade(texto);
  if (datas.length === 0) return null;
  const maior = new Date(Math.max(...datas.map((d) => d.getTime())));
  const ano = maior.getFullYear();
  const mes = String(maior.getMonth() + 1).padStart(2, '0');
  const dia = String(maior.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

/** Se o item não tem validade, passa. Senão procura data em contexto de
 *  validade ('valid', 'vencimento', 'vigência', 'válido até'): se achada
 *  e < hoje falha 'vencido'; se achada e >= hoje passa; se nenhuma data
 *  de validade achada falha 'validade_nao_encontrada'. */
export function checarValidade(doc: DocumentoLido, temValidade: boolean, hoje?: Date): Checagem {
  if (!temValidade) return { passou: true, motivo: null };
  const referencia = hoje ? new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()) : (() => {
    const agora = new Date();
    return new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  })();
  const datasValidade = extrairDatasValidade(doc.texto);
  if (datasValidade.length === 0) {
    return { passou: false, motivo: 'validade_nao_encontrada' };
  }
  if (datasValidade.some((d) => d.getTime() < referencia.getTime())) {
    return { passou: false, motivo: 'vencido' };
  }
  return { passou: true, motivo: null };
}

// ---------------------------------------------------------------------------
// Documento final e apto
// ---------------------------------------------------------------------------

export const MARCADORES_NAO_FINAL = [
  'protocolo',
  'requerimento',
  'solicitação',
  'solicitacao',
  'guia de pagamento',
  'boleto',
  'proposta',
  'orçamento',
  'orcamento',
  'cotação',
  'cotacao',
  'minuta',
  'rascunho',
  'reprovado',
  'reprovada',
  'indeferido',
  'indeferida',
  'não aprovado',
  'nao aprovado',
  'não conforme',
  'nao conforme',
] as const;

/** Falha se o texto contém marcador de documento não-final/não-apto.
 *  O motivo é o marcador encontrado (ex.: 'protocolo', 'proposta'). */
export function checarFinalEApto(doc: DocumentoLido): Checagem {
  const textoNorm = normalizarTexto(doc.texto);
  const tokens = tokensDoTexto(textoNorm);
  for (const marcador of MARCADORES_NAO_FINAL) {
    if (marcadorCasa(marcador, textoNorm, tokens)) {
      return { passou: false, motivo: normalizarTexto(marcador) };
    }
  }
  return { passou: true, motivo: null };
}

// ---------------------------------------------------------------------------
// Classificação por conteúdo
// ---------------------------------------------------------------------------

export interface ClassificacaoConteudo {
  chave: string;
  confianca: number;
  evidencias: string[];
}

interface PontuacaoItem {
  chave: string;
  ordem: number;
  fortes: string[];
  palavras: string[];
  confianca: number;
}

export function calcularConfianca(fortesDistintos: number, palavrasDistintas: number): number | null {
  if (fortesDistintos >= 2) return 0.95;
  if (fortesDistintos === 1 && palavrasDistintas >= 1) return 0.92;
  if (fortesDistintos === 1) return 0.90;
  if (fortesDistintos === 0 && palavrasDistintas >= 3) return 0.85;
  if (fortesDistintos === 0 && palavrasDistintas >= 1) return 0.70;
  return null;
}

/** Classifica pelo TEXTO (nunca pelo nome do arquivo), usando
 *  palavrasChave + marcadoresFortes do CAT_DOCS. Desempate: maior
 *  confiança, mais marcadores fortes, mais palavras-chave, menor ordem. */
export function classificarPorConteudo(texto: string): ClassificacaoConteudo | null {
  const textoNorm = normalizarTexto(texto);
  if (!textoNorm) return null;
  const tokens = tokensDoTexto(textoNorm);
  let melhor: PontuacaoItem | null = null;
  for (const item of CAT_DOCS) {
    const fortes = (item.marcadoresFortes ?? []).filter((m) => marcadorCasa(m, textoNorm, tokens));
    const fortesNorm = new Set(fortes.map((m) => normalizarTexto(m)));
    const palavras = item.palavrasChave.filter((kw) => {
      if (fortesNorm.has(normalizarTexto(kw))) return false;
      return marcadorCasa(kw, textoNorm, tokens);
    });
    const confianca = calcularConfianca(fortes.length, palavras.length);
    if (confianca === null) continue;
    const candidato: PontuacaoItem = {
      chave: item.key,
      ordem: item.ordem,
      fortes,
      palavras,
      confianca,
    };
    if (
      melhor === null ||
      candidato.confianca > melhor.confianca ||
      (candidato.confianca === melhor.confianca && candidato.fortes.length > melhor.fortes.length) ||
      (candidato.confianca === melhor.confianca &&
        candidato.fortes.length === melhor.fortes.length &&
        candidato.palavras.length > melhor.palavras.length) ||
      (candidato.confianca === melhor.confianca &&
        candidato.fortes.length === melhor.fortes.length &&
        candidato.palavras.length === melhor.palavras.length &&
        candidato.ordem < melhor.ordem)
    ) {
      melhor = candidato;
    }
  }
  if (melhor === null) return null;
  return {
    chave: melhor.chave,
    confianca: melhor.confianca,
    evidencias: [...melhor.fortes, ...melhor.palavras],
  };
}

// ---------------------------------------------------------------------------
// ASO (dado sensível — DECISOES-ONDA2 §29 Q8)
// ---------------------------------------------------------------------------

const MARCADORES_FORTES_ASO = ['atestado de saúde ocupacional', 'aso'];

export function contemMarcadorAso(texto: string): boolean {
  const textoNorm = normalizarTexto(texto);
  const tokens = tokensDoTexto(textoNorm);
  return MARCADORES_FORTES_ASO.some((m) => marcadorCasa(m, textoNorm, tokens));
}

// ---------------------------------------------------------------------------
// Trecho para a fila de revisão
// ---------------------------------------------------------------------------

/** Até ~300 caracteres ao redor do marcador forte mais relevante (ou os
 *  primeiros 300 caracteres). Vai para a fila interna da RT (não sai do
 *  sistema); pode conter o CNPJ do próprio cliente. */
export function extrairTrecho(texto: string, evidencias: string[]): string | null {
  if (!texto) return null;
  const textoNorm = normalizarTexto(texto);
  let indice = -1;
  for (const evidencia of evidencias) {
    const norm = normalizarTexto(evidencia);
    const pos = norm ? textoNorm.indexOf(norm) : -1;
    if (pos >= 0) {
      indice = pos;
      break;
    }
  }
  if (indice < 0) return texto.slice(0, 300);
  const inicio = Math.max(0, indice - 100);
  const fim = Math.min(texto.length, indice + 200);
  return texto.slice(inicio, fim);
}

// ---------------------------------------------------------------------------
// Decisão
// ---------------------------------------------------------------------------

export type DecisaoClassificacao = 'marcarTem' | 'aRevisar' | 'semItem';

export interface ResultadoClassificacao {
  decisao: DecisaoClassificacao;
  chaveSugerida: string | null;
  confianca: number | null;
  motivo: string;
  trecho: string | null;
  checagens: {
    cnpj: Checagem;
    legibilidade: Checagem;
    validade: Checagem;
    finalEApto: Checagem;
  };
}

const CHECAGEM_NAO_RODADA: Checagem = { passou: false, motivo: 'nao_avaliada' };

export function decidirClassificacao(input: {
  doc: DocumentoLido;
  cnpjCliente: string;
  hoje?: Date;
}): ResultadoClassificacao {
  const { doc, cnpjCliente, hoje } = input;

  // 1. Legibilidade antes de tudo: documento ilegível não é "sem item".
  const legibilidade = checarLegibilidade(doc);
  if (!legibilidade.passou) {
    return {
      decisao: 'aRevisar',
      chaveSugerida: null,
      confianca: null,
      motivo: legibilidade.motivo ?? 'ilegivel',
      trecho: null,
      checagens: {
        cnpj: CHECAGEM_NAO_RODADA,
        legibilidade,
        validade: CHECAGEM_NAO_RODADA,
        finalEApto: CHECAGEM_NAO_RODADA,
      },
    };
  }

  const classificacao = classificarPorConteudo(doc.texto);
  const trecho = classificacao ? extrairTrecho(doc.texto, classificacao.evidencias) : null;

  // 2. ASO: sempre para revisão, nunca automático, nunca para IA.
  // A chave sugerida mantém a classificação por conteúdo quando houver
  // (o motivo 'aso_dado_sensivel' é o que manda para a fila); sem
  // classificação por conteúdo, sugere o próprio item de ASO.
  if (classificacao?.chave === 'aso_manipuladores' || contemMarcadorAso(doc.texto)) {
    return {
      decisao: 'aRevisar',
      chaveSugerida: classificacao?.chave ?? 'aso_manipuladores',
      confianca: classificacao?.confianca ?? null,
      motivo: 'aso_dado_sensivel',
      trecho,
      checagens: {
        cnpj: CHECAGEM_NAO_RODADA,
        legibilidade,
        validade: CHECAGEM_NAO_RODADA,
        finalEApto: CHECAGEM_NAO_RODADA,
      },
    };
  }

  // 3. Sem item correspondente.
  if (classificacao === null) {
    return {
      decisao: 'semItem',
      chaveSugerida: null,
      confianca: null,
      motivo: 'sem_item_correspondente',
      trecho: null,
      checagens: {
        cnpj: CHECAGEM_NAO_RODADA,
        legibilidade,
        validade: CHECAGEM_NAO_RODADA,
        finalEApto: CHECAGEM_NAO_RODADA,
      },
    };
  }

  // 4. As 4 checagens, na ordem: legibilidade, cnpj, validade, finalEApto.
  const catDoc = CAT_DOCS.find((item) => item.key === classificacao.chave);
  const cnpj = checarCnpj(doc, cnpjCliente);
  const validade = checarValidade(doc, catDoc?.temValidade ?? false, hoje);
  const finalEApto = checarFinalEApto(doc);
  const checagens = { cnpj, legibilidade, validade, finalEApto };

  if (!cnpj.passou) {
    return {
      decisao: 'aRevisar',
      chaveSugerida: classificacao.chave,
      confianca: classificacao.confianca,
      motivo: cnpj.motivo ?? 'cnpj_divergente',
      trecho,
      checagens,
    };
  }
  if (!validade.passou) {
    return {
      decisao: 'aRevisar',
      chaveSugerida: classificacao.chave,
      confianca: classificacao.confianca,
      motivo: validade.motivo ?? 'vencido',
      trecho,
      checagens,
    };
  }
  if (!finalEApto.passou) {
    return {
      decisao: 'aRevisar',
      chaveSugerida: classificacao.chave,
      confianca: classificacao.confianca,
      motivo: finalEApto.motivo ?? 'documento_nao_final',
      trecho,
      checagens,
    };
  }
  if (classificacao.confianca < 0.9) {
    return {
      decisao: 'aRevisar',
      chaveSugerida: classificacao.chave,
      confianca: classificacao.confianca,
      motivo: 'confianca_baixa',
      trecho,
      checagens,
    };
  }

  return {
    decisao: 'marcarTem',
    chaveSugerida: classificacao.chave,
    confianca: classificacao.confianca,
    motivo: 'ok',
    trecho,
    checagens,
  };
}
