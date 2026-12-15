// ============================================================================
// Custo/preço do produto — lógica pura e determinística (sem acesso a
// banco). CONTRATO (v1.5) §3 regra 10: cálculos de gestão são fórmulas
// com teste determinístico; PLANO-ONDA3 §3.2 (Onda 3B); DECISOES-ONDA2
// §29 (Rodada 5, Q2/Q3).
//
// FÓRMULA — adaptação da precificação de serviços da 2C (fórmula da v17,
// da própria Marci), com o custo da ficha no lugar das horas:
//   Fonte: PLANO-ONDA3 §3.2, corrigido pela Rodada 5 (§29).
//     custoInsumos   = Σ (quantidade_bruta × custo_unitario) — vem pronto
//                      no input (fichaTecnicaLogic.custoIngredientes); o
//                      custo usa a quantidade BRUTA, nunca a líquida —
//                      usar a líquida subestima o CMV (correção crítica
//                      da Rodada 5, §29).
//     custosExtras   = custoEmbalagem + custoMaoObra + custoEnergia
//     custoDireto    = custoInsumos + custosExtras
//     custoPorUnidade = custoDireto ÷ quantidade da unidade de venda
//                      (2 casas; null sem rendimento) — o rendimento /
//                      índice de cocção SÓ divide o custo total, nunca
//                      entra no custo em si.
//     margemValor    = custoPorUnidade × margem/100
//     precoTabela    = custoPorUnidade + margemValor
//     precoComImposto = precoTabela ÷ max(0.01, 1 − imposto/100)
//                      [gross-up, como na 2C — o imposto é divisor, não
//                      multiplicador]
//     impostoValor   = precoComImposto − precoTabela
//     descontoValor  = 0 sempre — fora da v1 de produto (na 2C o desconto
//                      só existe em pacote com mais de um serviço; em
//                      produto unitário não há pacote).
//     precoFinal     = arredondamento(precoComImposto, modo) conforme o
//                      seletor de `premissas_produto` — NÃO há regra única
//                      chumbada (§29): 'exato' | 'proximo-0-50' |
//                      'proximo-1-00' | 'psicologico-90'. Padrão decidido
//                      pela Marci em 10/12/2026 ~14:30: 'psicologico-90'.
//                      Null sem custoPorUnidade.
//   indiceCoccao    = rendimento ÷ somaLiquida, com 4 casas (null sem os
//                      dois ou ≤ 0). Rendimento e soma líquida precisam
//                      estar na MESMA unidade (na receita de referência
//                      as duas estão em g: 998 ÷ 998 = 1).
//
// Mesmo padrão de precificacaoLogic.ts: etapas com 2 casas decimais,
// arredondamento meio para cima; num() tratando null como 0 e negativo
// como 0. Nenhum valor é inventado: tudo vem da ficha (custo de insumos,
// rendimento) e das premissas de produto (`precos` tipo
// 'premissas_produto'). Enquanto as premissas não estiverem confirmadas
// (`precos.confirmadas = false`), os preços calculados são sugestões
// com os valores da v17 — a confirmação é da Marci (CONTRATO §3 regra 5).
// ============================================================================

import type { ArredondamentoProduto } from '../types/domain';
import { formatarBRL } from './precificacaoLogic';

export { formatarBRL };

export interface CustoProdutoInput {
  custoInsumos: number | null;
  custoEmbalagem: number | null;
  custoMaoObra: number | null;
  custoEnergia: number | null;
  rendimento: number | null;
  unidadeRendimento: string | null;
  somaLiquida?: number | null;
}

export interface PremissasProdutoInput {
  margem: number | null;
  imposto: number | null;
  arredondamento: ArredondamentoProduto;
}

export interface CalculoCustoProduto {
  custoInsumos: number;
  custosExtras: number;
  custoDireto: number;
  custoPorUnidade: number | null;
  unidadeVenda: string | null;
  indiceCoccao: number | null;
  margemValor: number;
  precoTabela: number;
  impostoValor: number;
  precoComImposto: number;
  descontoValor: 0;
  precoFinal: number | null;
}

/** Arredonda para 2 casas decimais, meio para cima (determinístico). */
function arredondar2(valor: number): number {
  return Math.round(valor * 100) / 100;
}

/** Arredonda para 4 casas decimais, meio para cima (determinístico).
 *  O índice de cocção é guardado com 4 casas, como o FC na 3A. */
