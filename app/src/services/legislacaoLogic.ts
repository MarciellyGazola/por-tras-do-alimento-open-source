// ============================================================================
// Legislação — lógica pura (sem acesso a banco). CONTRATO (v1.5) §3
// regras 7 e 9; §8 (lista de normas); §9 (Onda 2C); DECISOES-ONDA2.md
// §§16–19 (Rodada 2, verificação diária).
//
// Regras que estas funções fazem cumprir:
//   1. Nenhuma norma vira 'vigente' sem fonte oficial: só é possível
//      marcar uma norma como vigente quando `urlFonte` está preenchida.
//      A URL é a prova da conferência (o texto oficial foi aberto e
//      conferido); sem ela, a norma fica 'a conferir'.
//   2. Toda mudança detectada e toda falha de consulta exigem o link
//      da fonte oficial (`verificacoes.link`): sem link, não entra
//      (CONTRATO §3 regra 9). 'Sem mudança' não exige link — é o
//      registro de que a fonte oficial foi conferida e não mudou.
//   3. A verificação é um ato registrado depois: ter a URL oficial
//      cadastrada NÃO é o mesmo que ter a norma verificada — o status
//      só muda quando a conferência é feita e registrada.
// ============================================================================

import type {
  MonitorNorma,
  MonitorStatus,
  StatusFonte,
  Verificacao,
  VerificacaoResultado,
} from '../types/domain';

/** Só é possível marcar uma norma como vigente quando há fonte oficial
 *  cadastrada (urlFonte preenchida). Sem URL, a norma fica 'a conferir'. */
export function podeMarcarVigente(norma: { urlFonte: string | null }): boolean {
  return typeof norma.urlFonte === 'string' && norma.urlFonte.trim().length > 0;
}

/** 'mudanca' e 'falha' exigem o link da fonte oficial; 'sem_mudanca'
 *  não exige link. */
export function exigeLinkParaResultado(resultado: VerificacaoResultado): boolean {
  return resultado === 'mudanca' || resultado === 'falha';
}

/**
 * Onda de aprimoramento geral (F13): o link informado ao registrar uma
 * verificação vira a fonte oficial da norma quando ela ainda não tem URL
 * cadastrada — é ele que faz o botão "Abrir fonte oficial" aparecer no
 * card. Norma que já tem URL nunca é sobrescrita por aqui.
 */
export function deveSalvarUrlFonteNaNorma(
  urlFonteAtual: string | null | undefined,
  linkInformado: string | null | undefined,
): boolean {
  return !urlFonteAtual && Boolean(linkInformado?.trim());
}

export function rotuloResultado(resultado: VerificacaoResultado): string {
  switch (resultado) {
    case 'sem_mudanca':
      return 'Sem mudança';
    case 'mudanca':
      return 'Mudança detectada';
    case 'falha':
      return 'Falha na consulta';
  }
}

export function rotuloStatusMonitor(status: MonitorStatus): string {
  return status;
}

// ============================================================================
// NOME DE EXIBIÇÃO DA NORMA — o identificador guardado (`norma`) é um slug
// interno ("portaria-sda-mapa-1712-2026"); a tela mostra o nome legível
// ("Portaria SDA MAPA 1.712/2026"). Só apresentação: o slug continua sendo
// a chave (busca, histórico, banco) e nenhum conteúdo normativo muda.
// Auditoria de UX — jargão residual (#16): o slug aparecia como título do
// cartão da norma e nas listas da faixa de status.
// ============================================================================

/** Siglas que ficam em caixa alta no nome de exibição. */
const SIGLAS_NORMA = new Set([
  'rdc',
  'in',
  'sda',
  'mapa',
  'mpa',
  'sap',
  'anvisa',
  'riispoa',
  'sim',
  'susaf',
  'sisbi',
  'cns',
  'cvs',
]);

function formatarNumeroNorma(numero: string): string {
  const n = Number(numero);
  if (!Number.isFinite(n)) return numero;
  return n.toLocaleString('pt-BR');
}

/** Nomes legíveis exatos para slugs municipais da migração 019 (preserva
 *  acentos, preposição em minúscula, zeros à esquerda como "028" e UF). */
