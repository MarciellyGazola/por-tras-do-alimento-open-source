import {
  EXIGENCIA_STATUSES,
  RESPOSTA_STATUSES,
  type Estab,
  type ExigenciaStatus,
  type RespostaStatus,
} from '../types/domain';
import { daysUntilValidade } from './date';

// ============================================================================
// Lógica pura do módulo de Exigências (sem DOM, sem rede — testável em Node).
// Regras de status seguem supabase/migrations/002_onda2_exigencias_respostas.sql.
// ============================================================================

export const EXIGENCIA_STATUS_LABELS: Record<ExigenciaStatus, string> = {
  recebida: 'Recebida',
  em_analise: 'Em análise',
  rascunho_pronto: 'Rascunho pronto',
  respondida: 'Respondida',
  encerrada: 'Encerrada',
};

export const RESPOSTA_STATUS_LABELS: Record<RespostaStatus, string> = {
  rascunho: 'Rascunho',
  aprovado: 'Aprovado',
  enviado: 'Enviado',
};

/**
 * Transições diretas permitidas de status da exigência (ação da RT no app).
 * O fluxo gerado pelo webapp (recebida → em_analise → rascunho_pronto) é
 * feito pelo próprio Apps Script no banco; o app só lê o resultado.
 * "respondida" NÃO aparece aqui como destino direto: ela é consequência de
 * marcar uma resposta como enviada (ver canMarcarExigenciaRespondida).
 */
export const EXIGENCIA_TRANSITIONS: Record<ExigenciaStatus, ExigenciaStatus[]> = {
  recebida: ['em_analise', 'encerrada'],
  em_analise: ['rascunho_pronto', 'encerrada'],
  rascunho_pronto: ['respondida', 'encerrada'],
  respondida: ['encerrada'],
  encerrada: [],
};

export function canTransitionExigencia(
  from: ExigenciaStatus,
  to: ExigenciaStatus
): boolean {
  return EXIGENCIA_TRANSITIONS[from]?.includes(to) ?? false;
}

export function assertExigenciaTransition(from: ExigenciaStatus, to: ExigenciaStatus): void {
  if (!canTransitionExigencia(from, to)) {
    throw new Error(
      `Transição de exigência inválida: "${EXIGENCIA_STATUS_LABELS[from]}" → "${EXIGENCIA_STATUS_LABELS[to]}".`
    );
  }
}

/**
 * Marcar uma resposta como enviada move a exigência para "respondida".
 * Vale de qualquer estado não-terminal (o fluxo manual — minuta escrita
 * pela RT sem passar pelo webapp — pula os estados intermediários), mas
 * nunca de uma exigência encerrada.
 */
export function canMarcarExigenciaRespondida(status: ExigenciaStatus): boolean {
  return status !== 'encerrada' && status !== 'respondida';
}

export const RESPOSTA_TRANSITIONS: Record<RespostaStatus, RespostaStatus[]> = {
  rascunho: ['aprovado'],
  aprovado: ['enviado'],
  enviado: [],
};

export function canTransitionResposta(from: RespostaStatus, to: RespostaStatus): boolean {
  return RESPOSTA_TRANSITIONS[from]?.includes(to) ?? false;
}

export function assertRespostaTransition(from: RespostaStatus, to: RespostaStatus): void {
  if (!canTransitionResposta(from, to)) {
    throw new Error(
      `Transição de resposta inválida: "${RESPOSTA_STATUS_LABELS[from]}" → "${RESPOSTA_STATUS_LABELS[to]}".`
    );
  }
}

/** A minuta só pode ser editada enquanto estiver em rascunho. */
export function canEditResposta(status: RespostaStatus): boolean {
  return status === 'rascunho';
}

/** Gerar (ou regerar) minuta via webapp: só antes da resposta ao SIM. */
export function canGerarMinuta(status: ExigenciaStatus): boolean {
  return status === 'recebida' || status === 'em_analise' || status === 'rascunho_pronto';
}

export function isValidExigenciaStatus(value: unknown): value is ExigenciaStatus {
  return (
    typeof value === 'string' &&
    (EXIGENCIA_STATUSES as readonly string[]).includes(value)
  );
}

