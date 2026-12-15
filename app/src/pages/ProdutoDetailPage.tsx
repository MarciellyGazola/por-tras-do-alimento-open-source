import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Plus,
  RefreshCw,
  UtensilsCrossed,
  Workflow,
} from 'lucide-react';
import type { Doc, DocInput, Estab, Insumo, Modelo, MonitorNorma, Preco, Produto, ProdutoInsumo, ProdutoPadrao, Rotulo } from '../types/domain';
import {
  PERGUNTAS_FLUXOGRAMA_GUIADO,
  escolherModeloFluxograma,
  montarFluxogramaGuiado,
  type RespostasFluxogramaGuiado,
} from '../services/fluxogramaLogic';
import { baixarDocx, buscarLogoDocx, gerarDocx, nomeArquivoDocx, substituirPlaceholders } from '../utils/docxGenerator';
import {
  linhasMarcacaoEmissao,
  montarRegistroEmissaoAsync,
  normasCitadasParaEmissao,
  registrarEmissaoPosDownload,
} from '../services/emissaoLogic';
import {
  calcularFC,
  calcularTeoresRTIQ,
  custoIngredientes,
  validarComposicaoRTIQ,
  validarProdutoInsumo,
} from '../services/fichaTecnicaLogic';
import { converterRendimentoParaUnidadeVenda } from '../services/custoProdutoLogic';
import { formatarValorBRL, parseValorDecimal } from '../services/financeiroLogic';
import { PRODUTO_STATUS_LABEL } from '../components/ProdutoFormModal';
import { CustoPrecoProdutoTab } from '../components/CustoPrecoProdutoTab';
import { ProdutoItemFichaRow } from '../components/ProdutoItemFichaRow';
import { RotulagemProdutoTab } from '../components/RotulagemProdutoTab';

interface ProdutoDetailPageProps {
  produto: Produto;
  estab: Estab | null;
  insumos: Insumo[];
  itens: ProdutoInsumo[];
  // Onda §60 (migração 028): catálogo para resolver o "baseado em" do
  // vínculo — opcional para não quebrar outros usos, se houver.
  produtosPadrao?: ProdutoPadrao[];
  loading: boolean;
  tableMissing?: boolean;
  loadError?: string | null;
  onRetryLoad: () => void;
  onBack: () => void;
  onEditProduto: (produto: Produto) => void;
  onNewItem: () => void;
  onEditItem: (item: ProdutoInsumo) => void;
  // Onda planilhas interativas — edição inline da ficha: salvar as
  // quantidades digitadas na linha (a linha valida antes de chamar).
  // A remoção de item NÃO entra nesta onda (§44: sem DELETE na v1).
  // Opcional para não quebrar outros usos, se houver.
  onUpdateItem?: (
    itemId: string,
    patch: { quantidadeBruta: number; quantidadeLiquida: number },
  ) => Promise<void>;
  // Onda 3B — aba "Custo e preço" (todas opcionais para não quebrar
  // outros usos, se houver).
  premissasProduto?: Preco | null;
  precosTableMissing?: boolean;
  onSaveExtras?: (input: {
    custoEmbalagem: number;
    custoMaoObra: number;
    custoEnergia: number;
  }) => Promise<void>;
  onSalvarCalculo?: (input: {
    custoCalculado: number | null;
    precoSugerido: number | null;
  }) => Promise<void>;
  onConfirmarPreco?: (preco: number) => Promise<void>;
  onEditPrecoConfirmado?: (preco: number) => Promise<void>;
  onEditPremissasProduto?: () => void;
  onConfirmarPremissasProduto?: () => void;
  onCriarPremissasProduto?: () => void;
  // Onda 3C — aba "Rotulagem" (todas opcionais para não quebrar
  // outros usos, se houver).
  rotulos?: Rotulo[];
  rotulosTableMissing?: boolean;
  rotulosLoading?: boolean;
  rotulosError?: string | null;
  onRetryLoadRotulos?: () => void;
  onSaveRotulo?: (rotulo: Rotulo) => Promise<void>;
  onAprovarRotulo?: (rotuloId: string, aprovadoPor: string) => Promise<void>;
  onSaveRegistroSim?: (registroSim: string | null) => Promise<void>;
  // Onda §72 — vínculo fluxograma↔produto: modelos para escolher a
  // variante do segmento e criação do documento gerado (opcionais).
  modelos?: Modelo[];
  onCreateDoc?: (input: DocInput) => Promise<Doc>;
  /** §104 — monitor p/ a marcação de emissão do fluxograma. */
  normas?: MonitorNorma[];
}

