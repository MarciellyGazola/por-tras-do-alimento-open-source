import { useMemo, useState } from 'react';
import { AlertTriangle, CookingPot, Plus, RefreshCw } from 'lucide-react';
import type {
  Estab,
  Produto,
  ProdutoPadrao,
  ProdutoStatus,
} from '../types/domain';
import { PRODUTO_STATUS_LABEL } from '../components/ProdutoFormModal';
import { deveMostrarProximoPasso } from '../services/listasLogic';
import { listarVinculosIncoerentes } from '../services/produtosPadraoLogic';

interface ProdutosPageProps {
  produtos: Produto[];
  estabs: Estab[];
  loading: boolean;
  tableMissing?: boolean;
  loadError?: string | null;
  onRetryLoad: () => void;
  onNewProduto: () => void;
  onOpenProduto: (produto: Produto) => void;
  // Onda §62 — sinalização de vínculos legados incoerentes.
  // Opcionais: sem o catálogo carregado, nenhum banner (não dá para
  // julgar o vínculo); sem onEditProduto, o banner abre a ficha.
  produtosPadrao?: ProdutoPadrao[];
  onEditProduto?: (produto: Produto) => void;
}

type StatusFilter = 'todos' | ProdutoStatus;

const STATUS_CLASS: Record<ProdutoStatus, string> = {
  rascunho: 'bg-[#F6ECE6] text-[#8A5641]',
  final: 'bg-[#4A7A60] text-[#FAF7F1]',
  arquivada: 'bg-[#EFE4D6] text-[#8C7B6E]',
};

