// Onda §76 (frente B) — lógica pura do módulo Auditorias.
//
// Estrutura genérica de auditoria de segurança de alimentos, em
// palavras próprias (pesquisa da frente: guias públicos sobre a
// estrutura da ISO 19011 — princípios, programa, planejamento,
// reunião de abertura/encerramento, coleta de evidências, achados,
// relatório, plano de ação e verificação de eficácia — e Codex
// CXC 1-1969 como base de BPF/APPCC; ver relatório da frente).
// Esquemas privados (GlobalG.A.P./Saudi G.A.P./FSSC/IFS/BRCGS)
// NUNCA têm texto reproduzido aqui: só estrutura genérica e campos
// configuráveis (`esquema` é texto livre da RT).
//
// Prazos do plano de ação: padrão §59 (crítica 7d, alta/maior 15d,
// média-baixa/menor-observação 30d) — regra de gestão do sistema,
// editável por achado; esquema externo pode impor o seu, e aí a RT
// ajusta o campo. Nenhum valor/diaria e nenhum CPF nesta lógica:
// o relatório gerável nasce sem precificação interna (regra §76).

import type {
  AchadoAuditoria,
  AchadoSeveridade,
  Auditoria,
  AuditoriaInput,
  AuditoriaItem,
  Criticidade,
  VisitaNc,
} from '../types/domain';
import { ACHADO_SEVERIDADE_LABEL, AUDITORIA_TIPO_LABEL } from '../types/domain';
import {
  itensTemplateSegmento,
  SEGMENTOS_VISITA,
  type SegmentoVisitaId,
} from './checklistSegmento';
import { diasAte } from './operacaoLogic';
import { aplicar5w2hAutomatico } from './nc5w2hAssinaturaLogic';

// ---------------------------------------------------------------------------
// Templates de checklist: segmentos §75 + avícola genérico + geral
// ---------------------------------------------------------------------------

export const METODOLOGIA_AUDITORIA = [
  { id: 'planejamento', pt: 'planejamento prévio', en: 'prior planning' },
  { id: 'abertura', pt: 'reunião de abertura', en: 'an opening meeting' },
  { id: 'observacao', pt: 'observação em campo', en: 'on-site observation' },
  { id: 'entrevistas', pt: 'entrevistas', en: 'interviews' },
  { id: 'registros', pt: 'análise de registros (amostragem)', en: 'record review (sampling)' },
  { id: 'encerramento', pt: 'reunião de encerramento', en: 'a closing meeting' },
  { id: 'plano-acao', pt: 'plano de ação com responsáveis e prazos', en: 'an action plan with owners and deadlines' },
] as const;
export const TEMPLATE_AVICOLA = 'avicola';
export const TEMPLATE_GERAL = 'geral-auditoria';

export interface TemplateAuditoria {
  id: string;
  rotulo: string;
}

export const TEMPLATES_AUDITORIA: TemplateAuditoria[] = [
  { id: TEMPLATE_AVICOLA, rotulo: 'Granja avícola (genérico)' },
  ...SEGMENTOS_VISITA.map((s) => ({ id: s.id, rotulo: s.rotulo })),
  { id: TEMPLATE_GERAL, rotulo: 'Geral (estrutura da auditoria)' },
];

/**
 * Itens de estrutura da própria auditoria (planejamento, abertura,
 * evidências, encerramento) — genéricos, em palavras próprias.
 * Entram em todo checklist: são o roteiro do auditor, não requisito
 * de esquema nenhum.
 */
const ITENS_ESTRUTURA: ReadonlyArray<{ setor: string; descricao: string }> = [
  { setor: 'Planejamento', descricao: 'Escopo, critérios e agenda da auditoria definidos e comunicados ao auditado antes do campo' },
  { setor: 'Planejamento', descricao: 'Documentos e registros anteriores revisados (relatórios, planos de ação abertos, licenças vigentes)' },
  { setor: 'Reunião de abertura', descricao: 'Abertura realizada: objetivo, escopo, método, classificação de achados e confidencialidade apresentados' },
  { setor: 'Coleta de evidências', descricao: 'Evidências coletadas por observação, entrevista e registros, com amostragem registrada' },
  { setor: 'Reunião de encerramento', descricao: 'Encerramento realizado: achados apresentados, prazos do plano de ação combinados e próximos passos registrados' },
];