const NOMES_LEGIVEIS_NORMA: Readonly<Record<string, string>> = {
  'lei-municipal-rio-dos-indios-1132-2017':
    'Lei Municipal nº 1.132/2017 (Rio dos Índios/RS)',
  'decreto-municipal-rio-dos-indios-028-2024':
    'Decreto Municipal nº 028/2024 (Rio dos Índios/RS)',
  'lei-municipal-frederico-westphalen-4170-2015':
    'Lei Municipal nº 4.170/2015 (Frederico Westphalen/RS)',
  'decreto-municipal-frederico-westphalen-020-2023':
    'Decreto Municipal nº 020/2023 (Frederico Westphalen/RS)',
  'decreto-municipal-frederico-westphalen-124-2024':
    'Decreto Municipal nº 124/2024 (Frederico Westphalen/RS)',
  'lei-municipal-rio-dos-indios-1020-2014':
    'Lei Municipal nº 1.020/2014 (Rio dos Índios/RS)',
  'lei-municipal-rio-dos-indios-823-2009':
    'Lei Municipal nº 823/2009 (Rio dos Índios/RS)',
  'lei-municipal-frederico-westphalen-1996-1995':
    'Lei Municipal nº 1.996/1995 (Frederico Westphalen/RS)',
  'decreto-municipal-frederico-westphalen-062-2015':
    'Decreto Municipal nº 062/2015 (Frederico Westphalen/RS)',
  // Onda §65 — varejo/alimentos de Frederico Westphalen (CESPRO).
  'lei-complementar-municipal-frederico-westphalen-018-2025':
    'Lei Complementar Municipal nº 018/2025 — Código de Posturas (Frederico Westphalen/RS)',
  'lei-complementar-municipal-frederico-westphalen-019-2025':
    'Lei Complementar Municipal nº 019/2025 (Frederico Westphalen/RS)',
  'lei-complementar-municipal-frederico-westphalen-024-2026':
    'Lei Complementar Municipal nº 024/2026 (Frederico Westphalen/RS)',
  'lei-municipal-frederico-westphalen-4468-2017':
    'Lei Municipal nº 4.468/2017 (Frederico Westphalen/RS)',
  // Onda 5 — pescado da carteira (MPA/MAPA, não é RTIQ).
  'portaria-interministerial-mpa-mapa-54-2026':
    'Portaria Interministerial MPA/MAPA nº 54/2026 — Nota Fiscal do pescado',
  'portaria-mpa-532-2025':
    'Portaria MPA nº 532/2025 — nomes científicos/comuns de peixes',
  'portaria-sap-mapa-310-2020':
    'Portaria SAP-MAPA nº 310/2020 — embarcações pesqueiras de produção primária',
};

/**
 * Converte o slug interno da norma num nome legível: o último token, quando
 * é um ano (4 dígitos), vira "/AAAA"; o token numérico anterior vira o
 * número da norma com separador de milhar; siglas conhecidas ficam em caixa
 * alta e os demais tokens com inicial maiúscula. Slugs fora do padrão
 * voltam com os hifens trocados por espaço e a inicial maiúscula.
 */
export function formatarNomeNorma(slug: string): string {
  const nomeMapeado = NOMES_LEGIVEIS_NORMA[slug];
  if (nomeMapeado) return nomeMapeado;
  const tokens = slug.split('-').filter((t) => t.length > 0);
  if (tokens.length === 0) return slug;
  const partes: string[] = [];
  const ultimo = tokens[tokens.length - 1];
  // Ano é 19xx ou 20xx — um número de 4 dígitos fora dessa faixa (ex.:
  // "lei-municipal-1132") é número da norma, não ano.
  const temAno = /^(19|20)\d{2}$/.test(ultimo);
  const corpo = temAno ? tokens.slice(0, -1) : tokens;
  for (const token of corpo) {
    if (/^\d+$/.test(token)) {
      partes.push(formatarNumeroNorma(token));
      continue;
    }
    const minusculo = token.toLowerCase();
    if (SIGLAS_NORMA.has(minusculo)) {
      partes.push(minusculo.toUpperCase());
      continue;
    }
    partes.push(minusculo.charAt(0).toUpperCase() + minusculo.slice(1));
  }
  const nome = partes.join(' ');
  return temAno ? `${nome}/${ultimo}` : nome;
}

