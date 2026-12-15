import { useMemo } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  FileText,
  List,
  Search,
} from 'lucide-react';
import type { Anexo, ChecklistItem, Estab, Visita } from '../types/domain';
import { describeDaysDelta, formatDateBR } from '../utils/date';
import { matchesAccentInsensitive } from '../utils/search';
import {
  collectValidadeAlerts,
  type ValidadeAlertItem,
  type ValidadeAlertOrigin,
} from '../utils/validadeAlerts';
import { ArquivadoBadge, ValidadeBadge } from '../components/StatusText';
import { resumoAvaliacaoChecklist } from '../services/checklistSegmento';

interface CalendarioPageProps {
  estabs: Estab[];
  anexos: Anexo[];
  checklist: ChecklistItem[];
  visitas: Visita[];
  loading: boolean;
  onOpenAnexo: (anexo: Anexo) => void;
  onOpenClient: (estabId: string, initialTab?: 'anexos' | 'checklist' | 'visitas') => void;
  onGenerateVisitaPdf: (visita: Visita, estab: Estab) => void;
  /** Filtros controlados pelo App (auditoria de UX, #1/#2): o estado
   *  vive no App para sobreviver à troca de seção — a página não é
   *  remontada do zero ao voltar para ela. */
  filtros: CalendarioFiltros;
  onFiltrosChange: (patch: Partial<CalendarioFiltros>) => void;
}

type ViewMode = 'lista' | 'mensal';
type UrgencyFilter = 'alertas_60' | 'vencidos' | '30_dias' | '60_dias' | 'todos';
type OriginFilter = 'todos' | ValidadeAlertOrigin;

/** Filtros do Calendário + Vencimentos (tela única após a fusão). */
export interface CalendarioFiltros {
  viewMode: ViewMode;
  urgency: UrgencyFilter;
  originFilter: OriginFilter;
  clientFilter: string;
  includeArchived: boolean;
  searchQuery: string;
  calYear: number;
  calMonth: number; // 0..11
  selectedDayISO: string;
}

/** Valores iniciais dos filtros (mês atual, dia de hoje, lista de alertas de 60 dias). */
export function filtrosIniciaisCalendario(): CalendarioFiltros {
  const hoje = new Date();
  const y = hoje.getFullYear();
  const m = String(hoje.getMonth() + 1).padStart(2, '0');
  const d = String(hoje.getDate()).padStart(2, '0');
  return {
    viewMode: 'lista',
    urgency: 'alertas_60',
    originFilter: 'todos',
    clientFilter: '__todos__',
    includeArchived: false,
    searchQuery: '',
    calYear: y,
    calMonth: hoje.getMonth(),
    selectedDayISO: `${y}-${m}-${d}`,
  };
}

