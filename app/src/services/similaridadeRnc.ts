// Onda §59 — Motor de similaridade RNC (funções puras, mesmo padrão
// de indicadoresQualidade.ts: recebem os arrays já carregados, não
// acessam banco).
//
// Pesos (soma 100): tipoDesvio igual 30 · texto do problema 25 (sobre-
// posição de tokens normalizados com expansão por sinônimos —
// conceitosRnc.ts) · mesmo PAC 15 · mesmo produto 10 (token/substring
// normalizado) · mesmo setor 10 · mesma norma 10.
// Corte: scoreFinal >= 40 E pelo menos um sinal duro (tipoDesvio, PAC
// ou norma). Ordem: scoreFinal desc; desempate: mais verificações
// eficazes, depois atualizadoEm desc.
// Ajuste de eficácia (aditivo, com teto): +10 se a verificação mais
// recente é eficaz e nunca houve reincidiu; 0 sem verificação (ou
// última ineficaz sem reincidência); −15 se houve ao menos um
// reincidiu (penalidade única). scoreFinal = clamp(base + ajuste, 0, 100).
//
// Prazos de verificação por criticidade (decisão §59): crítica 7 dias,
// alta 15, média 30, baixa 30 — contados da data-base (registro da
// solução no Caso; prazo da ação corretiva na RNC).

import type {
  Caso,
  Criticidade,
  TipoDesvio,
  VerificacaoEficacia,
  VisitaNc,
} from '../types/domain';
import { TIPO_DESVIO_LABEL } from '../types/domain';
import { normalizeSearch } from '../utils/search';
import { toISODateLocal } from '../utils/date';
import { expandirConsulta } from './conceitosRnc';
import { formatarNomeNorma } from './legislacaoLogic';

export type StatusEficacia =
  | 'sem_prazo'
  | 'pendente'
  | 'pendente_atrasada'
  | 'eficaz'
  | 'ineficaz'
  | 'reincidiu';

export const STATUS_EFICACIA_LABEL: Record<StatusEficacia, string> = {
  sem_prazo: 'Sem prazo de verificação',
  pendente: 'Aguardando verificação',
  pendente_atrasada: 'Verificação vencida',
  eficaz: 'Eficaz',
  ineficaz: 'Ineficaz',
  reincidiu: 'Reincidiu',
};

/** Estado da verificação de uma RNC sem caso vinculado. */
export type StatusEficaciaRnc = StatusEficacia | 'sem_caso';

export interface ConsultaSimilaridade {
  problema: string;
  setor?: string | null;
  tipoDesvio?: TipoDesvio | null;
  pacNumero?: string | null;
  produto?: string | null;
  normaSlug?: string | null;
}

export type CampoMotivo =
  | 'tipoDesvio'
  | 'texto'
  | 'pac'
  | 'produto'
  | 'setor'
  | 'norma'
  | 'eficacia';

export interface MotivoSimilaridade {
  campo: CampoMotivo;
  pontos: number;
  detalhe: string;
}

export interface CasoSimilar {
  caso: Caso;
  scoreBase: number;
  ajusteEficacia: number;
  scoreFinal: number;
  motivos: MotivoSimilaridade[];
  /** Ao menos uma verificação 'eficaz' registrada para o caso. */
  temEvidenciaEficacia: boolean;
}

export interface ResumoEficaciaPorCaso {
  total: number;
  eficazes: number;
  reincidencias: number;
  ultimaVerificacao: VerificacaoEficacia | null;
  status: StatusEficacia;
}

// Stopwords mínimas para a tokenização do texto do problema — só
// conectivos e verbos vazios; dígitos são mantidos como tokens
// (ex.: "8 °C" vira token "8").
const STOPWORDS = new Set([
  'de', 'da', 'do', 'das', 'dos', 'em', 'no', 'na', 'nos', 'nas',
  'por', 'para', 'com', 'sem', 'e', 'o', 'a', 'os', 'as', 'um', 'uma',
  'uns', 'umas', 'que', 'se', 'ao', 'aos', 'pelo', 'pela', 'pelos',
  'pelas', 'foi', 'foram', 'ser', 'esta', 'estao', 'ha', 'nao', 'mais',
  'muito', 'como', 'quando', 'onde', 'qual', 'quais', 'sobre', 'entre',
  'apos', 'antes', 'durante', 'ate', 'seu', 'sua', 'seus', 'suas',
  'este', 'esta', 'estes', 'estas', 'isso', 'isto', 'ele', 'ela',
  'eles', 'elas', 'meu', 'minha', 'tem', 'houve', 'deve', 'devem',
  'pode', 'podem', 'vai', 'vao', 'cada', 'todo', 'toda', 'todos',
  'todas', 'outro', 'outra', 'outros', 'outras', 'mesmo', 'mesma',
  'apenas', 'tambem', 'ja', 'ainda', 'so', 'somente',
]);