function arredondar4(valor: number): number {
  return Math.round(valor * 10000) / 10000;
}

/** Valor numérico seguro: null/undefined/NaN vira 0; negativos viram 0. */
function num(valor: number | null | undefined): number {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return 0;
  return Math.max(0, valor);
}

/**
 * Converte o rendimento da ficha para a unidade de venda do produto:
 *   'g' → kg (÷ 1000); 'kg' → kg; 'ml' → L (÷ 1000); 'l' → L;
 *   'porções' / 'porcao' / 'porção' → 'porção' (contagem);
 *   'un' / 'unidade' / 'unidades' → 'un' (contagem);
 *   outra string não vazia → a própria string (trim, minúscula) como
 *   unidade de contagem, com quantidade = rendimento;
 *   null / vazia → { quantidade: null, unidade: null }.
 * Rendimento null ou ≤ 0 também devolve quantidade null — sem
 * rendimento não há unidade de venda para dividir o custo.
 */
export function converterRendimentoParaUnidadeVenda(
  rendimento: number | null | undefined,
  unidade: string | null | undefined,
): { quantidade: number | null; unidade: string | null } {
  if (
    rendimento === null ||
    rendimento === undefined ||
    Number.isNaN(rendimento) ||
    rendimento <= 0
  ) {
    return { quantidade: null, unidade: null };
  }
  if (typeof unidade !== 'string' || unidade.trim() === '') {
    return { quantidade: null, unidade: null };
  }
  const normalizada = unidade.trim().toLowerCase();
  if (normalizada === 'g') {
    return { quantidade: rendimento / 1000, unidade: 'kg' };
  }
  if (normalizada === 'kg') {
    return { quantidade: rendimento, unidade: 'kg' };
  }
  if (normalizada === 'ml') {
    return { quantidade: rendimento / 1000, unidade: 'L' };
  }
  if (normalizada === 'l') {
    return { quantidade: rendimento, unidade: 'L' };
  }
  if (normalizada === 'porções' || normalizada === 'porcao' || normalizada === 'porção') {
    return { quantidade: rendimento, unidade: 'porção' };
  }
  if (normalizada === 'un' || normalizada === 'unidade' || normalizada === 'unidades') {
    return { quantidade: rendimento, unidade: 'un' };
  }
  // Unidade desconhecida: contagem com a própria unidade informada.
  return { quantidade: rendimento, unidade: normalizada };
}

/**
 * Arredonda o preço conforme o seletor de `premissas_produto` (§29).
 * Calculado em centavos para não sofrer erro de float:
 *   'exato' → 2 casas;
 *   'proximo-0-50' → teto para o próximo múltiplo de R$ 0,50;
 *   'proximo-1-00' → teto para o próximo R$ 1,00;
 *   'psicologico-90' → próximo valor terminado em ,90 para cima
 *     (38,05 → 38,90; 38,90 → 38,90; 38,95 → 39,90).
 * Valores ≤ 0 devolvem 0.
 */
export function aplicarArredondamentoProduto(
  valor: number,
  modo: ArredondamentoProduto,
): number {
  if (valor === null || valor === undefined || Number.isNaN(valor) || valor <= 0) {
    return 0;
  }
  const centavos = Math.round(valor * 100);
  if (modo === 'exato') {
    return centavos / 100;
  }
  if (modo === 'proximo-0-50') {
    return (Math.ceil(centavos / 50) * 50) / 100;
  }
  if (modo === 'proximo-1-00') {
    return (Math.ceil(centavos / 100) * 100) / 100;
  }
  // 'psicologico-90': menor valor ≥ centavos terminado em 90 centavos.
  const base = Math.floor(centavos / 100) * 100 + 90;
  return (base < centavos ? base + 100 : base) / 100;
}

/**
 * Leitura do índice de cocção para exibição (F26, onda de correção de
 * UX, 10/12/2026): um "1" sozinho não diz nada — a RT precisa saber se
 * houve perda no preparo. Ex.: 1 → "1,00 — sem perda no preparo";
 * 0,92 → "0,92 — perda de 8% no preparo"; 1,05 → "1,05 — ganho de 5%
 * no preparo". A perda/ganho é arredondada para o inteiro mais próximo.
 * Não muda o índice — só a leitura dele.
 */