/**
 * Itens genéricos observáveis em granja avícola (biosseguridade,
 * água, ração, sanidade, ambiência, rastreabilidade) — palavras
 * próprias, sem limite numérico inventado e sem texto de esquema.
 * O critério oficial de cada esquema é conferido pela auditora no
 * documento do esquema/contrato, fora deste sistema.
 */
const ITENS_AVICOLA: ReadonlyArray<{ setor: string; descricao: string }> = [
  { setor: 'Biosseguridade', descricao: 'Controle de acesso de pessoas e veículos à granja, com registro de entrada e barreiras sanitárias em uso' },
  { setor: 'Biosseguridade', descricao: 'Vazio sanitário, limpeza e desinfecção entre lotes registrados, com produtos identificados e guardados separados' },
  { setor: 'Água e ração', descricao: 'Fonte e tratamento da água de bebida monitorados, com registros e análises disponíveis' },
  { setor: 'Água e ração', descricao: 'Ração armazenada protegida de umidade e pragas, com procedência e lote rastreáveis por aviário' },
  { setor: 'Sanidade', descricao: 'Programa sanitário/vacinal registrado por lote, com responsável e datas conferíveis' },
  { setor: 'Sanidade', descricao: 'Medicamentos controlados, identificados e com registro de uso e período de carência respeitado antes do abate' },
  { setor: 'Sanidade', descricao: 'Mortalidade diária registrada por aviário e destino das aves mortas definido e executado (compostagem ou outro aprovado)' },
  { setor: 'Ambiência e bem-estar', descricao: 'Ventilação, temperatura, iluminação e cama monitoradas e registradas; equipamentos de emergência testados' },
  { setor: 'Ambiência e bem-estar', descricao: 'Densidade, comedouros e bebedouros compatíveis com a fase das aves, sem pontos de superlotação ou falta de acesso' },
  { setor: 'Pragas e entorno', descricao: 'Controle de pragas e roedores com pontos mapeados e inspeções registradas; entorno limpo, sem acúmulo de resíduos' },
  { setor: 'Rastreabilidade', descricao: 'Lote/aviário identificado do alojamento à retirada, com documentos de movimentação e destino conferíveis' },
  { setor: 'Documentação', descricao: 'Licenças, registros e responsáveis técnicos vigentes e acessíveis; registros preenchidos sem lacunas relevantes' },
];

const ITENS_GERAL: ReadonlyArray<{ setor: string; descricao: string }> = [
  { setor: 'Documentação', descricao: 'Procedimentos escritos disponíveis, atualizados e conhecidos pela equipe' },
  { setor: 'Higiene e instalações', descricao: 'Instalações, equipamentos e utensílios limpos, conservados e compatíveis com a atividade' },
  { setor: 'Controles do processo', descricao: 'Controles críticos monitorados e registrados, com ação definida quando saem do esperado' },
  { setor: 'Rastreabilidade', descricao: 'Identificação de lotes e registros que permitem rastrear origem e destino' },
];

/** Monta os itens de uma auditoria nova a partir do template. */
export function montarItensAuditoria(
  templateId: string,
  gerarId: () => string
): AuditoriaItem[] {
  let base: ReadonlyArray<{ setor: string; descricao: string }>;
  if (templateId === TEMPLATE_AVICOLA) {
    base = ITENS_AVICOLA;
  } else if (templateId === TEMPLATE_GERAL) {
    base = ITENS_GERAL;
  } else if (SEGMENTOS_VISITA.some((s) => s.id === templateId)) {
    // Reuso §75: template por segmento, fonte como sufixo [fonte].
    base = itensTemplateSegmento(templateId as SegmentoVisitaId).map((item) => ({
      setor: item.setor,
      descricao: item.fonte ? `${item.descricao} [${item.fonte}]` : item.descricao,
    }));
  } else {
    base = ITENS_GERAL;
  }
  return [...ITENS_ESTRUTURA, ...base].map((item) => ({
    id: gerarId(),
    setor: item.setor,
    descricao: item.descricao,
    avaliacao: 'NE' as const,
    evidencia: null,
  }));
}

