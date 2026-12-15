import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Eye,
  RotateCcw,
  Save,
} from 'lucide-react';
import type {
  ArredondamentoProduto,
  Insumo,
  Preco,
  Produto,
  ProdutoInsumo,
} from '../types/domain';
import { ARREDONDAMENTO_PRODUTO_LABEL } from '../types/domain';
import { custoIngredientes } from '../services/fichaTecnicaLogic';
import { formatDateBR } from '../utils/date';
import { formatarValorBRL, parseValorDecimal } from '../services/financeiroLogic';
import { copiarTextoParaAreaTransferencia } from '../utils/copiarTexto';
import { montarPlanilhaFichaProduto } from '../services/planilhaLogic';
import { exportarPlanilhaXlsx, gerarBlobPlanilhaXlsx } from '../utils/exportarXlsx';
import { DocumentoGeradoViewerModal } from './DocumentoGeradoViewerModal';
import { useDocumentoGeradoViewer } from '../hooks/useDocumentoGeradoViewer';
import {
  ajustarPercentual,
  calcularCustoProduto,
  converterRendimentoParaUnidadeVenda,
  descreverIndiceCoccao,
  type PremissasProdutoInput,
} from '../services/custoProdutoLogic';
import {
  montarResumoFicha,
  type ResumoFichaPremissas,
} from '../services/resumoFicha';

export interface CustoPrecoProdutoExtrasInput {
  custoEmbalagem: number;
  custoMaoObra: number;
  custoEnergia: number;
}

export interface CustoPrecoProdutoCalculoInput {
  custoCalculado: number | null;
  precoSugerido: number | null;
}

interface CustoPrecoProdutoTabProps {
  produto: Produto;
  insumos: Insumo[];
  itens: ProdutoInsumo[];
  premissasProduto: Preco | null;
  precosTableMissing?: boolean;
  onSaveExtras: (input: CustoPrecoProdutoExtrasInput) => Promise<void>;
  onSalvarCalculo: (input: CustoPrecoProdutoCalculoInput) => Promise<void>;
  onConfirmarPreco: (preco: number) => Promise<void>;
  onEditPrecoConfirmado: (preco: number) => Promise<void>;
  onEditPremissasProduto: () => void;
  onConfirmarPremissasProduto: () => void;
  onCriarPremissasProduto: () => void;
}

function formatNumero(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '';
  return String(valor).replace('.', ',');
}

function formatPercentual(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '—';
  return `${String(valor).replace('.', ',')}%`;
}

function formatQuantidade(valor: number): string {
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
}

/**
 * Onda 3B — aba "Custo e preço" da ficha do produto.
 * Custo de ingredientes (3A: bruta × custo unitário) + custos extras do
 * lote (embalagem, mão de obra, energia) + margem/imposto/arredondamento
 * das premissas de produto → preço por unidade de venda.
 * Sem cliente no preço: o preço é do produto.
 * Desconto: fora da v1 (Rodada 5, Q2) — não exibido nem editado.
 * CONTRATO §3 regra 5: enquanto as premissas não forem confirmadas, os
 * valores são exemplo, não preço final.
 */