export function descreverIndiceCoccao(indice: number): string {
  const texto = indice.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (indice === 1) return `${texto} — sem perda no preparo`;
  if (indice < 1) {
    const perda = Math.round((1 - indice) * 100);
    return `${texto} — perda de ${perda}% no preparo`;
  }
  const ganho = Math.round((indice - 1) * 100);
  return `${texto} — ganho de ${ganho}% no preparo`;
}

/**
 * Passo do simulador "e se" (onda planilhas interativas): soma o passo
 * ao percentual atual e trava no intervalo [minimo, maximo]. Não é
 * regra de negócio — só guarda de interface para os botões +/− não
 * gerarem margem/imposto fora da faixa útil (margem 0–100%,
 * imposto 0–99%). O valor simulado NUNCA é gravado: só alimenta o
 * `calcularCustoProduto` da tela; as premissas salvas não mudam.
 */
export function ajustarPercentual(
  valorAtual: number | null | undefined,
  passo: number,
  minimo: number,
  maximo: number,
): number {
  const base = num(valorAtual);
  const ajustado = base + passo;
  return Math.min(maximo, Math.max(minimo, ajustado));
}

export function calcularCustoProduto(
  input: CustoProdutoInput,
  premissas: PremissasProdutoInput,
): CalculoCustoProduto {
  // Custo direto: insumos (pela BRUTA, vindo da ficha) + extras.
  const custoInsumos = arredondar2(num(input.custoInsumos));
  const custosExtras = arredondar2(
    num(input.custoEmbalagem) + num(input.custoMaoObra) + num(input.custoEnergia),
  );
  const custoDireto = arredondar2(custoInsumos + custosExtras);

  // Custo por unidade de venda: o rendimento SÓ divide o custo total.
  const conversao = converterRendimentoParaUnidadeVenda(
    input.rendimento,
    input.unidadeRendimento,
  );
  const custoPorUnidade =
    conversao.quantidade !== null && conversao.quantidade > 0
      ? arredondar2(custoDireto / conversao.quantidade)
      : null;
  const unidadeVenda = custoPorUnidade !== null ? conversao.unidade : null;

  // Índice de cocção: peso final pronto ÷ Σ líquida, com 4 casas.
  // Null sem os dois valores (ou ≤ 0) — sem soma líquida não há índice.
  const rendimentoSeguro = num(input.rendimento);
  const somaLiquidaSegura = num(input.somaLiquida);
  const indiceCoccao =
    rendimentoSeguro > 0 && somaLiquidaSegura > 0
      ? arredondar4(rendimentoSeguro / somaLiquidaSegura)
      : null;

  const margem = num(premissas.margem);
  const imposto = num(premissas.imposto);

  if (custoPorUnidade === null) {
    // Sem rendimento não há unidade para precificar: as etapas de
    // preço ficam zeradas e o preço final é null.
    return {
      custoInsumos,
      custosExtras,
      custoDireto,
      custoPorUnidade: null,
      unidadeVenda: null,
      indiceCoccao,
      margemValor: 0,
      precoTabela: 0,
      impostoValor: 0,
      precoComImposto: 0,
      descontoValor: 0,
      precoFinal: null,
    };
  }

  // Tabela: custo por unidade com margem.
  const margemValor = arredondar2((custoPorUnidade * margem) / 100);
  const precoTabela = arredondar2(custoPorUnidade + margemValor);

  // Imposto por gross-up (2C/v17): o preço com imposto é o preço de
  // tabela dividido por (1 − imposto/100). O divisor é travado em 0,01
  // no mínimo, como na v17 (Math.max(0.01, 1 − imposto/100)).
  const divisorImposto = Math.max(0.01, 1 - imposto / 100);
  const precoComImposto = arredondar2(precoTabela / divisorImposto);
  const impostoValor = arredondar2(precoComImposto - precoTabela);

  // Desconto fora da v1 de produto (não há pacote em produto unitário).
  const descontoValor = 0 as const;

  // Preço final conforme o seletor de premissas_produto.
  const precoFinal = aplicarArredondamentoProduto(
    precoComImposto,
    premissas.arredondamento,
  );

  return {
    custoInsumos,
    custosExtras,
    custoDireto,
    custoPorUnidade,
    unidadeVenda,
    indiceCoccao,
    margemValor,
    precoTabela,
    impostoValor,
    precoComImposto,
    descontoValor,
    precoFinal,
  };
}
