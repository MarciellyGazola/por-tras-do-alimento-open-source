import { useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, Link2, RefreshCw, Search } from 'lucide-react';
import {
  PRODUTO_PADRAO_CATEGORIAS,
  PRODUTO_PADRAO_CATEGORIA_LABEL,
  type Estab,
  type Produto,
  type ProdutoPadrao,
  type ProdutoPadraoCategoria,
} from '../types/domain';
import {
  filtrarProdutosPadrao,
  validarVinculoProduto,
  type ProdutoPadraoCategoriaFilter,
  type ProdutoPadraoNivelFilter,
  type ProdutoPadraoQuarentenaFilter,
  type ProdutoPadraoStatusFilter,
  type ValidacaoVinculoProduto,
} from '../services/produtosPadraoLogic';
import {
  CATALOGO_NIVEL3_FONTES,
  enriquecerProdutoPadraoNivel3,
  resumoCatalogoNivel3,
  rotuloJurisdicaoEsfera,
} from '../services/catalogoNivel3Logic';
import { normalizeSearch } from '../utils/search';
import {
  categoriasCarteiraAtiva,
  ordenarPorPrioridade,
  prioridadeCatalogoQuarentena,
} from '../services/quarentenaFilaLogic';
import { urlSegura } from '../services/segurancaLogic';

interface CatalogoProdutosPadraoPageProps {
  produtosPadrao: ProdutoPadrao[];
  loading: boolean;
  tableMissing: boolean;
  loadError?: string | null;
  onRetryLoad: () => void;
  // Onda §62 — ação "Vincular a produto" por linha. Opcionais para
  // não quebrar outros usos (smoke tests): sem eles, a página segue
  // só consulta, como na §60.
  produtos?: Produto[];
  estabs?: Estab[];
  onVincularProdutoPadrao?: (
    produtoId: string,
    produtoPadraoId: string
  ) => Promise<void>;
}

interface FeedbackVinculo {
  padraoId: string;
  tipo: 'erro' | 'aviso' | 'sucesso';
  mensagens: string[];
}

interface ConfirmacaoTrocaVinculo {
  produto: Produto;
  padrao: ProdutoPadrao;
  validacao: ValidacaoVinculoProduto;
}

const CATEGORIA_CLASS: Record<ProdutoPadraoCategoria, string> = {
  carnes: 'bg-[#F6ECE6] text-[#8A5641]',
  leite: 'bg-[#EFE4D6] text-[#5C4F44]',
  ovos: 'bg-[#F7E8E6] text-[#8F2D2D]',
  pescado: 'bg-[#E8EEF2] text-[#33566B]',
  mel_apicolas: 'bg-[#F6F0DC] text-[#7A5C14]',
};

/**
 * Catálogo de produtos padrão RIISPOA/RTIQ (onda §60, migração 028) —
 * consulta rápida da RT: qual é a denominação-padrão de venda/registro
 * de um produto de origem animal, em qual RTIQ ela está e se o produto
 * tem só definição (nível 2, sem RTIQ de parâmetros). O catálogo em
 * si é só leitura — muda só por migração, nunca pela UI; a ação
 * "Vincular a produto" (onda §62) só grava o vínculo no produto.
 */
