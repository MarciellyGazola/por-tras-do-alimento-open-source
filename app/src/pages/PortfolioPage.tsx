import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Printer,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import type { PortfolioItem } from '../types/domain';
import {
  BLOCOS_PORTFOLIO,
  alternarBloco,
  lerIdiomaPortfolio,
  lerPreferenciasPortfolio,
  montarPortfolio,
  moverBloco,
  salvarIdiomaPortfolio,
  salvarPreferenciasPortfolio,
  type FontesPortfolio,
  type IdiomaPortfolio,
  type PreferenciaBloco,
} from '../services/portfolioLogic';
import { PortfolioDocumento } from '../components/PortfolioDocumento';
import { SimuladorPublico } from '../components/SimuladorPublico';
import { Calculator, MessageCircle } from 'lucide-react';
import { CONTATO_RT } from '../services/portfolioLogic';

// Onda §70 — alternância PT/EN do documento (a impressão/PDF sai na
// língua selecionada, pois o CSS de impressão isola o documento).
// Onda §69 — sistema de portfólio: o documento se monta sozinho a
// partir dos dados do sistema (perfil, qualificações inventariadas,
// lista interna de serviços sem valores, segmentos anonimizados,
// agregados reais). A RT só revisa: oculta/reordena blocos, imprime
// ou salva em PDF pelo navegador. Itens manuais seguem existindo como
// exceção editável, não como caminho principal.

interface PortfolioPageProps {
  itens: PortfolioItem[];
  fontes: Omit<FontesPortfolio, 'itensManuais'>;
  loading: boolean;
  portfolioTableMissing?: boolean;
  loadError?: string | null;
  onRetryLoad: () => void;
  onNewItem: () => void;
  onEditItem: (item: PortfolioItem) => void;
  onToggleVisivel: (item: PortfolioItem) => void;
  onMover: (item: PortfolioItem, direcao: 'subir' | 'descer') => void;
}