export interface ResumoChecklistAuditoria {
  total: number;
  avaliados: number;
  conformes: number;
  naoConformes: number;
  observacoes: number;
  naoAplicaveis: number;
  /** Ex.: "12 de 17 avaliados" — sempre ao lado de qualquer %. */
  rotulo: string;
}

export function resumoChecklistAuditoria(
  itens: ReadonlyArray<Pick<AuditoriaItem, 'avaliacao'>>
): ResumoChecklistAuditoria {
  let conformes = 0, naoConformes = 0, observacoes = 0, naoAplicaveis = 0;
  for (const item of itens) {
    if (item.avaliacao === 'C') conformes += 1;
    else if (item.avaliacao === 'NC') naoConformes += 1;
    else if (item.avaliacao === 'OBS') observacoes += 1;
    else if (item.avaliacao === 'NA') naoAplicaveis += 1;
  }
  const avaliados = conformes + naoConformes + observacoes + naoAplicaveis;
  return {
    total: itens.length,
    avaliados,
    conformes,
    naoConformes,
    observacoes,
    naoAplicaveis,
    rotulo: `${avaliados} de ${itens.length} avaliados`,
  };
}

// ---------------------------------------------------------------------------
// Severidade → prazo padrão (§59) e criticidade da NC/RNC
// ---------------------------------------------------------------------------

/** Dias do plano de ação por severidade (padrão §59, editável). */
export const PRAZO_PLANO_ACAO_DIAS: Record<AchadoSeveridade, number> = {
  critica: 7,
  maior: 15,
  menor: 30,
  observacao: 30,
};

export function prazoPadraoPlanoAcao(
  severidade: AchadoSeveridade,
  dataBaseISO: string
): string {
  const base = Date.parse(`${dataBaseISO}T00:00:00Z`);
  const dias = PRAZO_PLANO_ACAO_DIAS[severidade];
  return new Date(base + dias * 86_400_000).toISOString().slice(0, 10);
}

/** Severidade do achado → criticidade da NC/RNC (§59). */
export const CRITICIDADE_DA_SEVERIDADE: Record<AchadoSeveridade, Criticidade> = {
  critica: 'critica',
  maior: 'alta',
  menor: 'media',
  observacao: 'baixa',
};

export function resumoAchados(achados: AchadoAuditoria[]): Record<AchadoSeveridade, number> & { total: number; abertos: number } {
  const resumo = { critica: 0, maior: 0, menor: 0, observacao: 0, total: achados.length, abertos: 0 };
  for (const a of achados) {
    resumo[a.severidade] += 1;
    if (a.status !== 'verificado-eficaz') resumo.abertos += 1;
  }
  return resumo;
}

// ---------------------------------------------------------------------------
// Achado → NC proposta (padrão §63: proposta + confirmação de 1 toque)
// ---------------------------------------------------------------------------

/**
 * Monta a NC (VisitaNc) proposta a partir do achado. NÃO grava nada:
 * quem chama só persiste depois da confirmação explícita da RT.
 * Sem cliente RT não há NC/RNC do sistema — o achado é o registro.
 */
export function montarNcProposta(
  auditoria: Pick<Auditoria, 'estabId' | 'esquema' | 'dataCampo'>,
  achado: AchadoAuditoria,
  gerarId: () => string
): VisitaNc | null {
  if (!auditoria.estabId) return null;
  // NC 5W2H automática: a NC proposta já nasce com o plano gerado do
  // achado (como/custo ficam pendência explícita, nunca inventados).
  return aplicar5w2hAutomatico(
    {
      id: gerarId(),
      setor: 'Auditoria',
      descricao: achado.descricao,
      acaoCorretiva: achado.acaoCorretiva ?? '',
      prazo: achado.prazoPlanoAcao,
      responsavel: achado.responsavel,
      casoId: null,
      criticidade: CRITICIDADE_DA_SEVERIDADE[achado.severidade],
      causaRaiz: null,
      porques: [],
      evidenciaCausaRaiz: achado.evidencia,
      prazoVerificacao: null,
      origemAcao: `Auditoria ${auditoria.esquema}${auditoria.dataCampo ? ` (${auditoria.dataCampo})` : ''} — achado ${ACHADO_SEVERIDADE_LABEL[achado.severidade].toLowerCase()}`,
      itemId: null,
      exigeRnc: achado.severidade === 'critica' || achado.severidade === 'maior',
      plano5w2h: null,
    },
    { visitaData: auditoria.dataCampo }
  );
}

