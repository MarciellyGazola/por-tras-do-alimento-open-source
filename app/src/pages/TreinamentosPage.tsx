import { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, ChevronRight, GraduationCap, Search } from 'lucide-react';
import type { Treinamento, TreinamentoProgresso } from '../types/domain';
import { matchesAccentInsensitive } from '../utils/search';
import { pluralizar } from '../utils/pluralizar';
import { moduloConcluido, percentualModulo } from '../services/treinamentosLogic';

interface TreinamentosPageProps {
  treinamentos: Treinamento[];
  progresso: TreinamentoProgresso[];
  loading: boolean;
  loadError?: string | null;
  onRetryLoad: () => void;
  /** Navegação para o detalhe do módulo (rota/menus são de outro trabalhador da 3D). */
  onAbrirTreinamento: (treinamento: Treinamento) => void;
}

export function TreinamentosPage({
  treinamentos,
  progresso,
  loading,
  loadError,
  onRetryLoad,
  onAbrirTreinamento,
}: TreinamentosPageProps) {
  const [busca, setBusca] = useState('');

  // Só módulos ativos entram na lista (conteúdo piloto em
  // services/conteudoTreinamentos.ts; módulos inativos ficam ocultos).
  const ativos = useMemo(() => {
    return treinamentos
      .filter((t) => t.ativo)
      .filter((t) => {
        if (busca.trim() && !matchesAccentInsensitive(busca, [t.titulo, t.descricao])) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.ordem - b.ordem || a.titulo.localeCompare(b.titulo, 'pt-BR'));
  }, [treinamentos, busca]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Módulos interativos · sem certificado por enquanto
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">Treinamentos</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            {pluralizar(ativos.length, 'módulo ativo', 'módulos ativos')}. Leia as
            lições e marque cada uma como concluída — o progresso fica registrado
            por lição.
          </p>
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <p className="font-semibold">Erro ao carregar os treinamentos</p>
          <p className="text-xs leading-relaxed">{loadError}</p>
          <button
            type="button"
            onClick={onRetryLoad}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#8F2D2D] text-[#FAF7F1] hover:bg-[#752323] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <span>{loading ? 'Recarregando...' : 'Tentar novamente'}</span>
          </button>
        </div>
      )}

      {/* Busca */}
      <div className="relative">
        <label htmlFor="treinamentos-busca" className="sr-only">
          Buscar treinamento por título ou descrição
        </label>
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7B6E] pointer-events-none" />
        <input
          id="treinamentos-busca"
          type="text"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por título ou descrição (sem acento)..."
          className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
        />
      </div>

      {/* Lista */}
      <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
        {loading ? (
          <div className="p-8 text-sm text-[#8C7B6E]">Carregando treinamentos...</div>
        ) : ativos.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <GraduationCap className="w-8 h-8 text-[#B07A63] mx-auto" />
            <p className="text-base font-medium text-[#1B3A2E]">
              Nenhum treinamento encontrado.
            </p>
            <p className="text-xs text-[#8C7B6E]">
              {treinamentos.length === 0
                ? 'Nenhum módulo cadastrado.'
                : 'Ajuste a busca acima.'}
            </p>
          </div>
        ) : (
          ativos.map((treinamento) => {
            const percentual = percentualModulo(treinamento, progresso);
            const concluido = moduloConcluido(treinamento, progresso);
            return (
              <button
                key={treinamento.id}
                type="button"
                onClick={() => onAbrirTreinamento(treinamento)}
                className="w-full text-left p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAF7F1]/75 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#B07A63] shrink-0" />
                    <span className="text-base font-semibold text-[#1B3A2E]">
                      {treinamento.titulo}
                    </span>
                    {concluido && (
                      <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded font-medium bg-[#4A7A60] text-[#FAF7F1]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Concluído
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#6E5E52] leading-relaxed">
                    {treinamento.descricao}
                  </p>
                  <p className="text-xs text-[#8C7B6E]">
                    {pluralizar(treinamento.licoes.length, 'lição', 'lições')}
                  </p>
                  {/* Barra de progresso */}
                  <div className="flex items-center gap-2 pt-1">
                    <div
                      className="h-2 flex-1 max-w-xs rounded-full bg-[#EFE4D6] overflow-hidden"
                      role="progressbar"
                      aria-valuenow={percentual}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progresso de ${treinamento.titulo}`}
                    >
                      <div
                        className="h-full rounded-full bg-[#4A7A60]"
                        style={{ width: `${percentual}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium text-[#1B3A2E]">
                      {percentual}%
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-[#8C7B6E] shrink-0 self-center hidden lg:block" />
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
