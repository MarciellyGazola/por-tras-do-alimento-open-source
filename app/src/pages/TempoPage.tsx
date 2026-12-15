import { useMemo, useState } from 'react';
import { Clock, Edit3, Plus } from 'lucide-react';
import type { Estab, Financeiro, Tempo } from '../types/domain';
import { formatDateBR } from '../utils/date';
import { formatarValorBRL } from '../services/financeiroLogic';
import { cruzarHorasFaturado } from '../services/dossieLogic';

interface TempoPageProps {
  estabs: Estab[];
  tempo: Tempo[];
  // §76 (A31): cobranças p/ a faixa horas×faturado (visão interna).
  financeiro?: Financeiro[];
  loading: boolean;
  /** Achado 3: recebe o cliente do filtro atual (undefined = todos) para
   *  pré-preencher o cliente do novo registro. */
  onNewTempo: (estabId?: string) => void;
  onEditTempo: (tempo: Tempo) => void;
  /** Achado 5: o nome do cliente em cada registro abre a ficha dele. */
  onOpenClient?: (
    estabId: string,
    initialTab?: 'anexos' | 'checklist' | 'visitas'
  ) => void;
}

function formatNumeroBR(valor: number): string {
  return valor.toFixed(2).replace('.', ',');
}

export function TempoPage({
  estabs,
  tempo,
  financeiro,
  loading,
  onNewTempo,
  onEditTempo,
  onOpenClient,
}: TempoPageProps) {
  const [clientFilter, setClientFilter] = useState('__todos__');
  const [mesFilter, setMesFilter] = useState('');
  // Achado 3: o novo registro já nasce com o cliente do filtro atual.
  const handleNewTempo = () =>
    onNewTempo(clientFilter === '__todos__' ? undefined : clientFilter);

  const estabMap = useMemo(() => new Map(estabs.map((e) => [e.id, e])), [estabs]);

  const mesesDisponiveis = useMemo(() => {
    const meses = new Set<string>();
    for (const t of tempo) {
      meses.add(t.data.slice(0, 7));
    }
    return [...meses].sort().reverse();
  }, [tempo]);

  const filtered = useMemo(() => {
    return tempo
      .filter((t) => {
        if (clientFilter !== '__todos__' && t.estabId !== clientFilter) return false;
        if (mesFilter && t.data.slice(0, 7) !== mesFilter) return false;
        return true;
      })
      .sort((a, b) => b.data.localeCompare(a.data));
  }, [tempo, clientFilter, mesFilter]);

  const totais = useMemo(() => {
    let horas = 0;
    let km = 0;
    let valor = 0;
    for (const t of filtered) {
      horas += t.horas;
      km += t.km;
      valor += t.valor;
    }
    return { horas, km, valor };
  }, [filtered]);

  // §76 (A31): cruzamento no mês filtrado (ou período todo).
  const cruzado = cruzarHorasFaturado(
    tempo,
    financeiro ?? [],
    estabs,
    mesFilter ? `${mesFilter}-01` : null,
    mesFilter ? `${mesFilter}-31` : null
  ).filter((l) => clientFilter === '__todos__' || l.estabId === clientFilter);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Horas, deslocamentos e valores por cliente
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">Controle de tempo</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            Registro de horas trabalhadas, quilômetros rodados e valor por atividade.
            O valor é calculado automaticamente a partir das premissas
            (horas × hora técnica + km × valor do km).
          </p>
        </div>

        <button
          type="button"
          onClick={handleNewTempo}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Novo registro</span>
        </button>
      </div>

      {/* Totais */}
      <div className="grid grid-cols-3 gap-4">
        <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
          <p className="text-xs text-[#8C7B6E]">Horas</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#2F5240]">
            {formatNumeroBR(totais.horas)} h
          </p>
        </div>
        <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
          <p className="text-xs text-[#8C7B6E]">Quilômetros</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#B07A63]">
            {formatNumeroBR(totais.km)} km
          </p>
        </div>
        <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
          <p className="text-xs text-[#8C7B6E]">Valor</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#4A7A60]">
            {formatarValorBRL(totais.valor)}
          </p>
        </div>
      </div>

      {/* §76 (A31) faixa horas × faturado × recebido (interna) */}
      {cruzado.length > 0 && (
        <section className="rounded-lg bg-white border border-[#E8D5CC] p-4">
          <h2 className="text-base font-semibold text-[#1B3A2E]">
            Horas × faturado × recebido{mesFilter ? ` — ${mesFilter}` : ''}
          </h2>
          <ul className="mt-2 space-y-1 text-sm">
            {cruzado.map((l) => (
              <li key={l.estabId} className="flex flex-wrap gap-x-3">
                <span className="font-medium">{l.estabNome}</span>
                <span className="tabular-nums">{l.horas.toLocaleString('pt-BR')} h</span>
                <span className="tabular-nums">faturado {formatarValorBRL(l.faturado)}</span>
                <span className="tabular-nums">recebido {formatarValorBRL(l.recebido)}</span>
                <span className="tabular-nums">
                  {l.recebidoPorHora === null
                    ? 'R$/h —'
                    : `${formatarValorBRL(l.recebidoPorHora)}/h recebido`}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-[#8C7B6E]">
            Detalhe e semântica do período no Financeiro. Sem hora
            registrada, R$/h não é calculado.
          </p>
        </section>
      )}

      {/* Filtros */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label htmlFor="tempo-client-filter" className="sr-only">
            Filtrar por cliente
          </label>
          <select
            id="tempo-client-filter"
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="__todos__">Todos os clientes</option>
            {estabs.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="tempo-mes-filter" className="sr-only">
            Filtrar por mês
          </label>
          <select
            id="tempo-mes-filter"
            value={mesFilter}
            onChange={(e) => setMesFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="">Todos os meses</option>
            {mesesDisponiveis.map((mes) => {
              const [ano, mesNum] = mes.split('-');
              return (
                <option key={mes} value={mes}>
                  {mesNum}/{ano}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {/* Lista */}
      <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
        {loading ? (
          <div className="p-8 text-sm text-[#8C7B6E]">Carregando registros...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Clock className="w-8 h-8 text-[#B07A63] mx-auto" />
            <p className="text-base font-medium text-[#1B3A2E]">
              Nenhum registro encontrado.
            </p>
            <p className="text-xs text-[#8C7B6E]">
              Registre horas e deslocamentos ou ajuste os filtros acima.
            </p>
            <button
              type="button"
              onClick={handleNewTempo}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Novo registro</span>
            </button>
          </div>
        ) : (
          filtered.map((t) => {
            const cliente = estabMap.get(t.estabId);
            return (
              <div
                key={t.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAF7F1]/75 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold text-[#1B3A2E]">
                      {t.atividade}
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-[#1A1A18]">
                      {formatDateBR(t.data)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5E52] tabular-nums">
                    {cliente && onOpenClient ? (
                      <button
                        type="button"
                        onClick={() => onOpenClient(cliente.id, 'anexos')}
                        title={`Abrir ficha de ${cliente.nome}`}
                        className="font-medium text-[#1A1A18] hover:text-[#1B3A2E] hover:underline"
                      >
                        {cliente.nome}
                      </button>
                    ) : (
                      <span className="font-medium text-[#1A1A18]">
                        {cliente?.nome ?? 'Cliente não localizado'}
                      </span>
                    )}
                    <span>{formatNumeroBR(t.horas)} h</span>
                    <span>{formatNumeroBR(t.km)} km</span>
                    <span>
                      Valor:{' '}
                      <strong className="text-[#1B3A2E]">
                        {formatarValorBRL(t.valor)}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditTempo(t)}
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
    </div>
  );
}