export function PortfolioPage({
  itens,
  fontes,
  loading,
  portfolioTableMissing,
  loadError,
  onRetryLoad,
  onNewItem,
  onEditItem,
  onToggleVisivel,
  onMover,
}: PortfolioPageProps) {
  const [preferencias, setPreferencias] = useState<PreferenciaBloco[]>(() =>
    lerPreferenciasPortfolio()
  );
  const [idioma, setIdioma] = useState<IdiomaPortfolio>(() =>
    lerIdiomaPortfolio()
  );

  const montado = useMemo(
    () => montarPortfolio({ ...fontes, itensManuais: itens }, idioma),
    [fontes, itens, idioma]
  );

  const atualizarIdioma = (novo: IdiomaPortfolio) => {
    setIdioma(novo);
    salvarIdiomaPortfolio(novo);
  };

  const ordenados = useMemo(
    () => [...itens].sort((a, b) => a.ordem - b.ordem),
    [itens]
  );

  const atualizarPreferencias = (novas: PreferenciaBloco[]) => {
    setPreferencias(novas);
    salvarPreferenciasPortfolio(novas);
  };

  const tituloBloco = (id: PreferenciaBloco['id']) => {
    const bloco = BLOCOS_PORTFOLIO.find((b) => b.id === id);
    if (!bloco) return id;
    return idioma === 'en' ? bloco.tituloEn : bloco.titulo;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Montado automaticamente · Sem nomes de clientes, sem preços
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">Portfólio</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            O portfólio se monta sozinho a partir do seu perfil, das suas
            qualificações e dos dados do sistema. Você só revisa, oculta ou
            reordena blocos — e imprime ou salva em PDF para enviar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Idioma do documento"
            className="inline-flex rounded-md border border-[#CDA08C] overflow-hidden"
          >
            {(
              [
                { valor: 'pt', rotulo: 'Português' },
                { valor: 'en', rotulo: 'English' },
              ] as { valor: IdiomaPortfolio; rotulo: string }[]
            ).map((opcao) => (
              <button
                key={opcao.valor}
                type="button"
                onClick={() => atualizarIdioma(opcao.valor)}
                aria-pressed={idioma === opcao.valor}
                className={`px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  idioma === opcao.valor
                    ? 'bg-[#1B3A2E] text-[#FAF7F1]'
                    : 'bg-[#FAF7F1] text-[#1B3A2E] hover:bg-[#EFE4D6]'
                }`}
              >
                {opcao.rotulo}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir / salvar em PDF</span>
          </button>
        </div>
      </div>

      {/* §107 — vitrine como a pessoa interessada lê: promessa,
          segmentos, prova curta e próximo passo. Antes o topo falava
          com a Marci ("Novo no portfólio"); agora fala com quem pode
          contratar. O envio segue mailto/WhatsApp (ver
          docs/PORTFOLIO-ENVIO-PROPOSTA-107.md): nada sai sem a pessoa
          confirmar no aplicativo dela. */}
      <section className="rounded-2xl bg-[#1B3A2E] text-white p-6 shadow-sm">
        <p className="text-sm font-medium tracking-wide text-[#CDA08C]">
          Responsabilidade técnica e assessoria em alimentos · {montado.perfil.registro}
        </p>
        <h2 className="mt-1 max-w-3xl text-2xl font-bold leading-snug">{montado.perfil.promessa}</h2>
        <p className="mt-2 max-w-2xl text-base text-[#E8D5CC]">
          Diagnóstico claro, plano de ação com prazos e acompanhamento até a
          rotina ficar de pé — para quem produz, vende ou quer registrar
          alimento sem travar a operação.
        </p>
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Segmentos atendidos">
          {[
            'Pescado e produtos de origem animal',
            'Mercados, varejo e padarias',
            'Registro SIM, SUSAF e Selo Arte',
            'Treinamento de equipes',
          ].map((segmento) => (
            <li key={segmento} className="rounded-full border border-[#CDA08C] px-3 py-1.5 text-sm text-[#FAF7F1]">
              {segmento}
            </li>
          ))}
        </ul>
        <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {montado.provas.map((prova) => (
            <div key={prova.valor} className="rounded-lg bg-white/10 px-4 py-3">
              <dt className="text-lg font-bold leading-tight">{prova.valor}</dt>
              <dd className="mt-1 text-xs leading-relaxed text-[#E8D5CC]">{prova.rotulo}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex flex-wrap gap-3">
          <a href="#simulador-portfolio" className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-white px-4 py-3 font-semibold text-[#1B3A2E]">
            <Calculator className="h-5 w-5" aria-hidden /> Simular e solicitar proposta
          </a>
          <a href={CONTATO_RT.whatsappLink} target="_blank" rel="noreferrer" className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-white px-4 py-3 font-medium text-white">
            <MessageCircle className="h-5 w-5" aria-hidden /> Falar no WhatsApp
          </a>
        </div>
        <p className="mt-3 max-w-2xl text-sm text-[#E8D5CC]">
          A simulação mostra uma faixa de referência; a proposta final é
          fechada depois do diagnóstico. Ao solicitar, o e-mail abre
          preenchido para a Marcielly — é só conferir e enviar.
        </p>
      </section>

      <section id="simulador-portfolio" aria-label="Simulador de serviços e solicitação de proposta" className="scroll-mt-6">
        <SimuladorPublico />
      </section>

      {montado.demo && (
        <p className="text-xs text-[#8A5641] bg-[#F6ECE6] border border-[#CDA08C] rounded-lg px-4 py-3">
          Você está no modo demonstração: os números agregados do documento
          são fictícios e estão marcados como demonstração. Com seus dados
          reais, eles são calculados do sistema.
        </p>
      )}

      {loadError && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Erro ao carregar dados do portfólio</p>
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

      {/* Documento montado */}
      {loading ? (
        <div className="p-8 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] text-sm text-[#8C7B6E]">
          Montando seu portfólio...
        </div>
      ) : (
        <PortfolioDocumento montado={montado} preferencias={preferencias} />
      )}

      {/* Controle dos blocos */}
      <section aria-labelledby="blocos-titulo" className="space-y-3">
        <h2 id="blocos-titulo" className="text-xl font-semibold text-[#1B3A2E]">
          Blocos do documento
        </h2>
        <p className="text-sm text-[#6E5E52]">
          Mostre, oculte ou reordene os blocos. A escolha fica salva neste
          navegador e vale para a impressão/PDF.
        </p>
        <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
          {preferencias.map((pref, index) => (
            <div
              key={pref.id}
              className="p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`text-xs px-2 py-0.5 rounded font-medium ${
                    pref.visivel
                      ? 'bg-[#4A7A60] text-[#FAF7F1]'
                      : 'bg-[#F6ECE6] text-[#8A5641]'
                  }`}
                >
                  {pref.visivel ? 'Visível' : 'Oculto'}
                </span>
                <span className="text-base font-medium text-[#1B3A2E]">
                  {tituloBloco(pref.id)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    atualizarPreferencias(moverBloco(preferencias, pref.id, 'subir'))
                  }
                  disabled={index === 0}
                  aria-label={`Subir bloco "${tituloBloco(pref.id)}"`}
                  className="inline-flex items-center gap-1 px-2.5 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap disabled:opacity-40"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                  <span>Subir</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    atualizarPreferencias(moverBloco(preferencias, pref.id, 'descer'))
                  }
                  disabled={index === preferencias.length - 1}
                  aria-label={`Descer bloco "${tituloBloco(pref.id)}"`}
                  className="inline-flex items-center gap-1 px-2.5 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap disabled:opacity-40"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                  <span>Descer</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    atualizarPreferencias(alternarBloco(preferencias, pref.id))
                  }
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
                >
                  {pref.visivel ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                  <span>{pref.visivel ? 'Ocultar' : 'Mostrar'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Itens manuais (exceção) */}
      <section aria-labelledby="itens-manuais-titulo" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="itens-manuais-titulo"
              className="text-xl font-semibold text-[#1B3A2E]"
            >
              Serviços adicionados por você
            </h2>
            <p className="text-sm text-[#6E5E52] mt-1">
              Opcional: um serviço visível aqui entra no bloco Serviços do
              documento, antes dos serviços da lista interna. Sem nome de
              cliente e sem preço.
            </p>
          </div>
          <button
            type="button"
            onClick={onNewItem}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md border border-[#1B3A2E] text-[#1B3A2E] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Novo item</span>
          </button>
        </div>

        {portfolioTableMissing && (
          <div
            role="alert"
            className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#8A5641]"
          >
            <p className="font-semibold">
              Itens manuais indisponíveis: tabela ainda não criada no Supabase
            </p>
            <p className="text-xs leading-relaxed mt-1">
              O documento automático funciona sem ela. Para adicionar itens
              manuais, execute a migração{' '}
              <code className="font-mono">
                supabase/migrations/007_onda2c_legislacao_precificacao_portfolio.sql
              </code>{' '}
              no SQL Editor do Supabase.
            </p>
          </div>
        )}

        <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
          {loading ? (
            <div className="p-8 text-sm text-[#8C7B6E]">Carregando itens...</div>
          ) : ordenados.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Sparkles className="w-6 h-6 text-[#B07A63] mx-auto" />
              <p className="text-sm text-[#6E5E52]">
                Nenhum item manual — e não precisa: o documento acima já está
                montado com seus serviços, qualificações e experiência.
              </p>
            </div>
          ) : (
            ordenados.map((item, index) => (
              <div
                key={item.id}
                className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-[#FAF7F1]/75 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs tabular-nums text-[#8C7B6E]">
                      #{item.ordem}
                    </span>
                    <span className="text-base font-semibold text-[#1B3A2E]">
                      {item.titulo}
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded font-medium ${
                        item.visivel
                          ? 'bg-[#4A7A60] text-[#FAF7F1]'
                          : 'bg-[#F6ECE6] text-[#8A5641]'
                      }`}
                    >
                      {item.visivel ? 'No documento' : 'Fora do documento'}
                    </span>
                    {item.area && (
                      <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#F6ECE6] text-[#8A5641]">
                        {item.area}
                      </span>
                    )}
                  </div>
                  {item.descricao && (
                    <p className="text-sm leading-relaxed text-[#1A1A18] whitespace-pre-wrap">
                      {item.descricao}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onMover(item, 'subir')}
                    disabled={index === 0}
                    aria-label={`Subir "${item.titulo}" na ordem`}
                    className="inline-flex items-center gap-1 px-2.5 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap disabled:opacity-40"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                    <span>Subir</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onMover(item, 'descer')}
                    disabled={index === ordenados.length - 1}
                    aria-label={`Descer "${item.titulo}" na ordem`}
                    className="inline-flex items-center gap-1 px-2.5 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap disabled:opacity-40"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                    <span>Descer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleVisivel(item)}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
                  >
                    {item.visivel ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                    <span>{item.visivel ? 'Tirar' : 'Incluir'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditItem(item)}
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