export function ProdutosPage({
  produtos,
  estabs,
  loading,
  tableMissing,
  loadError,
  onRetryLoad,
  onNewProduto,
  onOpenProduto,
  produtosPadrao = [],
  onEditProduto,
}: ProdutosPageProps) {
  const [clientFilter, setClientFilter] = useState('__todos__');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');

  const estabMap = useMemo(() => new Map(estabs.map((e) => [e.id, e])), [estabs]);

  // Onda §62 — vínculos produto × produto-padrão a conferir
  // (bloqueio/aviso). Só sinaliza: nenhum dado é alterado aqui.
  const vinculosIncoerentes = useMemo(
    () =>
      produtosPadrao.length > 0
        ? listarVinculosIncoerentes(produtos, produtosPadrao)
        : [],
    [produtos, produtosPadrao]
  );
  const padraoPorId = useMemo(
    () => new Map(produtosPadrao.map((p) => [p.id, p])),
    [produtosPadrao]
  );

  const filtered = useMemo(() => {
    return produtos
      .filter((p) => {
        if (clientFilter !== '__todos__' && p.estabId !== clientFilter) return false;
        if (statusFilter !== 'todos' && p.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [produtos, clientFilter, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Ficha técnica
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">Produtos</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            Fichas técnicas por cliente — composição, rendimento e custo de
            ingredientes. Toque num produto para abrir a ficha.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewProduto}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Novo produto</span>
        </button>
      </div>

      {tableMissing && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#8A5641]"
        >
          <p className="font-semibold">Tabela de produtos ainda não criada no Supabase</p>
          <p className="text-xs leading-relaxed mt-1">
            Execute a migração{' '}
            <code className="font-mono">supabase/migrations/009_onda3a_ficha_tecnica.sql</code>{' '}
            no SQL Editor do Supabase para começar a montar fichas técnicas.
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
              <p className="font-semibold">Erro ao carregar os produtos</p>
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

      {/* Onda §62 — vínculos legados a conferir: o select livre da
          §60 aceitava vínculo incoerente (ex.: Mel como padrão de
          linguiça); aqui eles são sinalizados para a RT corrigir na
          edição, sem alterar nenhum dado automaticamente. */}
      {!loading && vinculosIncoerentes.length > 0 && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6F0DC] border border-[#D9C07A] space-y-3"
        >
          <p className="text-sm font-semibold text-[#7A5C14]">
            Vínculos a conferir: {vinculosIncoerentes.length}
          </p>
          <p className="text-xs leading-relaxed text-[#7A5C14]">
            Estes produtos têm vínculo com produto-padrão que precisa de
            conferência (categoria incompatível, padrão revogado, nome
            divergente ou referência a confirmar). Abra a edição para
            corrigir ou remover o vínculo.
          </p>
          <ul className="space-y-2">
            {vinculosIncoerentes.map(({ produto, validacao }) => {
              const padraoAtual = produto.produtoPadraoId
                ? padraoPorId.get(produto.produtoPadraoId)
                : null;
              return (
                <li
                  key={produto.id}
                  className="p-3 rounded-md bg-[#FAF7F1] border border-[#E8D5CC] space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-[#1B3A2E]">
                      {produto.nome}
                      <span className="text-xs font-normal text-[#6E5E52]">
                        {' '}
                        · {estabMap.get(produto.estabId)?.nome ?? 'Cliente não localizado'}
                        {' · padrão atual: '}
                        {padraoAtual?.nomePadrao ?? produto.produtoPadraoId}
                      </span>
                      <span
                        className={`ml-2 text-xs px-2 py-0.5 rounded font-medium ${
                          validacao.nivel === 'bloqueio'
                            ? 'bg-[#F7E8E6] text-[#8F2D2D]'
                            : 'bg-[#F6F0DC] text-[#7A5C14]'
                        }`}
                      >
                        {validacao.nivel === 'bloqueio' ? 'bloqueio' : 'aviso'}
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onEditProduto
                          ? onEditProduto(produto)
                          : onOpenProduto(produto)
                      }
                      className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6] transition-colors shrink-0"
                    >
                      Editar produto
                    </button>
                  </div>
                  {validacao.mensagens.map((mensagem) => (
                    <p
                      key={mensagem}
                      className={`text-xs leading-relaxed ${
                        validacao.nivel === 'bloqueio'
                          ? 'text-[#8F2D2D]'
                          : 'text-[#7A5C14]'
                      }`}
                    >
                      {mensagem}
                    </p>
                  ))}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Filtros */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label htmlFor="produtos-cliente-filter" className="sr-only">
            Filtrar por cliente
          </label>
          <select
            id="produtos-cliente-filter"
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
          <label htmlFor="produtos-status-filter" className="sr-only">
            Filtrar por status
          </label>
          <select
            id="produtos-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="todos">Todos os status</option>
            <option value="rascunho">Rascunho</option>
            <option value="final">Final</option>
            <option value="arquivada">Arquivada</option>
          </select>
        </div>
      </div>

      {/* Lista */}
      <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
        {loading ? (
          <div className="p-8 text-sm text-[#8C7B6E]">Carregando produtos...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <CookingPot className="w-8 h-8 text-[#B07A63] mx-auto" />
            <p className="text-base font-medium text-[#1B3A2E]">
              Nenhum produto encontrado.
            </p>
            <p className="text-xs text-[#8C7B6E]">
              Crie um produto ou ajuste os filtros acima.
            </p>
            <button
              type="button"
              onClick={onNewProduto}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Novo produto</span>
            </button>
          </div>
        ) : (
          filtered.map((produto) => {
            const estab = estabMap.get(produto.estabId);
            return (
              <button
                key={produto.id}
                type="button"
                onClick={() => onOpenProduto(produto)}
                className="group w-full text-left p-5 hover:bg-[#FAF7F1]/75 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-semibold text-[#1B3A2E]">
                        {produto.nome}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_CLASS[produto.status]}`}
                      >
                        {PRODUTO_STATUS_LABEL[produto.status]}
                      </span>
                    </div>

                    {produto.descricao && (
                      <p className="text-sm leading-relaxed text-[#1A1A18] whitespace-pre-wrap">
                        {produto.descricao}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5E52]">
                      <span>Cliente: {estab ? estab.nome : 'Cliente não localizado'}</span>
                      {produto.rendimento !== null && (
                        <span className="tabular-nums">
                          Rendimento:{' '}
                          {produto.rendimento.toLocaleString('pt-BR', {
                            maximumFractionDigits: 3,
                          })}
                          {produto.unidadeRendimento ? ` ${produto.unidadeRendimento}` : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Estilo de botão outline (o cartão inteiro já é um botão;
                      botão aninhado seria HTML inválido). */}
                  <span className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1B3A2E] group-hover:bg-[#EFE4D6] shrink-0">
                    Abrir ficha
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Auditoria de UX, #13: com poucos produtos a tela terminava num
          vazio enorme; o cartão mostra o próximo passo (ficha → custo →
          rotulagem), no mesmo padrão da tela de Modelos. */}
      {!loading && deveMostrarProximoPasso(filtered.length) && (
        <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-2">
          <p className="text-sm font-semibold text-[#1B3A2E]">Próximo passo</p>
          <p className="text-sm text-[#6E5E52] leading-relaxed">
            Toque num produto acima para abrir a ficha técnica — depois
            complete o custo e preço e a rotulagem, nessa ordem: a ficha
            alimenta o custo, e o custo alimenta a rotulagem.
          </p>
        </div>
      )}
    </div>
  );
}
