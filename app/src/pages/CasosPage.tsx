import { useMemo, useState } from 'react';
import { AlertTriangle, Edit3, Lightbulb, Plus, RefreshCw, Search } from 'lucide-react';
import type { Caso, CasoStatus } from '../types/domain';
import { CRITICIDADE_LABEL, TIPO_DESVIO_LABEL } from '../types/domain';
import { formatDateBR } from '../utils/date';
import { matchesAccentInsensitive } from '../utils/search';
import { conceitosAcionados, expandirConsulta } from '../services/conceitosRnc';

const CHIPS_CONCEITO = ['frio', 'pragas', 'rotulagem', 'água', 'higiene', 'documentação'];

interface CasosPageProps {
  casos: Caso[];
  loading: boolean;
  loadError?: string | null;
  onRetryLoad: () => void;
  onNewCaso: () => void;
  onEditCaso: (caso: Caso) => void;
}

type StatusFilter = 'todos' | CasoStatus;

const STATUS_LABEL: Record<CasoStatus, string> = {
  aberto: 'Aberto',
  em_andamento: 'Em andamento',
  resolvido: 'Resolvido',
};

const STATUS_CLASS: Record<CasoStatus, string> = {
  aberto: 'bg-[#F7E8E6] text-[#8F2D2D]',
  em_andamento: 'bg-[#F6ECE6] text-[#8A5641]',
  resolvido: 'bg-[#4A7A60] text-[#FAF7F1]',
};