// ============================================================================
// VERIFICAÇÃO DIÁRIA — lógica de detecção + estado da fonte (job diário).
// CONTRATO (v1.5) §3 regra 9 e portão (c); DECISOES-ONDA2.md §29 (Q9 —
// ABERTA) e PLANO-ONDA3.md §5. O job NÃO está implantado: a decisão Q9
// (onde roda, com qual autenticação) ainda é da Marci. O que existe aqui
// é a lógica pura que o job usará quando ativado, mais o estado no
// banco (`monitor.ultima_tentativa` / `monitor.status_fonte`,
// migração 012).
//
// DETECTAR × APLICAR (regra 9): o job detecta e registra; NUNCA aplica
// mudança de status de norma — mudar o status (vigente/revogada/
// alterada) exige aprovação da RT. Por isso `montarVerificacaoJob`
// nunca inclui `status` no payload e `validarPayloadJob` rejeita
// qualquer payload que tente alterar `monitor.status`.
//
// FONTE DE VERDADE DO ALERTA DE ATRASO: o LOG `verificacoes` (a
// verificação mais recente, `max(verificado_em)`), NÃO a coluna
// armazenada `monitor.status_fonte`. A coluna é um instantâneo do
// último estado registrado pelo job, para exibição; uma flag
// desatualizada (job morto, migração 012 ainda não aplicada, linha
// antiga) NÃO pode esconder um job parado — o alerta é calculado do
// log, sempre (ver `alertaJobAtrasado`).
// ============================================================================

/** Limite de atraso do job diário (Q9): 36h sem verificação = atraso. */
export const LIMITE_VERIFICACAO_HORAS = 36;

const MS_POR_HORA = 3_600_000;

/** Resultado da classificação de uma fonte — igual ao de `verificacoes`,
 *  mais 'sem_fonte' (não há urlFonte para conferir). */
export type ClassificacaoFonte = VerificacaoResultado | 'sem_fonte';

/**
 * Classifica o resultado da conferência de UMA fonte oficial.
 * Ordem das regras (a primeira que bate vence):
 *   1. sem urlFonte → 'sem_fonte' (não há o que conferir);
 *   2. erro na consulta, ou nenhum hash obtido → 'falha';
 *   3. primeira verificação (hashAnterior null) → 'sem_mudanca'
 *      (linha de base — nunca 'mudanca': não há anterior para comparar);
 *   4. hashNovo diferente de hashAnterior → 'mudanca';
 *   5. hashes iguais → 'sem_mudanca'.
 */
export function classificarFonte(input: {
  urlFonte?: string | null;
  hashAnterior: string | null;
  hashNovo: string | null;
  erro?: boolean;
}): ClassificacaoFonte {
  if (typeof input.urlFonte !== 'string' || input.urlFonte.trim().length === 0) {
    return 'sem_fonte';
  }
  if (input.erro === true || input.hashNovo === null) {
    return 'falha';
  }
  if (input.hashAnterior === null) {
    return 'sem_mudanca';
  }
  return input.hashNovo !== input.hashAnterior ? 'mudanca' : 'sem_mudanca';
}

/** Última verificação registrada de uma norma (ou null). */
function ultimaVerificacaoDaNorma(
  normaSlug: string,
  verificacoes: Verificacao[]
): Verificacao | null {
  let ultima: Verificacao | null = null;
  for (const v of verificacoes) {
    if (v.norma !== normaSlug) continue;
    if (ultima === null || v.verificadoEm.localeCompare(ultima.verificadoEm) > 0) {
      ultima = v;
    }
  }
  return ultima;
}