export function CatalogoProdutosPadraoPage({
  produtosPadrao,
  loading,
  tableMissing,
  loadError,
  onRetryLoad,
  produtos,
  estabs = [],
  onVincularProdutoPadrao,
}: CatalogoProdutosPadraoPageProps) {
  const [busca, setBusca] = useState('');
  const [categoriaFilter, setCategoriaFilter] =
    useState<ProdutoPadraoCategoriaFilter>('todas');
  const [nivelFilter, setNivelFilter] = useState<ProdutoPadraoNivelFilter>('todos');
  const [statusFilter, setStatusFilter] =
    useState<ProdutoPadraoStatusFilter>('todos');
  const [quarentenaFilter, setQuarentenaFilter] =
    useState<ProdutoPadraoQuarentenaFilter>('todos');

  const filtered = useMemo(
    () =>
      filtrarProdutosPadrao(produtosPadrao, {
        busca,
        categoria: categoriaFilter,
        nivel: nivelFilter,
        status: statusFilter,
        quarentena: quarentenaFilter,
      }),
    [
      produtosPadrao,
      busca,
      categoriaFilter,
      nivelFilter,
      statusFilter,
      quarentenaFilter,
    ]
  );

  // §100 onda 8 — fila de quarentena ordenada pela fórmula do consenso
  // (carteira×3 + fonte-mãe×2 + fonte identificada×1): pescado da
  // carteira ativa primeiro. Só ordena a conferência humana na fonte
  // oficial — nada é confirmado por aqui.
  const categoriasCarteira = useMemo(
    () => categoriasCarteiraAtiva(estabs),
    [estabs]
  );
  const exibidos = useMemo(
    () =>
      quarentenaFilter === 'quarentena'
        ? ordenarPorPrioridade(
            filtered,
            (produto) => prioridadeCatalogoQuarentena(produto, categoriasCarteira),
            (produto) => produto.nomePadrao
          ).map(({ item }) => item)
        : filtered,
    [filtered, quarentenaFilter, categoriasCarteira]
  );

  // Onda §62 — estado da ação "Vincular a produto".
  const [vincularPadraoId, setVincularPadraoId] = useState<string | null>(null);
  const [buscaProduto, setBuscaProduto] = useState('');
  const [feedbackVinculo, setFeedbackVinculo] =
    useState<FeedbackVinculo | null>(null);
  const [confirmacaoTroca, setConfirmacaoTroca] =
    useState<ConfirmacaoTrocaVinculo | null>(null);
  const [vinculandoProdutoId, setVinculandoProdutoId] = useState<string | null>(
    null
  );

  const estabMap = useMemo(() => new Map(estabs.map((e) => [e.id, e])), [estabs]);
  const padraoPorId = useMemo(
    () => new Map(produtosPadrao.map((p) => [p.id, p])),
    [produtosPadrao]
  );
  const produtosFiltradosVinculo = useMemo(() => {
    const busca = normalizeSearch(buscaProduto);
    return (produtos ?? [])
      .filter(
        (produto) =>
          !busca ||
          normalizeSearch(produto.nome).includes(busca) ||
          normalizeSearch(estabMap.get(produto.estabId)?.nome).includes(busca)
      )
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [produtos, buscaProduto, estabMap]);

  const gravarVinculo = async (
    produto: Produto,
    padrao: ProdutoPadrao,
    validacao: ValidacaoVinculoProduto
  ) => {
    if (!onVincularProdutoPadrao) return;
    setVinculandoProdutoId(produto.id);
    try {
      await onVincularProdutoPadrao(produto.id, padrao.id);
      setConfirmacaoTroca(null);
      setFeedbackVinculo({
        padraoId: padrao.id,
        tipo: validacao.nivel === 'aviso' ? 'aviso' : 'sucesso',
        mensagens: [
          `"${produto.nome}" vinculado a "${padrao.nomePadrao}".`,
          ...validacao.mensagens,
        ],
      });
    } catch (err) {
      setFeedbackVinculo({
        padraoId: padrao.id,
        tipo: 'erro',
        mensagens: [
          err instanceof Error ? err.message : 'Erro ao vincular o produto.',
        ],
      });
    } finally {
      setVinculandoProdutoId(null);
    }
  };

  const handleEscolherProdutoParaVincular = (
    produto: Produto,
    padrao: ProdutoPadrao
  ) => {
    if (produto.produtoPadraoId === padrao.id) {
      setConfirmacaoTroca(null);
      setFeedbackVinculo({
        padraoId: padrao.id,
        tipo: 'aviso',
        mensagens: [`"${produto.nome}" já está vinculado a "${padrao.nomePadrao}".`],
      });
      return;
    }
    const validacao = validarVinculoProduto(
      {
        nome: produto.nome,
        tipoProduto: produto.tipoProduto,
        produtoPadraoId: padrao.id,
      },
      padrao
    );
    // Bloqueio mostra a mensagem e não grava — nem oferece troca.
    if (validacao.nivel === 'bloqueio') {
      setConfirmacaoTroca(null);
      setFeedbackVinculo({
        padraoId: padrao.id,
        tipo: 'erro',
        mensagens: validacao.mensagens,
      });
      return;
    }
    // Já tem outro padrão: mostrar o atual e pedir confirmação.
    if (produto.produtoPadraoId) {
      setFeedbackVinculo(null);
      setConfirmacaoTroca({ produto, padrao, validacao });
      return;
    }
    void gravarVinculo(produto, padrao, validacao);
  };

  const totalNivel1 = useMemo(
    () => produtosPadrao.filter((p) => p.nivel === 1).length,
    [produtosPadrao]
  );
  const totalNivel2 = produtosPadrao.length - totalNivel1;
  const resumoNivel3 = useMemo(
    () => resumoCatalogoNivel3(produtosPadrao),
    [produtosPadrao]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Referência normativa · RIISPOA / RTIQ
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">
            Catálogo de produtos padrão
          </h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            Denominações-padrão de venda e registro dos produtos de origem
            animal — o RIISPOA remete o padrão de identidade de cada produto
            ao RTIQ específico (arts. 10 e 273).
          </p>
          {!loading && produtosPadrao.length > 0 && (
            <p className="mt-2 text-xs text-[#8C7B6E]">
              {produtosPadrao.length} produtos padrão · {totalNivel1} nível 1
              (com RTIQ) · {totalNivel2} nível 2 (só definição) · nível 3:{' '}
              {resumoNivel3.rtiqConfirmado} RTIQ confirmado ·{' '}
              {resumoNivel3.quarentena} em quarentena (a conferir)
            </p>
          )}
        </div>
      </div>

      {tableMissing && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]"
        >
          <p className="font-semibold">
            O catálogo de produtos padrão ainda não foi criado no Supabase
          </p>
          <p className="text-xs leading-relaxed mt-1">
            Aplique a migração{' '}
            <code className="font-mono">supabase/migrations/028_catalogo_produtos_padrao.sql</code>{' '}
            no SQL Editor do Supabase. No modo demonstração o catálogo já
            vem carregado.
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
              <p className="font-semibold">Erro ao carregar o catálogo</p>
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <label htmlFor="catalogo-busca" className="sr-only">
            Buscar produto padrão por nome, sinônimo, subtipo ou norma
          </label>
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7B6E] pointer-events-none" />
          <input
            id="catalogo-busca"
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome, sinônimo ou norma..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
          />
        </div>

        <div>
          <label htmlFor="catalogo-categoria-filter" className="sr-only">
            Filtrar por categoria
          </label>
          <select
            id="catalogo-categoria-filter"
            value={categoriaFilter}
            onChange={(e) =>
              setCategoriaFilter(e.target.value as ProdutoPadraoCategoriaFilter)
            }
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="todas">Todas as categorias</option>
            {PRODUTO_PADRAO_CATEGORIAS.map((c) => (
              <option key={c} value={c}>
                {PRODUTO_PADRAO_CATEGORIA_LABEL[c]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="catalogo-nivel-filter" className="sr-only">
            Filtrar por nível
          </label>
          <select
            id="catalogo-nivel-filter"
            value={nivelFilter}
            onChange={(e) =>
              setNivelFilter(
                e.target.value === 'todos'
                  ? 'todos'
                  : (Number(e.target.value) as 1 | 2)
              )
            }
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="todos">Todos os níveis</option>
            <option value="1">Nível 1 — com RTIQ</option>
            <option value="2">Nível 2 — só definição</option>
          </select>
        </div>

        <div>
          <label htmlFor="catalogo-status-filter" className="sr-only">
            Filtrar por status
          </label>
          <select
            id="catalogo-status-filter"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as ProdutoPadraoStatusFilter)
            }
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="todos">Todos os status</option>
            <option value="vigente">Vigente</option>
            <option value="revogada">Revogada</option>
          </select>
        </div>

        <div>
          <label htmlFor="catalogo-quarentena-filter" className="sr-only">
            Filtrar por RTIQ confirmado ou quarentena (nível 3)
          </label>
          <select
            id="catalogo-quarentena-filter"
            value={quarentenaFilter}
            onChange={(e) =>
              setQuarentenaFilter(
                e.target.value as ProdutoPadraoQuarentenaFilter
              )
            }
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="todos">RTIQ: todos</option>
            <option value="confirmado">RTIQ confirmado</option>
            <option value="quarentena">Quarentena — a conferir</option>
          </select>
        </div>
      </div>

      {/* Lista */}
      <div className="space-y-4">
        {loading ? (
          <div className="p-8 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] text-sm text-[#8C7B6E]">
            Carregando catálogo...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] text-center space-y-3">
            <BookOpen className="w-8 h-8 text-[#B07A63] mx-auto" />
            <p className="text-base font-medium text-[#1B3A2E]">
              {produtosPadrao.length === 0
                ? 'Catálogo vazio.'
                : 'Nenhum produto padrão encontrado.'}
            </p>
            <p className="text-xs text-[#8C7B6E]">
              {produtosPadrao.length === 0
                ? 'Aplique a migração 028 no Supabase para carregar o catálogo.'
                : 'Ajuste a busca ou os filtros acima.'}
            </p>
          </div>
        ) : (
          exibidos.map((produto) => (
            <article
              key={produto.id}
              className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-[#1B3A2E]">
                      {produto.nomePadrao}
                    </h2>
                    <span
                      className={`text-xs px-2 py-0.5 rounded font-medium ${CATEGORIA_CLASS[produto.categoria]}`}
                    >
                      {PRODUTO_PADRAO_CATEGORIA_LABEL[produto.categoria]}
                    </span>
                    {produto.nivel === 2 && (
                      <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#EFE4D6] text-[#5C4F44]">
                        só definição
                      </span>
                    )}
                    {produto.isentoRegistro427b && (
                      <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#E8EEF2] text-[#33566B]">
                        isento de registro (art. 427-B)
                      </span>
                    )}
                    {produto.revisaoEmTramitacao && (
                      <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#F6ECE6] text-[#8A5641]">
                        revisão em tramitação
                      </span>
                    )}
                    {produto.status === 'revogada' && (
                      <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#F7E8E6] text-[#8F2D2D]">
                        revogada
                      </span>
                    )}
                    {enriquecerProdutoPadraoNivel3(produto).emQuarentena && (
                      <span
                        className="text-xs px-2 py-0.5 rounded font-medium bg-[#F6F0DC] text-[#7A5C14]"
                        title={`Prioridade de conferência (§100): ${prioridadeCatalogoQuarentena(produto, categoriasCarteira).rotulo}. Ordena a fila; confirmar é só na fonte oficial.`}
                      >
                        quarentena · prioridade{' '}
                        {prioridadeCatalogoQuarentena(produto, categoriasCarteira).pontos}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#6E5E52]">
                    {produto.normaRef} · {produto.artigoRef}
                    {' · '}
                    <a
                      href={urlSegura(produto.fonteUrl) ?? '#'}
                      target="_blank"
                      rel="noreferrer"
                      className="underline underline-offset-2 hover:text-[#1B3A2E]"
                    >
                      fonte
                    </a>
                    {!produto.fonteOficial && (
                      <span className="text-[#8A5641]">
                        {' '}
                        · espelho — conferir na fonte oficial
                      </span>
                    )}
                  </p>
                  {produto.sinonimos.length > 0 && (
                    <p className="text-xs text-[#8C7B6E]">
                      Também chamado de: {produto.sinonimos.join(', ')}
                    </p>
                  )}
                </div>
              </div>

              {produto.subtipos.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-[#1B3A2E]">
                    Tipos / formas ({produto.subtipos.length})
                  </p>
                  <ul className="mt-1 flex flex-wrap gap-1.5">
                    {produto.subtipos.map((s, i) => (
                      <li
                        key={i}
                        className="text-xs px-2 py-0.5 rounded bg-[#EFE4D6] text-[#5C4F44]"
                        title={s.ref}
                      >
                        {s.nome}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Onda §91 — camada nível 3: RTIQ aplicável
                  (confirmado × quarentena), jurisdição e PACs
                  ligados à categoria. Nada aqui inventa parâmetro. */}
              {(() => {
                const n3 = enriquecerProdutoPadraoNivel3(produto);
                return (
                  <div className="rounded-md border border-[#E8D5CC] bg-[#EFE4D6]/50 p-3 space-y-2">
                    <p className="text-xs font-medium text-[#1B3A2E]">
                      Nível 3 · RTIQ aplicável:{' '}
                      {n3.rtiq.status === 'confirmado'
                        ? 'confirmado'
                        : n3.rtiq.status === 'sem-rtiq-parametros'
                          ? 'sem RTIQ de parâmetros — a conferir'
                          : 'quarentena — a conferir'}
                    </p>
                    <p className="text-xs leading-relaxed text-[#6E5E52]">
                      {n3.rtiq.motivo}
                    </p>
                    <p className="text-xs leading-relaxed text-[#6E5E52]">
                      <span className="font-medium text-[#1B3A2E]">
                        Jurisdição ({rotuloJurisdicaoEsfera(n3.jurisdicao.esfera)}):
                      </span>{' '}
                      {n3.jurisdicao.regra} {n3.jurisdicao.observacao}
                    </p>
                    <div>
                      <p className="text-xs font-medium text-[#1B3A2E]">
                        PACs ligados (sugestão por categoria — a RT decide
                        pelo processo e pela jurisdição)
                      </p>
                      <ul className="mt-1 flex flex-wrap gap-1.5">
                        {n3.pacTemas.map((tema) => (
                          <li
                            key={tema}
                            className="text-xs px-2 py-0.5 rounded bg-[#FAF7F1] border border-[#E8D5CC] text-[#5C4F44]"
                          >
                            {tema}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })()}

              {produto.observacao && (
                <p className="text-xs leading-relaxed text-[#6E5E52] border-l-2 border-[#CDA08C] pl-3">
                  {produto.observacao}
                </p>
              )}

              <p className="text-xs text-[#8C7B6E]">
                Verificado em{' '}
                {new Date(`${produto.verificadoEm}T00:00:00`).toLocaleDateString(
                  'pt-BR'
                )}
              </p>

              {/* Onda §62 — vincular este padrão a um produto
                  existente, com a mesma validação do formulário:
                  bloqueio não grava, aviso grava mostrando, troca
                  de vínculo pede confirmação. */}
              {produtos && onVincularProdutoPadrao && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setVincularPadraoId(
                        vincularPadraoId === produto.id ? null : produto.id
                      );
                      setBuscaProduto('');
                      setFeedbackVinculo(null);
                      setConfirmacaoTroca(null);
                    }}
                    aria-expanded={vincularPadraoId === produto.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6] transition-colors"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Vincular a produto</span>
                  </button>

                  {vincularPadraoId === produto.id && (
                    <div className="mt-3 p-4 rounded-md bg-[#EFE4D6]/60 border border-[#E8D5CC] space-y-3">
                      <p className="text-sm font-medium text-[#1B3A2E]">
                        Vincular "{produto.nomePadrao}" a qual produto?
                      </p>

                      {feedbackVinculo?.padraoId === produto.id && (
                        <div
                          role={feedbackVinculo.tipo === 'erro' ? 'alert' : 'status'}
                          className={`p-3 rounded-md border text-sm space-y-1 ${
                            feedbackVinculo.tipo === 'erro'
                              ? 'bg-[#F7E8E6] border-[#D8B4B0] text-[#8F2D2D]'
                              : feedbackVinculo.tipo === 'aviso'
                                ? 'bg-[#F6F0DC] border-[#D9C07A] text-[#7A5C14]'
                                : 'bg-[#EAF0EA] border-[#B9CDB9] text-[#1B3A2E]'
                          }`}
                        >
                          {feedbackVinculo.mensagens.map((mensagem) => (
                            <p key={mensagem}>{mensagem}</p>
                          ))}
                        </div>
                      )}

                      {confirmacaoTroca?.padrao.id === produto.id && (
                        <div className="p-3 rounded-md bg-[#F6F0DC] border border-[#D9C07A] text-sm text-[#7A5C14] space-y-2">
                          <p>
                            "{confirmacaoTroca.produto.nome}" já está vinculado
                            a "
                            {padraoPorId.get(
                              confirmacaoTroca.produto.produtoPadraoId ?? ''
                            )?.nomePadrao ??
                              confirmacaoTroca.produto.produtoPadraoId}
                            ". Trocar o vínculo para "{produto.nomePadrao}"?
                          </p>
                          {confirmacaoTroca.validacao.mensagens.map(
                            (mensagem) => (
                              <p key={mensagem}>{mensagem}</p>
                            )
                          )}
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={
                                vinculandoProdutoId ===
                                confirmacaoTroca.produto.id
                              }
                              onClick={() =>
                                void gravarVinculo(
                                  confirmacaoTroca.produto,
                                  confirmacaoTroca.padrao,
                                  confirmacaoTroca.validacao
                                )
                              }
                              className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors disabled:opacity-60"
                            >
                              {vinculandoProdutoId ===
                              confirmacaoTroca.produto.id
                                ? 'Vinculando...'
                                : 'Confirmar troca'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmacaoTroca(null)}
                              className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6] transition-colors"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      )}

                      {produtos.length === 0 ? (
                        <p className="text-sm text-[#6E5E52]">
                          Nenhum produto cadastrado ainda — crie um produto
                          na tela Produtos para poder vincular.
                        </p>
                      ) : (
                        <>
                          <div className="relative">
                            <label
                              htmlFor={`vincular-busca-${produto.id}`}
                              className="sr-only"
                            >
                              Buscar produto por nome ou cliente
                            </label>
                            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7B6E] pointer-events-none" />
                            <input
                              id={`vincular-busca-${produto.id}`}
                              type="text"
                              value={buscaProduto}
                              onChange={(e) => setBuscaProduto(e.target.value)}
                              placeholder="Buscar produto por nome ou cliente..."
                              className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                            />
                          </div>
                          {produtosFiltradosVinculo.length === 0 ? (
                            <p className="text-sm text-[#6E5E52]">
                              Nenhum produto encontrado para essa busca.
                            </p>
                          ) : (
                            <ul className="max-h-64 overflow-y-auto rounded-md bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
                              {produtosFiltradosVinculo.map((produtoExistente) => {
                                const vinculoAtual = produtoExistente.produtoPadraoId
                                  ? padraoPorId.get(produtoExistente.produtoPadraoId)
                                  : null;
                                return (
                                  <li key={produtoExistente.id}>
                                    <button
                                      type="button"
                                      disabled={
                                        vinculandoProdutoId ===
                                        produtoExistente.id
                                      }
                                      onClick={() =>
                                        handleEscolherProdutoParaVincular(
                                          produtoExistente,
                                          produto
                                        )
                                      }
                                      className="w-full text-left px-3 py-2 hover:bg-[#EFE4D6] transition-colors disabled:opacity-60"
                                    >
                                      <span className="block text-sm font-medium text-[#1B3A2E]">
                                        {produtoExistente.nome}
                                        {vinculandoProdutoId ===
                                        produtoExistente.id
                                          ? ' (vinculando...)'
                                          : ''}
                                      </span>
                                      <span className="block text-xs text-[#6E5E52]">
                                        Cliente:{' '}
                                        {estabMap.get(produtoExistente.estabId)
                                          ?.nome ?? 'Cliente não localizado'}
                                        {produtoExistente.produtoPadraoId
                                          ? ` · vínculo atual: ${vinculoAtual?.nomePadrao ?? produtoExistente.produtoPadraoId}`
                                          : ' · sem vínculo'}
                                      </span>
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
            </article>
          ))
        )}
      </div>

      {/* Nota de escopo da v1 */}
      {!loading && filtered.length > 0 && (
        <p className="text-xs text-[#8C7B6E] leading-relaxed">
          Catálogo de referência: denominações-padrão com RTIQ ou definição
          no RIISPOA/portaria, com a camada nível 3 (§91) declarando RTIQ
          aplicável confirmado ou em quarentena, jurisdição SIF/SIE/SIM e
          PACs ligados por categoria. Parâmetro físico-químico ou
          microbiológico só se cobra do texto vigente do RTIQ conferido na
          fonte oficial — linha em quarentena é "a conferir", nunca fato.
          Base: {CATALOGO_NIVEL3_FONTES.riispoa273};{' '}
          {CATALOGO_NIVEL3_FONTES.riispoa74}; {CATALOGO_NIVEL3_FONTES.lei7889}{' '}
          (conferido em {CATALOGO_NIVEL3_FONTES.verificadoEm}).
        </p>
      )}
    </div>
  );
}