export function CasosPage({
  casos,
  loading,
  loadError,
  onRetryLoad,
  onNewCaso,
  onEditCaso,
}: CasosPageProps) {
  const [busca, setBusca] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  // Onda §59 — busca por conceito: a consulta é expandida pelos
  // conceitos (§4); "somenteExato" desliga a expansão (só o termo).
  const [somenteExato, setSomenteExato] = useState(false);

  const termosExpandidos = useMemo(
    () => (busca.trim() && !somenteExato ? expandirConsulta(busca) : []),
    [busca, somenteExato]
  );
  const conceitos = useMemo(
    () => (busca.trim() && !somenteExato ? conceitosAcionados(busca) : []),
    [busca, somenteExato]
  );

  const filtered = useMemo(() => {
    return casos
      .filter((c) => {
        if (statusFilter !== 'todos' && c.status !== statusFilter) return false;
        if (!busca.trim()) return true;
        const campos = [
          c.problema,
          c.setor,
          c.solucao,
          c.produto,
          c.pacNumero,
          c.pacTitulo,
          c.tipoDesvio ? TIPO_DESVIO_LABEL[c.tipoDesvio] : null,
        ];
        if (somenteExato) {
          return matchesAccentInsensitive(busca, campos);
        }
        return termosExpandidos.some((termo) =>
          matchesAccentInsensitive(termo, campos)
        );
      })
      .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }, [casos, busca, statusFilter, somenteExato, termosExpandidos]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Base de conhecimento da RT · Sem nome de cliente
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">Casos técnicos</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            Problemas encontrados, setor e solução — para consultar e reaproveitar
            em outros atendimentos, sem vincular a nenhum cliente.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewCaso}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Novo caso</span>
        </button>
      </div>

      {loadError && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Erro ao carregar os casos técnicos</p>
              <p className="text-xs leading-relaxed">{loadError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetryLoad}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#8F2D2D] text-[#FAF7F1] hover:bg-[#752323] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Recarregando...' : 'Tentar novamente'}</span>
          </button>
        </div>
      )}

      {/* Busca e filtro */}
      <div className="space-y-2">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="relative">
            <label htmlFor="casos-busca" className="sr-only">
              Buscar caso por ideia, problema, setor ou solução
            </label>
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7B6E] pointer-events-none" />
            <input
              id="casos-busca"
              type="text"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setSomenteExato(false);
              }}
              placeholder="Buscar por ideia: ex. 'frio' acha temperatura, cadeia do frio, refrigeração…"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
            />
          </div>

          <div>
            <label htmlFor="casos-status-filter" className="sr-only">
              Filtrar por status
            </label>
            <select
              id="casos-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
            >
              <option value="todos">Todos os status</option>
              <option value="aberto">Aberto</option>
              <option value="em_andamento">Em andamento</option>
              <option value="resolvido">Resolvido</option>
            </select>
          </div>
        </div>

        {/* Chips de sugestão por conceito */}
        <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Buscar por ideia">
          {CHIPS_CONCEITO.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                setBusca(chip);
                setSomenteExato(false);
              }}
              className={`px-3 py-1 text-xs font-medium rounded-full border whitespace-nowrap transition-colors ${
                busca === chip
                  ? 'bg-[#1B3A2E] text-[#FAF7F1] border-[#1B3A2E]'
                  : 'border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]'
              }`}
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Linha de transparência da expansão */}
        {busca.trim() && !somenteExato && termosExpandidos.length > 1 && (
          <p className="text-xs text-[#8C7B6E]">
            Buscou &lsquo;{busca.trim()}&rsquo; — também procuramos:{' '}
            {termosExpandidos.slice(1).join(', ')}
            {conceitos.length > 0 &&
              ` (conceito${conceitos.length === 1 ? '' : 's'}: ${conceitos.map((c) => c.conceito).join(', ')})`}
          </p>
        )}
        {busca.trim() && somenteExato && (
          <p className="text-xs text-[#8C7B6E]">
            Buscando só o termo exato &lsquo;{busca.trim()}&rsquo; (sem expansão por conceito).
          </p>
        )}
      </div>

      {/* Lista */}
      <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
        {loading ? (
          <div className="p-8 text-sm text-[#8C7B6E]">Carregando casos...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Lightbulb className="w-8 h-8 text-[#B07A63] mx-auto" />
            {busca.trim() ? (
              <>
                <p className="text-base font-medium text-[#1B3A2E]">
                  Nada para &lsquo;{busca.trim()}&rsquo; — nem por conceito.
                </p>
                {termosExpandidos.length > 1 && (
                  <p className="text-xs text-[#8C7B6E]">
                    Tente:{' '}
                    {termosExpandidos.slice(1, 6).map((termo, i) => (
                      <span key={termo}>
                        {i > 0 && ', '}
                        <button
                          type="button"
                          onClick={() => {
                            setBusca(termo);
                            setSomenteExato(false);
                          }}
                          className="text-[#1B3A2E] font-medium underline underline-offset-4 hover:text-[#B07A63]"
                        >
                          {termo}
                        </button>
                      </span>
                    ))}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {!somenteExato && (
                    <button
                      type="button"
                      onClick={() => setSomenteExato(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>Buscar só o termo exato</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onNewCaso}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Registrar como novo caso</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-base font-medium text-[#1B3A2E]">
                  Nenhum caso encontrado.
                </p>
                <p className="text-xs text-[#8C7B6E]">
                  Registre um caso técnico ou ajuste a busca e o filtro acima.
                </p>
                <button
                  type="button"
                  onClick={onNewCaso}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Novo caso</span>
                </button>
              </>
            )}
          </div>
        ) : (
          filtered.map((caso) => (
            <div
              key={caso.id}
              className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-[#FAF7F1]/75 transition-colors"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-semibold text-[#1B3A2E]">
                    {caso.problema}
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_CLASS[caso.status]}`}
                  >
                    {STATUS_LABEL[caso.status]}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5E52]">
                  {caso.setor && <span>Setor: {caso.setor}</span>}
                  {caso.tipoDesvio && (
                    <span>Desvio: {TIPO_DESVIO_LABEL[caso.tipoDesvio]}</span>
                  )}
                  {caso.criticidade && (
                    <span>Criticidade: {CRITICIDADE_LABEL[caso.criticidade]}</span>
                  )}
                  {caso.pacNumero && <span>{caso.pacNumero}</span>}
                  {caso.produto && <span>Produto: {caso.produto}</span>}
                  <span className="tabular-nums">
                    Registrado em: {formatDateBR(caso.criadoEm)}
                  </span>
                </div>

                {caso.solucao && (
                  <p className="text-sm leading-relaxed text-[#1A1A18] whitespace-pre-wrap">
                    <strong className="text-[#1B3A2E]">Solução: </strong>
                    {caso.solucao}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onEditCaso(caso)}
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
    </div>
  );
}