/**
 * Status da FONTE de uma norma, calculado do LOG `verificacoes` (não
 * da coluna armazenada `status_fonte` — ver o cabeçalho desta seção).
 * Ordem das regras (a primeira que bate vence):
 *   - sem urlFonte → 'sem_fonte';
 *   - sem nenhuma verificação → 'sem_verificacao';
 *   - última = 'falha' → 'falha';
 *   - última = 'mudanca' → 'mudanca_pendente' (aguarda decisão da RT);
 *   - última = 'sem_mudanca' com idade ≤ 36h → 'em_dia';
 *   - última = 'sem_mudanca' com idade > 36h → 'atrasada'.
 * A borda é exata: 36h cravadas ainda é 'em_dia'; 36h + 1ms é 'atrasada'.
 */
export function statusFontePorNorma(
  norma: Pick<MonitorNorma, 'norma' | 'urlFonte'>,
  verificacoes: Verificacao[],
  agora: Date
): StatusFonte {
  if (typeof norma.urlFonte !== 'string' || norma.urlFonte.trim().length === 0) {
    return 'sem_fonte';
  }
  const ultima = ultimaVerificacaoDaNorma(norma.norma, verificacoes);
  if (ultima === null) {
    return 'sem_verificacao';
  }
  if (ultima.resultado === 'falha') {
    return 'falha';
  }
  if (ultima.resultado === 'mudanca') {
    return 'mudanca_pendente';
  }
  const idadeMs = agora.getTime() - new Date(ultima.verificadoEm).getTime();
  return idadeMs <= LIMITE_VERIFICACAO_HORAS * MS_POR_HORA ? 'em_dia' : 'atrasada';
}

export interface AlertaJobAtrasado {
  /** Horas (fracionárias) desde a última verificação; Infinity quando
   *  nunca houve verificação — não há "desde quando" para medir. */
  horasDesdeUltima: number;
  /** true quando não há nenhuma verificação registrada no log. */
  nuncaVerificado: boolean;
}

/**
 * Alerta de falha/atraso do job diário — GLOBAL (o job não rodou),
 * não por norma. A fonte de verdade é o LOG `verificacoes`: a
 * verificação mais recente de QUALQUER norma.
 *   - mais recente com idade ≤ limiteHoras (padrão 36h) → null (em dia);
 *   - mais recente com idade > limiteHoras → { horasDesdeUltima, nuncaVerificado: false };
 *   - sem nenhuma verificação → { horasDesdeUltima: Infinity, nuncaVerificado: true }.
 * Uma flag armazenada desatualizada não esconde um job morto: este
 * alerta só olha o log.
 */
export function alertaJobAtrasado(
  verificacoes: Verificacao[],
  agora: Date,
  limiteHoras: number = LIMITE_VERIFICACAO_HORAS
): AlertaJobAtrasado | null {
  if (verificacoes.length === 0) {
    return { horasDesdeUltima: Infinity, nuncaVerificado: true };
  }
  let maisRecente: Verificacao | null = null;
  for (const v of verificacoes) {
    if (maisRecente === null || v.verificadoEm.localeCompare(maisRecente.verificadoEm) > 0) {
      maisRecente = v;
    }
  }
  const horasDesdeUltima =
    (agora.getTime() - new Date((maisRecente as Verificacao).verificadoEm).getTime()) /
    MS_POR_HORA;
  if (horasDesdeUltima <= limiteHoras) {
    return null;
  }
  return { horasDesdeUltima, nuncaVerificado: false };
}

export interface ResumoFontes {
  /** Contagem de normas em cada status de fonte (todos os 6, mesmo zerados). */
  contagens: Record<StatusFonte, number>;
  /** Normas com mudança detectada aguardando decisão da RT. */
  mudancaPendente: MonitorNorma[];
  /** Normas cuja última verificação falhou. */
  falha: MonitorNorma[];
}

/** Resumo do status das fontes de todas as normas monitoradas. */
export function resumoFontes(
  normas: MonitorNorma[],
  verificacoes: Verificacao[],
  agora: Date
): ResumoFontes {
  const contagens: Record<StatusFonte, number> = {
    em_dia: 0,
    atrasada: 0,
    sem_verificacao: 0,
    falha: 0,
    sem_fonte: 0,
    mudanca_pendente: 0,
  };
  const mudancaPendente: MonitorNorma[] = [];
  const falha: MonitorNorma[] = [];
  for (const norma of normas) {
    const status = statusFontePorNorma(norma, verificacoes, agora);
    contagens[status] += 1;
    if (status === 'mudanca_pendente') mudancaPendente.push(norma);
    if (status === 'falha') falha.push(norma);
  }
  return { contagens, mudancaPendente, falha };
}

