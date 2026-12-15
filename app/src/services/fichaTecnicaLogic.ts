// ============================================================================
// Ficha técnica do produto — lógica pura e determinística (sem acesso a
// banco). CONTRATO (v1.5) §3 regra 10: cálculos de gestão são fórmulas
// com teste determinístico; PLANO-ONDA3 §3.1 (Onda 3A); DECISOES-ONDA2
// §29 (Rodada 5, Q2/Q3).
//
// FÓRMULAS:
//   FC (fator de correção) = quantidade_bruta ÷ quantidade_liquida (≥ 1),
//   com 4 casas decimais. FC < 1 é inválido: a bruta nunca é menor que
//   a líquida.
//   Custo de ingredientes = Σ (quantidade_bruta × custo_unitario), com
//   2 casas decimais. CORREÇÃO CRÍTICA da Rodada 5 (§29): o custo usa
//   a quantidade BRUTA, nunca a líquida — usar a líquida subestima o
//   CMV, porque o que se paga é o que entra (bruto), não o que sobra
//   após o pré-preparo.
//   Custo por porção = custo total ÷ rendimento, com 2 casas decimais;
//   null quando não há rendimento (null ou ≤ 0). O rendimento / índice
//   de cocção SÓ divide o custo total — nunca entra no custo em si.
//
// Mesmo padrão de precificacaoLogic.ts: etapas com 2 casas decimais,
// arredondamento meio para cima; num() tratando null como 0.
// Nenhum valor nutricional é calculado aqui — isso é 3C, a partir da
// composição. Nenhum valor é inventado: tudo vem da ficha (quantidades
// e custos unitários cadastrados pela RT).
// ============================================================================

import type { SubtipoLinguica, TipoEspecialLinguica } from '../types/domain';
import { TIPOS_ESPECIAIS_SEM_PROTEINA_NAO_CARNEA } from '../types/domain';

export interface ItemCustoIngrediente {
  quantidadeBruta: number;
  custoUnitario: number;
}

/** Arredonda para 2 casas decimais, meio para cima (determinístico). */
function arredondar2(valor: number): number {
  return Math.round(valor * 100) / 100;
}

/** Arredonda para 4 casas decimais, meio para cima (determinístico).
 *  O FC é guardado com 4 casas — numeric(8,4) na migração 009. */
function arredondar4(valor: number): number {
  return Math.round(valor * 10000) / 10000;
}

/** Valor numérico seguro: null/undefined/NaN vira 0; negativos viram 0. */
function num(valor: number | null | undefined): number {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return 0;
  return Math.max(0, valor);
}

/**
 * Fator de correção (FC) de um insumo na ficha: bruta ÷ líquida, com
 * 4 casas decimais. FC < 1 é inválido — a quantidade bruta nunca é
 * menor que a líquida.
 * Lança Error quando a líquida é ≤ 0 ou quando a bruta é menor que a
 * líquida.
 */
export function calcularFC(
  bruta: number | null | undefined,
  liquida: number | null | undefined,
): number {
  const brutaSegura = num(bruta);
  const liquidaSegura = num(liquida);
  if (liquidaSegura <= 0) {
    throw new Error('A quantidade líquida deve ser maior que zero para calcular o FC.');
  }
  if (brutaSegura < liquidaSegura) {
    throw new Error(
      'A quantidade bruta não pode ser menor que a quantidade líquida (FC menor que 1 é inválido).',
    );
  }
  return arredondar4(brutaSegura / liquidaSegura);
}

/**
 * Custo de ingredientes da ficha: Σ (quantidade_bruta × custo_unitario),
 * com 2 casas decimais. Usa a quantidade BRUTA — o que se paga é o que
 * entra; a líquida é só o que sobra após o pré-preparo (Rodada 5, §29).
 */
export function custoIngredientes(itens: ItemCustoIngrediente[]): number {
  const total = itens.reduce(
    (soma, item) => soma + num(item.quantidadeBruta) * num(item.custoUnitario),
    0,
  );
  return arredondar2(total);
}

