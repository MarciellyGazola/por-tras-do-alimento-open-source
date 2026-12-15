// ============================================================================
// Resumo copiável da ficha técnica + custo/preço — lógica pura e
// determinística (sem acesso a banco). Onda "planilhas como aplicativo"
// (DECISOES-ONDA2 §39, Onda 3D): o botão "Copiar resumo" da aba "Custo
// e preço" monta este texto para a área de transferência, no mesmo
// espírito do resumo copiável da referência de interação (cartões com
// números grandes, resumo copiável) — sem copiar nenhum conteúdo dela.
//
// NENHUM cálculo novo aqui: o custo de ingredientes vem de
// fichaTecnicaLogic.custoIngredientes (bruta × custo unitário) e o
// custo/preço vem pronto de custoProdutoLogic.calcularCustoProduto.
// Este módulo só formata em texto — mesma fonte de verdade da tela e
// da planilha .xlsx (planilhaLogic.montarPlanilhaFichaProduto).
// Nenhum valor é inventado: sem rendimento o cálculo é null e o resumo
// diz que custo/preço não foram calculados.
// ============================================================================

import type { Insumo, Produto, ProdutoInsumo } from '../types/domain';
import { calcularFC, custoIngredientes } from './fichaTecnicaLogic';
import type { CalculoCustoProduto } from './custoProdutoLogic';
import { formatarValorBRL } from './financeiroLogic';

export interface ResumoFichaPremissas {
  margem: number | null;
  imposto: number | null;
  arredondamentoLabel: string;
  confirmadas: boolean;
  /**
   * Quando presente, o resumo é da simulação "e se" (margem/imposto
   * testados na tela) e NÃO das premissas salvas — o texto deixa isso
   * explícito para não confundir simulação com preço confirmado.
   */
  simulacao?: { margem: number; imposto: number } | null;
}

export interface ResumoFichaExtras {
  custoEmbalagem: number;
  custoMaoObra: number;
  custoEnergia: number;
}

function formatQuantidade(valor: number): string {
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
}

function formatFC(valor: number): string {
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 4 });
}

function formatPercentual(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '—';
  return `${String(valor).replace('.', ',')}%`;
}

function rendimentoLabel(produto: Produto): string {
  if (produto.rendimento === null || produto.rendimento <= 0) {
    return 'não informado';
  }
  return `${formatQuantidade(produto.rendimento)}${produto.unidadeRendimento ? ` ${produto.unidadeRendimento}` : ''}`;
}

/**
 * Monta o texto do resumo da ficha + custo/preço, pronto para a área
 * de transferência. Ordem: produto e rendimento, ingredientes com
 * bruta/líquida/FC/custo parcial, custo total, custo/preço (quando há
 * cálculo) e o estado das premissas (confirmadas, exemplo ou
 * simulação).
 */
