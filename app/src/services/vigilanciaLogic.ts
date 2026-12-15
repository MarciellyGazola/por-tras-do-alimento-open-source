// ============================================================================
// Onda §81 — Vigilância legislativa diária + aviso antecipado + rota por
// cliente. Lógica pura (sem banco/rede).
//
// Mandato da Marci (áudio 11/12/2026 11:17): verificação assídua, diária,
// de toda a legislação; norma nova geralmente traz data de vigência
// futura — avisar ANTES de alterar, para ela avisar os clientes; o
// sistema conhece cada cliente (estrutura, condições, compromisso) e
// direciona a rota do que tem que ser alterado em cada um.
//
// Regras que estas funções fazem cumprir:
//   1. DETECTAR × APLICAR (CONTRATO §3 regra 9): aqui nada muda status
//      de norma nem envia aviso — fila, contagem e rota são derivados;
//      quem decide/envia é a RT, depois de revisar.
//   2. QUARENTENA NORMATIVA: escopo vazio = "incerto, a confirmar",
//      nunca "afetado" afirmado; resumo de mudança só o que a RT
//      registrou (resumoMudanca) — sem resumo, o texto diz que falta
//      conferir na fonte, não inventa o que muda.
//   3. Fonte oficial é domínio oficial (allowlist abaixo); URL fora
//      dela não prova vigência nem entra como fonte do job diário.
// ============================================================================

import type { Estab, MonitorNorma, Verificacao } from '../types/domain';
import { formatarNomeNorma, statusFontePorNorma } from './legislacaoLogic';

// ---------------------------------------------------------------------------
// Fonte oficial
// ---------------------------------------------------------------------------

export interface FonteOficial {
  orgao: string;
  oficial: boolean;
}

/** Domínios oficiais aceitos (sufixo). Municipal = .gov.br/.leg.br. */
const DOMINIOS_OFICIAIS: Array<{ sufixo: string; orgao: string }> = [
  { sufixo: 'in.gov.br', orgao: 'Diário Oficial da União (Imprensa Nacional)' },
  { sufixo: 'planalto.gov.br', orgao: 'Presidência da República (Planalto)' },
  { sufixo: 'anvisa.gov.br', orgao: 'Anvisa' },
  { sufixo: 'agricultura.gov.br', orgao: 'MAPA' },
  { sufixo: 'saude.rs.gov.br', orgao: 'SES/RS' },
  { sufixo: 'gov.br', orgao: 'Governo federal/estadual/municipal (.gov.br)' },
  { sufixo: 'leg.br', orgao: 'Câmara/assembleia (.leg.br)' },
];

export function classificarFonteOficial(url: string | null | undefined): FonteOficial {
  if (!url || !url.trim()) return { orgao: 'Sem fonte cadastrada', oficial: false };
  let host: string;
  try {
    const u = new URL(url.trim());
    if (u.protocol !== 'https:') return { orgao: 'URL não-https — não é fonte oficial aceita', oficial: false };
    host = u.hostname.toLowerCase();
  } catch {
    return { orgao: 'URL inválida', oficial: false };
  }
  for (const d of DOMINIOS_OFICIAIS) {
    if (host === d.sufixo || host.endsWith(`.${d.sufixo}`)) {
      return { orgao: d.orgao, oficial: true };
    }
  }
  return { orgao: `Domínio não oficial (${host})`, oficial: false };
}

// ---------------------------------------------------------------------------
// Fila "a conferir" — saída diária da vigilância
// ---------------------------------------------------------------------------

export interface ItemFilaAConferir {
  norma: MonitorNorma;
  motivo: string;
  /** Link da fonte oficial (null quando não há fonte cadastrada). */
  fonte: string | null;
  /** Data da detecção (ISO) — null quando nunca verificada. */
  data: string | null;
}

/**
 * Fila derivada do monitor + log de verificações: mudança detectada,
 * falha de consulta, norma sem fonte, norma nunca verificada e fonte
 * não oficial. Ordenada: mudança > falha > sem fonte > nunca verificada.
 */