// ---------------------------------------------------------------------------
// Alertas de prazos (Início — derivados, sem dispensar; padrão §74)
// ---------------------------------------------------------------------------

export interface AlertaAuditoria {
  auditoriaId: string;
  auditadoNome: string;
  item: string;
  data: string;
  estado: 'vencido' | 'vencendo';
  dias: number;
}

export function alertasAuditorias(
  auditorias: Auditoria[],
  hojeISO: string
): AlertaAuditoria[] {
  const alertas: AlertaAuditoria[] = [];
  const empurrar = (a: Auditoria, item: string, data: string | null, janela: number) => {
    if (!data) return;
    const dias = diasAte(data, hojeISO);
    if (dias === null || dias > janela) return;
    alertas.push({
      auditoriaId: a.id,
      auditadoNome: a.auditadoNome,
      item,
      data,
      estado: dias < 0 ? 'vencido' : 'vencendo',
      dias,
    });
  };
  for (const a of auditorias) {
    if (!a.ativo || a.status === 'concluida') continue;
    if (a.status === 'agendada') empurrar(a, 'Auditoria em campo', a.dataCampo, 7);
    if (a.status === 'em-campo' || a.status === 'relatorio') {
      empurrar(a, 'Entrega do relatório de auditoria', a.dataRelatorio, 7);
    }
    for (const achado of a.achados) {
      if (achado.status === 'verificado-eficaz') continue;
      empurrar(
        a,
        `Plano de ação (${ACHADO_SEVERIDADE_LABEL[achado.severidade].toLowerCase()}): ${achado.descricao}`,
        achado.prazoPlanoAcao,
        30
      );
    }
  }
  return alertas.sort((x, y) => x.dias - y.dias);
}

// ---------------------------------------------------------------------------
// Validação (LGPD: sem CPF; sem precificação interna)
// ---------------------------------------------------------------------------

const CPF_RE = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/;

export function validarAuditoriaInput(input: AuditoriaInput): string | null {
  if (!input.auditadoNome.trim()) return 'Informe o estabelecimento/granja auditada.';
  if (!input.esquema.trim()) return 'Informe o esquema/referência da auditoria (texto livre).';
  const textos = [
    input.auditadoNome, input.esquema, input.local ?? '', input.cidade ?? '',
    input.contato ?? '', input.escopo ?? '',
    ...input.itens.flatMap((i) => [i.descricao, i.evidencia ?? '']),
    ...input.achados.flatMap((a) => [a.descricao, a.evidencia ?? '', a.acaoCorretiva ?? '', a.responsavel ?? '']),
  ];
  if (textos.some((t) => CPF_RE.test(t))) {
    return 'CPF não é gravado em auditorias (LGPD) — remova o número do texto.';
  }
  return null;
}


// ---------------------------------------------------------------------------
// §78 — natureza, Saudi G.A.P. isolado e versão fixada
// ---------------------------------------------------------------------------

export interface NaturezaAuditoria {
  rotulo: string;
  descricao: string;
}

/**
 * Rótulo honesto da natureza (§78): interna/diagnóstico é
 * preparação/autoavaliação — nunca sugerir certificação. Externa de
 * esquema registra achados; a decisão formal é do organismo/esquema.
 * Nenhum cabeçalho/logo imita certificadora (ex.: Intertek): o
 * relatório sai em nome da auditora, sem marca de terceiro.
 */
export function naturezaAuditoria(
  a: Pick<Auditoria, 'tipo' | 'esquema'>
): NaturezaAuditoria {
  if (ehSaudiGap(a.esquema)) {
    return {
      rotulo: 'Produção primária — Saudi G.A.P. (fluxo isolado)',
      descricao:
        'Auditoria de produção primária (granja), fluxo separado do industrial: não misturar com auditoria de indústria/BPF nem com decisão de certificação, que cabe ao esquema/organismo responsável.',
    };
  }
  if (a.tipo === 'externa-esquema') {
    return {
      rotulo: 'Auditoria externa de esquema (achados)',
      descricao:
        'Registro de achados para o esquema/contrato; não é certificação nem decisão do esquema — a decisão formal cabe ao organismo responsável.',
    };
  }
  return {
    rotulo: 'Preparação / autoavaliação',
    descricao:
      'Preparação/autoavaliação para melhoria e prontidão — não é auditoria de certificação, não gera certificado e não deve ser apresentada como aprovação de esquema algum.',
  };
}