/** Tokens normalizados de um texto (sem acento, minúsculos, sem stopwords). */
export function tokenizarTexto(texto: string): string[] {
  return normalizeSearch(texto)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 0 && !STOPWORDS.has(t));
}

/**
 * Tokens de um texto expandidos pelos conceitos (§4): os termos
 * expandidos da consulta inteira são tokenizados e somados aos tokens
 * base — assim "frio" casa com "temperatura" e "cadeia do frio".
 */
export function tokensExpandidos(texto: string): Set<string> {
  const tokens = new Set(tokenizarTexto(texto));
  for (const termo of expandirConsulta(texto)) {
    for (const t of tokenizarTexto(termo)) tokens.add(t);
  }
  return tokens;
}

function normalizarPacNumero(pacNumero: string | null | undefined): string {
  return normalizeSearch(pacNumero).replace(/\s+/g, '');
}

function ordenarVerificacoes(
  verificacoes: VerificacaoEficacia[]
): VerificacaoEficacia[] {
  return [...verificacoes].sort((a, b) => {
    const porData = b.verificadoEm.localeCompare(a.verificadoEm);
    if (porData !== 0) return porData;
    return b.criadoEm.localeCompare(a.criadoEm);
  });
}

export function verificacoesDoCaso(
  casoId: string,
  verificacoes: VerificacaoEficacia[]
): VerificacaoEficacia[] {
  return ordenarVerificacoes(verificacoes.filter((v) => v.casoId === casoId));
}

export function ultimaVerificacao(
  verificacoes: VerificacaoEficacia[]
): VerificacaoEficacia | null {
  const ordenadas = ordenarVerificacoes(verificacoes);
  return ordenadas[0] ?? null;
}

/** Dias por criticidade para o prazo de verificação (§59). */
export const PRAZO_VERIFICACAO_DIAS: Record<Criticidade, number> = {
  critica: 7,
  alta: 15,
  media: 30,
  baixa: 30,
};

/**
 * Prazo de verificação (YYYY-MM-DD) = dataBase + dias da criticidade.
 * dataBase inválida usa hoje (nunca quebra a tela por dado antigo).
 */
export function calcularPrazoVerificacao(
  criticidade: Criticidade,
  dataBase: string
): string {
  const dias = PRAZO_VERIFICACAO_DIAS[criticidade] ?? 30;
  const parsed = Date.parse(`${dataBase}T00:00:00.000Z`);
  if (Number.isNaN(parsed)) {
    // dataBase inválida usa hoje (nunca quebra a tela por dado antigo).
    const hoje = new Date();
    const local = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + dias);
    return toISODateLocal(local);
  }
  // Soma em UTC e formata em UTC: a base é meia-noite UTC, então
  // formatar em fuso local deslocaria o prazo um dia para trás em
  // fusos negativos (todo o Brasil). Ver teste de regressão abaixo.
  const d = new Date(parsed);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/**
 * Estado derivado da eficácia de um caso. A verificação mais recente
 * decide (eficaz/ineficaz/reincidiu); sem verificação, o prazo decide
 * entre sem_prazo / pendente / pendente_atrasada. Nada é marcado
 * ineficaz automaticamente.
 */
export function statusEficacia(
  caso: Pick<Caso, 'prazoVerificacao'>,
  verificacoes: VerificacaoEficacia[],
  hoje: string | Date
): StatusEficacia {
  const ultima = ultimaVerificacao(verificacoes);
  if (ultima) return ultima.resultado;
  const prazo = caso.prazoVerificacao ?? null;
  if (!prazo) return 'sem_prazo';
  const hojeIso = hoje instanceof Date ? toISODateLocal(hoje) : hoje;
  return hojeIso > prazo ? 'pendente_atrasada' : 'pendente';
}

export function resumoEficaciaPorCaso(
  caso: Caso,
  verificacoes: VerificacaoEficacia[],
  hoje?: string | Date
): ResumoEficaciaPorCaso {
  const doCaso = verificacoesDoCaso(caso.id, verificacoes);
  const eficazes = doCaso.filter((v) => v.resultado === 'eficaz').length;
  const reincidencias = doCaso.filter((v) => v.resultado === 'reincidiu').length;
  return {
    total: doCaso.length,
    eficazes,
    reincidencias,
    ultimaVerificacao: doCaso[0] ?? null,
    status: statusEficacia(caso, doCaso, hoje ?? new Date()),
  };
}