export function montarResumoFicha(
  produto: Produto,
  itens: ProdutoInsumo[],
  insumos: Insumo[],
  calculo: CalculoCustoProduto | null,
  premissas: ResumoFichaPremissas | null,
  extras?: ResumoFichaExtras | null,
): string {
  const linhas: string[] = [];
  const insumoPorId = new Map(insumos.map((insumo) => [insumo.id, insumo]));
  const itensOrdenados = [...itens].sort((a, b) => a.ordem - b.ordem);

  linhas.push(`Ficha técnica — ${produto.nome}`);
  linhas.push(`Rendimento: ${rendimentoLabel(produto)}`);
  // Rodada 8 — onda de normas municipais: o carimbo/registro do SIM
  // (Produto.registroSim) agora vai para o resumo da ficha. Null vira
  // "não informado" — nunca se inventa número de registro.
  linhas.push(`Registro/carimbo do SIM: ${produto.registroSim?.trim() || 'não informado'}`);
  linhas.push('');

  linhas.push(`Ingredientes (${itensOrdenados.length}):`);
  if (itensOrdenados.length === 0) {
    linhas.push('Nenhum ingrediente na ficha.');
  } else {
    for (const item of itensOrdenados) {
      const insumo = insumoPorId.get(item.insumoId);
      if (!insumo) {
        linhas.push(`${item.ordem}. Insumo não localizado`);
        continue;
      }
      let fcTexto = '—';
      try {
        fcTexto = formatFC(calcularFC(item.quantidadeBruta, item.quantidadeLiquida));
      } catch {
        fcTexto = '—';
      }
      const custoParcial = item.quantidadeBruta * insumo.custoUnitario;
      linhas.push(
        `${item.ordem}. ${insumo.nome} — bruta ${formatQuantidade(item.quantidadeBruta)} ${insumo.unidade}, ` +
          `líquida ${formatQuantidade(item.quantidadeLiquida)} ${insumo.unidade}, ` +
          `FC ${fcTexto}, ${formatarValorBRL(custoParcial)}`,
      );
    }
  }

  const custoTotal = custoIngredientes(
    itensOrdenados.map((item) => ({
      quantidadeBruta: item.quantidadeBruta,
      custoUnitario: insumoPorId.get(item.insumoId)?.custoUnitario ?? 0,
    })),
  );
  linhas.push('');
  linhas.push(`Custo total de ingredientes: ${formatarValorBRL(custoTotal)}`);

  if (calculo === null) {
    linhas.push(
      'Custo e preço: sem rendimento — custo por unidade e preço não calculados.',
    );
  } else {
    const unidadeVenda = calculo.unidadeVenda ?? 'unidade de venda';
    linhas.push(
      `Custo por ${unidadeVenda}: ${calculo.custoPorUnidade !== null ? formatarValorBRL(calculo.custoPorUnidade) : '—'}`,
    );
    const embalagem = extras?.custoEmbalagem ?? 0;
    const maoObra = extras?.custoMaoObra ?? 0;
    const energia = extras?.custoEnergia ?? 0;
    linhas.push(
      `Custos extras: ${formatarValorBRL(calculo.custosExtras)} ` +
        `(embalagem ${formatarValorBRL(embalagem)} + mão de obra ${formatarValorBRL(maoObra)} + energia ${formatarValorBRL(energia)})`,
    );
    linhas.push(`Custo direto do lote: ${formatarValorBRL(calculo.custoDireto)}`);
    const margemEfetiva = premissas?.simulacao?.margem ?? premissas?.margem ?? null;
    const impostoEfetivo =
      premissas?.simulacao?.imposto ?? premissas?.imposto ?? null;
    linhas.push(
      `Margem (${formatPercentual(margemEfetiva)}): ${formatarValorBRL(calculo.margemValor)}`,
    );
    linhas.push(`Preço de tabela: ${formatarValorBRL(calculo.precoTabela)}`);
    linhas.push(
      `Imposto (${formatPercentual(impostoEfetivo)} por dentro): ${formatarValorBRL(calculo.impostoValor)}`,
    );
    linhas.push(`Preço com imposto: ${formatarValorBRL(calculo.precoComImposto)}`);
    linhas.push(
      `Preço final: ${calculo.precoFinal !== null ? formatarValorBRL(calculo.precoFinal) : '—'} por ${unidadeVenda} ` +
        `(arredondamento: ${premissas?.arredondamentoLabel ?? '—'})`,
    );
  }

  linhas.push('');
  if (premissas === null) {
    linhas.push(
      'Premissas de produto: não criadas — margem e imposto zerados no cálculo.',
    );
  } else if (premissas.simulacao) {
    linhas.push(
      `Simulação (não altera as premissas salvas): margem ${formatPercentual(premissas.simulacao.margem)}, imposto ${formatPercentual(premissas.simulacao.imposto)}.`,
    );
    linhas.push(
      premissas.confirmadas
        ? 'Premissas de produto salvas: confirmadas pela RT.'
        : 'Premissas de produto salvas: NÃO confirmadas — valores de exemplo.',
    );
  } else if (premissas.confirmadas) {
    linhas.push('Premissas de produto: confirmadas pela RT.');
  } else {
    linhas.push(
      'Premissas de produto: NÃO confirmadas — valores de exemplo, não preço final.',
    );
  }

  return linhas.join('\n');
}