export interface ResumoVerificacaoHonesto {
  /** true só quando TODAS as normas têm conferência válida — nunca
   *  "Em dia" ao lado de falha ou de norma nunca verificada
   *  (auditoria de UX, F02/F28). */
  emDia: boolean;
  /** Normas sem nenhuma verificação registrada (ou sem fonte oficial
   *  cadastrada — sem URL não há como provar a conferência). */
  nuncaVerificadas: MonitorNorma[];
  /** Normas cuja última verificação falhou. */
  comFalha: MonitorNorma[];
  /** Total sem conferência válida (nunca verificadas + com falha). */
  totalSemConferenciaValida: number;
  /** Linha única de status para o topo da tela. */
  linhaStatus: string;
}

/**
 * Estado honesto da verificação (auditoria de UX, F02/F28): enquanto
 * houver falha ou norma nunca verificada, o status é "Verificação
 * pendente — N normas sem conferência válida", nunca "Em dia". Uma
 * norma só tem conferência válida quando a última verificação não
 * falhou e existe fonte oficial cadastrada.
 */
export function resumoVerificacaoHonesto(
  normas: MonitorNorma[],
  verificacoes: Verificacao[],
  agora: Date
): ResumoVerificacaoHonesto {
  const nuncaVerificadas: MonitorNorma[] = [];
  const comFalha: MonitorNorma[] = [];
  for (const norma of normas) {
    const status = statusFontePorNorma(norma, verificacoes, agora);
    if (status === 'falha') comFalha.push(norma);
    else if (status === 'sem_verificacao' || status === 'sem_fonte') {
      nuncaVerificadas.push(norma);
    }
  }
  const totalSemConferenciaValida = nuncaVerificadas.length + comFalha.length;
  const emDia = normas.length > 0 && totalSemConferenciaValida === 0;
  return {
    emDia,
    nuncaVerificadas,
    comFalha,
    totalSemConferenciaValida,
    linhaStatus:
      normas.length === 0
        ? 'Nenhuma norma cadastrada para acompanhar.'
        : emDia
          ? 'Verificação em dia — todas as normas têm conferência válida.'
          : `Verificação pendente — ${totalSemConferenciaValida} norma${totalSemConferenciaValida === 1 ? '' : 's'} sem conferência válida.`,
  };
}

export interface VerificacaoJobPayload {
  norma: string;
  resultado: VerificacaoResultado;
  detalhe: string | null;
  link: string | null;
  por: string | null;
}

/**
 * Monta o payload de insert em `verificacoes` para o job diário.
 * 'mudanca' e 'falha' EXIGEM link da fonte oficial (CONTRATO §3
 * regra 9 — sem link, não entra); 'sem_mudanca' não exige link.
 * O payload NUNCA inclui `status` de norma: o job detecta, nunca
 * aplica — mudar o status exige aprovação da RT (ver
 * `validarPayloadJob`). Passar `status` aqui lança erro.
 * `verificadoEm` NÃO vai no payload: quem insere carimba o momento
 * (o repositório usa `now()`; o insert direto usa o default do banco).
 */
export function montarVerificacaoJob(input: {
  norma: string;
  resultado: VerificacaoResultado;
  detalhe?: string | null;
  link?: string | null;
  por?: string | null;
  status?: unknown;
}): VerificacaoJobPayload {
  if (input.status !== undefined) {
    throw new Error(
      'O payload do job não pode incluir status de norma: o job detecta, nunca aplica. ' +
        'Mudar o status de uma norma exige aprovação da RT.'
    );
  }
  if (!input.norma.trim()) {
    throw new Error('Informe a norma verificada.');
  }
  const link = input.link?.trim() || null;
  if (exigeLinkParaResultado(input.resultado) && link === null) {
    throw new Error(
      `O resultado '${input.resultado}' exige o link da fonte oficial (CONTRATO §3 regra 9). Sem link, não entra.`
    );
  }
  return {
    norma: input.norma.trim(),
    resultado: input.resultado,
    detalhe: input.detalhe?.trim() || null,
    link,
    por: input.por?.trim() || null,
  };
}

