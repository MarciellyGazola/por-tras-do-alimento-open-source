import type { Anexo, ChecklistItem, Estab, ValidadeStatus } from '../types/domain';
import { getCatDocByKey } from './catDocs';
import { daysUntilValidade, getValidadeStatus } from './date';

export type ValidadeAlertOrigin = 'anexo' | 'checklist';

/** Rótulo do status do checklist num alerta de validade (auditoria de
 *  UX, A2: item nunca avaliado não é "Falta"). */
const STATUS_CHECKLIST_LABEL_ALERTA: Record<ChecklistItem['status'], string> = {
  tem: 'Tem',
  falta: 'Falta',
  'n.a.': 'N.A.',
  a_conferir: 'A conferir',
};

export interface ValidadeAlertItem {
  alertId: string;
  origem: ValidadeAlertOrigin;
  estabId: string;
  estabNome: string;
  estabArquivado: boolean;
  titulo: string;
  subtitulo: string;
  validade: string; // YYYY-MM-DD
  days: number;
  status: ValidadeStatus;
  anexo?: Anexo;
  checklistItem?: ChecklistItem;
}

/**
 * Unifies expiration alerts across BOTH attachments (`anexos`) and document checklist (`checklist`).
 * Checklist items with status 'n.a.' are excluded.
 * Results are sorted by urgency (most overdue / soonest expiration first).
 */
export function collectValidadeAlerts(
  estabs: Estab[],
  anexos: Anexo[],
  checklist: ChecklistItem[],
  referenceDate: Date = new Date()
): ValidadeAlertItem[] {
  const estabMap = new Map(estabs.map((e) => [e.id, e]));
  const alerts: ValidadeAlertItem[] = [];

  for (const anexo of anexos) {
    if (!anexo.validade) continue;
    const days = daysUntilValidade(anexo.validade, referenceDate);
    if (days === null) continue;
    const cliente = estabMap.get(anexo.estabId);
    alerts.push({
      alertId: `anexo:${anexo.id}`,
      origem: 'anexo',
      estabId: anexo.estabId,
      estabNome: cliente?.nome ?? 'Cliente não localizado',
      estabArquivado: Boolean(cliente?.arquivado),
      titulo: anexo.nome,
      subtitulo: anexo.pasta,
      validade: anexo.validade,
      days,
      status: getValidadeStatus(anexo.validade, referenceDate),
      anexo,
    });
  }

  for (const item of checklist) {
    if (!item.validade || item.status === 'n.a.') continue;
    const days = daysUntilValidade(item.validade, referenceDate);
    if (days === null) continue;
    const cliente = estabMap.get(item.estabId);
    const catDoc = getCatDocByKey(item.key);
    alerts.push({
      alertId: `checklist:${item.id}`,
      origem: 'checklist',
      estabId: item.estabId,
      estabNome: cliente?.nome ?? 'Cliente não localizado',
      estabArquivado: Boolean(cliente?.arquivado),
      titulo: catDoc ? `${catDoc.ordem}. ${catDoc.titulo}` : item.key,
      subtitulo: `Checklist · Situação: ${STATUS_CHECKLIST_LABEL_ALERTA[item.status] ?? 'A conferir'}`,
      validade: item.validade,
      days,
      status: getValidadeStatus(item.validade, referenceDate),
      checklistItem: item,
    });
  }

  return alerts.sort((a, b) => a.days - b.days || a.titulo.localeCompare(b.titulo, 'pt-BR'));
}
