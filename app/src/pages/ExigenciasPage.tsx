import { useMemo, useState } from 'react';
import { Search, Plus, FileWarning, FileText } from 'lucide-react';
import {
  EXIGENCIA_STATUSES,
  type Estab,
  type Exigencia,
  type ExigenciaStatus,
  type Resposta,
} from '../types/domain';
import { matchesAccentInsensitive } from '../utils/search';
import { formatDateBR } from '../utils/date';
import {
  EXIGENCIA_STATUS_LABELS,
  RESPOSTA_STATUS_LABELS,
  descreverDistanciaPrazo,
} from '../utils/exigencias';
import { pluralizar } from '../utils/pluralizar';
import { ExigenciaStatusBadge } from '../components/ExigenciaBadges';

interface ExigenciasPageProps {
  estabs: Estab[];
  exigencias: Exigencia[];
  respostas: Resposta[];
  loading: boolean;
  loadError: string | null;
  onNewExigencia: () => void;
  onOpenExigencia: (exigenciaId: string) => void;
}

export function ExigenciasPage({
  estabs,
  exigencias,
  respostas,
  loading,
  loadError,
  onNewExigencia,
  onOpenExigencia,
}: ExigenciasPageProps) {
  const [statusFilter, setStatusFilter] = useState<'todas' | ExigenciaStatus>('todas');
  const [estabFilter, setEstabFilter] = useState<string>('todos');
  const [query, setQuery] = useState('');

  const estabMap = new Map(estabs.map((e) => [e.id, e]));
  const respostasByExigencia = useMemo(() => {
    const map = new Map<string, Resposta[]>();
    for (const r of respostas) {
      const list = map.get(r.exigenciaId) ?? [];
      list.push(r);
      map.set(r.exigenciaId, list);
    }
    return map;
  }, [respostas]);

  const openCount = useMemo(
    () => exigencias.filter((e) => e.status !== 'encerrada').length,
    [exigencias]
  );

  const filtered = useMemo(() => {
    return exigencias.filter((exigencia) => {
      if (statusFilter !== 'todas' && exigencia.status !== statusFilter) return false;
      if (estabFilter !== 'todos' && exigencia.estabId !== estabFilter) return false;
      const estab = estabMap.get(exigencia.estabId);
      return matchesAccentInsensitive(query, [
        exigencia.titulo,
        exigencia.numero,
        exigencia.origem,
        exigencia.classificacao,
        estab?.nome,
        estab?.cidade,
      ]);
    });
    // estabMap é reconstruído a cada render a partir de `estabs` (estável).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exigencias, statusFilter, estabFilter, query]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Módulo SIM · Resposta a exigências
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">Exigências</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            RNCs, ofícios e autos de infração: foto/PDF, minuta em rascunho, aprovação
            da RT e registro do envio manual ao órgão. Nada é enviado ao SIM
            automaticamente.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewExigencia}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Registrar exigência</span>
        </button>
      </div>

      {loadError && (
        <div
          role="alert"
          className="p-4 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]"
        >
          <p className="font-semibold">Não foi possível carregar as exigências</p>
          <p className="text-xs mt-0.5">{loadError}</p>
          <p className="text-xs mt-1">
            Se a migração 002 ainda não foi aplicada no Supabase, as tabelas
            &ldquo;exigencias&rdquo; e &ldquo;respostas&rdquo; não existem — o restante do
            sistema continua funcionando.
          </p>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8C7B6E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="exigencias-search" className="sr-only">
            Buscar exigências por título, número, órgão ou estabelecimento
          </label>
          <input
            id="exigencias-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por título, número, órgão ou estabelecimento..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/75"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="shrink-0">
            <label htmlFor="exigencias-status-filter" className="sr-only">
              Filtrar por status
            </label>
            <select
              id="exigencias-status-filter"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'todas' | ExigenciaStatus)
              }
              className="w-full sm:w-44 px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
            >
              <option value="todas">Todos os status ({exigencias.length})</option>
              {EXIGENCIA_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {EXIGENCIA_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>

          <div className="shrink-0">
            <label htmlFor="exigencias-estab-filter" className="sr-only">
              Filtrar por estabelecimento
            </label>
            <select
              id="exigencias-estab-filter"
              value={estabFilter}
              onChange={(e) => setEstabFilter(e.target.value)}
              className="w-full sm:w-56 px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
            >
              <option value="todos">Todos os estabelecimentos</option>
              {estabs
                .filter((e) => !e.arquivado)
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nome}
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      <p className="text-xs text-[#8C7B6E] tabular-nums">
        {openCount} exigência{openCount === 1 ? '' : 's'} em aberto
        {exigencias.length > openCount &&
          ` · ${exigencias.length - openCount} encerrada${exigencias.length - openCount === 1 ? '' : 's'}`}
      </p>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-24 rounded-lg bg-[#EFE4D6]/50 border border-[#E8D5CC] animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-10 text-center space-y-3">
          <FileWarning className="w-8 h-8 text-[#B07A63] mx-auto" />
          <p className="text-base font-medium text-[#1B3A2E]">
            {query || statusFilter !== 'todas' || estabFilter !== 'todos'
              ? 'Nenhuma exigência encontrada para os filtros aplicados.'
              : 'Nenhuma exigência registrada.'}
          </p>
          <p className="text-xs text-[#8C7B6E] max-w-md mx-auto">
            Registre a foto ou o PDF da exigência recebida do órgão para acompanhar
            prazo, minuta e envio.
          </p>
          {query === '' && statusFilter === 'todas' && estabFilter === 'todos' && (
            <button
              type="button"
              onClick={onNewExigencia}
              className="mt-2 px-4 py-2 text-sm rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
            >
              Registrar primeira exigência
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
          {filtered.map((exigencia) => {
            const estab = estabMap.get(exigencia.estabId);
            const minutas = respostasByExigencia.get(exigencia.id) ?? [];
            const ultimaMinuta = minutas[0];
            return (
              <article
                key={exigencia.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAF7F1]/70 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenExigencia(exigencia.id)}
                      className="text-left text-lg font-semibold text-[#1B3A2E] hover:text-[#B07A63] transition-colors"
                    >
                      {exigencia.titulo ?? exigencia.numero ?? 'Exigência sem título'}
                    </button>
                    <ExigenciaStatusBadge status={exigencia.status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6E5E52]">
                    <span className="font-medium text-[#1A1A18]">
                      {estab?.nome ?? 'Estabelecimento não localizado'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{exigencia.origem}</span>
                    {exigencia.numero && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{exigencia.numero}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Recebida em {formatDateBR(exigencia.dataRecebimento)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#8C7B6E]">
                    {exigencia.prazo ? (
                      <span className="tabular-nums">
                        Prazo: {formatDateBR(exigencia.prazo)} (
                        {descreverDistanciaPrazo(exigencia.prazo)})
                      </span>
                    ) : (
                      <span>Sem prazo</span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" />
                      {minutas.length === 0
                        ? 'Sem minuta'
                        : `${pluralizar(minutas.length, 'minuta pronta', 'minutas prontas')}${ultimaMinuta ? ` · ${RESPOSTA_STATUS_LABELS[ultimaMinuta.status].toLowerCase()}` : ''}`}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenExigencia(exigencia.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap"
                  >
                    Abrir exigência
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