type ProdutoDetailTab = 'ficha' | 'custo' | 'rotulagem';

const STATUS_CLASS: Record<string, string> = {
  rascunho: 'bg-[#F6ECE6] text-[#8A5641]',
  final: 'bg-[#4A7A60] text-[#FAF7F1]',
  arquivada: 'bg-[#EFE4D6] text-[#8C7B6E]',
};

function formatQuantidade(valor: number): string {
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
}

/**
 * Ficha técnica do produto — Onda 3A (CONTRATO §3 regra 10;
 * PLANO-ONDA3 §3.1; DECISOES-ONDA2 §29, Rodada 5).
 * Mostra só custo de ingredientes: custo parcial por item =
 * quantidade BRUTA × custo unitário do insumo; custo total da ficha;
 * custo por porção/unidade = custo total ÷ rendimento.
 * Nenhum valor nutricional (isso é 3C) nem preço de venda (isso é 3B).
 */
export function ProdutoDetailPage({
  produto,
  estab,
  insumos,
  itens,
  produtosPadrao = [],
  loading,
  tableMissing,
  loadError,
  onRetryLoad,
  onBack,
  onEditProduto,
  onNewItem,
  onEditItem,
  onUpdateItem,
  premissasProduto,
  precosTableMissing,
  onSaveExtras,
  onSalvarCalculo,
  onConfirmarPreco,
  onEditPrecoConfirmado,
  onEditPremissasProduto,
  onConfirmarPremissasProduto,
  onCriarPremissasProduto,
  rotulos,
  rotulosTableMissing,
  rotulosLoading,
  rotulosError,
  onRetryLoadRotulos,
  onSaveRotulo,
  onAprovarRotulo,
  onSaveRegistroSim,
  modelos = [],
  onCreateDoc,
  normas,
}: ProdutoDetailPageProps) {
  // TODOS os hooks antes de qualquer early return (lição da divergência
  // AI Studio × GitHub, §30).
  const [aba, setAba] = useState<ProdutoDetailTab>('ficha');

  // Onda planilhas interativas — rascunhos da edição inline: o texto
  // digitado em cada linha (bruta/líquida) vive aqui para o recálculo
  // ser VIVO — FC, custo parcial, custo total e cartões-resumo usam o
  // rascunho digitável enquanto a RT digita, e o valor salvo quando
  // não há rascunho. O rascunho some quando a linha é registrada.
  const [rascunhos, setRascunhos] = useState<
    Record<string, { bruta: string; liquida: string }>
  >({});

  const insumoMap = useMemo(() => new Map(insumos.map((i) => [i.id, i])), [insumos]);

  // Onda §60: o "baseado em" do vínculo com o produto-padrão.
  const produtoPadrao = useMemo(
    () =>
      produto.produtoPadraoId
        ? (produtosPadrao.find((p) => p.id === produto.produtoPadraoId) ?? null)
        : null,
    [produto.produtoPadraoId, produtosPadrao]
  );

  // Onda §72: geração do fluxograma a partir do produto.
  const [fluxogramaEstado, setFluxogramaEstado] = useState<
    | { tipo: 'gerando' }
    | { tipo: 'ok'; mensagem: string }
    | { tipo: 'erro'; mensagem: string }
    | null
  >(null);
  const modeloFluxograma = useMemo(
    () => escolherModeloFluxograma(modelos, produtoPadrao),
    [modelos, produtoPadrao]
  );
  // §80: geração guiada automática (sem editor visual) — ela explica,
  // o sistema monta pelo padrão; prévia automática na ficha.
  const [respostasFluxograma, setRespostasFluxograma] = useState<RespostasFluxogramaGuiado>({});
  const [fluxogramaAberto, setFluxogramaAberto] = useState(false);
  const fluxogramaPrevia = useMemo(
    () =>
      modeloFluxograma
        ? montarFluxogramaGuiado(modeloFluxograma, produto, produtoPadrao, respostasFluxograma)
        : null,
    [modeloFluxograma, produto, produtoPadrao, respostasFluxograma]
  );

  const handleGerarFluxograma = async () => {
    if (!modeloFluxograma || !onCreateDoc || !estab) return;
    setFluxogramaEstado({ tipo: 'gerando' });
    try {
      const montado = montarFluxogramaGuiado(
        modeloFluxograma,
        produto,
        produtoPadrao,
        respostasFluxograma
      );
      const hoje = new Date();
      await onCreateDoc({
        estabId: estab.id,
        modeloId: montado.modeloId,
        titulo: montado.titulo,
        corpo: montado.corpo,
        status: 'rascunho',
      });
      // §104: fluxograma entra no §99 — marcação de emissão
      // (selo/jurisdição/normas/hash) impressa e registro
      // persistido só depois do download, com hash do arquivo.
      const textoFinal = substituirPlaceholders(montado.corpo, estab, hoje).texto;
      const registro = await montarRegistroEmissaoAsync({
        titulo: montado.titulo,
        textoFinal,
        clienteNome: estab.nome,
        inspecaoTipo: estab.inspecaoTipo,
        normasCitadas: normasCitadasParaEmissao(textoFinal, normas ?? []),
        emitidoEm: hoje.toISOString(),
      });
      const blob = await gerarDocx({
        titulo: montado.titulo,
        corpo: montado.corpo,
        estab,
        data: hoje,
        logo: await buscarLogoDocx(),
        marcacaoEmissao: linhasMarcacaoEmissao(registro),
      });
      await registrarEmissaoPosDownload({
        blob,
        nomeArquivo: nomeArquivoDocx(montado.titulo, estab.nome, hoje),
        registro,
        baixar: baixarDocx,
      });
      setFluxogramaEstado({
        tipo: 'ok',
        mensagem:
          `Fluxograma gerado a partir de "${modeloFluxograma.titulo}" e salvo em Documentos como rascunho.` +
          (montado.camposPendentes.length > 0
            ? ` Campos a preencher no documento: ${montado.camposPendentes.join('; ')}.`
            : ''),
      });
    } catch (err) {
      setFluxogramaEstado({
        tipo: 'erro',
        mensagem: err instanceof Error ? err.message : 'Não foi possível gerar o fluxograma.',
      });
    }
  };

  const itensOrdenados = useMemo(
    () => [...itens].sort((a, b) => a.ordem - b.ordem || a.id.localeCompare(b.id)),
    [itens]
  );

  // Quantidades em vigor por item: rascunho digitável (quando dá para
  // ler número) ou o valor salvo na ficha.
  const valoresEmVigor = (item: ProdutoInsumo) => {
    const rascunho = rascunhos[item.id];
    if (!rascunho) {
      return {
        bruta: item.quantidadeBruta,
        liquida: item.quantidadeLiquida,
      };
    }
    return {
      bruta: parseValorDecimal(rascunho.bruta) ?? item.quantidadeBruta,
      liquida: parseValorDecimal(rascunho.liquida) ?? item.quantidadeLiquida,
    };
  };

  // Validação RTIQ da composição (adendo §29 — IN MAPA 4/2000, com
  // a correção de normas da Rodada 6: CMS por subtipo/tipo especial
  // e proteína não cárnea pela IN SDA 33/2017): só quando o tipo do
  // produto tem RTIQ implementado ('linguica'); os avisos não
  // bloqueiam a ficha, só alertam a RT. Os teores de CMS e de
  // proteína não cárnea são derivados das quantidades líquidas da
  // ficha (calcularTeoresRTIQ) — a ficha não tem campo próprio de
  // teor.
  const rtiqAvisos = useMemo(() => {
    const teores = calcularTeoresRTIQ(
      itensOrdenados.map((item) => ({
        categoria: insumoMap.get(item.insumoId)?.categoria ?? null,
        quantidadeLiquida: item.quantidadeLiquida,
      })),
    );
    return validarComposicaoRTIQ(
      produto.tipoProduto,
      itensOrdenados.map((item) => insumoMap.get(item.insumoId)?.categoria ?? null),
      {
        subtipo: produto.linguicaSubtipo,
        tipoEspecial: produto.linguicaTipoEspecial,
        teorCMS: teores.teorCMS,
        teorProteinaNaoCarnea: teores.teorProteinaNaoCarnea,
      },
    );
  }, [
    produto.tipoProduto,
    produto.linguicaSubtipo,
    produto.linguicaTipoEspecial,
    itensOrdenados,
    insumoMap,
  ]);

  // Custo de ingredientes da ficha — quantidade BRUTA × custo unitário
  // (correção da Rodada 5, §29: a versão anterior usava a líquida e
  // subestimava o CMV). Usa as quantidades EM VIGOR (rascunho incluso)
  // para o recálculo ser vivo enquanto a RT edita a linha.
  const custoTotal = useMemo(
    () =>
      custoIngredientes(
        itensOrdenados.map((item) => {
          const valores = valoresEmVigor(item);
          return {
            quantidadeBruta: valores.bruta,
            custoUnitario: insumoMap.get(item.insumoId)?.custoUnitario ?? 0,
          };
        })
      ),
    [itensOrdenados, insumoMap, rascunhos]
  );

  // Custo por unidade de venda (cartão-resumo): custo total ÷
  // rendimento convertido (ex.: 998 g → 0,998 kg). Null sem rendimento.
  const unidadeVenda = useMemo(
    () =>
      converterRendimentoParaUnidadeVenda(
        produto.rendimento,
        produto.unidadeRendimento,
      ),
    [produto.rendimento, produto.unidadeRendimento]
  );
  const custoPorUnidadeVenda =
    unidadeVenda.quantidade !== null && unidadeVenda.quantidade > 0
      ? Math.round((custoTotal / unidadeVenda.quantidade) * 100) / 100
      : null;

  const handleRascunhoChange =
    (itemId: string) => (bruta: string, liquida: string) =>
      setRascunhos((prev) => ({ ...prev, [itemId]: { bruta, liquida } }));

  // Salva o rascunho da linha: valida antes de gravar e limpa o
  // rascunho quando registra. Rejeita com a mensagem em pt-BR para a
  // linha mostrar o erro sem travar a tela.
  const handleSalvarItem = async (itemId: string) => {
    const rascunho = rascunhos[itemId];
    if (!rascunho) return;
    if (!onUpdateItem) {
      throw new Error('Edição inline indisponível nesta tela.');
    }
    const bruta = parseValorDecimal(rascunho.bruta);
    const liquida = parseValorDecimal(rascunho.liquida);
    if (bruta === null || liquida === null) {
      throw new Error(
        'Informe a quantidade bruta e a líquida — use número com ponto ou vírgula (ex.: 850,5).',
      );
    }
    const erros = validarProdutoInsumo(bruta, liquida);
    if (erros.length > 0) {
      throw new Error(erros[0]);
    }
    await onUpdateItem(itemId, {
      quantidadeBruta: bruta,
      quantidadeLiquida: liquida,
    });
    setRascunhos((prev) => {
      const proximo = { ...prev };
      delete proximo[itemId];
      return proximo;
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1B3A2E] hover:text-[#2F5240] mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar para Produtos</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
          <div>
            <p className="text-xs tracking-wide text-[#B07A63] font-medium">
              Ficha técnica
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-semibold text-[#1B3A2E]">{produto.nome}</h1>
              <span
                className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_CLASS[produto.status] ?? ''}`}
              >
                {PRODUTO_STATUS_LABEL[produto.status]}
              </span>
            </div>
            <p className="mt-1 text-sm text-[#6E5E52]">
              Cliente: {estab ? estab.nome : 'Cliente não localizado'}
              {produto.rendimento !== null && (
                <>
                  {' · '}Rendimento:{' '}
                  <span className="tabular-nums">
                    {formatQuantidade(produto.rendimento)}
                    {produto.unidadeRendimento ? ` ${produto.unidadeRendimento}` : ''}
                  </span>
                </>
              )}
            </p>
            {produtoPadrao && (
              <p className="mt-1 text-sm text-[#6E5E52]">
                baseado em: {produtoPadrao.nomePadrao} — {produtoPadrao.normaRef}
                {produtoPadrao.nivel === 2 ? ' (só definição)' : ''}
              </p>
            )}
            {produto.descricao && (
              <p className="mt-2 text-sm leading-relaxed text-[#1A1A18] whitespace-pre-wrap">
                {produto.descricao}
              </p>
            )}
            {produto.obs && (
              <p className="mt-1 text-xs leading-relaxed text-[#8C7B6E] whitespace-pre-wrap">
                {produto.obs}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {modeloFluxograma && onCreateDoc && estab && (
              <button
                type="button"
                onClick={() => setFluxogramaAberto((v) => !v)}
                disabled={fluxogramaEstado?.tipo === 'gerando'}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] disabled:opacity-60 whitespace-nowrap"
              >
                <Workflow className="w-4 h-4" />
                <span>
                  Fluxograma automático
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onEditProduto(produto)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
            >
              <Edit3 className="w-4 h-4" />
              <span>Editar produto</span>
            </button>
            {/* "Adicionar ingrediente" só na aba Ficha técnica (auditoria
              de UX, #9): nas abas Custo e Rotulagem o botão não faz
              sentido — o ingrediente se adiciona na ficha. */}
            {aba === 'ficha' && (
              <button
                type="button"
                onClick={onNewItem}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Adicionar ingrediente</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {fluxogramaEstado && fluxogramaEstado.tipo !== 'gerando' && (
        <div
          role={fluxogramaEstado.tipo === 'erro' ? 'alert' : 'status'}
          className={`p-3 rounded-md border text-sm ${
            fluxogramaEstado.tipo === 'erro'
              ? 'bg-[#F7E8E6] border-[#D8B4B0] text-[#8F2D2D]'
              : 'bg-[#EEF3EE] border-[#B9CDB9] text-[#2F5240]'
          }`}
        >
          {fluxogramaEstado.mensagem}
        </div>
      )}

      {fluxogramaAberto && modeloFluxograma && fluxogramaPrevia && (
        <section className="p-4 rounded-md border border-[#E8D5CC] bg-white space-y-3">
          <h2 className="text-base font-semibold text-[#1B3A2E]">
            Fluxograma gerado automaticamente — {produto.nome}
          </h2>
          <p className="text-sm text-[#5C554D]">
            Sem editor manual (§80): responda curto como o processo acontece e o sistema monta
            pelo padrão de "{modeloFluxograma.titulo}". O que ficar em branco entra como
            [preencher: …] visível, nunca inventado.
          </p>
          {PERGUNTAS_FLUXOGRAMA_GUIADO.map((q) => (
            <label key={q.chave} className="block text-sm">
              <span className="font-medium">{q.pergunta}</span>
              <textarea
                value={respostasFluxograma[q.chave] ?? ''}
                onChange={(e) =>
                  setRespostasFluxograma((r) => ({ ...r, [q.chave]: e.target.value }))
                }
                rows={q.chave === 'etapas' ? 3 : 2}
                placeholder={q.ajuda}
                className="mt-1 w-full rounded-lg border border-[#D8D2C4] px-3 py-2.5 text-base"
              />
            </label>
          ))}
          {fluxogramaPrevia.camposPendentes.length > 0 && (
            <p className="text-sm text-amber-900">
              Ainda a preencher: {fluxogramaPrevia.camposPendentes.join('; ')}.
            </p>
          )}
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-[#1B3A2E]">
              Ver o fluxograma montado (prévia automática)
            </summary>
            <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap rounded-lg bg-[#FAF7F1] p-3 text-xs leading-relaxed">
              {fluxogramaPrevia.corpo}
            </pre>
          </details>
          {onCreateDoc && estab && (
            <button
              type="button"
              onClick={() => void handleGerarFluxograma()}
              disabled={fluxogramaEstado?.tipo === 'gerando'}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-60"
            >
              <Workflow className="w-4 h-4" />
              {fluxogramaEstado?.tipo === 'gerando'
                ? 'Gerando...'
                : 'Salvar em Documentos + baixar .docx'}
            </button>
          )}
        </section>
      )}

      {/* Seletor de abas — Onda 3B */}
      <div
        role="tablist"
        aria-label="Seções da ficha do produto"
        className="flex gap-1 p-1 rounded-lg bg-[#EFE4D6] border border-[#E8D5CC] w-fit"
      >
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'ficha'}
          onClick={() => setAba('ficha')}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            aba === 'ficha'
              ? 'bg-[#FAF7F1] text-[#1B3A2E] shadow-sm'
              : 'text-[#6E5E52] hover:text-[#1B3A2E]'
          }`}
        >
          Ficha técnica
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'custo'}
          onClick={() => setAba('custo')}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            aba === 'custo'
              ? 'bg-[#FAF7F1] text-[#1B3A2E] shadow-sm'
              : 'text-[#6E5E52] hover:text-[#1B3A2E]'
          }`}
        >
          Custo e preço
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'rotulagem'}
          onClick={() => setAba('rotulagem')}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            aba === 'rotulagem'
              ? 'bg-[#FAF7F1] text-[#1B3A2E] shadow-sm'
              : 'text-[#6E5E52] hover:text-[#1B3A2E]'
          }`}
        >
          Rotulagem
        </button>
      </div>

      {aba === 'ficha' ? (
        <>
      {tableMissing && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#8A5641]"
        >
          <p className="font-semibold">Tabela de composição ainda não criada no Supabase</p>
          <p className="text-xs leading-relaxed mt-1">
            Execute a migração{' '}
            <code className="font-mono">supabase/migrations/009_onda3a_ficha_tecnica.sql</code>{' '}
            no SQL Editor do Supabase para montar a composição da ficha.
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
              <p className="font-semibold">Erro ao carregar os ingredientes</p>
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

      {/* Validação RTIQ da composição (adendo §29) — só para tipo com RTIQ. */}
      {produto.tipoProduto === 'linguica' && !loading && (
        <div
          role="status"
          className={`p-4 rounded-lg border text-sm ${
            rtiqAvisos.length === 0
              ? 'bg-[#4A7A60] border-[#4A7A60] text-[#FAF7F1]'
              : 'bg-[#F6ECE6] border-[#CDA08C] text-[#8A5641]'
          }`}
        >
          <div className="flex items-start gap-3">
            {rtiqAvisos.length === 0 ? (
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <p className="font-semibold">
                {rtiqAvisos.length === 0
                  ? 'Dentro das regras de ingredientes do RTIQ da linguiça (IN MAPA 4/2000)'
                  : 'Atenção — RTIQ da linguiça (IN MAPA 4/2000)'}
              </p>
              {rtiqAvisos.length === 0 ? (
                <p className="text-xs leading-relaxed">
                  Carne e sal presentes, nenhum ingrediente proibido. A checagem de umidade, gordura e proteína ainda não está nesta tela — confira na aba Rotulagem, com a composição nutricional de cada insumo.
                </p>
              ) : (
                <ul className="text-xs leading-relaxed list-disc pl-4 space-y-0.5">
                  {rtiqAvisos.map((aviso) => (
                    <li key={aviso}>{aviso}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Cartões-resumo da ficha (onda planilhas interativas) — números
          grandes, recalculados ao vivo enquanto a RT edita as linhas. */}
      {!loading && itensOrdenados.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-lg bg-[#1B3A2E] px-5 py-4">
            <p className="text-xs text-[#E8D5CC]">Custo total de ingredientes</p>
            <p className="mt-1 text-2xl font-semibold text-[#FAF7F1] tabular-nums">
              {formatarValorBRL(custoTotal)}
            </p>
            <p className="mt-1 text-xs text-[#E8D5CC]">
              Soma da quantidade bruta × custo unitário de cada ingrediente.
            </p>
          </div>
          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] px-5 py-4">
            <p className="text-xs text-[#8C7B6E]">Rendimento</p>
            <p className="mt-1 text-2xl font-semibold text-[#1B3A2E] tabular-nums">
              {produto.rendimento !== null && produto.rendimento > 0
                ? `${formatQuantidade(produto.rendimento)}${produto.unidadeRendimento ? ` ${produto.unidadeRendimento}` : ''}`
                : '—'}
            </p>
            <p className="mt-1 text-xs text-[#8C7B6E]">
              {produto.rendimento !== null && produto.rendimento > 0
                ? 'Peso final / nº de porções do lote.'
                : 'Preencha o rendimento do produto para ver o custo por unidade de venda.'}
            </p>
          </div>
          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] px-5 py-4">
            <p className="text-xs text-[#8C7B6E]">
              Custo por {unidadeVenda.unidade ?? 'unidade de venda'}
            </p>
            <p className="mt-1 text-2xl font-semibold text-[#1B3A2E] tabular-nums">
              {custoPorUnidadeVenda !== null
                ? formatarValorBRL(custoPorUnidadeVenda)
                : '—'}
            </p>
            <p className="mt-1 text-xs text-[#8C7B6E]">
              {custoPorUnidadeVenda !== null
                ? `Custo total ÷ rendimento (${formatQuantidade(produto.rendimento ?? 0)}${produto.unidadeRendimento ? ` ${produto.unidadeRendimento}` : ''}).`
                : 'Sem rendimento não há unidade de venda para dividir o custo.'}
            </p>
          </div>
        </div>
      )}

      {/* Ingredientes */}
      <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
        {loading ? (
          <div className="p-8 text-sm text-[#8C7B6E]">Carregando ingredientes...</div>
        ) : itensOrdenados.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <UtensilsCrossed className="w-8 h-8 text-[#B07A63] mx-auto" />
            <p className="text-base font-medium text-[#1B3A2E]">
              Nenhum ingrediente na ficha.
            </p>
            <p className="text-xs text-[#8C7B6E]">
              Adicione o primeiro ingrediente com quantidade bruta e líquida.
            </p>
            <button
              type="button"
              onClick={onNewItem}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Adicionar ingrediente</span>
            </button>
          </div>
        ) : (
          itensOrdenados.map((item) => {
            const rascunho = rascunhos[item.id];
            return (
              <ProdutoItemFichaRow
                key={item.id}
                item={item}
                insumo={insumoMap.get(item.insumoId)}
                rascunhoBruta={
                  rascunho?.bruta ?? String(item.quantidadeBruta).replace('.', ',')
                }
                rascunhoLiquida={
                  rascunho?.liquida ??
                  String(item.quantidadeLiquida).replace('.', ',')
                }
                onRascunhoChange={handleRascunhoChange(item.id)}
                onSalvar={() => handleSalvarItem(item.id)}
                onEditItem={() => onEditItem(item)}
              />
            );
          })
        )}
      </div>

      <p className="text-xs text-[#8C7B6E]">
        O custo e o preço de venda estão na aba &ldquo;Custo e preço&rdquo; e os valores nutricionais, na aba &ldquo;Rotulagem&rdquo; — esta ficha mostra só o custo de ingredientes.
      </p>
        </>
      ) : aba === 'custo' ? (
        <CustoPrecoProdutoTab
          produto={produto}
          insumos={insumos}
          itens={itens}
          premissasProduto={premissasProduto ?? null}
          precosTableMissing={precosTableMissing}
          onSaveExtras={
            onSaveExtras ?? (async () => undefined)
          }
          onSalvarCalculo={
            onSalvarCalculo ?? (async () => undefined)
          }
          onConfirmarPreco={onConfirmarPreco ?? (async () => undefined)}
          onEditPrecoConfirmado={
            onEditPrecoConfirmado ?? (async () => undefined)
          }
          onEditPremissasProduto={onEditPremissasProduto ?? (() => undefined)}
          onConfirmarPremissasProduto={
            onConfirmarPremissasProduto ?? (() => undefined)
          }
          onCriarPremissasProduto={
            onCriarPremissasProduto ?? (() => undefined)
          }
        />
      ) : (
        <RotulagemProdutoTab
          produto={produto}
          insumos={insumos}
          itens={itens}
          rotulos={rotulos ?? []}
          rotulosTableMissing={rotulosTableMissing}
          rotulosLoading={rotulosLoading}
          rotulosError={rotulosError}
          onRetryLoadRotulos={onRetryLoadRotulos ?? (() => undefined)}
          onSaveRotulo={onSaveRotulo ?? (async () => undefined)}
          onAprovarRotulo={onAprovarRotulo ?? (async () => undefined)}
          onSaveRegistroSim={onSaveRegistroSim ?? (async () => undefined)}
        />
      )}
    </div>
  );
}