export function CustoPrecoProdutoTab({
  produto,
  insumos,
  itens,
  premissasProduto,
  precosTableMissing,
  onSaveExtras,
  onSalvarCalculo,
  onConfirmarPreco,
  onEditPrecoConfirmado,
  onEditPremissasProduto,
  onConfirmarPremissasProduto,
  onCriarPremissasProduto,
}: CustoPrecoProdutoTabProps) {
  const [extras, setExtras] = useState({
    embalagem: formatNumero(produto.custoEmbalagem),
    maoObra: formatNumero(produto.custoMaoObra),
    energia: formatNumero(produto.custoEnergia),
  });
  const [extrasError, setExtrasError] = useState<string | null>(null);
  const [savingExtras, setSavingExtras] = useState(false);
  // F09 — um único passo de confirmação: "Confirmar este preço e
  // salvar na ficha" grava o cálculo e confirma o preço juntos (antes
  // eram dois botões separados, e dava para confirmar um preço de
  // exemplo com as premissas sem confirmar).
  const [salvandoConfirmacao, setSalvandoConfirmacao] = useState(false);
  // Onda 3D — exportação .xlsx (ficha técnica + custo): erro amigável,
  // sem travar a tela quando a geração falha.
  const [exportError, setExportError] = useState<string | null>(null);
  // Onda do visualizador: a planilha gerada abre no próprio sistema
  // (DocumentoGeradoViewerModal, tipo 'planilha') — mesmo blob do
  // download; a URL é revogada ao fechar.
  const { viewer, abrirViewer, fecharViewer } = useDocumentoGeradoViewer();
  const [precoConfirmadoEdit, setPrecoConfirmadoEdit] = useState(
    formatNumero(produto.precoConfirmado)
  );
  const [precoConfirmadoError, setPrecoConfirmadoError] = useState<string | null>(
    null
  );
  const [savingPrecoConfirmado, setSavingPrecoConfirmado] = useState(false);
  // Onda planilhas interativas — simulador "e se": margem e imposto
  // testados na tela, sem tocar nas premissas salvas. Começam iguais
  // às premissas; o efeito abaixo resincroniza quando as premissas
  // salvas mudam de verdade (ex.: edição no modal).
  const [simMargem, setSimMargem] = useState(
    formatNumero(premissasProduto?.margem)
  );
  const [simImposto, setSimImposto] = useState(
    formatNumero(premissasProduto?.imposto)
  );
  const premissasSalvasRef = useRef({
    margem: premissasProduto?.margem ?? null,
    imposto: premissasProduto?.imposto ?? null,
  });
  useEffect(() => {
    const salvas = {
      margem: premissasProduto?.margem ?? null,
      imposto: premissasProduto?.imposto ?? null,
    };
    if (
      salvas.margem !== premissasSalvasRef.current.margem ||
      salvas.imposto !== premissasSalvasRef.current.imposto
    ) {
      premissasSalvasRef.current = salvas;
      setSimMargem(formatNumero(salvas.margem));
      setSimImposto(formatNumero(salvas.imposto));
    }
  }, [premissasProduto?.margem, premissasProduto?.imposto]);
  // Onda planilhas interativas — "Copiar resumo": feedback transitório
  // ("copiado") e erro amigável quando a área de transferência falha.
  const [resumoCopiado, setResumoCopiado] = useState(false);
  const [copiaErro, setCopiaErro] = useState<string | null>(null);
  const copiadoTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (copiadoTimeoutRef.current) clearTimeout(copiadoTimeoutRef.current);
    },
    []
  );

  const insumoMap = useMemo(
    () => new Map(insumos.map((i) => [i.id, i])),
    [insumos]
  );

  // Custo de ingredientes da ficha (3A): quantidade BRUTA × custo unitário.
  const custoTotalIngredientes = useMemo(
    () =>
      custoIngredientes(
        itens.map((item) => ({
          quantidadeBruta: item.quantidadeBruta,
          custoUnitario: insumoMap.get(item.insumoId)?.custoUnitario ?? 0,
        }))
      ),
    [itens, insumoMap]
  );

  const temRendimento =
    produto.rendimento !== null && produto.rendimento > 0;

  // Custos extras em vigor no cálculo: o que a RT está digitando (quando
  // válido), senão o valor salvo na ficha.
  const extrasEmVigor = useMemo(
    () => ({
      custoEmbalagem:
        parseValorDecimal(extras.embalagem) ?? produto.custoEmbalagem ?? 0,
      custoMaoObra:
        parseValorDecimal(extras.maoObra) ?? produto.custoMaoObra ?? 0,
      custoEnergia:
        parseValorDecimal(extras.energia) ?? produto.custoEnergia ?? 0,
    }),
    [extras, produto.custoEmbalagem, produto.custoMaoObra, produto.custoEnergia]
  );

  // Simulador "e se": margem/imposto em vigor no cálculo são os
  // simulados (quando digitáveis), senão os salvos. A simulação NUNCA
  // grava — só muda o preço mostrado; as premissas salvas só mudam no
  // modal de premissas, com confirmação da RT.
  const simMargemValor = parseValorDecimal(simMargem);
  const simImpostoValor = parseValorDecimal(simImposto);
  const simAtiva =
    premissasProduto !== null &&
    ((simMargemValor !== null &&
      simMargemValor !== premissasProduto.margem) ||
      (simImpostoValor !== null &&
        simImpostoValor !== premissasProduto.imposto));

  // Premissas em vigor: sem premissas de produto, margem/imposto zeram
  // (null → 0 na lógica) e o arredondamento usa 'psicologico-90' como
  // fallback de exibição. Com premissas, valem os valores simulados.
  const premissasInput: PremissasProdutoInput = useMemo(
    () =>
      premissasProduto
        ? {
            margem: simMargemValor ?? premissasProduto.margem,
            imposto: simImpostoValor ?? premissasProduto.imposto,
            arredondamento:
              premissasProduto.arredondamento ?? 'psicologico-90',
          }
        : {
            margem: null,
            imposto: null,
            arredondamento: 'psicologico-90',
          },
    [premissasProduto, simMargemValor, simImpostoValor]
  );

  // Soma líquida da ficha (para o índice de cocção = rendimento ÷ Σ líquida).
  const somaLiquida = useMemo(
    () => itens.reduce((acc, item) => acc + item.quantidadeLiquida, 0),
    [itens]
  );

  const calculo = useMemo(
    () =>
      temRendimento
        ? calcularCustoProduto(
            {
              custoInsumos: custoTotalIngredientes,
              custoEmbalagem: extrasEmVigor.custoEmbalagem,
              custoMaoObra: extrasEmVigor.custoMaoObra,
              custoEnergia: extrasEmVigor.custoEnergia,
              rendimento: produto.rendimento,
              unidadeRendimento: produto.unidadeRendimento,
              somaLiquida,
            },
            premissasInput
          )
        : null,
    [
      temRendimento,
      custoTotalIngredientes,
      extrasEmVigor,
      produto.rendimento,
      produto.unidadeRendimento,
      somaLiquida,
      premissasInput,
    ]
  );

  const premissasConfirmadas = premissasProduto?.confirmadas === true;

  // Unidade de venda do produto (bug 3 da simulação): o preço é por
  // unidade de venda (ex.: rendimento 998 g → venda por kg), NUNCA por
  // unidade de rendimento. Derivada da ficha, igual ao cálculo — a
  // unidade de rendimento só descreve o rendimento ("Rendimento:
  // 998 g"), nunca o preço.
  const unidadeVenda = useMemo(
    () =>
      converterRendimentoParaUnidadeVenda(
        produto.rendimento,
        produto.unidadeRendimento
      ).unidade,
    [produto.rendimento, produto.unidadeRendimento]
  );
  const arredondamentoExibicao: ArredondamentoProduto =
    premissasProduto?.arredondamento ?? 'psicologico-90';

  const setExtraField = (field: keyof typeof extras) => (value: string) =>
    setExtras((prev) => ({ ...prev, [field]: value }));

  const handleSaveExtras = async () => {
    if (savingExtras) return;
    const embalagem = parseValorDecimal(extras.embalagem);
    const maoObra = parseValorDecimal(extras.maoObra);
    const energia = parseValorDecimal(extras.energia);
    if (embalagem === null || maoObra === null || energia === null) {
      setExtrasError(
        'Informe os três custos extras — use número com ponto ou vírgula (ex.: 12,50). Deixe 0 quando não houver o custo.'
      );
      return;
    }
    setExtrasError(null);
    setSavingExtras(true);
    try {
      await onSaveExtras({
        custoEmbalagem: embalagem,
        custoMaoObra: maoObra,
        custoEnergia: energia,
      });
    } finally {
      setSavingExtras(false);
    }
  };

  // F09 — botão único: salva o cálculo na ficha E confirma o preço,
  // nesta ordem. Só fica habilitado com as premissas confirmadas e sem
  // simulação ativa (a simulação "e se" nunca vira preço confirmado).
  const handleConfirmarPrecoESalvar = async () => {
    if (!calculo || calculo.precoFinal === null || salvandoConfirmacao) return;
    setSalvandoConfirmacao(true);
    try {
      await onSalvarCalculo({
        custoCalculado: calculo.custoPorUnidade,
        precoSugerido: calculo.precoFinal,
      });
      await onConfirmarPreco(calculo.precoFinal);
    } finally {
      setSalvandoConfirmacao(false);
    }
  };

  const handleSalvarPrecoConfirmado = async () => {
    if (savingPrecoConfirmado) return;
    const preco = parseValorDecimal(precoConfirmadoEdit);
    if (preco === null) {
      setPrecoConfirmadoError(
        'Informe o preço confirmado — use número com ponto ou vírgula (ex.: 24,90).'
      );
      return;
    }
    setPrecoConfirmadoError(null);
    setSavingPrecoConfirmado(true);
    try {
      await onEditPrecoConfirmado(preco);
    } finally {
      setSavingPrecoConfirmado(false);
    }
  };

  // Onda planilhas interativas — botões +/− do simulador: passo de
  // 1 ponto percentual, travado em 0–100% (margem) e 0–99% (imposto)
  // por ajustarPercentual. Não grava nada.
  const ajustarSim = (campo: 'margem' | 'imposto', passo: number) => {
    if (campo === 'margem') {
      const atual = simMargemValor ?? premissasProduto?.margem ?? 0;
      setSimMargem(
        String(ajustarPercentual(atual, passo, 0, 100)).replace('.', ','),
      );
    } else {
      const atual = simImpostoValor ?? premissasProduto?.imposto ?? 0;
      setSimImposto(
        String(ajustarPercentual(atual, passo, 0, 99)).replace('.', ','),
      );
    }
  };

  const redefinirSimulacao = () => {
    setSimMargem(formatNumero(premissasProduto?.margem));
    setSimImposto(formatNumero(premissasProduto?.imposto));
  };

  // Onda planilhas interativas — "Copiar resumo": texto da ficha +
  // custo/preço (resumoFicha.montarResumoFicha) para a área de
  // transferência. Com simulação ativa, o resumo é o simulado e diz
  // isso — nunca passa simulação por preço confirmado.
  const handleCopiarResumo = async () => {
    const premissasResumo: ResumoFichaPremissas = {
      margem: premissasInput.margem,
      imposto: premissasInput.imposto,
      arredondamentoLabel:
        ARREDONDAMENTO_PRODUTO_LABEL[arredondamentoExibicao],
      confirmadas: premissasConfirmadas,
      simulacao:
        simAtiva && simMargemValor !== null && simImpostoValor !== null
          ? { margem: simMargemValor, imposto: simImpostoValor }
          : null,
    };
    const texto = montarResumoFicha(
      produto,
      itens,
      insumos,
      calculo,
      premissasProduto ? premissasResumo : null,
      extrasEmVigor,
    );
    setCopiaErro(null);
    try {
      await copiarTextoParaAreaTransferencia(texto);
      setResumoCopiado(true);
      if (copiadoTimeoutRef.current) clearTimeout(copiadoTimeoutRef.current);
      copiadoTimeoutRef.current = setTimeout(
        () => setResumoCopiado(false),
        3000,
      );
    } catch {
      setCopiaErro(
        'Não foi possível copiar o resumo — use "Exportar .xlsx" para levar os valores.',
      );
    }
  };

  // Onda 3D — exporta a ficha técnica + custo/preço em .xlsx com os
  // dados reais da tela (o `calculo` em vigor, incluindo os extras que
  // a RT está digitando). Sem rendimento o cálculo é null e a planilha
  // sai com o aviso correspondente — nunca com valor inventado.
  const handleExportarXlsx = () => {
    setExportError(null);
    try {
      exportarPlanilhaXlsx(
        montarPlanilhaFichaProduto(produto, itens, insumos, calculo)
      );
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar o arquivo .xlsx.'
      );
    }
  };

  // Onda do visualizador: em vez de só baixar, abre a planilha gerada
  // no visualizador, no próprio sistema. O "Exportar .xlsx" continua.
  const handleVisualizarXlsx = () => {
    setExportError(null);
    try {
      const planilha = montarPlanilhaFichaProduto(produto, itens, insumos, calculo);
      const { blob, nomeArquivo } = gerarBlobPlanilhaXlsx(planilha);
      abrirViewer(blob, nomeArquivo, `Ficha técnica — ${produto.nome}`, 'planilha');
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar o arquivo .xlsx.'
      );
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70';

  return (
    <div className="space-y-6">
      {precosTableMissing && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#8A5641]"
        >
          <p className="font-semibold">Tabela de preços ainda não criada no Supabase</p>
          <p className="text-xs leading-relaxed mt-1">
            Execute a migração{' '}
            <code className="font-mono">
              supabase/migrations/010_onda3b_custo_preco_produto.sql
            </code>{' '}
            no SQL Editor do Supabase para calcular o custo e o preço do
            produto.
          </p>
        </div>
      )}

      {!precosTableMissing && !premissasProduto && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#8A5641] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-1">
            <p className="font-semibold">Premissas de produto ainda não criadas</p>
            <p className="text-xs leading-relaxed">
              As premissas de produto (margem, imposto e arredondamento) ainda
              não existem. Se a migração 010 já foi aplicada, crie as
              premissas com os valores padrão para calcular o preço.
            </p>
          </div>
          <button
            type="button"
            onClick={onCriarPremissasProduto}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap shrink-0"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Criar premissas de produto</span>
          </button>
        </div>
      )}

      {/* Aviso de premissas não confirmadas — CONTRATO §3 regra 5 */}
      {premissasProduto && !premissasConfirmadas && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#7D4D39] flex flex-col sm:flex-row sm:items-start sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#B07A63]" />
            <p>
              <strong className="text-[#1B3A2E]">
                Confira as premissas antes de confirmar o preço.
              </strong>{' '}
              Veja se margem ({formatPercentual(premissasProduto.margem)}),
              imposto ({formatPercentual(premissasProduto.imposto)}) e
              arredondamento (
              {ARREDONDAMENTO_PRODUTO_LABEL[arredondamentoExibicao]}) estão
              certos para este produto e toque em “Confirmar premissas” —
              só então o preço vale como final.
            </p>
          </div>
          <button
            type="button"
            onClick={onConfirmarPremissasProduto}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Confirmar premissas de produto</span>
          </button>
        </div>
      )}

      {premissasProduto && premissasConfirmadas && (
        <div
          role="note"
          className="p-4 rounded-lg bg-[#4A7A60] border border-[#4A7A60] text-sm text-[#FAF7F1] flex items-start gap-3"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          <p>
            <strong>
              Premissas confirmadas em{' '}
              {formatDateBR(premissasProduto.atualizadoEm)}.
            </strong>{' '}
            Os valores abaixo valem como preço final.
          </p>
        </div>
      )}

      {/* Premissas de produto em vigor */}
      {premissasProduto && (
        <section aria-labelledby="premissas-produto-titulo" className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2
              id="premissas-produto-titulo"
              className="text-xl font-semibold text-[#1B3A2E]"
            >
              Premissas de produto
            </h2>
            <button
              type="button"
              onClick={onEditPremissasProduto}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Editar premissas de produto</span>
            </button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
              <p className="text-xs text-[#8C7B6E]">Margem</p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#2F5240]">
                {formatPercentual(premissasProduto.margem)}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
              <p className="text-xs text-[#8C7B6E]">Imposto</p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#2F5240]">
                {formatPercentual(premissasProduto.imposto)}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]">
              <p className="text-xs text-[#8C7B6E]">Arredondamento</p>
              <p className="mt-1.5 text-base font-medium text-[#1B3A2E]">
                {ARREDONDAMENTO_PRODUTO_LABEL[arredondamentoExibicao]}
              </p>
            </div>
          </div>

          {/* Simulador "e se" (onda planilhas interativas): testa outra
              margem ou imposto sem mudar as premissas salvas — o preço
              abaixo recalcula na hora. */}
          <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-[#1B3A2E]">
                Simulador — e se a margem ou o imposto mudar?
              </h3>
              {simAtiva && (
                <span className="text-xs font-medium px-2 py-0.5 rounded bg-[#F6ECE6] text-[#8A5641]">
                  Simulação ativa — premissas salvas intactas
                </span>
              )}
            </div>
            <p className="text-sm text-[#6E5E52]">
              Teste outra margem ou imposto: o preço abaixo recalcula na
              hora. Nada aqui é salvo — para mudar as premissas de
              verdade, edite as premissas de produto.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="sim-margem"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Margem simulada (%)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => ajustarSim('margem', -1)}
                    aria-label="Diminuir margem simulada em 1 ponto percentual"
                    className="inline-flex items-center justify-center w-9 h-9 text-base font-semibold rounded-md border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6] shrink-0"
                  >
                    −
                  </button>
                  <input
                    id="sim-margem"
                    type="text"
                    inputMode="decimal"
                    value={simMargem}
                    onChange={(e) => setSimMargem(e.target.value)}
                    className={`${inputClass} text-center tabular-nums`}
                  />
                  <button
                    type="button"
                    onClick={() => ajustarSim('margem', 1)}
                    aria-label="Aumentar margem simulada em 1 ponto percentual"
                    className="inline-flex items-center justify-center w-9 h-9 text-base font-semibold rounded-md border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6] shrink-0"
                  >
                    +
                  </button>
                </div>
              </div>
              <div>
                <label
                  htmlFor="sim-imposto"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Imposto simulado (%)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => ajustarSim('imposto', -1)}
                    aria-label="Diminuir imposto simulado em 1 ponto percentual"
                    className="inline-flex items-center justify-center w-9 h-9 text-base font-semibold rounded-md border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6] shrink-0"
                  >
                    −
                  </button>
                  <input
                    id="sim-imposto"
                    type="text"
                    inputMode="decimal"
                    value={simImposto}
                    onChange={(e) => setSimImposto(e.target.value)}
                    className={`${inputClass} text-center tabular-nums`}
                  />
                  <button
                    type="button"
                    onClick={() => ajustarSim('imposto', 1)}
                    aria-label="Aumentar imposto simulado em 1 ponto percentual"
                    className="inline-flex items-center justify-center w-9 h-9 text-base font-semibold rounded-md border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6] shrink-0"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
            {simAtiva && (
              <button
                type="button"
                onClick={redefinirSimulacao}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Voltar às premissas salvas</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Custos extras do lote */}
      <section aria-labelledby="custos-extras-titulo" className="space-y-3">
        <h2
          id="custos-extras-titulo"
          className="text-xl font-semibold text-[#1B3A2E]"
        >
          Custos extras do lote
        </h2>
        <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-4">
          <p className="text-sm text-[#6E5E52]">
            Custos do lote além dos ingredientes — embalagem, mão de obra e
            energia. Os valores digitados já entram no cálculo abaixo; salve
            para gravar na ficha do produto.
          </p>
          {extrasError && (
            <div
              role="alert"
              className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]"
            >
              {extrasError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="custo-embalagem"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Embalagem (R$)
              </label>
              <input
                id="custo-embalagem"
                type="text"
                inputMode="decimal"
                value={extras.embalagem}
                onChange={(e) => setExtraField('embalagem')(e.target.value)}
                placeholder="0"
                className={inputClass}
              />
            </div>
            <div>
              <label
                htmlFor="custo-mao-obra"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Mão de obra (R$)
              </label>
              <input
                id="custo-mao-obra"
                type="text"
                inputMode="decimal"
                value={extras.maoObra}
                onChange={(e) => setExtraField('maoObra')(e.target.value)}
                placeholder="0"
                className={inputClass}
              />
            </div>
            <div>
              <label
                htmlFor="custo-energia"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Energia (R$)
              </label>
              <input
                id="custo-energia"
                type="text"
                inputMode="decimal"
                value={extras.energia}
                onChange={(e) => setExtraField('energia')(e.target.value)}
                placeholder="0"
                className={inputClass}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleSaveExtras()}
            disabled={savingExtras}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savingExtras ? 'Salvando...' : 'Salvar custos extras'}</span>
          </button>
        </div>
      </section>

      {/* Detalhamento do cálculo */}
      <section aria-labelledby="calculo-produto-titulo" className="space-y-3">
        <h2
          id="calculo-produto-titulo"
          className="text-xl font-semibold text-[#1B3A2E]"
        >
          Custo e preço
          {premissasProduto && (
            <span
              className={`ml-2 text-xs font-medium px-2 py-0.5 rounded align-middle ${
                premissasConfirmadas
                  ? 'bg-[#4A7A60] text-[#FAF7F1]'
                  : 'bg-[#F6ECE6] text-[#8A5641]'
              }`}
            >
              {premissasConfirmadas ? 'preço final' : 'valores de exemplo'}
            </span>
          )}
          {simAtiva && (
            <span className="ml-2 text-xs font-medium px-2 py-0.5 rounded bg-[#F6ECE6] text-[#8A5641] align-middle">
              simulação
            </span>
          )}
        </h2>

        {!temRendimento ? (
          <div className="p-6 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] text-sm text-[#8C7B6E]">
            O rendimento da ficha é necessário para o preço por unidade:
            preencha o rendimento do produto (edite o produto) para calcular
            o custo por unidade de venda e o preço final.
          </div>
        ) : !calculo ? (
          <div className="p-6 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] text-sm text-[#8C7B6E]">
            Não foi possível calcular o custo e o preço deste produto.
          </div>
        ) : (
          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-5 space-y-3">
            <p className="text-xs text-[#8C7B6E]">
              Imposto por gross-up: preço de tabela ÷ (1 −{' '}
              {formatPercentual(premissasInput.imposto)}).
            </p>
            <dl className="divide-y divide-[#E8D5CC]">
              <div className="flex items-center justify-between gap-3 py-2">
                <dt className="text-sm text-[#6E5E52]">Custo de ingredientes</dt>
                <dd className="text-sm font-medium tabular-nums text-[#1A1A18]">
                  {formatarValorBRL(calculo.custoInsumos)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2">
                <dt className="text-sm text-[#6E5E52]">
                  Custos extras (embalagem + mão de obra + energia)
                </dt>
                <dd className="text-sm font-medium tabular-nums text-[#1A1A18]">
                  {formatarValorBRL(calculo.custosExtras)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2">
                <dt className="text-sm text-[#6E5E52]">Custo direto do lote</dt>
                <dd className="text-sm font-medium tabular-nums text-[#1A1A18]">
                  {formatarValorBRL(calculo.custoDireto)}
                </dd>
              </div>
              {calculo.indiceCoccao !== null && (
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-sm text-[#6E5E52]">
                    Índice de cocção (rendimento ÷ Σ líquida)
                  </dt>
                  <dd className="text-sm font-medium tabular-nums text-[#1A1A18]">
                    {descreverIndiceCoccao(calculo.indiceCoccao)}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 py-2">
                <dt className="text-sm text-[#6E5E52]">
                  Custo por unidade de venda
                  {calculo.unidadeVenda ? ` (${calculo.unidadeVenda})` : ''}
                </dt>
                <dd className="text-sm font-medium tabular-nums text-[#1A1A18]">
                  {calculo.custoPorUnidade !== null
                    ? formatarValorBRL(calculo.custoPorUnidade)
                    : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2">
                <dt className="text-sm text-[#6E5E52]">
                  + Margem (
                  {formatPercentual(premissasInput.margem)}
                  {simAtiva ? ', simulação' : ''})
                </dt>
                <dd className="text-sm font-medium tabular-nums text-[#1A1A18]">
                  {formatarValorBRL(calculo.margemValor)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2">
                <dt className="text-sm text-[#6E5E52]">Preço de tabela</dt>
                <dd className="text-sm font-medium tabular-nums text-[#1A1A18]">
                  {formatarValorBRL(calculo.precoTabela)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2">
                <dt className="text-sm text-[#6E5E52]">
                  + Imposto (
                  {formatPercentual(premissasInput.imposto)} por dentro
                  {simAtiva ? ', simulação' : ''})
                </dt>
                <dd className="text-sm font-medium tabular-nums text-[#1A1A18]">
                  {formatarValorBRL(calculo.impostoValor)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2">
                <dt className="text-sm text-[#6E5E52]">Preço com imposto</dt>
                <dd className="text-sm font-medium tabular-nums text-[#1A1A18]">
                  {formatarValorBRL(calculo.precoComImposto)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2">
                <dt className="text-base font-semibold text-[#1B3A2E]">
                  Preço final
                  {simAtiva ? (
                    <span className="text-[#8A5641] text-sm"> (simulação)</span>
                  ) : premissasProduto ? (
                    <span
                      className={`text-sm ${premissasConfirmadas ? 'text-[#2F5240]' : 'text-[#8A5641]'}`}
                    >
                      {' '}({premissasConfirmadas ? 'final' : 'exemplo'})
                    </span>
                  ) : null}
                </dt>
                <dd className="text-lg font-semibold tabular-nums text-[#1B3A2E]">
                  {calculo.precoFinal !== null
                    ? formatarValorBRL(calculo.precoFinal)
                    : '—'}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-[#8C7B6E]">
              Arredondamento aplicado:{' '}
              {ARREDONDAMENTO_PRODUTO_LABEL[arredondamentoExibicao]}. Rendimento:{' '}
              {formatQuantidade(produto.rendimento ?? 0)}
              {produto.unidadeRendimento
                ? ` ${produto.unidadeRendimento}`
                : ''}
              .
            </p>
            <p className="text-xs text-[#8C7B6E]">
              Desconto por produto ainda não disponível.
            </p>

            <div className="pt-4 border-t border-[#E8D5CC] flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleConfirmarPrecoESalvar()}
                disabled={
                  salvandoConfirmacao ||
                  calculo.precoFinal === null ||
                  !premissasConfirmadas ||
                  simAtiva
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-60"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {salvandoConfirmacao
                    ? 'Confirmando...'
                    : 'Confirmar este preço e salvar na ficha'}
                </span>
              </button>
              {!premissasConfirmadas && (
                <span className="text-xs text-[#8A5641]">
                  {premissasProduto
                    ? 'Confirme as premissas acima primeiro.'
                    : 'Crie as premissas de produto primeiro.'}
                </span>
              )}
              {premissasConfirmadas && simAtiva && (
                <span className="text-xs text-[#8A5641]">
                  Simulação ativa — volte às premissas salvas para confirmar
                  o preço.
                </span>
              )}
              <button
                type="button"
                onClick={() => void handleCopiarResumo()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
              >
                {resumoCopiado ? (
                  <Check className="w-3.5 h-3.5 text-[#4A7A60]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {resumoCopiado ? 'Resumo copiado ✓' : 'Copiar resumo'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleExportarXlsx}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar .xlsx</span>
              </button>
              <button
                type="button"
                onClick={handleVisualizarXlsx}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Visualizar</span>
              </button>
              {exportError && (
                <span role="alert" className="text-xs text-[#8F2D2D]">
                  {exportError}
                </span>
              )}
              {copiaErro && (
                <span role="alert" className="text-xs text-[#8F2D2D]">
                  {copiaErro}
                </span>
              )}
              {produto.custoCalculado !== null &&
                produto.custoCalculado !== undefined && (
                  <span className="text-xs text-[#8C7B6E] tabular-nums">
                    Custo salvo na ficha:{' '}
                    {formatarValorBRL(produto.custoCalculado)}
                    {produto.precoSugerido !== null &&
                      produto.precoSugerido !== undefined && (
                        <>
                          {' · '}Preço sugerido salvo:{' '}
                          {formatarValorBRL(produto.precoSugerido)}
                        </>
                      )}
                  </span>
                )}
            </div>
          </div>
        )}
      </section>

      {/* Preço confirmado */}
      <section aria-labelledby="preco-confirmado-titulo" className="space-y-3">
        <h2
          id="preco-confirmado-titulo"
          className="text-xl font-semibold text-[#1B3A2E]"
        >
          Preço confirmado
        </h2>
        <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-4">
          {produto.precoConfirmado !== null &&
          produto.precoConfirmado !== undefined ? (
            <p className="text-sm text-[#1A1A18]">
              Preço confirmado atual:{' '}
              <strong className="tabular-nums">
                {formatarValorBRL(produto.precoConfirmado)}
              </strong>
              {unidadeVenda ? ` por ${unidadeVenda}` : ''}.
            </p>
          ) : (
            <p className="text-sm text-[#8C7B6E]">
              Nenhum preço confirmado para este produto. Confirme o preço
              calculado acima ou informe outro valor abaixo.
            </p>
          )}
          {precoConfirmadoError && (
            <div
              role="alert"
              className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]"
            >
              {precoConfirmadoError}
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1 max-w-xs">
              <label
                htmlFor="preco-confirmado"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Preço confirmado (R${unidadeVenda ? ` por ${unidadeVenda}` : ''})
              </label>
              <input
                id="preco-confirmado"
                type="text"
                inputMode="decimal"
                value={precoConfirmadoEdit}
                onChange={(e) => setPrecoConfirmadoEdit(e.target.value)}
                placeholder="0,00"
                className={inputClass}
              />
            </div>
            <button
              type="button"
              onClick={() => void handleSalvarPrecoConfirmado()}
              disabled={savingPrecoConfirmado}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>
                {savingPrecoConfirmado ? 'Salvando...' : 'Salvar preço confirmado'}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Onda do visualizador: a planilha gerada abre no próprio sistema. */}
      <DocumentoGeradoViewerModal
        open={viewer !== null}
        titulo={viewer?.titulo ?? `Ficha técnica — ${produto.nome}`}
        blobUrl={viewer?.blobUrl ?? null}
        fileName={viewer?.fileName ?? ''}
        tipo="planilha"
        onClose={fecharViewer}
      />
    </div>
  );
}