/** Saudi G.A.P. é produção primária: isolado do fluxo industrial. */
export function ehSaudiGap(esquema: string | null | undefined): boolean {
  return /saudi/i.test(esquema ?? '');
}

/** Versão da norma/esquema fixada, ou a ausência declarada (§78). */
export function rotuloVersaoNorma(
  a: Pick<Auditoria, 'versaoNorma'>,
  idioma: IdiomaRelatorio = 'pt'
): string {
  const v = a.versaoNorma?.trim();
  if (v) return v;
  return idioma === 'pt'
    ? '[versão da norma não fixada — registrar antes de concluir]'
    : '[standard version not pinned — record it before concluding]';
}

// ---------------------------------------------------------------------------
// Relatório gerável PT/EN (alternância como portfólio §70)
// ---------------------------------------------------------------------------

export type IdiomaRelatorio = 'pt' | 'en';

const ROTULOS = {
  pt: {
    titulo: 'Relatório de Auditoria',
    auditado: 'Estabelecimento auditado',
    tipo: 'Tipo de auditoria',
    esquema: 'Esquema / referência',
    natureza: 'Natureza',
    versaoNorma: 'Versão da norma/esquema (fixada)',
    avisoRevisao: 'Revisão humana obrigatória antes de emitir/enviar este relatório — conferir achados, prazos e a versão da norma fixada.',
    local: 'Local',
    dataCampo: 'Data de campo',
    dataRelatorio: 'Data do relatório',
    auditora: 'Auditora',
    auditoraValor: 'Médica Veterinária — Responsável Técnica / Auditora de Alimentos',
    escopo: 'Escopo',
    escopoPadrao: 'Avaliação das condições e dos controles relacionados à segurança de alimentos no estabelecimento, dentro do escopo combinado com o auditado.',
    metodologia: 'Metodologia',
    metodologiaTexto:
      'Auditoria conduzida por planejamento prévio, reunião de abertura, coleta de evidências por observação, entrevistas e análise de registros (amostragem), reunião de encerramento com apresentação dos achados e definição de plano de ação com responsáveis e prazos. A verificação de eficácia das ações é etapa posterior, registrada neste sistema.',
    resumo: 'Resumo dos achados',
    checklist: 'Checklist avaliado',
    achados: 'Achados e plano de ação',
    semAchados: 'Nenhum achado registrado nesta auditoria.',
    colSeveridade: 'Severidade',
    colDescricao: 'Achado / evidência',
    colAcao: 'Ação corretiva',
    colResponsavel: 'Responsável',
    colPrazo: 'Prazo',
    colStatus: 'Status',
    conclusao: 'Conclusão',
    conclusaoTexto:
      'Este relatório registra os achados observados na data de campo e o plano de ação combinado. Ele não constitui certificação, aprovação ou decisão de esquema algum: qualquer decisão formal cabe ao organismo/esquema responsável, com base nos seus próprios critérios e procedimentos.',
    severidades: { critica: 'Crítica', maior: 'Maior', menor: 'Menor', observacao: 'Observação' } as Record<AchadoSeveridade, string>,
    statusAchado: {
      aberto: 'Aberto', 'em-andamento': 'Em andamento',
      'aguardando-verificacao': 'Aguardando verificação de eficácia',
      'verificado-eficaz': 'Verificado eficaz', 'nao-eficaz': 'Não eficaz — reabrir plano',
    } as Record<AchadoAuditoria['status'], string>,
    tipos: { 'externa-esquema': 'Externa (esquema)', 'interna-bpf': 'Interna BPF', diagnostico: 'Diagnóstico' } as Record<Auditoria['tipo'], string>,
    avaliadosDe: (a: number, t: number) => `${a} de ${t} itens avaliados`,
  },
  en: {
    titulo: 'Audit Report',
    auditado: 'Audited establishment',
    tipo: 'Audit type',
    esquema: 'Scheme / reference',
    natureza: 'Nature',
    versaoNorma: 'Standard/scheme version (pinned)',
    avisoRevisao: 'Human review required before issuing or sending this report — check findings, deadlines and the pinned standard version.',
    local: 'Location',
    dataCampo: 'On-site date',
    dataRelatorio: 'Report date',
    auditora: 'Auditor',
    auditoraValor: 'Veterinarian — Technical Responsible / Food Safety Auditor',
    escopo: 'Scope',
    escopoPadrao: 'Assessment of conditions and controls related to food safety at the establishment, within the scope agreed with the auditee.',
    metodologia: 'Methodology',
    metodologiaTexto:
      'Audit conducted through prior planning, an opening meeting, evidence gathering by observation, interviews and record review (sampling), and a closing meeting presenting the findings and agreeing an action plan with owners and deadlines. Effectiveness verification of the actions is a subsequent step, recorded in this system.',
    resumo: 'Summary of findings',
    checklist: 'Checklist assessed',
    achados: 'Findings and action plan',
    semAchados: 'No findings recorded in this audit.',
    colSeveridade: 'Severity',
    colDescricao: 'Finding / evidence',
    colAcao: 'Corrective action',
    colResponsavel: 'Owner',
    colPrazo: 'Deadline',
    colStatus: 'Status',
    conclusao: 'Conclusion',
    conclusaoTexto:
      'This report records the findings observed on the on-site date and the agreed action plan. It does not constitute certification, approval or a decision under any scheme: any formal decision rests with the responsible body/scheme, based on its own criteria and procedures.',
    severidades: { critica: 'Critical', maior: 'Major', menor: 'Minor', observacao: 'Observation' } as Record<AchadoSeveridade, string>,
    statusAchado: {
      aberto: 'Open', 'em-andamento': 'In progress',
      'aguardando-verificacao': 'Awaiting effectiveness verification',
      'verificado-eficaz': 'Verified effective', 'nao-eficaz': 'Not effective — reopen plan',
    } as Record<AchadoAuditoria['status'], string>,
    tipos: { 'externa-esquema': 'External (scheme)', 'interna-bpf': 'Internal GMP', diagnostico: 'Diagnostic' } as Record<Auditoria['tipo'], string>,
    avaliadosDe: (a: number, t: number) => `${a} of ${t} items assessed`,
  },
} as const;