/**
 * Rejeita (lança erro) qualquer payload que tente alterar
 * `monitor.status`. O job diário DETECTA e registra em `verificacoes`
 * e no estado da fonte (`hash_conteudo`, `verificada_em`,
 * `ultima_tentativa`, `status_fonte`); mudar o status de uma norma
 * (vigente/revogada/alterada) é decisão da RT, nunca do job — ver
 * CONTRATO §3 regra 9 e DECISOES-ONDA2.md §29 (Q9). Use antes de
 * aplicar qualquer payload do job sobre `monitor`.
 */
export function validarPayloadJob(payload: unknown): void {
  if (
    typeof payload === 'object' &&
    payload !== null &&
    'status' in payload &&
    (payload as { status?: unknown }).status !== undefined
  ) {
    throw new Error(
      'O job não pode alterar o status de uma norma: o job detecta, nunca aplica. ' +
        'Mudar o status exige aprovação da RT.'
    );
  }
}

// =====================================================================
// Onda §74 (achado C3) — norma citada em documento × status no monitor.
// Antes, documento/modelo citando norma REVOGADA ou "a conferir" não
// gerava aviso nenhum: o texto saía para o cliente/fiscalização como
// se estivesse tudo vigente. Detecção determinística: do slug do
// monitor (ex.: "portaria-sda-mapa-1712-2026", "rdc-anvisa-216-2004")
// extrai número+ano e procura a citação no texto ("1.712/2026",
// "1712/2026", "216/2004"). Aviso NÃO bloqueante — quem decide é a RT;
// o sistema só não deixa passar em silêncio.
// =====================================================================

export interface CitacaoNorma {
  norma: string;
  status: MonitorStatus;
  /** Trecho como citado no texto (ex.: "1.712/2026"). */
  citadoComo: string;
}

function numeroAnoDoSlug(slug: string): { numero: string; ano: string } | null {
  const m = slug.match(/(\d{1,6})-(\d{4})$/);
  if (!m) return null;
  return { numero: m[1].replace(/^0+(?=\d)/, ''), ano: m[2] };
}

/**
 * TODAS as normas do monitor citadas no texto (vigentes inclusive) —
 * §99: o registro de emissão congela a versão do conhecimento com
 * cada norma citada (status + fonte + data), não só as problemáticas.
 */
export function citacoesNormasCitadas(
  texto: string,
  normas: MonitorNorma[]
): CitacaoNorma[] {
  if (!texto) return [];
  const achadas: CitacaoNorma[] = [];
  for (const norma of normas) {
    const na = numeroAnoDoSlug(norma.norma);
    if (!na) continue;
    // Número com ou sem ponto de milhar, seguido de /ano.
    const numeroFmt = na.numero.replace(/\B(?=(\d{3})+(?!\d))/g, '\\.?');
    const re = new RegExp(`(?<!\\d)${numeroFmt}\\s*/\\s*${na.ano}(?!\\d)`);
    const m = texto.match(re);
    if (m) achadas.push({ norma: norma.norma, status: norma.status, citadoComo: m[0] });
  }
  // Revogadas primeiro (mais grave), depois a conferir, vigentes por último.
  const peso = (s: MonitorStatus) =>
    s === 'revogada' ? 0 : s === 'a conferir' ? 1 : 2;
  return achadas.sort((a, b) => peso(a.status) - peso(b.status));
}

/**
 * Normas do monitor citadas no texto cujo status NÃO é 'vigente'
 * (revogada ou a conferir). Norma vigente citada não entra — silêncio
 * só quando está tudo conferido.
 */
export function citacoesNormasNaoVigentes(
  texto: string,
  normas: MonitorNorma[]
): CitacaoNorma[] {
  return citacoesNormasCitadas(texto, normas).filter(
    (c) => c.status !== 'vigente'
  );
}