export function filaAConferir(
  normas: MonitorNorma[],
  verificacoes: Verificacao[],
  agora: Date
): ItemFilaAConferir[] {
  const itens: Array<ItemFilaAConferir & { peso: number }> = [];
  for (const norma of normas) {
    const statusFonte = statusFontePorNorma(norma, verificacoes, agora);
    const ultima = verificacoes
      .filter((v) => v.norma === norma.norma)
      .sort((a, b) => b.verificadoEm.localeCompare(a.verificadoEm))[0];
    const fonte = ultima?.link ?? norma.urlFonte ?? null;
    const data = ultima?.verificadoEm ?? null;
    if (statusFonte === 'mudanca_pendente') {
      itens.push({ norma, peso: 0, fonte, data, motivo: 'Mudança detectada na fonte oficial — conferir o que mudou e decidir o status.' });
    } else if (statusFonte === 'falha') {
      itens.push({ norma, peso: 1, fonte, data, motivo: 'Falha na consulta da fonte oficial — conferir manualmente.' });
    } else if (statusFonte === 'sem_fonte') {
      itens.push({ norma, peso: 2, fonte: null, data, motivo: 'Sem URL de fonte oficial cadastrada — o job diário não tem o que conferir.' });
    } else if (statusFonte === 'sem_verificacao') {
      itens.push({ norma, peso: 3, fonte, data: null, motivo: 'Nunca verificada — primeira conferência pendente.' });
    } else if (norma.urlFonte && !classificarFonteOficial(norma.urlFonte).oficial) {
      itens.push({ norma, peso: 2, fonte: norma.urlFonte, data, motivo: 'URL cadastrada não é de domínio oficial — trocar pela fonte oficial.' });
    }
  }
  return itens
    .sort((a, b) => a.peso - b.peso || a.norma.norma.localeCompare(b.norma.norma))
    .map(({ peso: _peso, ...item }) => item);
}

// ---------------------------------------------------------------------------
// Vigência futura — aviso antecipado escalonado
// ---------------------------------------------------------------------------

export type FaixaAlertaVigencia = '90' | '30' | '7' | 'vencida' | null;

export interface EstadoVigencia {
  tipo: 'futura' | 'ja-vigente' | 'sem-data';
  diasRestantes: number | null;
  faixa: FaixaAlertaVigencia;
  rotulo: string;
}

const MS_POR_DIA = 86_400_000;

function diaUTC(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Estado da vigência registrada pela RT (vigenciaInicio). Sem data
 * registrada = 'sem-data' (nunca inventa). Futura: contagem regressiva
 * com faixas de aviso 90/30/7 dias; data passada = 'ja-vigente' com
 * faixa 'vencida' nos primeiros 30 dias (janela de conferir se a
 * adequação foi feita), depois null.
 */
export function estadoVigencia(norma: MonitorNorma, hoje: Date): EstadoVigencia {
  const inicio = norma.vigenciaInicio?.trim();
  if (!inicio || !/^\d{4}-\d{2}-\d{2}$/.test(inicio)) {
    return { tipo: 'sem-data', diasRestantes: null, faixa: null, rotulo: 'Sem data de vigência registrada' };
  }
  const alvo = Date.parse(`${inicio}T00:00:00Z`);
  if (Number.isNaN(alvo)) {
    return { tipo: 'sem-data', diasRestantes: null, faixa: null, rotulo: 'Data de vigência inválida — corrigir' };
  }
  const dias = Math.round((alvo - diaUTC(hoje)) / MS_POR_DIA);
  const dataBR = inicio.split('-').reverse().join('/');
  if (dias > 0) {
    const faixa: FaixaAlertaVigencia = dias <= 7 ? '7' : dias <= 30 ? '30' : dias <= 90 ? '90' : null;
    return {
      tipo: 'futura',
      diasRestantes: dias,
      faixa,
      rotulo: `Vigência futura em ${dataBR} — faltam ${dias} dia${dias === 1 ? '' : 's'}`,
    };
  }
  return {
    tipo: 'ja-vigente',
    diasRestantes: dias,
    faixa: dias >= -30 ? 'vencida' : null,
    rotulo: dias === 0 ? `Entra em vigor hoje (${dataBR})` : `Em vigor desde ${dataBR}`,
  };
}

/** Normas com vigência futura (ou recém-vigente) ordenadas pela data. */
export function normasVigenciaFutura(
  normas: MonitorNorma[],
  hoje: Date
): Array<{ norma: MonitorNorma; estado: EstadoVigencia }> {
  return normas
    .map((norma) => ({ norma, estado: estadoVigencia(norma, hoje) }))
    .filter((x) => x.estado.tipo === 'futura' || x.estado.faixa === 'vencida')
    .sort((a, b) => (a.estado.diasRestantes ?? 0) - (b.estado.diasRestantes ?? 0));
}

// ---------------------------------------------------------------------------
// Rota de adequação por cliente
// ---------------------------------------------------------------------------

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();
}

function listaEscopo(texto: string | null | undefined): string[] {
  if (!texto) return [];
  return texto.split(/[,;]/).map(normalizar).filter(Boolean);
}

function casaEscopo(termos: string[], valor: string | null | undefined): boolean {
  if (!valor) return false;
  const v = normalizar(valor);
  return termos.some((t) => v.includes(t) || t.includes(v));
}

export interface RotaAdequacao {
  afetado: boolean;
  /** true quando o escopo não foi registrado — não dá para afirmar. */
  incerto: boolean;
  motivos: string[];
  passos: string[];
  documentosAfetados: string[];
  /** Rascunho de aviso ao cliente — revisar antes de enviar. */
  avisoRascunho: string;
}