const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const WEEKDAYS_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function CalendarioPage({
  estabs,
  anexos,
  checklist,
  visitas,
  loading,
  onOpenAnexo,
  onOpenClient,
  onGenerateVisitaPdf,
  filtros,
  onFiltrosChange,
}: CalendarioPageProps) {
  const {
    viewMode,
    urgency,
    originFilter,
    clientFilter,
    includeArchived,
    searchQuery,
    calYear,
    calMonth,
    selectedDayISO,
  } = filtros;
  const atualizar = (patch: Partial<CalendarioFiltros>) => onFiltrosChange(patch);

  const estabMap = useMemo(() => new Map(estabs.map((e) => [e.id, e])), [estabs]);

  const allAlerts = useMemo(
    () => collectValidadeAlerts(estabs, anexos, checklist),
    [estabs, anexos, checklist]
  );

  const visibleAlerts = useMemo(() => {
    return allAlerts.filter((item) => {
      if (!includeArchived && item.estabArquivado) return false;
      if (originFilter !== 'todos' && item.origem !== originFilter) return false;
      if (clientFilter !== '__todos__' && item.estabId !== clientFilter) return false;
      if (urgency === 'alertas_60' && item.days > 60) return false;
      if (urgency === 'vencidos' && item.days >= 0) return false;
      if (urgency === '30_dias' && (item.days < 0 || item.days > 30)) return false;
      if (urgency === '60_dias' && (item.days <= 30 || item.days > 60)) return false;

      return matchesAccentInsensitive(searchQuery, [
        item.titulo,
        item.subtitulo,
        item.estabNome,
        formatDateBR(item.validade),
      ]);
    });
  }, [allAlerts, includeArchived, originFilter, clientFilter, urgency, searchQuery]);

  const activeAlertsPool = useMemo(
    () => allAlerts.filter((item) => !item.estabArquivado),
    [allAlerts]
  );

  const vencidosTotal = activeAlertsPool.filter((i) => i.days < 0).length;
  const ate30Total = activeAlertsPool.filter((i) => i.days >= 0 && i.days <= 30).length;
  const de31a60Total = activeAlertsPool.filter((i) => i.days > 30 && i.days <= 60).length;

  // Calendar grid computation
  const calendarData = useMemo(() => {
    const firstDay = new Date(calYear, calMonth, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const cells: Array<{ iso: string | null; day: number | null }> = [];

    for (let i = 0; i < startWeekday; i += 1) {
      cells.push({ iso: null, day: null });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const m = String(calMonth + 1).padStart(2, '0');
      const d = String(day).padStart(2, '0');
      cells.push({ iso: `${calYear}-${m}-${d}`, day });
    }

    const alertsByDate = new Map<string, ValidadeAlertItem[]>();
    for (const alert of allAlerts) {
      if (!includeArchived && alert.estabArquivado) continue;
      if (clientFilter !== '__todos__' && alert.estabId !== clientFilter) continue;
      const list = alertsByDate.get(alert.validade) ?? [];
      list.push(alert);
      alertsByDate.set(alert.validade, list);
    }

    const visitasByDate = new Map<string, Visita[]>();
    for (const v of visitas) {
      const cliente = estabMap.get(v.estabId);
      if (!includeArchived && cliente?.arquivado) continue;
      if (clientFilter !== '__todos__' && v.estabId !== clientFilter) continue;
      const list = visitasByDate.get(v.data) ?? [];
      list.push(v);
      visitasByDate.set(v.data, list);
    }

    return { cells, alertsByDate, visitasByDate };
  }, [calYear, calMonth, allAlerts, visitas, includeArchived, clientFilter, estabMap]);

  const selectedDayAlerts = calendarData.alertsByDate.get(selectedDayISO) ?? [];
  const selectedDayVisitas = calendarData.visitasByDate.get(selectedDayISO) ?? [];

  const handlePrevMonth = () => {
    if (calMonth === 0) {
      atualizar({ calYear: calYear - 1, calMonth: 11 });
    } else {
      atualizar({ calMonth: calMonth - 1 });
    }
  };

  const handleNextMonth = () => {
    if (calMonth === 11) {
      atualizar({ calYear: calYear + 1, calMonth: 0 });
    } else {
      atualizar({ calMonth: calMonth + 1 });
    }
  };

  const handleOpenAlert = (item: ValidadeAlertItem) => {
    if (item.origem === 'anexo' && item.anexo) {
      onOpenAnexo(item.anexo);
    } else {
      onOpenClient(item.estabId, 'checklist');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-6 border-b border-[#E8D5CC] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Controle Unificado de Validades e Agenda Técnica
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">
            Calendário e vencimentos
          </h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            Validades de anexos e itens do checklist documental (vencidos e a vencer em até 60
            dias), além das visitas técnicas agendadas ou concluídas.
          </p>
        </div>

        {/* View Toggle */}
        <div
          role="tablist"
          aria-label="Modo de visualização do calendário"
          className="inline-flex rounded-md border border-[#CDA08C] bg-[#FAF7F1] p-0.5 self-start shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'lista'}
            onClick={() => atualizar({ viewMode: 'lista' })}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              viewMode === 'lista'
                ? 'bg-[#1B3A2E] text-[#FAF7F1]'
                : 'text-[#5C4F44] hover:text-[#1B3A2E]'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Lista de vencimentos</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'mensal'}
            onClick={() => atualizar({ viewMode: 'mensal' })}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              viewMode === 'mensal'
                ? 'bg-[#1B3A2E] text-[#FAF7F1]'
                : 'text-[#5C4F44] hover:text-[#1B3A2E]'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            <span>Grade mensal</span>
          </button>
        </div>
      </div>

      {/* Urgency Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => {
            atualizar({ viewMode: 'lista', urgency: 'vencidos' });
          }}
          className={`text-left p-4 rounded-lg border transition-colors ${
            viewMode === 'lista' && urgency === 'vencidos'
              ? 'bg-[#F7E8E6] border-[#8F2D2D]'
              : 'bg-[#FAF7F1] border-[#E8D5CC] hover:border-[#CDA08C]'
          }`}
        >
          <p className="text-xs text-[#8C7B6E]">
            <span className="sm:hidden">Vencidos</span>
            <span className="hidden sm:inline">Vencidos (anexos + checklist)</span>
          </p>
          <p
            className={`mt-1.5 text-2xl font-semibold tabular-nums ${
              vencidosTotal > 0 ? 'text-[#8F2D2D]' : 'text-[#2F5240]'
            }`}
          >
            {vencidosTotal}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            atualizar({ viewMode: 'lista', urgency: '30_dias' });
          }}
          className={`text-left p-4 rounded-lg border transition-colors ${
            viewMode === 'lista' && urgency === '30_dias'
              ? 'bg-[#F6ECE6] border-[#B07A63]'
              : 'bg-[#FAF7F1] border-[#E8D5CC] hover:border-[#CDA08C]'
          }`}
        >
          <p className="text-xs text-[#8C7B6E]">Vencendo em até 30 dias</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#B07A63]">
            {ate30Total}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            atualizar({ viewMode: 'lista', urgency: '60_dias' });
          }}
          className={`text-left p-4 rounded-lg border transition-colors ${
            viewMode === 'lista' && urgency === '60_dias'
              ? 'bg-[#F6ECE6] border-[#B07A63]'
              : 'bg-[#FAF7F1] border-[#E8D5CC] hover:border-[#CDA08C]'
          }`}
        >
          <p className="text-xs text-[#8C7B6E]">Vencendo entre 31 e 60 dias</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#8A5641]">
            {de31a60Total}
          </p>
        </button>
      </div>

      {/* Filters Row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        {viewMode === 'lista' && (
          <>
            <div className="md:col-span-3 relative">
              <Search className="w-4 h-4 text-[#8C7B6E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <label htmlFor="calendario-search" className="sr-only">
                Buscar documento ou cliente
              </label>
              <input
                id="calendario-search"
                type="search"
                value={searchQuery}
                onChange={(e) => atualizar({ searchQuery: e.target.value })}
                placeholder="Buscar documento, item ou cliente..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/75"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="calendario-urgency" className="sr-only">
                Filtrar por prazo
              </label>
              <select
                id="calendario-urgency"
                value={urgency}
                onChange={(e) => atualizar({ urgency: e.target.value as UrgencyFilter })}
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
              >
                <option value="alertas_60">Alertas (vencidos e até 60 dias)</option>
                <option value="vencidos">Somente vencidos</option>
                <option value="30_dias">Vencendo em até 30 dias</option>
                <option value="60_dias">Vencendo entre 31 e 60 dias</option>
                <option value="todos">Todos com validade</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="calendario-origem" className="sr-only">
                Filtrar por origem
              </label>
              <select
                id="calendario-origem"
                value={originFilter}
                onChange={(e) => atualizar({ originFilter: e.target.value as OriginFilter })}
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
              >
                <option value="todos">Anexos e Checklist</option>
                <option value="anexo">Somente Anexos</option>
                <option value="checklist">Somente Checklist</option>
              </select>
            </div>
          </>
        )}

        <div className={viewMode === 'lista' ? 'md:col-span-2' : 'md:col-span-5'}>
          <label htmlFor="calendario-client" className="sr-only">
            Filtrar por cliente
          </label>
          <select
            id="calendario-client"
            value={clientFilter}
            onChange={(e) => atualizar({ clientFilter: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="__todos__">Todos os clientes</option>
            {estabs.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
                {e.arquivado ? ' (Arquivado)' : ''}
              </option>
            ))}
          </select>
        </div>

        <label
          className={`${
            viewMode === 'lista' ? 'md:col-span-2' : 'md:col-span-4'
          } flex items-center gap-2 text-xs text-[#5C4F44] cursor-pointer select-none`}
        >
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(e) => atualizar({ includeArchived: e.target.checked })}
            className="rounded border-[#CDA08C] accent-[#1B3A2E]"
          />
          <span>Incluir arquivados</span>
        </label>
      </div>

      {/* VIEW 1: Unified Expirations List */}
      {viewMode === 'lista' && (
        <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
          {loading ? (
            <div className="p-8 text-sm text-[#8C7B6E]">Carregando validades...</div>
          ) : visibleAlerts.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <p className="text-base font-medium text-[#2F5240]">
                Nenhum vencimento encontrado para este filtro.
              </p>
              <p className="text-xs text-[#8C7B6E]">
                Ajuste o período, a origem ou o estabelecimento selecionado para ampliar a busca.
              </p>
            </div>
          ) : (
            visibleAlerts.map((item) => (
              <div
                key={item.alertId}
                className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-[#FAF7F1]/75 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded ${
                        item.origem === 'anexo'
                          ? 'bg-[#EFE4D6] text-[#1B3A2E]'
                          : 'bg-[#4A7A60] text-[#FAF7F1]'
                      }`}
                    >
                      {item.origem === 'anexo' ? 'Anexo' : 'Checklist'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenAlert(item)}
                      className="text-left text-sm font-semibold text-[#1A1A18] hover:text-[#1B3A2E] hover:underline truncate max-w-full"
                    >
                      {item.titulo}
                    </button>
                    {item.estabArquivado && <ArquivadoBadge />}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8C7B6E]">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenClient(
                          item.estabId,
                          item.origem === 'checklist' ? 'checklist' : 'anexos'
                        )
                      }
                      className="text-[#1B3A2E] hover:underline font-medium"
                    >
                      {item.estabNome}
                    </button>
                    <span aria-hidden="true">·</span>
                    <span>{item.subtitulo}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums font-medium text-[#5C4F44]">
                      Validade: {formatDateBR(item.validade)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <ValidadeBadge
                    status={item.status}
                    detailText={describeDaysDelta(item.days)}
                  />
                  <button
                    type="button"
                    onClick={() => handleOpenAlert(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap"
                  >
                    {item.origem === 'anexo' ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Abrir</span>
                      </>
                    ) : (
                      <>
                        <ClipboardList className="w-3.5 h-3.5" />
                        <span>Checklist</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* VIEW 2: Monthly Calendar Grid */}
      {viewMode === 'mensal' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Calendar Grid */}
          <div className="lg:col-span-8 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] overflow-hidden">
            <div className="px-4 py-3 bg-[#EFE4D6]/60 border-b border-[#E8D5CC] flex items-center justify-between">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Mês anterior"
                title="Mês anterior"
                className="p-1.5 rounded border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#FAF7F1]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h2 className="text-xl font-semibold text-[#1B3A2E]">
                {MONTH_NAMES_PT[calMonth]} de {calYear}
              </h2>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Próximo mês"
                title="Próximo mês"
                className="p-1.5 rounded border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#FAF7F1]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 border-b border-[#E8D5CC] bg-[#FAF7F1] text-center text-xs font-semibold text-[#6E5E52]">
              {WEEKDAYS_PT.map((dayName) => (
                <div key={dayName} className="py-2">
                  {dayName}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-[#E8D5CC]">
              {calendarData.cells.map((cell, idx) => {
                if (!cell.iso || cell.day === null) {
                  return <div key={`empty-${idx}`} className="min-h-[56px] bg-[#FAF7F1]/40" />;
                }
                const dayAlerts = calendarData.alertsByDate.get(cell.iso) ?? [];
                const dayVisitas = calendarData.visitasByDate.get(cell.iso) ?? [];
                const isSelected = selectedDayISO === cell.iso;
                const hasVencido = dayAlerts.some((a) => a.status === 'vencido');
                const hasVencendo = dayAlerts.some((a) => a.status === 'vencendo');

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => atualizar({ selectedDayISO: cell.iso! })}
                    className={`min-h-[64px] p-1.5 text-left flex flex-col justify-between transition-colors ${
                      isSelected
                        ? 'bg-[#EFE4D6]/85 ring-1 ring-inset ring-[#1B3A2E]'
                        : 'hover:bg-[#FAF7F1]'
                    }`}
                  >
                    <span className="text-xs font-semibold tabular-nums text-[#1A1A18]">
                      {cell.day}
                    </span>

                    <div className="space-y-0.5 w-full">
                      {dayAlerts.length > 0 && (
                        <span
                          title={dayAlerts.map((a) => a.titulo).join(', ')}
                          className={`block text-[10px] leading-tight px-1 py-0.5 rounded truncate font-medium ${
                            hasVencido
                              ? 'bg-[#F7E8E6] text-[#8F2D2D]'
                              : hasVencendo
                                ? 'bg-[#F6ECE6] text-[#8A5641]'
                                : 'bg-[#4A7A60] text-[#FAF7F1]'
                          }`}
                        >
                          {dayAlerts.length} venc.
                        </span>
                      )}
                      {dayVisitas.length > 0 && (
                        <span
                          title={dayVisitas
                            .map((v) => estabMap.get(v.estabId)?.nome ?? v.tipo)
                            .join(', ')}
                          className="block text-[10px] leading-tight px-1 py-0.5 rounded truncate font-medium bg-[#1B3A2E] text-[#FAF7F1]"
                        >
                          {dayVisitas.length}{' '}
                          {dayVisitas.length === 1 ? 'visita' : 'visitas'}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Day Detail Panel */}
          <aside className="lg:col-span-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-4 space-y-4">
            <div className="pb-3 border-b border-[#E8D5CC]">
              <p className="text-xs text-[#8C7B6E]">Eventos da data</p>
              <h3 className="text-lg font-semibold text-[#1B3A2E] tabular-nums">
                {formatDateBR(selectedDayISO)}
              </h3>
            </div>

            {selectedDayAlerts.length === 0 && selectedDayVisitas.length === 0 ? (
              <p className="text-xs text-[#8C7B6E] py-4">
                Nenhum vencimento ou visita técnica registrada para {formatDateBR(selectedDayISO)}.
              </p>
            ) : (
              <div className="space-y-4">
                {selectedDayAlerts.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#1B3A2E]">
                      Validades ({selectedDayAlerts.length})
                    </p>
                    {selectedDayAlerts.map((item) => (
                      <div
                        key={item.alertId}
                        className="p-2.5 rounded border border-[#E8D5CC] bg-[#FAF7F1] space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#1A1A18] truncate">
                            {item.titulo}
                          </span>
                          <ValidadeBadge status={item.status} />
                        </div>
                        <p className="text-[#6E5E52]">
                          {item.estabNome} · {item.origem === 'anexo' ? 'Anexo' : 'Checklist'}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleOpenAlert(item)}
                          className="text-[#1B3A2E] underline underline-offset-2 font-medium"
                        >
                          {item.origem === 'anexo' ? 'Visualizar anexo' : 'Abrir checklist'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {selectedDayVisitas.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#1B3A2E]">
                      Visitas técnicas ({selectedDayVisitas.length})
                    </p>
                    {selectedDayVisitas.map((v) => {
                      const cliente = estabMap.get(v.estabId);
                      return (
                        <div
                          key={v.id}
                          className="p-2.5 rounded border border-[#E8D5CC] bg-[#FAF7F1] space-y-1.5 text-xs"
                        >
                          <p className="font-semibold text-[#1B3A2E]">
                            {cliente?.nome ?? 'Cliente'}
                          </p>
                          <p className="text-[#6E5E52]">
                            {v.tipo} · {v.status} ·{' '}
                            {(() => {
                              const pct = resumoAvaliacaoChecklist(v.itens).pctConformidade;
                              return pct === null
                                ? 'sem % (nada julgado C/NC)'
                                : `${pct.toFixed(1).replace('.', ',')}% (N/A fora do denominador)`;
                            })()}
                          </p>
                          {cliente && (
                            <button
                              type="button"
                              onClick={() => onGenerateVisitaPdf(v, cliente)}
                              className="inline-flex items-center gap-1 text-[#1B3A2E] underline underline-offset-2 font-medium"
                            >
                              <FileText className="w-3 h-3" />
                              <span>Abrir relatório PDF</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
