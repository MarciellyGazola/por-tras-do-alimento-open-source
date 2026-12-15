/**
 * Lógica pura da Agenda — ordenação dos compromissos.
 *
 * Auditoria de UX, #6 (média): no filtro "Todos", o compromisso já feito
 * aparecia antes do pendente (ordem só por data), e quem abre a agenda quer
 * ver primeiro o que falta fazer. Regra de apresentação, sem mudar dado:
 * - filtro "todos": pendentes primeiro (por dia, depois por hora de início),
 *   concluídos depois (mesma ordem interna);
 * - filtros "pendentes"/"concluídos": só por dia e hora de início.
 */
import type { Agenda } from '../types/domain';

export type AgendaFiltroLista = 'todos' | 'pendentes' | 'concluidos';

function porDiaEHora(a: Agenda, b: Agenda): number {
  const diaCmp = a.dia.localeCompare(b.dia);
  if (diaCmp !== 0) return diaCmp;
  return (a.inicio ?? '99:99').localeCompare(b.inicio ?? '99:99');
}

export function ordenarAgenda(
  agenda: Agenda[],
  filtro: AgendaFiltroLista
): Agenda[] {
  const filtrados = agenda.filter((a) => {
    if (filtro === 'pendentes' && a.feito) return false;
    if (filtro === 'concluidos' && !a.feito) return false;
    return true;
  });
  if (filtro === 'todos') {
    return [...filtrados].sort(
      (a, b) => Number(a.feito) - Number(b.feito) || porDiaEHora(a, b)
    );
  }
  return [...filtrados].sort(porDiaEHora);
}