/**
 * Custo por porção (ou por unidade final): custo total ÷ rendimento,
 * com 2 casas decimais. Retorna null quando não há rendimento (null
 * ou ≤ 0) — sem rendimento não há porção para dividir.
 */
export function custoPorPorcao(
  custoTotal: number | null | undefined,
  rendimento: number | null | undefined,
): number | null {
  if (rendimento === null || rendimento === undefined || Number.isNaN(rendimento)) {
    return null;
  }
  if (rendimento <= 0) return null;
  return arredondar2(num(custoTotal) / rendimento);
}

/**
 * Valida um item da composição (bruta × líquida) antes de gravar na
 * ficha. Retorna a lista de mensagens de erro (vazia quando válido):
 * ambas as quantidades devem ser > 0 e a bruta deve ser ≥ a líquida.
 */
export function validarProdutoInsumo(
  bruta: number | null | undefined,
  liquida: number | null | undefined,
): string[] {
  const erros: string[] = [];
  const brutaSegura =
    bruta === null || bruta === undefined || Number.isNaN(bruta) ? 0 : bruta;
  const liquidaSegura =
    liquida === null || liquida === undefined || Number.isNaN(liquida) ? 0 : liquida;
  if (brutaSegura <= 0) {
    erros.push('A quantidade bruta deve ser maior que zero.');
  }
  if (liquidaSegura <= 0) {
    erros.push('A quantidade líquida deve ser maior que zero.');
  }
  if (brutaSegura > 0 && liquidaSegura > 0 && brutaSegura < liquidaSegura) {
    erros.push('A quantidade bruta deve ser maior ou igual à quantidade líquida.');
  }
  return erros;
}

// ============================================================================
// Validação RTIQ da composição (adendo §29, 10/12/2026 — esclarecimento da
// Marci: não existe receita real única; a ficha valida os mínimos/máximos
// do RIISPOA por tipo de produto e deixa o resto livre por decisão do
// produtor). RTIQ da linguiça: IN MAPA nº 4/2000, Anexo III (DOU
// 05/04/2000; redação do subitem 4.1.2 dada pela IN SDA 33/2017 — a
// IN 44/2011/SDA/MAPA, citada aqui antes, foi REVOGADA pela IN SDA
// 33/2017, art. 4º, DOU 15/09/2017; a cláusula do colágeno 1,5% da
// IN 44/2011 NÃO existe mais — correção de normas, Rodada 6).
//   Ingredientes obrigatórios: carne das diferentes espécies de animais
//   de açougue e sal. Opcionais: gordura, água, proteína vegetal e/ou
//   animal, açúcares, plasma, aditivos intencionais, aromas, especiarias
//   e condimentos.
//   CMS (carne mecanicamente separada) — Anexo III, 4.2.3:
//   4.2.3.1 PROIBIDA em linguiças frescais (cruas e dessecadas);
//   4.2.3.2 em linguiças cozidas, limitada a 20%; a declaração
//   obrigatória no rótulo é exigida pela nota do item 2.2 (para
//   Tipo Calabresa, Tipo Portuguesa e Paio) — o 4.2.3.2 fixa só o
//   limite (verificação 10/12/2026, grupo B). A toscana é linguiça
//   frescal (crua), então CMS é sempre proibida nela, mesmo sem
//   subtipo informado.
//   Proteínas não cárneas (IN SDA 33/2017, art. 1º — novo subitem
//   4.1.2): máx. 2,5% como proteína agregada; PROIBIDAS em toscana,
//   calabresa, portuguesa, blumenau e colonial.
//   Parâmetros centesimais do produto final (NÃO validados aqui —
//   dependem da composição nutricional de cada insumo, que é 3C):
//   FRESCAL — umidade máx 70%, gordura máx 30%, proteína mín 12%,
//   cálcio (base seca) máx 0,1%; COZIDAS — 60% / 35% / 14% / 0,3%;
//   DESSECADAS — 55% / 30% / 15% / 0,1% (validados em
//   rotulagemLogic.ts — validarCentesimalRTIQ).
// Esta função valida SÓ as regras de ingredientes (obrigatórios
// presentes, proibidos ausentes, opcionais só da lista do RTIQ) +
// CMS + proteína não cárnea. Tipo desconhecido ou sem tipo → sem
// validação (composição livre). As mensagens são avisos para a RT,
// não bloqueios — a ficha grava mesmo com avisos.
//
// COMO O TEOR CHEGA À VALIDAÇÃO (limitação documentada): a ficha
// NÃO tem campo próprio de teor de CMS nem de proteína agregada.
// O teor é DERIVADO das quantidades da ficha por
// calcularTeoresRTIQ() — % da massa LÍQUIDA total (o que fica no
// produto final): Σ líquida da categoria ÷ Σ líquida de todos os
// itens × 100. Se a ficha não tiver quantidades (total líquida 0),
// o teor é null e a regra de limite não é validada — só a proibição
// por subtipo/tipo especial, que não depende de teor. O teor é uma
// aproximação pela massa da ficha, não uma análise laboratorial do
// produto final; a RT confere o valor antes de atestar.
// ============================================================================