/**
 * Defesa em profundidade do artefato compartilhável: mesmo que um
 * texto livre traga CPF ou valor monetário digitado por engano, o
 * relatório gerável remove — precificação interna e CPF nunca saem.
 */
export function sanitizarTextoRelatorio(texto: string): string {
  return texto
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[removido]')
    .replace(/R\$\s?[\d.,]+/g, '[removido]')
    .replace(/\bUS\$\s?[\d.,]+/g, '[removido]');
}

export interface RelatorioAuditoria {
  idioma: IdiomaRelatorio;
  titulo: string;
  capa: Array<[string, string]>;
  escopo: string;
  metodologia: string;
  resumoLinhas: string[];
  checklistRotulo: string;
  achados: Array<{
    severidade: string;
    descricao: string;
    acao: string;
    responsavel: string;
    prazo: string;
    status: string;
  }>;
  semAchados: string;
  conclusao: string;
  rotulos: {
    escopo: string; metodologia: string; resumo: string; checklist: string;
    achados: string; conclusao: string;
    colSeveridade: string; colDescricao: string; colAcao: string;
    colResponsavel: string; colPrazo: string; colStatus: string;
  };
  /** Versão texto puro (copiar/compartilhar), mesmo conteúdo. */
  texto: string;
}

function fmtData(iso: string | null, idioma: IdiomaRelatorio): string {
  if (!iso) return '—';
  const [a, m, d] = iso.split('-');
  return idioma === 'pt' ? `${d}/${m}/${a}` : `${a}-${m}-${d}`;
}