/**
 * Prazo de verificação de uma RNC: override registrado (reagendar +7d)
 * ou derivado — criticidade da NC contada do prazo da ação corretiva;
 * sem prazo de ação, conta da data da visita. Null sem nenhuma base.
 */
export function prazoVerificacaoNc(
  nc: VisitaNc,
  visitaData: string | null
): string | null {
  if (nc.prazoVerificacao) return nc.prazoVerificacao;
  const base = nc.prazo ?? visitaData;
  if (!base) return null;
  return calcularPrazoVerificacao(nc.criticidade ?? 'media', base);
}

/** Estado derivado da verificação de uma RNC. Sem caso vinculado não
 *  há verificação a cobrar ('sem_caso'). */
export function statusEficaciaNc(
  nc: VisitaNc,
  visitaData: string | null,
  verificacoes: VerificacaoEficacia[],
  hoje: string | Date
): StatusEficaciaRnc {
  if (!nc.casoId) return 'sem_caso';
  const doCaso = verificacoesDoCaso(nc.casoId, verificacoes);
  return statusEficacia(
    { prazoVerificacao: prazoVerificacaoNc(nc, visitaData) },
    doCaso,
    hoje
  );
}

/** Dias até um prazo (negativo = vencido há N dias). */
export function diasAtePrazo(prazo: string, hoje: string | Date): number {
  const hojeIso = hoje instanceof Date ? toISODateLocal(hoje) : hoje;
  const a = Date.parse(`${hojeIso}T00:00:00.000Z`);
  const b = Date.parse(`${prazo}T00:00:00.000Z`);
  return Math.round((b - a) / 86_400_000);
}

const PESO_TIPO_DESVIO = 30;
const PESO_TEXTO = 25;
const PESO_PAC = 15;
const PESO_PRODUTO = 10;
const PESO_SETOR = 10;
const PESO_NORMA = 10;

export interface BuscarCasosSimilaresOpts {
  corte?: number;
  limite?: number;
}

/**
 * Casos semelhantes a uma consulta (RNC), ordenados por scoreFinal.
 * Só entram casos com scoreFinal >= corte E ao menos um sinal duro
 * (tipoDesvio, PAC ou norma). O próprio caso da consulta não é
 * excluído aqui — quem chama filtra `casoId` quando houver.
 */
