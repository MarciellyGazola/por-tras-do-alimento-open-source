import { useMemo, useState } from 'react';
import { AlertTriangle, Edit3, Package, Plus, RefreshCw, Search } from 'lucide-react';
import type { Estab, FonteNutricional, Insumo } from '../types/domain';
import { matchesAccentInsensitive } from '../utils/search';
import { formatarCustoUnitario } from '../services/financeiroLogic';
import { etiquetaFonteNutricional } from '../services/rotulagemLogic';
import { FONTE_NUTRICIONAL_LABEL, INSUMO_UNIDADE_LABEL } from '../components/InsumoFormModal';

interface InsumosPageProps {
  insumos: Insumo[];
  estabs: Estab[];
  loading: boolean;
  tableMissing?: boolean;
  loadError?: string | null;
  onRetryLoad: () => void;
  onNewInsumo: () => void;
  onEditInsumo: (insumo: Insumo) => void;
}

type FonteFilter = 'todas' | FonteNutricional;

export function InsumosPage({
  insumos,
  estabs,
  loading,
  tableMissing,
  loadError,
  onRetryLoad,
  onNewInsumo,
  onEditInsumo,
}: InsumosPageProps) {
  const [query, setQuery] = useState('');
  const [fonteFilter, setFonteFilter] = useState<FonteFilter>('todas');
  const [clientFilter, setClientFilter] = useState('__todos__');

  const estabMap = useMemo(() => new Map(estabs.map((e) => [e.id, e])), [estabs]);

  const filtered = useMemo(() => {
    return insumos
      .filter((i) => {
        if (clientFilter !== '__todos__') {
          if (clientFilter === '__genericos__') {
            if (i.estabId !== null) return false;
          } else if (i.estabId !== clientFilter) {
            return false;
          }
        }
        if (fonteFilter !== 'todas' && i.fonteNutricional !== fonteFilter) return false;
        if (!matchesAccentInsensitive(query, [i.nome, i.fornecedor, i.obs])) return false;
        return true;
      })
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [insumos, clientFilter, fonteFilter, query]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Ficha técnica
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">Insumos</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            Ingredientes das fichas técnicas — custo unitário, unidade e fonte
            nutricional de cada um. Insumos sem cliente são genéricos, da RT.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewInsumo}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Novo insumo</span>
        </button>
      </div>

      {tableMissing && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#8A5641]"
        >
          <p className="font-semibold">Tabela de insumos ainda não criada no Supabase</p>
          <p className="text-xs leading-relaxed mt-1">
            Execute a migração{' '}
            <code className="font-mono">supabase/migrations/009_onda3a_ficha_tecnica.sql</code>{' '}
            no SQL Editor do Supabase para começar a cadastrar insumos.
          </p>
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Erro ao carregar os insumos</p>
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

      {/* Busca e filtros */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#8C7B6E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="insumos-search" className="sr-only">
            Buscar insumos por nome, fornecedor ou observação
          </label>
          <input
            id="insumos-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nome, fornecedor..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/75"
          />
        </div>

        <div>
          <label htmlFor="insumos-cliente-filter" className="sr-only">
            Filtrar por cliente
          </label>
          <select
            id="insumos-cliente-filter"
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="__todos__">Todos os clientes + genéricos</option>
            <option value="__genericos__">Somente genéricos</option>
            {estabs.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="insumos-fonte-filter" className="sr-only">
            Filtrar por fonte nutricional
          </label>
          <select
            id="insumos-fonte-filter"
            value={fonteFilter}
            onChange={(e) => setFonteFilter(e.target.value as FonteFilter)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="todas">Todas as fontes nutricionais</option>
            {(Object.keys(FONTE_NUTRICIONAL_LABEL) as FonteNutricional[]).map((f) => (
              <option key={f} value={f}>
                {FONTE_NUTRICIONAL_LABEL[f]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Lista */}
      <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
        {loading ? (
          <div className="p-8 text-sm text-[#8C7B6E]">Carregando insumos...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Package className="w-8 h-8 text-[#B07A63] mx-auto" />
            <p className="text-base font-medium text-[#1B3A2E]">
              Nenhum insumo encontrado.
            </p>
            <p className="text-xs text-[#8C7B6E]">
              Cadastre um insumo ou ajuste a busca e os filtros acima.
            </p>
            <button
              type="button"
              onClick={onNewInsumo}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Novo insumo</span>
            </button>
          </div>
        ) : (
          filtered.map((insumo) => {
            const estab = insumo.estabId ? estabMap.get(insumo.estabId) : undefined;
            return (
              <div
                key={insumo.id}
                className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-[#FAF7F1]/75 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold text-[#1B3A2E]">
                      {insumo.nome}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#4A7A60] text-[#FAF7F1]">
                      {INSUMO_UNIDADE_LABEL[insumo.unidade]}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#F6ECE6] text-[#8A5641]">
                      {etiquetaFonteNutricional(insumo)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5E52]">
                    <span className="tabular-nums font-medium text-[#1B3A2E]">
                      {formatarCustoUnitario(insumo.custoUnitario, insumo.unidade)}
                    </span>
                    <span>
                      Cliente:{' '}
                      {insumo.estabId === null
                        ? 'Genérico'
                        : estab
                          ? estab.nome
                          : 'Cliente não localizado'}
                    </span>
                    {insumo.fornecedor && <span>Fornecedor: {insumo.fornecedor}</span>}
                  </div>

                  {insumo.obs && (
                    <p className="text-sm leading-relaxed text-[#1A1A18] whitespace-pre-wrap">
                      {insumo.obs}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditInsumo(insumo)}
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
