import { useMemo, useState } from 'react';
import { AlertTriangle, Eye, FileText, RefreshCw, Search } from 'lucide-react';
import type { Doc, DocInput, Estab, Modelo, MonitorNorma } from '../types/domain';
import { matchesAccentInsensitive } from '../utils/search';
import { pluralizar } from '../utils/pluralizar';
import { ModeloPreviewModal } from '../components/ModeloPreviewModal';
import { auditarModelo, descreverModelo } from '../services/modeloLogic';
import { deveMostrarProximoPasso } from '../services/listasLogic';

interface ModelosPageProps {
  modelos: Modelo[];
  estabs: Estab[];
  /** §99 — monitor p/ a marcação de emissão no preview do modelo. */
  normas?: MonitorNorma[];
  loading: boolean;
  modelosTableMissing: boolean;
  loadError?: string | null;
  onRetryLoad: () => void;
  onCreateDoc: (input: DocInput) => Promise<Doc>;
}

export function ModelosPage({
  modelos,
  estabs,
  normas,
  loading,
  modelosTableMissing,
  loadError,
  onRetryLoad,
  onCreateDoc,
}: ModelosPageProps) {
  const [busca, setBusca] = useState('');
  const [categoriaFilter, setCategoriaFilter] = useState('__todas__');
  const [previewModelo, setPreviewModelo] = useState<Modelo | null>(null);

  const categorias = useMemo(() => {
    const set = new Set<string>();
    for (const m of modelos) {
      set.add(m.categoria ?? 'Sem categoria');
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [modelos]);

  const filtered = useMemo(() => {
    return modelos
      .filter((m) => {
        if (categoriaFilter !== '__todas__' && (m.categoria ?? 'Sem categoria') !== categoriaFilter) {
          return false;
        }
        if (busca.trim() && !matchesAccentInsensitive(busca, [m.titulo, m.categoria ?? '', m.corpo ?? ''])) {
          return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          (a.categoria ?? '').localeCompare(b.categoria ?? '', 'pt-BR') ||
          a.titulo.localeCompare(b.titulo, 'pt-BR')
      );
  }, [modelos, busca, categoriaFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Manuais, POPs e relatórios · .docx editável
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">Modelos</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            {pluralizar(modelos.length, 'modelo cadastrado', 'modelos cadastrados')}.
            Veja a pré-visualização formatada, escolha o cliente e gere o
            documento — o texto continua editável em Documentos.
          </p>
        </div>
      </div>

      {!modelosTableMissing && loadError && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Erro ao carregar os modelos</p>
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

      {modelosTableMissing && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#7D4D39] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#B07A63]" />
            <div className="space-y-1">
              <p className="font-semibold text-[#1B3A2E]">
                Tabelas do Bloco 2B ainda não criadas no banco
              </p>
              <p className="text-xs leading-relaxed">
                Aplique a migração{' '}
                <code className="px-1 py-0.5 rounded bg-[#FAF7F1] text-[#1B3A2E]">
                  supabase/migrations/006_onda2b_documentos_casos_art.sql
                </code>{' '}
                no SQL Editor do Supabase e clique em &ldquo;Tentar novamente&rdquo;.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetryLoad}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Recarregando...' : 'Tentar novamente'}</span>
          </button>
        </div>
      )}

      {/* Busca e filtro */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="relative">
          <label htmlFor="modelos-busca" className="sr-only">
            Buscar modelo por título
          </label>
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7B6E] pointer-events-none" />
          <input
            id="modelos-busca"
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar título, categoria ou texto do modelo..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
          />
        </div>

        <div>
          <label htmlFor="modelos-categoria-filter" className="sr-only">
            Filtrar por categoria
          </label>
          <select
            id="modelos-categoria-filter"
            value={categoriaFilter}
            onChange={(e) => setCategoriaFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="__todas__">Todas as categorias</option>
            {categorias.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Lista */}
      <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
        {loading ? (
          <div className="p-8 text-sm text-[#8C7B6E]">Carregando modelos...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FileText className="w-8 h-8 text-[#B07A63] mx-auto" />
            <p className="text-base font-medium text-[#1B3A2E]">
              Nenhum modelo encontrado.
            </p>
            <p className="text-xs text-[#8C7B6E]">
              {modelos.length === 0
                ? 'Nenhum modelo cadastrado no banco.'
                : 'Ajuste a busca ou o filtro de categoria acima.'}
            </p>
          </div>
        ) : (
          filtered.map((modelo) => {
            // Auditoria de UX (F10/F11): descrição do corpo por linha e
            // selo de esqueleto; "Novo modelo" não existe — o repositório
            // não suporta criar modelo (pendente, ver relatório).
            const descricao = descreverModelo(modelo.corpo);
            const auditoria = auditarModelo(modelo.corpo);
            return (
              <div
                key={modelo.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAF7F1]/75 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold text-[#1B3A2E]">
                      {modelo.titulo}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#4A7A60] text-[#FAF7F1]">
                      {modelo.categoria ?? 'Sem categoria'}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#EFE4D6] text-[#6E5E52]" title={auditoria.pendencias.join('; ') || 'Sem pendência detectada'}>
                      {auditoria.nivel === 'pronto' ? 'Pronto p/ revisar e emitir' : auditoria.nivel === 'revisar' ? 'Revisar antes de emitir' : 'Incompleto'}
                    </span>
                    {descricao.soTitulos && (
                      <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#F6ECE6] text-[#8A5641]">
                        Modelo sem texto — só títulos de seção
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#6E5E52]">{descricao.descricao}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5E52]">
                    {modelo.pastaPadrao && (
                      <span>Vai para a pasta: {modelo.pastaPadrao}</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewModelo(modelo)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Ver</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewModelo(modelo)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Gerar documento</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {!loading && deveMostrarProximoPasso(filtered.length) && (
        <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-2">
          <p className="text-sm font-semibold text-[#1B3A2E]">Próximo passo</p>
          <p className="text-sm text-[#6E5E52] leading-relaxed">
            Escolha um modelo acima, veja a pré-visualização e gere o
            documento para o cliente — ele vai para a pasta indicada e para
            Documentos, como rascunho. Modelos com o selo &ldquo;sem
            texto&rdquo; precisam do texto completo antes de ir ao cliente.
          </p>
        </div>
      )}

      <ModeloPreviewModal
        open={previewModelo !== null}
        modelo={previewModelo}
        estabs={estabs}
        normas={normas}
        onCreateDoc={onCreateDoc}
        onClose={() => setPreviewModelo(null)}
      />
    </div>
  );
}