/**
 * Rota por cliente: cruza escopo registrado da norma (segmentos e
 * jurisdições, texto da RT) com o dossiê do cliente (segmento, cidade,
 * tipo de inspeção). Escopo vazio → incerto (a confirmar), nunca
 * afetado afirmado. Documentos afetados = títulos que citam a norma
 * (número/ano) ou mencionam o resumo — sinalização, não certeza.
 */
export function rotaAdequacaoCliente(
  norma: MonitorNorma,
  estab: Estab,
  documentos: Array<{ titulo: string; corpo?: string | null }> = [],
  hoje: Date = new Date()
): RotaAdequacao {
  const segmentos = listaEscopo(norma.escopoSegmentos);
  const jurisdicoes = listaEscopo(norma.escopoJurisdicoes);
  const motivos: string[] = [];
  let incerto = false;

  if (segmentos.length === 0 && jurisdicoes.length === 0) {
    incerto = true;
    motivos.push('Escopo da norma ainda não registrado (segmentos/jurisdições) — confirmar se alcança este cliente.');
  }
  const segmentoCasa = segmentos.length > 0 && casaEscopo(segmentos, estab.segmento);
  if (segmentoCasa) motivos.push(`Segmento do cliente (${estab.segmento}) está no escopo registrado da norma.`);
  const jurisdicaoCasa =
    jurisdicoes.length > 0 &&
    (casaEscopo(jurisdicoes, estab.cidade) || casaEscopo(jurisdicoes, estab.inspecaoTipo));
  if (jurisdicaoCasa) {
    motivos.push(
      `Jurisdição/inspeção do cliente (${[estab.cidade, estab.inspecaoTipo].filter(Boolean).join(' · ')}) está no escopo registrado.`
    );
  }
  if (!incerto && !segmentoCasa && !jurisdicaoCasa) {
    motivos.push('Segmento e jurisdição do cliente fora do escopo registrado da norma.');
  }
  const afetado = segmentoCasa || jurisdicaoCasa;

  // Documentos que citam a norma (número/ano do slug) — estende §74.
  const m = norma.norma.match(/(\d{1,6})-(\d{4})$/);
  const documentosAfetados: string[] = [];
  if (m) {
    const numero = m[1].replace(/^0+(?=\d)/, '');
    const numeroFmt = numero.replace(/\B(?=(\d{3})+(?!\d))/g, '\\.?');
    const re = new RegExp(`(?<!\\d)${numeroFmt}\\s*/\\s*${m[2]}(?!\\d)`);
    for (const doc of documentos) {
      if (re.test(doc.titulo) || (doc.corpo && re.test(doc.corpo))) {
        documentosAfetados.push(doc.titulo);
      }
    }
  }

  const estado = estadoVigencia(norma, hoje);
  const nomeNorma = formatarNomeNorma(norma.norma);
  const resumo = norma.resumoMudanca?.trim();
  const passos: string[] = [];
  if (afetado || incerto) {
    passos.push(
      resumo
        ? `Conferir na fonte oficial o resumo registrado: ${resumo}`
        : 'Conferir na fonte oficial o que muda (resumo ainda não registrado pela RT).'
    );
    if (estado.tipo === 'futura') {
      passos.push(`Planejar a adequação antes de ${estado.rotulo.replace('Vigência futura em ', '').split(' —')[0]} (${estado.diasRestantes} dias).`);
    }
    if (documentosAfetados.length > 0) {
      passos.push(`Revisar documentos que citam a norma: ${documentosAfetados.join('; ')}.`);
    }
    passos.push('Verificar estrutura/condições do cliente no dossiê e registrar o compromisso de adequação.');
    passos.push('Avisar o cliente com o rascunho abaixo, após revisão da RT.');
  }

  const avisoRascunho = [
    `RASCUNHO — revisar antes de enviar`,
    ``,
    `Olá! Sobre a ${nomeNorma}: ${estado.rotulo.toLowerCase()}.`,
    resumo
      ? `O que muda (resumo da RT, conferir na fonte oficial): ${resumo}`
      : `Ainda vou confirmar os detalhes na fonte oficial e te passo o que precisa ser ajustado.`,
    documentosAfetados.length > 0
      ? `Documentos que vamos revisar: ${documentosAfetados.join('; ')}.`
      : `Vamos verificar juntos o que precisa ser ajustado na sua estrutura e nos documentos.`,
    norma.urlFonte ? `Fonte oficial: ${norma.urlFonte}` : `Fonte oficial a confirmar.`,
  ].join('\n');

  return { afetado, incerto, motivos, passos, documentosAfetados, avisoRascunho };
}