export function isValidRespostaStatus(value: unknown): value is RespostaStatus {
  return (
    typeof value === 'string' &&
    (RESPOSTA_STATUSES as readonly string[]).includes(value)
  );
}

// ---------------------------------------------------------------------------
// Prazo da exigência — alerta de vencimento
// ---------------------------------------------------------------------------

export type PrazoStatus = 'vencido' | 'vence_hoje' | 'vencendo' | 'em_dia' | 'sem_prazo';

const PRAZO_VENCENDO_DIAS = 7;

export function getPrazoStatus(
  prazoISO: string | null | undefined,
  referenceDate: Date = new Date()
): PrazoStatus {
  const days = daysUntilValidade(prazoISO, referenceDate);
  if (days === null) return 'sem_prazo';
  if (days < 0) return 'vencido';
  if (days === 0) return 'vence_hoje';
  if (days <= PRAZO_VENCENDO_DIAS) return 'vencendo';
  return 'em_dia';
}

export function describePrazo(
  prazoISO: string | null | undefined,
  referenceDate: Date = new Date()
): string {
  const days = daysUntilValidade(prazoISO, referenceDate);
  if (days === null) return 'Sem prazo';
  if (days < -1) return `Prazo vencido há ${Math.abs(days)} dias`;
  if (days === -1) return 'Prazo vencido há 1 dia';
  if (days === 0) return 'Prazo vence hoje';
  if (days === 1) return 'Prazo vence amanhã';
  return `Prazo vence em ${days} dias`;
}

/**
 * Distância do prazo em linguagem curta, para compor uma só linha na lista
 * de exigências — "Prazo: 15/12/2026 (em 5 dias)" — sem repetir a data nem
 * o selo de prazo (auditoria de UX, #18). Devolve null quando não há prazo.
 */
export function descreverDistanciaPrazo(
  prazoISO: string | null | undefined,
  referenceDate: Date = new Date()
): string | null {
  const days = daysUntilValidade(prazoISO, referenceDate);
  if (days === null) return null;
  if (days < -1) return `vencido há ${Math.abs(days)} dias`;
  if (days === -1) return 'vencido há 1 dia';
  if (days === 0) return 'hoje';
  if (days === 1) return 'amanhã';
  return `em ${days} dias`;
}

/** Conta exigências abertas (não encerradas) com prazo vencido ou vencendo. */
export function countPrazoAlertas(
  prazos: Array<string | null | undefined>,
  referenceDate: Date = new Date()
): number {
  return prazos.filter((p) => {
    const st = getPrazoStatus(p, referenceDate);
    return st === 'vencido' || st === 'vence_hoje' || st === 'vencendo';
  }).length;
}

// ---------------------------------------------------------------------------
// Código anonimizado do cliente (LGPD — CONTRATO.md §5)
// ---------------------------------------------------------------------------

function letterForIndex(index: number): string {
  // A, B, …, Z, AA, AB, …
  let n = index;
  let out = '';
  do {
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return out;
}

function setorCurto(segmento: string | null): string {
  if (!segmento) return 'não informado';
  const cleaned = segmento.replace(/\s*\(.*\)\s*$/, '').trim().toLowerCase();
  return cleaned || 'não informado';
}

/**
 * Código do cliente enviado ao webapp/IA — NUNCA nome, razão social ou CNPJ.
 * Formato sancionado pelo módulo SIM: "Cliente A — pescado, Rio dos Índios/RS".
 * A letra é a posição do cliente na lista alfabética de clientes ativos
 * (estável enquanto a carteira não muda; o vínculo real fica no estab_id,
 * que nunca sai do app/banco).
 */
export function buildEstabCodigo(estab: Estab, allEstabs: Estab[]): string {
  const ativos = [...allEstabs]
    .filter((e) => !e.arquivado)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  let index = ativos.findIndex((e) => e.id === estab.id);
  if (index === -1) {
    // Cliente arquivado ou fora da lista: posição na lista completa.
    const todos = [...allEstabs].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    index = todos.findIndex((e) => e.id === estab.id);
  }
  if (index === -1) index = 0;
  const codigo = `Cliente ${letterForIndex(index)}`;
  return `${codigo} — ${setorCurto(estab.segmento)}, ${estab.cidade ?? 'não informado'}`;
}