export function buscarCasosSimilares(
  consulta: ConsultaSimilaridade,
  casos: Caso[],
  verificacoes: VerificacaoEficacia[],
  opts?: BuscarCasosSimilaresOpts
): CasoSimilar[] {
  const corte = opts?.corte ?? 40;
  const limite = opts?.limite ?? 10;
  const tokensConsulta = tokenizarTexto(consulta.problema);
  const tokensConsultaExpandidos = tokensExpandidos(consulta.problema);
  const pacConsulta = normalizarPacNumero(consulta.pacNumero);
  const setorConsulta = normalizeSearch(consulta.setor);
  const produtoConsultaTokens = tokenizarTexto(consulta.produto ?? '');

  const resultados: CasoSimilar[] = [];

  for (const caso of casos) {
    const motivos: MotivoSimilaridade[] = [];
    let scoreBase = 0;
    let sinalDuro = false;

    // Tipo de desvio igual (30) — sinal duro.
    if (consulta.tipoDesvio && caso.tipoDesvio === consulta.tipoDesvio) {
      scoreBase += PESO_TIPO_DESVIO;
      sinalDuro = true;
      motivos.push({
        campo: 'tipoDesvio',
        pontos: PESO_TIPO_DESVIO,
        detalhe: `Mesmo tipo de desvio: ${TIPO_DESVIO_LABEL[consulta.tipoDesvio]} (+${PESO_TIPO_DESVIO})`,
      });
    }

    // Texto do problema (25) — sobreposição de tokens com expansão
    // por sinônimos; o denominador é o nº de tokens base da consulta
    // (a expansão só soma acertos, nunca dilui).
    const tokensCaso = tokensExpandidos(
      `${caso.problema} ${caso.solucao ?? ''}`
    );
    const emComum = [...tokensConsultaExpandidos].filter((t) =>
      tokensCaso.has(t)
    );
    if (tokensConsulta.length > 0 && emComum.length > 0) {
      const pontos = Math.min(
        PESO_TEXTO,
        Math.round((PESO_TEXTO * emComum.length) / tokensConsulta.length)
      );
      if (pontos > 0) {
        scoreBase += pontos;
        motivos.push({
          campo: 'texto',
          pontos,
          detalhe: `Palavras em comum no problema: ${emComum.slice(0, 4).join(', ')} (+${pontos})`,
        });
      }
    }

    // Mesmo PAC (15) — sinal duro.
    const pacCaso = normalizarPacNumero(caso.pacNumero);
    if (pacConsulta && pacCaso && pacConsulta === pacCaso) {
      scoreBase += PESO_PAC;
      sinalDuro = true;
      motivos.push({
        campo: 'pac',
        pontos: PESO_PAC,
        detalhe: `Mesmo PAC: ${caso.pacNumero} (+${PESO_PAC})`,
      });
    }

    // Mesmo produto (10) — token em comum ou substring normalizada.
    if (produtoConsultaTokens.length > 0 && caso.produto) {
      const produtoCasoNorm = normalizeSearch(caso.produto);
      const tokensProdutoCaso = tokenizarTexto(caso.produto);
      const produtoIgual =
        produtoConsultaTokens.some((t) => tokensProdutoCaso.includes(t)) ||
        produtoCasoNorm.includes(normalizeSearch(consulta.produto ?? '')) ||
        normalizeSearch(consulta.produto ?? '').includes(produtoCasoNorm);
      if (produtoIgual) {
        scoreBase += PESO_PRODUTO;
        motivos.push({
          campo: 'produto',
          pontos: PESO_PRODUTO,
          detalhe: `Mesmo produto: ${caso.produto} (+${PESO_PRODUTO})`,
        });
      }
    }

    // Mesmo setor (10) — igualdade após normalizeSearch.
    if (setorConsulta && caso.setor && normalizeSearch(caso.setor) === setorConsulta) {
      scoreBase += PESO_SETOR;
      motivos.push({
        campo: 'setor',
        pontos: PESO_SETOR,
        detalhe: `Mesmo setor: ${caso.setor} (+${PESO_SETOR})`,
      });
    }

    // Mesma norma (10) — sinal duro.
    if (
      consulta.normaSlug &&
      caso.normaSlug &&
      consulta.normaSlug === caso.normaSlug
    ) {
      scoreBase += PESO_NORMA;
      sinalDuro = true;
      motivos.push({
        campo: 'norma',
        pontos: PESO_NORMA,
        detalhe: `Mesma norma: ${formatarNomeNorma(caso.normaSlug)} (+${PESO_NORMA})`,
      });
    }

    // Ajuste de eficácia (aditivo, com teto 0–100 no final).
    const doCaso = verificacoesDoCaso(caso.id, verificacoes);
    const eficazes = doCaso.filter((v) => v.resultado === 'eficaz').length;
    const reincidencias = doCaso.filter((v) => v.resultado === 'reincidiu')
      .length;
    const ultima = doCaso[0] ?? null;
    let ajusteEficacia = 0;
    if (reincidencias > 0) {
      ajusteEficacia = -15;
      motivos.push({
        campo: 'eficacia',
        pontos: -15,
        detalhe: `Reincidiu ${reincidencias}× (−15)`,
      });
    } else if (ultima && ultima.resultado === 'eficaz') {
      ajusteEficacia = 10;
      motivos.push({
        campo: 'eficacia',
        pontos: 10,
        detalhe: 'Eficácia verificada: funcionou (+10)',
      });
    }

    const scoreFinal = Math.min(100, Math.max(0, scoreBase + ajusteEficacia));
    if (!sinalDuro || scoreFinal < corte) continue;

    resultados.push({
      caso,
      scoreBase,
      ajusteEficacia,
      scoreFinal,
      motivos,
      temEvidenciaEficacia: eficazes > 0,
    });
  }

  resultados.sort((a, b) => {
    if (b.scoreFinal !== a.scoreFinal) return b.scoreFinal - a.scoreFinal;
    const eficazesA = verificacoesDoCaso(a.caso.id, verificacoes).filter(
      (v) => v.resultado === 'eficaz'
    ).length;
    const eficazesB = verificacoesDoCaso(b.caso.id, verificacoes).filter(
      (v) => v.resultado === 'eficaz'
    ).length;
    if (eficazesB !== eficazesA) return eficazesB - eficazesA;
    return b.caso.atualizadoEm.localeCompare(a.caso.atualizadoEm);
  });

  return resultados.slice(0, limite);
}
