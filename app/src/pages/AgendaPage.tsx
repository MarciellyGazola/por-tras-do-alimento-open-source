import { useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Circle, Edit3, Plus, Repeat } from 'lucide-react';
import type { Agenda, Rotina } from '../types/domain';
import { formatDateBR, toISODateLocal } from '../utils/date';
import { ordenarAgenda } from '../services/agendaLogic';

interface AgendaPageProps {
  agenda: Agenda[];
  rotinas: Rotina[];
  loading: boolean;
  onNewAgenda: () => void;
  onEditAgenda: (agenda: Agenda) => void;
  onToggleFeito: (id: string, feito: boolean) => void;
  onNewRotina: () => void;
  onEditRotina: (rotina: Rotina) => void;
}

type AgendaFilter = 'todos' | 'pendentes' | 'concluidos';

export function AgendaPage({
  agenda,
  rotinas,
  loading,
  onNewAgenda,
  onEditAgenda,
  onToggleFeito,
  onNewRotina,
  onEditRotina,
}: AgendaPageProps) {
  const [filtro, setFiltro] = useState<AgendaFilter>('todos');

  const hojeISO = toISODateLocal(new Date());

  const rotinaMap = useMemo(() => new Map(rotinas.map((r) => [r.id, r])), [rotinas]);

  // Auditoria de UX, #6: no filtro "Todos", os pendentes vêm primeiro —
  // quem abre a agenda quer ver o que falta fazer, não o que já fez.
  const filteredAgenda = useMemo(
    () => ordenarAgenda(agenda, filtro),
    [agenda, filtro]
  );

  const sortedRotinas = useMemo(
    () =>
      [...rotinas].sort(
        (a, b) =>
          (a.inicio ?? '99:99').localeCompare(b.inicio ?? '99:99') ||
          a.titulo.localeCompare(b.titulo, 'pt-BR')
      ),
    [rotinas]
  );

  const pendentesCount = agenda.filter((a) => !a.feito).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Compromissos e rotina mensal
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">Agenda</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            Compromissos do dia a dia e rotinas que se repetem, como a rotina mensal
            de acompanhamento dos clientes.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewAgenda}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Novo compromisso</span>
        </button>
      </div>

      {/* Compromissos */}
      <section aria-labelledby="agenda-compromissos-title" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="agenda-compromissos-title"
            className="text-xl font-semibold text-[#1B3A2E]"
          >
            Compromissos
          </h2>
          <div className="flex gap-2">
            {(
              [
                ['todos', 'Todos'],
                ['pendentes', 'Pendentes'],
                ['concluidos', 'Concluídos'],
              ] as Array<[AgendaFilter, string]>
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFiltro(value)}
                aria-pressed={filtro === value}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                  filtro === value
                    ? 'bg-[#1B3A2E] text-[#FAF7F1] border-[#1B3A2E]'
                    : 'bg-[#FAF7F1] text-[#1A1A18] border-[#CDA08C] hover:bg-[#EFE4D6]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-[#8C7B6E] tabular-nums">
          {pendentesCount} compromisso{pendentesCount === 1 ? '' : 's'} pendente
          {pendentesCount === 1 ? '' : 's'}
        </p>

        <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
          {loading ? (
            <div className="p-8 text-sm text-[#8C7B6E]">Carregando agenda...</div>
          ) : filteredAgenda.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <CalendarDays className="w-8 h-8 text-[#B07A63] mx-auto" />
              <p className="text-base font-medium text-[#1B3A2E]">
                Nenhum compromisso encontrado.
              </p>
              <p className="text-xs text-[#8C7B6E]">
                Registre um novo compromisso ou ajuste o filtro acima.
              </p>
              <button
                type="button"
                onClick={onNewAgenda}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo compromisso</span>
              </button>
            </div>
          ) : (
            filteredAgenda.map((item) => {
              const isHoje = item.dia === hojeISO;
              const isVencido = !item.feito && item.dia < hojeISO;
              const rotina = item.rotinaId ? rotinaMap.get(item.rotinaId) : undefined;
              return (
                <div
                  key={item.id}
                  className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF7F1]/75 transition-colors ${
                    item.feito ? 'opacity-70' : ''
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onToggleFeito(item.id, !item.feito)}
                      aria-label={
                        item.feito
                          ? `Marcar "${item.titulo}" como pendente`
                          : `Marcar "${item.titulo}" como feito`
                      }
title={
                        item.feito
                          ? `Marcar "${item.titulo}" como pendente`
                          : `Marcar "${item.titulo}" como feito`
                      }
                      className="mt-0.5 shrink-0 text-[#1B3A2E] hover:text-[#B07A63] transition-colors"
                    >
                      {item.feito ? (
                        <CheckCircle2 className="w-5 h-5 text-[#4A7A60]" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-base font-semibold text-[#1B3A2E] ${
                            item.feito ? 'line-through' : ''
                          }`}
                        >
                          {item.titulo}
                        </span>
                        {isHoje && !item.feito && (
                          <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#F6ECE6] text-[#8A5641]">
                            Hoje
                          </span>
                        )}
                        {isVencido && (
                          <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#F7E8E6] text-[#8F2D2D]">
                            Vencido
                          </span>
                        )}
                        {item.feito && (
                          <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#4A7A60] text-[#FAF7F1]">
                            Feito
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5E52] tabular-nums">
                        <span className="font-medium text-[#1A1A18]">
                          {formatDateBR(item.dia)}
                        </span>
                        {item.inicio && (
                          <span>
                            {item.inicio}
                            {item.fim ? ` – ${item.fim}` : ''}
                          </span>
                        )}
                        {item.area && <span>{item.area}</span>}
                        {rotina && (
                          <span className="inline-flex items-center gap-1 text-[#8A5641]">
                            <Repeat className="w-3 h-3" />
                            {rotina.titulo}
                          </span>
                        )}
                      </div>
                      {item.obs && (
                        <p className="text-xs text-[#6E5E52] line-clamp-2">{item.obs}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 pl-8 sm:pl-0">
                    <button
                      type="button"
                      onClick={() => onEditAgenda(item)}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Rotinas */}
      <section aria-labelledby="agenda-rotinas-title" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="agenda-rotinas-title"
            className="text-xl font-semibold text-[#1B3A2E]"
          >
            Rotinas
          </h2>
          <button
            type="button"
            onClick={onNewRotina}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nova rotina</span>
          </button>
        </div>

        <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
          {loading ? (
            <div className="p-8 text-sm text-[#8C7B6E]">Carregando rotinas...</div>
          ) : sortedRotinas.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Repeat className="w-7 h-7 text-[#B07A63] mx-auto" />
              <p className="text-sm font-medium text-[#1B3A2E]">
                Nenhuma rotina cadastrada.
              </p>
              <p className="text-xs text-[#8C7B6E]">
                Cadastre rotinas que se repetem, como a visita mensal de acompanhamento.
              </p>
            </div>
          ) : (
            sortedRotinas.map((rotina) => (
              <div
                key={rotina.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF7F1]/75 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold text-[#1B3A2E]">
                      {rotina.titulo}
                    </span>
                    {rotina.inicio && (
                      <span className="text-xs font-medium tabular-nums text-[#1A1A18]">
                        {rotina.inicio}
                      </span>
                    )}
                    {rotina.area && (
                      <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#F6ECE6] text-[#8A5641]">
                        {rotina.area}
                      </span>
                    )}
                  </div>
                  {rotina.obs && (
                    <p className="text-xs text-[#6E5E52] line-clamp-2">{rotina.obs}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditRotina(rotina)}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Editar</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