/** CMS máxima em linguiça cozida (IN MAPA 4/2000, Anexo III, 4.2.3.2). */
export const CMS_MAX_COZIDA = 20;

/** Proteína não cárnea máxima como proteína agregada
 *  (IN SDA 33/2017, art. 1º — subitem 4.1.2 do Anexo III). */
export const PROTEINA_NAO_CARNEA_MAX = 2.5;

/** Categorias de insumo que contam como proteína não cárnea
 *  agregada (IN SDA 33/2017): proteína vegetal e/ou animal. O
 *  plasma é ingrediente opcional próprio do RTIQ e NÃO é contado
 *  aqui — se a RT entender que o plasma da receita deve contar
 *  como proteína agregada, esta lista precisa ser revisada. */
const CATEGORIAS_PROTEINA_NAO_CARNEA = new Set(['proteina_vegetal', 'proteina_animal']);

/** Categorias de insumo aceitas pelo RTIQ da linguiça (além das obrigatórias). */
const RTIQ_LINGUICA_OPCIONAIS = new Set([
  'gordura',
  'agua',
  'proteina_vegetal',
  'proteina_animal',
  'acucar',
  'plasma',
  'aditivo',
  'aroma',
  'especiaria',
  'condimento',
]);

/** Um item da ficha para o cálculo de teores: categoria do insumo
 *  + quantidade líquida (o que fica no produto final). */
export interface ItemTeorRTIQ {
  categoria: string | null | undefined;
  quantidadeLiquida: number | null | undefined;
}

export interface TeoresRTIQ {
  /** CMS em % da massa líquida total; null quando não há CMS na ficha
   *  (ou quando não há quantidades para calcular). */
  teorCMS: number | null;
  /** Proteína não cárnea agregada em % da massa líquida total; null
   *  quando não há proteína não cárnea na ficha (ou sem quantidades). */
  teorProteinaNaoCarnea: number | null;
}

/**
 * Teores de CMS e de proteína não cárnea da ficha, em % da massa
 * líquida total. null = categoria ausente (ou ficha sem quantidades)
 * — nunca 0 inventado: 0% e "ausente" são a mesma coisa aqui, e o
 *  null deixa claro que não há o que validar.
 */
export function calcularTeoresRTIQ(itens: ItemTeorRTIQ[]): TeoresRTIQ {
  let total = 0;
  let cms = 0;
  let proteinaNaoCarnea = 0;
  for (const item of itens) {
    const q = num(item.quantidadeLiquida);
    total += q;
    if (item.categoria === 'cms') cms += q;
    if (
      item.categoria !== null &&
      item.categoria !== undefined &&
      CATEGORIAS_PROTEINA_NAO_CARNEA.has(item.categoria)
    ) {
      proteinaNaoCarnea += q;
    }
  }
  if (total <= 0) return { teorCMS: null, teorProteinaNaoCarnea: null };
  return {
    teorCMS: cms > 0 ? arredondar2((cms / total) * 100) : null,
    teorProteinaNaoCarnea:
      proteinaNaoCarnea > 0 ? arredondar2((proteinaNaoCarnea / total) * 100) : null,
  };
}