export function montarRelatorioAuditoria(
  auditoria: Auditoria,
  idioma: IdiomaRelatorio
): RelatorioAuditoria {
  const r = ROTULOS[idioma];
  const s = sanitizarTextoRelatorio;
  const resumo = resumoAchados(auditoria.achados);
  const checklist = resumoChecklistAuditoria(auditoria.itens);
  const natureza = naturezaAuditoria(auditoria);
  const naturezaRotulo =
    idioma === 'pt'
      ? natureza.rotulo
      : ehSaudiGap(auditoria.esquema)
        ? 'Primary production — Saudi G.A.P. (separate flow)'
        : auditoria.tipo === 'externa-esquema'
          ? 'External scheme audit (findings)'
          : 'Preparation / self-assessment';
  const capa: Array<[string, string]> = [
    [r.auditado, s(auditoria.auditadoNome)],
    [r.tipo, r.tipos[auditoria.tipo] ?? AUDITORIA_TIPO_LABEL[auditoria.tipo]],
    [r.natureza, naturezaRotulo],
    [r.esquema, s(auditoria.esquema)],
    [r.versaoNorma, s(rotuloVersaoNorma(auditoria, idioma))],
    [r.local, s([auditoria.local, auditoria.cidade].filter(Boolean).join(' — ') || '—')],
    [r.dataCampo, fmtData(auditoria.dataCampo, idioma)],
    [r.dataRelatorio, fmtData(auditoria.dataRelatorio, idioma)],
    [r.auditora, s([auditoria.auditoraNome?.trim() || 'Marcielly Borba Gazola', auditoria.auditoraRegistro?.trim() || 'CRMV-RS 25629', r.auditoraValor].join(' — '))],
  ];
  const resumoLinhas = (Object.keys(r.severidades) as AchadoSeveridade[]).map(
    (sev) => `${r.severidades[sev]}: ${resumo[sev]}`
  );
  const achados = auditoria.achados.map((a) => ({
    severidade: r.severidades[a.severidade],
    descricao: s(a.evidencia ? `${a.descricao} — ${a.evidencia}` : a.descricao),
    acao: s(a.acaoCorretiva ?? '—'),
    responsavel: s(a.responsavel ?? '—'),
    prazo: fmtData(a.prazoPlanoAcao, idioma),
    status: r.statusAchado[a.status],
  }));
  const escopo = s(auditoria.escopo?.trim() || r.escopoPadrao);
  const marcadas = METODOLOGIA_AUDITORIA.filter((m) => auditoria.metodologiaMarcada?.includes(m.id));
  const metodologiaTexto = marcadas.length
    ? (idioma === 'pt' ? `Etapas efetivamente realizadas e marcadas no cadastro: ${marcadas.map((m) => m.pt).join('; ')}.` : `Steps actually performed and marked in the record: ${marcadas.map((m) => m.en).join('; ')}.`)
    : (idioma === 'pt' ? '[metodologia não marcada no cadastro — marcar as etapas efetivamente realizadas antes de emitir]' : '[methodology not marked in the record — mark the steps actually performed before issuing]');
  const texto = [
    r.titulo.toUpperCase(),
    ...capa.map(([k, v]) => `${k}: ${v}`),
    '',
    `${r.escopo}: ${escopo}`,
    '',
    `${r.metodologia}: ${metodologiaTexto}`,
    '',
    `${r.resumo}: ${resumoLinhas.join(' · ')}`,
    `${r.checklist}: ${r.avaliadosDe(checklist.avaliados, checklist.total)}`,
    '',
    r.achados,
    ...(achados.length
      ? achados.map(
          (a, i) =>
            `${i + 1}. [${a.severidade}] ${a.descricao} | ${r.colAcao}: ${a.acao} | ${r.colResponsavel}: ${a.responsavel} | ${r.colPrazo}: ${a.prazo} | ${r.colStatus}: ${a.status}`
        )
      : [r.semAchados]),
    '',
    `${r.conclusao}: ${r.conclusaoTexto}`,
    '',
    r.avisoRevisao,
  ].join('\n');
  return {
    idioma,
    titulo: r.titulo,
    capa,
    escopo,
    metodologia: metodologiaTexto,
    resumoLinhas,
    checklistRotulo: r.avaliadosDe(checklist.avaliados, checklist.total),
    achados,
    semAchados: r.semAchados,
    conclusao: `${r.conclusaoTexto} ${r.avisoRevisao}`,
    rotulos: {
      escopo: r.escopo, metodologia: r.metodologia, resumo: r.resumo,
      checklist: r.checklist, achados: r.achados, conclusao: r.conclusao,
      colSeveridade: r.colSeveridade, colDescricao: r.colDescricao,
      colAcao: r.colAcao, colResponsavel: r.colResponsavel,
      colPrazo: r.colPrazo, colStatus: r.colStatus,
    },
    texto,
  };
}