/** "12,5" — pt-BR, até 2 casas. */
function fmtTeor(valor: number): string {
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

/**
 * Regra da CMS na linguiça (IN MAPA 4/2000, Anexo III, 4.2.3).
 * `teorCMS` é o % de CMS na massa líquida da ficha (ver
 * calcularTeoresRTIQ); null = teor não informado. `temCMS` é a
 * presença de insumo de categoria 'cms' na ficha. Sem CMS, sem
 * aviso. Avisos, nunca bloqueio.
 */
export function validarCMSLinguica(
  subtipo: SubtipoLinguica | string | null | undefined,
  tipoEspecial: TipoEspecialLinguica | string | null | undefined,
  teorCMS: number | null | undefined,
  temCMS: boolean,
): string[] {
  if (!temCMS) return [];
  // A toscana é linguiça frescal (crua) por definição — CMS sempre
  // proibida nela, mesmo que o subtipo não tenha sido informado ou
  // esteja contraditório (ex.: toscana marcada como cozida).
  if (tipoEspecial === 'toscana') {
    return [
      'Carne mecanicamente separada (CMS) é proibida na linguiça toscana — a toscana é linguiça frescal (crua) (RTIQ — IN MAPA 4/2000, Anexo III, 4.2.3.1).',
    ];
  }
  if (subtipo === 'frescal' || subtipo === 'dessecada') {
    return [
      `Carne mecanicamente separada (CMS) é proibida na linguiça ${subtipo} (RTIQ — IN MAPA 4/2000, Anexo III, 4.2.3.1).`,
    ];
  }
  if (subtipo === 'cozida') {
    if (teorCMS === null || teorCMS === undefined) {
      return [
        'CMS presente na linguiça cozida — informe o teor na ficha: o limite é 20% e a CMS deve ser declarada no rótulo (RTIQ — IN MAPA 4/2000, Anexo III, 2.2 e 4.2.3.2).',
      ];
    }
    if (teorCMS > CMS_MAX_COZIDA) {
      return [
        `CMS ${fmtTeor(teorCMS)}% acima do máximo de 20% para linguiça cozida (RTIQ — IN MAPA 4/2000, Anexo III, 4.2.3.2).`,
      ];
    }
    return [
      'CMS até 20% permitida na linguiça cozida — declarar a CMS no rótulo (RTIQ — IN MAPA 4/2000, Anexo III, 2.2 e 4.2.3.2).',
    ];
  }
  // Subtipo não informado (e não é toscana): não dá para afirmar
  // proibição nem permissão — avisar, nunca assumir.
  return [
    'Subtipo da linguiça não informado — a CMS só é permitida em linguiça cozida, até 20% (com declaração no rótulo); informe o subtipo no cadastro do produto (RTIQ — IN MAPA 4/2000, Anexo III, 4.2.3).',
  ];
}

/**
 * Regra da proteína não cárnea agregada (IN SDA 33/2017, art. 1º —
 * subitem 4.1.2 do Anexo III da IN MAPA 4/2000): máx. 2,5% como
 * proteína agregada; proibida em toscana, calabresa, portuguesa,
 * blumenau e colonial. `teorProteinaNaoCarnea` é o % na massa
 * líquida da ficha (ver calcularTeoresRTIQ); null = teor não
 * informado — sem teor não há como validar o limite (só a
 * proibição por tipo especial, que não depende de teor). Sem
 * proteína não cárnea, sem aviso. Avisos, nunca bloqueio.
 */
export function validarProteinaNaoCarnea(
  tipoEspecial: TipoEspecialLinguica | string | null | undefined,
  teorProteinaNaoCarnea: number | null | undefined,
  temProteinaNaoCarnea: boolean,
): string[] {
  if (!temProteinaNaoCarnea) return [];
  if (
    tipoEspecial !== null &&
    tipoEspecial !== undefined &&
    (TIPOS_ESPECIAIS_SEM_PROTEINA_NAO_CARNEA as readonly string[]).includes(tipoEspecial)
  ) {
    return [
      `Proteínas não cárneas são proibidas na linguiça ${tipoEspecial} (IN SDA 33/2017, art. 1º — subitem 4.1.2 do Anexo III da IN MAPA 4/2000).`,
    ];
  }
  if (teorProteinaNaoCarnea === null || teorProteinaNaoCarnea === undefined) {
    return [];
  }
  if (teorProteinaNaoCarnea > PROTEINA_NAO_CARNEA_MAX) {
    return [
      `Proteína não cárnea agregada ${fmtTeor(teorProteinaNaoCarnea)}% acima do máximo de 2,5% (IN SDA 33/2017, art. 1º — subitem 4.1.2 do Anexo III da IN MAPA 4/2000).`,
    ];
  }
  return [];
}

export interface OpcoesValidacaoRTIQ {
  /** Subtipo da linguiça (frescal/cozida/dessecada) — decide a CMS. */
  subtipo?: SubtipoLinguica | string | null;
  /** Tipo especial da linguiça — decide a CMS na toscana e a
   *  proibição de proteína não cárnea nos 5 tipos especiais. */
  tipoEspecial?: TipoEspecialLinguica | string | null;
  /** Teor de CMS em % da massa líquida (ver calcularTeoresRTIQ);
   *  null/ausente = teor não informado. */
  teorCMS?: number | null;
  /** Teor de proteína não cárnea agregada em % da massa líquida;
   *  null/ausente = teor não informado. */
  teorProteinaNaoCarnea?: number | null;
}

/**
 * Valida a composição da ficha contra o RTIQ do tipo de produto.
 * `categorias` é a lista das categorias dos insumos da ficha (na mesma
 * ordem dos itens — a ordem não importa, só a presença). `opcoes`
 * carrega subtipo, tipo especial e teores (ver calcularTeoresRTIQ)
 * para as regras de CMS e de proteína não cárnea. Retorna a
 * lista de avisos (vazia quando dentro das regras).
 */
export function validarComposicaoRTIQ(
  tipoProduto: string | null | undefined,
  categorias: Array<string | null | undefined>,
  opcoes?: OpcoesValidacaoRTIQ,
): string[] {
  if (tipoProduto !== 'linguica') return [];
  const avisos: string[] = [];
  const presentes = new Set<string>();
  let semCategoria = false;
  for (const categoria of categorias) {
    if (categoria === null || categoria === undefined || categoria === '') {
      semCategoria = true;
      continue;
    }
    presentes.add(categoria);
  }
  if (!presentes.has('carne')) {
    avisos.push(
      'A linguiça precisa de carne como ingrediente obrigatório (RTIQ — IN MAPA 4/2000).',
    );
  }
  if (!presentes.has('sal')) {
    avisos.push(
      'A linguiça precisa de sal como ingrediente obrigatório (RTIQ — IN MAPA 4/2000).',
    );
  }
  avisos.push(
    ...validarCMSLinguica(
      opcoes?.subtipo ?? null,
      opcoes?.tipoEspecial ?? null,
      opcoes?.teorCMS ?? null,
      presentes.has('cms'),
    ),
  );
  avisos.push(
    ...validarProteinaNaoCarnea(
      opcoes?.tipoEspecial ?? null,
      opcoes?.teorProteinaNaoCarnea ?? null,
      presentes.has('proteina_vegetal') || presentes.has('proteina_animal'),
    ),
  );
  for (const categoria of presentes) {
    if (
      categoria !== 'carne' &&
      categoria !== 'sal' &&
      categoria !== 'cms' &&
      !RTIQ_LINGUICA_OPCIONAIS.has(categoria)
    ) {
      avisos.push(
        `Ingrediente fora da lista do RTIQ da linguiça: ${categoria} (IN MAPA 4/2000).`,
      );
    }
  }
  if (semCategoria) {
    avisos.push(
      'Há ingrediente sem categoria — classifique o insumo para validar a ficha no RTIQ.',
    );
  }
  return avisos;
}
