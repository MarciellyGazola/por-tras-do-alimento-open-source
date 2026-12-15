// ============================================================================
// Rotulagem — lógica pura e determinística (sem acesso a banco).
// CONTRATO (v1.5) §3 regra 10: cálculo regulado (tabela nutricional,
// %VD, arredondamento, lupa, alergênicos) é 100% determinístico em
// código, nunca por IA; §3 regra 7: nenhuma norma sem conferência na
// fonte oficial. Dados em dadosRotulagem.ts.
//
// DECISÕES DE CÁLCULO (documentadas — ver também o cabeçalho de
// dadosRotulagem.ts):
//   1. A base é a quantidade LÍQUIDA de cada insumo (o que fica no
//      produto final); o rendimento é em gramas. O custo usa a BRUTA
//      (fichaTecnicaLogic.ts) — aqui não se calcula custo.
//   2. Item com unidade 'un' sem peso por unidade informado BLOQUEIA
//      o cálculo (Error com mensagem clara): não há conversão sem
//      peso por unidade.
//   3. Item 'ml' entra como gramas com AVISO explícito de aproximação
//      por densidade (1 ml ≈ 1 g). É aproximação — a RT deve confirmar
//      a densidade do ingrediente.
//   4. Valor nutricional null (dado ausente na fonte) vira 0 na soma,
//      com aviso por nutriente/ingrediente. Nada é inventado: o aviso
//      diz o que falta e a RT revisa.
//   5. Valor energético DECLARADO (RDC 429/2020, art. 32, §1º): cálculo
//      indireto com os fatores do Anexo XXII da IN 75/2020 (4/4/9
//      kcal/g) sobre os nutrientes ARREDONDADOS declarados de cada
//      coluna (100 g e porção). A soma das energias da tabela de
//      composição (TBCA/TACO) sai só como `energiaChecagemKcalPor100g`
//      p/ conferência da RT — não é o valor declarado. Fibras,
//      poliois e álcool estão fora do escopo v1 (sem dado discriminado
//      na TACO p/ estes ingredientes).
//   6. %VD (RDC 429/2020, art. 12): sobre as quantidades ARREDONDADAS
//      da porção; inteiro, meio para cima; 0 quando não significativo
//      (art. 12, §2º); null quando o nutriente não tem VDR (ex.:
//      açúcares totais).
//   7. Porção manual (fora do Anexo V) entra com aviso (RDC 429/2020,
//      art. 9º, VIII/IX: usar alimento comparável ou a energia média
//      do grupo).
//   8. Lupa (RDC 429/2020, arts. 18–19; IN 75/2020, Anexos XV e XVI):
//      limiares aplicados sobre os valores por 100 g/ml NÃO
//      arredondados (conteúdo real do alimento tal como exposto à
//      venda); Anexo XVI itens 1–6 são condicionais (só os nutrientes
//      alterados por adição entram na avaliação) e 7–18 são vedação
//      absoluta.
//   9. RTIQ centesimal: só avisos, nunca bloqueio; tipo desconhecido
//      → sem validação. A regra da CMS (IN MAPA 4/2000, Anexo III,
//      4.2.3 — proibida em frescal/dessecada, até 20% em cozida com
//      declaração no rótulo) vive em fichaTecnicaLogic.ts
//      (validarCMSLinguica) e é reexposta aqui como
//      validarCMSRotulagem, para a aba de rotulagem avisar também
//      sobre a declaração no rótulo (correção de normas, Rodada 6).
//  10. Quantidades não significativas (IN 75/2020, Anexo IV) valem
//      p/ "demais alimentos" (não suplementos/fórmulas): limiar por
//      100 g/ml E por porção, mais as subcondições de cada nutriente.
// ============================================================================

import {
  ALERGENICOS_ANEXO_III,
  ALIMENTOS_LUPA_VEDADA_ANEXO_XVI,
  FATORES_ENERGIA_ANEXO_XXII,
  INSTRUCOES_CARNE_CRUA_ANEXO_IV_RDC727,
  LIMIARES_NAO_SIGNIFICATIVOS_ANEXO_IV,
  LIMITES_LUPA_ANEXO_XV,
  LIMITES_RTIQ_LINGUICA,
  LIMIAR_LACTOSE_MG_POR_100G,
  VDR_ANEXO_II,
} from './dadosRotulagem';
import type {
  Alergenico,
  AvaliacaoLupa,
  FonteNutricional,
  Insumo,
  LinhaTabelaNutricional,
  NutrienteLupa,
  NutricaoPor100g,
  TabelaNutricional,
} from '../types/domain';
import { validarCMSLinguica } from './fichaTecnicaLogic';
import type { SubtipoLinguica, TipoEspecialLinguica } from '../types/domain';

/** Valor numérico seguro: null/undefined/NaN vira 0; negativos viram 0. */
function num(valor: number | null | undefined): number {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return 0;
  return Math.max(0, valor);
}

/** Arredonda meio para cima com `casas` decimais (determinístico). */
function arredondarMeioParaCima(valor: number, casas: number): number {
  const fator = 10 ** casas;
  return Math.round((valor + 1e-9) * fator) / fator;
}

/** Formata número p/ mensagens em pt-BR (ex.: 63,9). */
function fmt(valor: number, casas = 1): string {
  return valor.toFixed(casas).replace('.', ',');
}

/**
 * "12 g" / "200 mg" / "150 kcal" — com espaço entre número e unidade.
 * RETIFICAÇÃO da IN 75/2020 (DOU 02/05/2024, republicada em
 * 17/05/2024): ajusta o Anexo XII — espaço OBRIGATÓRIO entre o número
 * e a unidade nos títulos/subtítulos da tabela nutricional ("100 g",
 * "X g" ou "ml"). A regra vale para toda a pré-visualização da aba de
 * rotulagem: nenhum título, subtítulo ou valor junta número e unidade
 * sem espaço (nunca "100g" ou "50g"). A aba usa esta função em todos
 * os valores da tabela (ver teste do caso da linguiça).
 */
export function formatarValorComUnidade(valor: number, unidade: string): string {
  return `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} ${unidade}`;
}

const FONTE_NUTRICIONAL_ROTULO: Record<FonteNutricional, string> = {
  tbca: 'TBCA/USP',
  taco: 'TACO/UNICAMP',
  fornecedor: 'Ficha do fornecedor',
  outra: 'Outra',
};

/**
 * Selo da fonte nutricional de um insumo (lista de insumos e ficha
 * técnica — onda de aprimoramento geral w2, 10/12/2026): a fonte
 * declarada só aparece como selo quando há composição cadastrada.
 * "Sem dados" é a mesma regra da aba de rotulagem (null ou os 12
 * nutrientes null): um insumo sem nenhum dado nutricional (ex.:
 * pimenta-do-reino moída, ausente na TACO — objeto com os 12 campos
 * null no seed) exibia o selo "TACO/UNICAMP — TACO 4ª ed. 2011"
 * como se os dados existissem, enquanto a rotulagem avisava que
 * os dados faltavam. Sem dado, o selo vira "Sem dados nutricionais"
 * — a fonte declarada continua visível no formulário de edição.
 */
export function etiquetaFonteNutricional(
  insumo: Pick<Insumo, 'fonteNutricional' | 'fonteDetalhe'> & {
    nutricao?: NutricaoPor100g | null;
  },
): string {
  const nutricao = insumo.nutricao;
  const semDados =
    nutricao === null ||
    nutricao === undefined ||
    CHAVES_NUTRICAO.every((chave) => nutricao[chave] === null);
  if (semDados) return 'Sem dados nutricionais';
  const base = FONTE_NUTRICIONAL_ROTULO[insumo.fonteNutricional];
  return insumo.fonteDetalhe ? `${base} — ${insumo.fonteDetalhe}` : base;
}

// ---------------------------------------------------------------------------
// Arredondamento — IN 75/2020, Anexo III.
// ---------------------------------------------------------------------------

/**
 * Arredonda uma quantidade nutricional segundo o Anexo III da IN
 * 75/2020: ≥ 10 → inteiro; ≥ 1 e < 10 → 1 casa decimal (inteiro
 * quando a 1ª casa decimal é 0 — o número já sai assim); < 1 em g →
 * 1 casa decimal; < 1 em mg/µg → 2 casas decimais.
 * O valor energético e o %VD são sempre inteiros (RDC 429/2020,
 * art. 7º, §1º) — o chamador usa `arredondarMeioParaCima(v, 0)`.
 */
export function arredondarAnexoIII(
  valor: number,
  unidade: 'g' | 'mg' | 'µg',
): number {
  const v = num(valor);
  if (v >= 10) return arredondarMeioParaCima(v, 0);
  if (v >= 1) return arredondarMeioParaCima(v, 1);
  if (unidade === 'g') return arredondarMeioParaCima(v, 1);
  return arredondarMeioParaCima(v, 2);
}

// ---------------------------------------------------------------------------
// Tabela de informação nutricional
// ---------------------------------------------------------------------------

export interface ItemRotulagem {
  nome: string;
  unidade: 'g' | 'ml' | 'un';
  /** Quantidade líquida (o que fica no produto final). */
  quantidadeLiquida: number;
  /** Peso de 1 unidade em gramas — obrigatório quando unidade='un'. */
  pesoPorUnidade?: number | null;
  /** Composição por 100 g; null = insumo sem composição cadastrada. */
  nutricao: NutricaoPor100g | null;
  /** Aditivo alimentar (RDC 727/2022, art. 12): declarado após os
   *  demais ingredientes, com função + nome ou INS. */
  ehAditivo?: boolean;
  funcaoAditivo?: string | null;
  insAditivo?: string | null;
}

export interface OpcoesTabela {
  porcaoOrigem?: 'anexo-v' | 'manual';
  porcaoItem?: string | null;
  medidaCaseira?: string | null;
  /** Critério "sem adição" de açúcares (IN 75/2020, Anexo XX).
   *  Default: true quando nenhum ingrediente tem açúcares
   *  adicionados > 0. A RT pode forçar false. */
  semAdicaoAcucar?: boolean | null;
}

type ChaveNutriente = keyof NutricaoPor100g;

const NUTRIENTES_TABELA: Array<{
  chave: 'valorEnergetico' | ChaveNutriente;
  rotulo: string;
  unidade: 'kcal' | 'g' | 'mg';
  vdr: number | null;
}> = [
  { chave: 'valorEnergetico', rotulo: 'Valor energético', unidade: 'kcal', vdr: VDR_ANEXO_II.valorEnergetico.valor },
  { chave: 'carboidratos', rotulo: 'Carboidratos', unidade: 'g', vdr: VDR_ANEXO_II.carboidratos.valor },
  { chave: 'acucaresTotais', rotulo: 'Açúcares totais', unidade: 'g', vdr: null },
  { chave: 'acucaresAdicionados', rotulo: 'Açúcares adicionados', unidade: 'g', vdr: VDR_ANEXO_II.acucaresAdicionados.valor },
  { chave: 'proteinas', rotulo: 'Proteínas', unidade: 'g', vdr: VDR_ANEXO_II.proteinas.valor },
  { chave: 'gordurasTotais', rotulo: 'Gorduras totais', unidade: 'g', vdr: VDR_ANEXO_II.gordurasTotais.valor },
  { chave: 'gordurasSaturadas', rotulo: 'Gorduras saturadas', unidade: 'g', vdr: VDR_ANEXO_II.gordurasSaturadas.valor },
  { chave: 'gordurasTrans', rotulo: 'Gorduras trans', unidade: 'g', vdr: VDR_ANEXO_II.gordurasTrans.valor },
  { chave: 'fibras', rotulo: 'Fibra alimentar', unidade: 'g', vdr: VDR_ANEXO_II.fibras.valor },
  { chave: 'sodio', rotulo: 'Sódio', unidade: 'mg', vdr: VDR_ANEXO_II.sodio.valor },
];

const ROTULO_NUTRIENTE: Record<ChaveNutriente, string> = {
  energiaKcal: 'valor energético',
  carboidratos: 'carboidratos',
  acucaresTotais: 'açúcares totais',
  acucaresAdicionados: 'açúcares adicionados',
  proteinas: 'proteínas',
  gordurasTotais: 'gorduras totais',
  gordurasSaturadas: 'gorduras saturadas',
  gordurasTrans: 'gorduras trans',
  fibras: 'fibras alimentares',
  sodio: 'sódio',
  umidade: 'umidade',
  calcio: 'cálcio',
};

const CHAVES_NUTRICAO: ChaveNutriente[] = [
  'energiaKcal',
  'carboidratos',
  'acucaresTotais',
  'acucaresAdicionados',
  'proteinas',
  'gordurasTotais',
  'gordurasSaturadas',
  'gordurasTrans',
  'fibras',
  'sodio',
  'umidade',
  'calcio',
];

/**
 * Quantidade do item em gramas (base do cálculo). Lança Error quando
 * a unidade é 'un' sem peso por unidade. 'ml' vira gramas com aviso
 * (aproximação por densidade, 1 ml ≈ 1 g). Exportada para a aba de
 * rotulagem reutilizar a mesma conversão (lactose ponderada).
 */
export function quantidadeEmGramas(item: ItemRotulagem, avisos: string[]): number {
  const qtd = num(item.quantidadeLiquida);
  if (item.unidade === 'un') {
    const peso = item.pesoPorUnidade;
    if (peso === null || peso === undefined || Number.isNaN(peso) || peso <= 0) {
      throw new Error(
        `Não é possível calcular a tabela nutricional: o ingrediente "${item.nome}" está em unidades ("un") sem peso por unidade informado. Informe o peso de 1 unidade em gramas.`,
      );
    }
    return qtd * peso;
  }
  if (item.unidade === 'ml') {
    avisos.push(
      `Aproximação por densidade: o ingrediente "${item.nome}" está em ml e entrou no cálculo como gramas (1 ml ≈ 1 g). Confirme a densidade com a RT.`,
    );
    return qtd;
  }
  return qtd;
}

/**
 * Calcula a tabela de informação nutricional (RDC 429/2020, arts. 5º,
 * 7º, 8º e 12; IN 75/2020, Anexos II, III e IV) a partir dos itens da
 * ficha (quantidade LÍQUIDA), do rendimento em gramas e da porção.
 * Lança Error quando o rendimento ou a porção é ≤ 0, ou quando há item
 * 'un' sem peso por unidade.
 */
export function calcularTabelaNutricional(
  itens: ItemRotulagem[],
  rendimentoGramas: number,
  porcaoGramas: number,
  opcoes: OpcoesTabela = {},
): TabelaNutricional {
  const rendimento = num(rendimentoGramas);
  if (rendimento <= 0) {
    throw new Error('O rendimento em gramas deve ser maior que zero para calcular a tabela nutricional.');
  }
  const porcao = num(porcaoGramas);
  if (porcao <= 0) {
    throw new Error('A porção em gramas deve ser maior que zero para calcular a tabela nutricional.');
  }
  if (itens.length === 0) {
    throw new Error('A tabela nutricional precisa de ao menos um ingrediente.');
  }

  const avisos: string[] = [];
  const porcaoOrigem = opcoes.porcaoOrigem ?? 'anexo-v';
  if (porcaoOrigem === 'manual') {
    avisos.push(
      'Porção manual (fora do Anexo V da IN 75/2020) — conferir RDC 429/2020, art. 9º, VIII/IX: usar a porção de alimento comparável ou a energia média do grupo.',
    );
  }

  // Soma por nutriente no lote (quantidade líquida × valor/100 g).
  const totais: Record<ChaveNutriente, number> = {
    energiaKcal: 0,
    carboidratos: 0,
    acucaresTotais: 0,
    acucaresAdicionados: 0,
    proteinas: 0,
    gordurasTotais: 0,
    gordurasSaturadas: 0,
    gordurasTrans: 0,
    fibras: 0,
    sodio: 0,
    umidade: 0,
    calcio: 0,
  };
  for (const item of itens) {
    const gramas = quantidadeEmGramas(item, avisos);
    if (item.nutricao === null) {
      avisos.push(
        `Dado ausente: a composição nutricional de "${item.nome}" não foi informada (considerada 0 no cálculo). Cadastre a fonte (TBCA/TACO/fornecedor) ou revise o valor com a RT.`,
      );
      continue;
    }
    if (CHAVES_NUTRICAO.every((chave) => item.nutricao?.[chave] === null)) {
      avisos.push(
        `Dado ausente: a composição nutricional de "${item.nome}" não consta na fonte (considerada 0 no cálculo). Cadastre a fonte (TBCA/TACO/fornecedor) ou revise o valor com a RT.`,
      );
      continue;
    }
    for (const chave of CHAVES_NUTRICAO) {
      const valor = item.nutricao[chave];
      if (valor === null) {
        avisos.push(
          `Dado ausente: ${ROTULO_NUTRIENTE[chave]} de "${item.nome}" não informado na fonte (considerado 0 no cálculo).`,
        );
        continue;
      }
      totais[chave] += (gramas * valor) / 100;
    }
  }

  // Valores por 100 g e por porção (não arredondados — o arredondamento
  // do Anexo III só se aplica na declaração).
  const por100g: Record<ChaveNutriente, number> = {
    energiaKcal: 0,
    carboidratos: 0,
    acucaresTotais: 0,
    acucaresAdicionados: 0,
    proteinas: 0,
    gordurasTotais: 0,
    gordurasSaturadas: 0,
    gordurasTrans: 0,
    fibras: 0,
    sodio: 0,
    umidade: 0,
    calcio: 0,
  };
  for (const chave of CHAVES_NUTRICAO) {
    por100g[chave] = (totais[chave] / rendimento) * 100;
  }
  const porcaoRaw: Record<ChaveNutriente, number> = {
    energiaKcal: 0,
    carboidratos: 0,
    acucaresTotais: 0,
    acucaresAdicionados: 0,
    proteinas: 0,
    gordurasTotais: 0,
    gordurasSaturadas: 0,
    gordurasTrans: 0,
    fibras: 0,
    sodio: 0,
    umidade: 0,
    calcio: 0,
  };
  for (const chave of CHAVES_NUTRICAO) {
    porcaoRaw[chave] = (por100g[chave] * porcao) / 100;
  }

  const L = LIMIARES_NAO_SIGNIFICATIVOS_ANEXO_IV;
  const semAdicao =
    opcoes.semAdicaoAcucar ?? por100g.acucaresAdicionados === 0;

  // Quantidades não significativas (Anexo IV, "demais alimentos").
  const naoSig: Record<string, boolean> = {
    valorEnergetico: false, // avaliado depois da energia declarada
    carboidratos:
      por100g.carboidratos <= L.carboidratos &&
      porcaoRaw.carboidratos <= L.carboidratos &&
      por100g.acucaresTotais <= L.acucaresTotais &&
      porcaoRaw.acucaresTotais <= L.acucaresTotais,
    acucaresTotais:
      por100g.acucaresTotais <= L.acucaresTotais &&
      porcaoRaw.acucaresTotais <= L.acucaresTotais &&
      por100g.acucaresAdicionados === 0 &&
      porcaoRaw.acucaresAdicionados === 0,
    acucaresAdicionados: por100g.acucaresAdicionados === 0 && semAdicao,
    proteinas: por100g.proteinas <= L.proteinas && porcaoRaw.proteinas <= L.proteinas,
    gordurasTotais:
      por100g.gordurasTotais <= L.gordurasTotais &&
      porcaoRaw.gordurasTotais <= L.gordurasTotais &&
      por100g.gordurasSaturadas <= L.gordurasSaturadas &&
      porcaoRaw.gordurasSaturadas <= L.gordurasSaturadas &&
      por100g.gordurasTrans <= L.gordurasTrans &&
      porcaoRaw.gordurasTrans <= L.gordurasTrans,
    gordurasSaturadas:
      por100g.gordurasSaturadas <= L.gordurasSaturadas &&
      porcaoRaw.gordurasSaturadas <= L.gordurasSaturadas,
    gordurasTrans:
      por100g.gordurasTrans <= L.gordurasTrans &&
      porcaoRaw.gordurasTrans <= L.gordurasTrans,
    fibras: por100g.fibras <= L.fibras && porcaoRaw.fibras <= L.fibras,
    sodio: por100g.sodio <= L.sodioMg && porcaoRaw.sodio <= L.sodioMg,
  };

  // Valores declarados (arredondados, Anexo III; 0 quando não
  // significativo). A energia é calculada depois, a partir destes.
  const declarado100: Record<string, number> = {};
  const declaradoPorcao: Record<string, number> = {};
  for (const item of NUTRIENTES_TABELA) {
    if (item.chave === 'valorEnergetico') continue;
    const chave = item.chave as ChaveNutriente;
    const unidade = item.unidade === 'mg' ? 'mg' : 'g';
    if (naoSig[item.chave]) {
      declarado100[item.chave] = 0;
      declaradoPorcao[item.chave] = 0;
    } else {
      declarado100[item.chave] = arredondarAnexoIII(por100g[chave], unidade);
      declaradoPorcao[item.chave] = arredondarAnexoIII(porcaoRaw[chave], unidade);
    }
  }

  // Valor energético declarado (RDC 429/2020, art. 32, §1º): fatores
  // do Anexo XXII sobre os nutrientes ARREDONDADOS declarados.
  const F = FATORES_ENERGIA_ANEXO_XXII;
  const energia100 = arredondarMeioParaCima(
    F.carboidratos * declarado100.carboidratos +
      F.proteinas * declarado100.proteinas +
      F.gorduras * declarado100.gordurasTotais,
    0,
  );
  const energiaPorcao = arredondarMeioParaCima(
    F.carboidratos * declaradoPorcao.carboidratos +
      F.proteinas * declaradoPorcao.proteinas +
      F.gorduras * declaradoPorcao.gordurasTotais,
    0,
  );
  naoSig.valorEnergetico = energia100 <= L.valorEnergeticoKcal && energiaPorcao <= L.valorEnergeticoKcal;
  declarado100.valorEnergetico = naoSig.valorEnergetico ? 0 : energia100;
  declaradoPorcao.valorEnergetico = naoSig.valorEnergetico ? 0 : energiaPorcao;

  const linhas: LinhaTabelaNutricional[] = NUTRIENTES_TABELA.map((item) => {
    const ns = naoSig[item.chave];
    let vd: number | null;
    if (ns) {
      vd = 0;
    } else if (item.vdr === null) {
      vd = null;
    } else {
      vd = arredondarMeioParaCima((declaradoPorcao[item.chave] / item.vdr) * 100, 0);
    }
    return {
      nutriente: item.chave as LinhaTabelaNutricional['nutriente'],
      rotulo: item.rotulo,
      por100g: declarado100[item.chave],
      porcao: declaradoPorcao[item.chave],
      unidade: item.unidade,
      vdPercentual: vd,
      naoSignificativo: ns,
    };
  });

  const naoSignificativos = linhas.filter((l) => l.naoSignificativo).map((l) => l.rotulo);

  // Checagem: soma das energias da tabela de composição (TBCA/TACO)
  // por 100 g — só p/ conferência da RT, não é o valor declarado.
  const energiaChecagemKcalPor100g =
    totais.energiaKcal > 0 || itens.some((i) => i.nutricao?.energiaKcal !== null)
      ? arredondarMeioParaCima(por100g.energiaKcal, 1)
      : null;

  return {
    linhas,
    porcaoGramas: porcao,
    porcaoOrigem,
    porcaoItem: opcoes.porcaoItem ?? null,
    medidaCaseira: opcoes.medidaCaseira ?? null,
    notaRodape: '*Percentual de valores diários fornecidos pela porção',
    naoSignificativos,
    avisos,
    energiaChecagemKcalPor100g,
    // Valores crus por 100 g (não arredondados) — a lupa aplica os
    // limiares do Anexo XV sobre eles (RDC 429/2020, art. 19).
    por100gCru: { ...por100g },
  };
}

// ---------------------------------------------------------------------------
// Veredito da divergência de energia + valor declarado para a lupa
// (auditoria de UX, F12/F17 — 10/12/2026).
// ---------------------------------------------------------------------------

/** Tolerância da RDC 429/2020, art. 33, I: as quantidades de valor
 *  energético (e dos demais nutrientes do inciso) não podem ser
 *  superiores a 20% do valor declarado no rótulo. Texto conferido na
 *  fonte oficial (cópia FAO do DOU) em 10/12/2026: a citação
 *  "art. 32, §1º" que a auditoria atribuiu à tolerância está errada —
 *  o §1º do art. 32 trata do método de determinação da energia
 *  (cálculo indireto). O veredito usa ±20% como faixa conservadora:
 *  a norma só limita o excesso (fiscalização), mas um valor declarado
 *  muito ACIMA da soma das fontes também precisa de revisão antes de
 *  ir ao rótulo. */
export const TOLERANCIA_ENERGIA_RDC429 = 0.2;

export interface VereditoEnergia {
  declaradoKcal: number;
  somaFontesKcal: number;
  /** soma − declarado (negativo quando a soma está abaixo). */
  diferencaKcal: number;
  /** |diferença| / declarado × 100 (0 quando o declarado é 0). */
  diferencaPct: number;
  dentroTolerancia: boolean;
  /** Veredito em linguagem simples para a RT. */
  texto: string;
}

/** Número em pt-BR com `casas` decimais (ex.: 12,5). */
function formatNumeroBR(valor: number, casas: number): string {
  return valor.toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

/**
 * Veredito da divergência entre a energia declarada e a soma das
 * energias da tabela de composição (TBCA/TACO): dentro/fora da
 * tolerância de 20% (RDC 429/2020, art. 33, I) — pode declarar ou
 * revise os valores antes de declarar.
 */
export function vereditoEnergia(
  declaradoKcal: number,
  somaFontesKcal: number,
): VereditoEnergia {
  const diferencaKcal = somaFontesKcal - declaradoKcal;
  const diferencaPct =
    declaradoKcal > 0 ? (Math.abs(diferencaKcal) / declaradoKcal) * 100 : 0;
  const dentroTolerancia = diferencaPct <= TOLERANCIA_ENERGIA_RDC429 * 100;
  const pctTexto = `${formatNumeroBR(diferencaPct, 1)}%`;
  return {
    declaradoKcal,
    somaFontesKcal,
    diferencaKcal,
    diferencaPct,
    dentroTolerancia,
    texto: dentroTolerancia
      ? `Energia declarada ${formatNumeroBR(declaradoKcal, 1)} kcal; soma das fontes ${formatNumeroBR(somaFontesKcal, 1)} kcal (diferença de ${pctTexto}) — dentro da tolerância de 20% (RDC 429/2020, art. 33, I): pode declarar ${formatNumeroBR(declaradoKcal, 1)} kcal.`
      : `Energia declarada ${formatNumeroBR(declaradoKcal, 1)} kcal; soma das fontes ${formatNumeroBR(somaFontesKcal, 1)} kcal (diferença de ${pctTexto}) — acima da tolerância de 20% (RDC 429/2020, art. 33, I): revise os valores antes de declarar.`,
  };
}

/**
 * Valor declarado por 100 g/ml da tabela (o mesmo que a tabela
 * impressa mostra) — a lupa exibe o valor declarado, não o cru com
 * 2 casas que a tabela arredonda (auditoria de UX, F17).
 */
export function valorDeclaradoPor100g(
  tabela: TabelaNutricional,
  nutriente: LinhaTabelaNutricional['nutriente'],
): number | null {
  const linha = tabela.linhas.find((l) => l.nutriente === nutriente);
  return linha ? linha.por100g : null;
}

// ---------------------------------------------------------------------------
// Rotulagem nutricional frontal (lupa)
// ---------------------------------------------------------------------------

export interface OpcoesLupa {
  forma: 'solido' | 'liquido';
  /** Item do Anexo XVI em que o produto se enquadra (1–19); null =
   *  não se enquadra (lupa avaliada normalmente). */
  anexoXVIItem?: number | null;
  /** Nutrientes cujo valor original foi alterado pela adição de
   *  ingredientes (RDC 429/2020, art. 18, §2º) — só p/ itens 1–6 do
   *  Anexo XVI. */
  nutrientesAlteradosPorAdicao?: NutrienteLupa[];
}

/**
 * Avalia a rotulagem nutricional frontal (RDC 429/2020, arts. 18–19;
 * IN 75/2020, Anexos XV e XVI) a partir dos valores por 100 g/ml do
 * alimento tal como exposto à venda. Valores null são tratados como 0
 * (o dado ausente já é avisado na tabela nutricional).
 */
export function avaliarLupa(
  por100g: Pick<NutricaoPor100g, 'acucaresAdicionados' | 'gordurasSaturadas' | 'sodio'>,
  opcoes: OpcoesLupa,
): AvaliacaoLupa {
  const limites = LIMITES_LUPA_ANEXO_XV[opcoes.forma];
  const itemXVI = opcoes.anexoXVIItem ?? null;

  if (itemXVI !== null) {
    const item = ALIMENTOS_LUPA_VEDADA_ANEXO_XVI.find((i) => i.item === itemXVI);
    if (item && !item.condicional) {
      return {
        aciona: false,
        nutrientes: [],
        vedada: true,
        motivoVedacao: `Anexo XVI, item ${item.item} — ${item.descricao}: rotulagem nutricional frontal vedada.`,
        forma: opcoes.forma,
      };
    }
    if (item && item.condicional) {
      const alterados = opcoes.nutrientesAlteradosPorAdicao ?? [];
      if (alterados.length === 0) {
        return {
          aciona: false,
          nutrientes: [],
          vedada: true,
          motivoVedacao: `Anexo XVI, item ${item.item} — ${item.descricao}: rotulagem nutricional frontal vedada (sem adição de ingredientes que agreguem açúcares adicionados ou valor nutricional significativo de gorduras saturadas ou de sódio).`,
          forma: opcoes.forma,
        };
      }
      // Com adição: a lupa se aplica SÓ aos nutrientes alterados
      // (RDC 429/2020, art. 18, §2º).
      const nutrientes = avaliarLimites(por100g, limites, alterados);
      return {
        aciona: nutrientes.length > 0,
        nutrientes,
        vedada: false,
        motivoVedacao: null,
        forma: opcoes.forma,
      };
    }
  }

  const nutrientes = avaliarLimites(por100g, limites, [
    'acucaresAdicionados',
    'gordurasSaturadas',
    'sodio',
  ]);
  return {
    aciona: nutrientes.length > 0,
    nutrientes,
    vedada: false,
    motivoVedacao: null,
    forma: opcoes.forma,
  };
}

function avaliarLimites(
  por100g: Pick<NutricaoPor100g, 'acucaresAdicionados' | 'gordurasSaturadas' | 'sodio'>,
  limites: { acucaresAdicionados: number; gordurasSaturadas: number; sodio: number },
  quais: NutrienteLupa[],
): NutrienteLupa[] {
  const out: NutrienteLupa[] = [];
  if (quais.includes('acucaresAdicionados') && num(por100g.acucaresAdicionados) >= limites.acucaresAdicionados) {
    out.push('acucaresAdicionados');
  }
  if (quais.includes('gordurasSaturadas') && num(por100g.gordurasSaturadas) >= limites.gordurasSaturadas) {
    out.push('gordurasSaturadas');
  }
  if (quais.includes('sodio') && num(por100g.sodio) >= limites.sodio) {
    out.push('sodio');
  }
  return out;
}

// ---------------------------------------------------------------------------
// Lista de ingredientes — RDC 727/2022, arts. 11–12.
// ---------------------------------------------------------------------------

/**
 * Gera a lista de ingredientes em ordem decrescente de proporção
 * (quantidade líquida), com os aditivos após os demais ingredientes,
 * declarados por função tecnológica + nome completo ou INS.
 * Retorna o texto pronto ("ingredientes: ... .").
 */
export function gerarListaIngredientes(itens: ItemRotulagem[]): string {
  if (itens.length === 0) {
    throw new Error('A lista de ingredientes precisa de ao menos um ingrediente.');
  }
  const ordenados = [...itens].sort((a, b) => num(b.quantidadeLiquida) - num(a.quantidadeLiquida));
  const comuns = ordenados.filter((i) => !i.ehAditivo).map((i) => i.nome);
  const aditivos = ordenados
    .filter((i) => i.ehAditivo)
    .map((i) => {
      const funcao = (i.funcaoAditivo ?? 'aditivo').trim() || 'aditivo';
      const nome = i.insAditivo ? `INS ${i.insAditivo}` : i.nome;
      return `${funcao} (${nome})`;
    });
  return `ingredientes: ${[...comuns, ...aditivos].join(', ')}.`;
}

// ---------------------------------------------------------------------------
// Advertências — RDC 727/2022, arts. 13–15 (alergênicos) e 18–19
// (lactose); Lei 10.674/2003 (glúten).
// ---------------------------------------------------------------------------

export interface AlergenicoDeclarado {
  alergenico: Alergenico;
  /** 'contem' = o alimento contém; 'derivados' = contém derivados;
   *  'contem-e-derivados' = contém o alimento e derivados. */
  forma: 'contem' | 'derivados' | 'contem-e-derivados';
}

export interface EntradaAdvertencias {
  alergenicos: AlergenicoDeclarado[];
  /** Alergênicos de contaminação cruzada (art. 14 — exige Programa
   *  de Controle de Alergênicos). */
  podeConter: Alergenico[];
  /** Nomes comuns das espécies — obrigatório quando há crustáceos
   *  (art. 13, parágrafo único; art. 14, §2º). */
  especiesCrustaceos?: string[];
  /** Glúten (Lei 10.674/2003): todo alimento industrializado declara
   *  CONTÉM ou NÃO CONTÉM. null = não informado (vira aviso). */
  gluten: 'contem' | 'nao-contem' | null;
  /** Lactose em mg por 100 g/ml do alimento tal como exposto à venda;
   *  null = não informada (vira aviso). */
  lactoseMgPor100g: number | null;
}

export interface AdvertenciasGeradas {
  /** Texto pronto p/ o rótulo (linhas separadas por \n). */
  texto: string;
  linhas: string[];
  avisos: string[];
}

function nomeFrase(alergenico: Alergenico, especiesCrustaceos: string[]): string {
  const item = ALERGENICOS_ANEXO_III.find((a) => a.id === alergenico);
  const base = item?.nomeFrase ?? alergenico.toUpperCase();
  if (alergenico === 'crustaceos' && especiesCrustaceos.length > 0) {
    return `CRUSTÁCEOS (${especiesCrustaceos.join(', ').toUpperCase()})`;
  }
  return base;
}

/**
 * Gera as advertências do rótulo. As advertências de alergênicos são
 * agrupadas em uma única frase iniciada por "ALÉRGICOS:" (RDC
 * 727/2022, art. 15, §3º); lactose e glúten saem em linhas próprias,
 * imediatamente após/abaixo da lista de ingredientes.
 */
export function gerarAdvertencias(entrada: EntradaAdvertencias): AdvertenciasGeradas {
  const linhas: string[] = [];
  const avisos: string[] = [];
  const especies = entrada.especiesCrustaceos ?? [];

  const contem = entrada.alergenicos.filter((a) => a.forma === 'contem');
  const derivados = entrada.alergenicos.filter((a) => a.forma === 'derivados');
  const ambos = entrada.alergenicos.filter((a) => a.forma === 'contem-e-derivados');

  const partes: string[] = [];
  if (contem.length > 0) {
    partes.push(`CONTÉM ${contem.map((a) => nomeFrase(a.alergenico, especies)).join(', ')}`);
  }
  if (derivados.length > 0) {
    partes.push(`CONTÉM DERIVADOS DE ${derivados.map((a) => nomeFrase(a.alergenico, especies)).join(', ')}`);
  }
  if (ambos.length > 0) {
    partes.push(
      `CONTÉM ${ambos.map((a) => nomeFrase(a.alergenico, especies)).join(', ')} E DERIVADOS`,
    );
  }
  if (entrada.podeConter.length > 0) {
    partes.push(
      `PODE CONTER ${entrada.podeConter.map((a) => nomeFrase(a, especies)).join(', ')}`,
    );
  }
  if (partes.length > 0) {
    linhas.push(`ALÉRGICOS: ${partes.join('. ')}.`);
  }

  const temCrustaceo =
    entrada.alergenicos.some((a) => a.alergenico === 'crustaceos') ||
    entrada.podeConter.includes('crustaceos');
  if (temCrustaceo && especies.length === 0) {
    avisos.push(
      'Crustáceos declarados sem o nome comum das espécies — a advertência deve incluir as espécies (RDC 727/2022, art. 13, parágrafo único).',
    );
  }
  if (entrada.podeConter.length > 0) {
    avisos.push(
      'A advertência "PODE CONTER" exige Programa de Controle de Alergênicos (RDC 727/2022, art. 14, §1º) — confirmar com a RT.',
    );
  }

  if (entrada.lactoseMgPor100g === null) {
    avisos.push('Lactose não informada — conferir se o produto tem mais de 100 mg/100 g (RDC 727/2022, art. 18).');
  } else if (entrada.lactoseMgPor100g > LIMIAR_LACTOSE_MG_POR_100G) {
    linhas.push('CONTÉM LACTOSE');
  }

  if (entrada.gluten === null) {
    avisos.push('Glúten não informado — todo alimento industrializado deve declarar "CONTÉM GLÚTEN" ou "NÃO CONTÉM GLÚTEN" (Lei 10.674/2003, art. 1º).');
  } else {
    linhas.push(entrada.gluten === 'contem' ? 'CONTÉM GLÚTEN' : 'NÃO CONTÉM GLÚTEN');
  }

  return { texto: linhas.join('\n'), linhas, avisos };
}

// ---------------------------------------------------------------------------
// Validação centesimal RTIQ (IN MAPA 4/2000, Anexo III)
// ---------------------------------------------------------------------------

export interface CentesimalProduto {
  /** Umidade em % (g/100 g). */
  umidade: number | null;
  /** Gordura em % (g/100 g). */
  gordura: number | null;
  /** Proteína em % (g/100 g). */
  proteina: number | null;
  /** Cálcio em % (base seca). */
  calcioBaseSeca: number | null;
}

export type TipoLinguicaRTIQ = 'frescal' | 'cozida' | 'dessecada';

/**
 * Composição centesimal por 100 g do produto final, a partir dos itens
 * da ficha (quantidade líquida) e do rendimento em gramas. O cálcio
 * em base seca é cálcio (g) ÷ massa seca (g) × 100. Valores null
 * (dado ausente) viram 0 com aviso — a RT revisa.
 */
export function calcularCentesimalPor100g(
  itens: ItemRotulagem[],
  rendimentoGramas: number,
): CentesimalProduto & { calcioMgPor100g: number | null; avisos: string[] } {
  const rendimento = num(rendimentoGramas);
  if (rendimento <= 0) {
    throw new Error('O rendimento em gramas deve ser maior que zero para calcular a composição centesimal.');
  }
  const avisos: string[] = [];
  let umidadeTotal = 0;
  let gorduraTotal = 0;
  let proteinaTotal = 0;
  let calcioTotalMg = 0;
  let calcioInformado = false;
  for (const item of itens) {
    const gramas = quantidadeEmGramas(item, avisos);
    if (item.nutricao === null) continue;
    if (item.nutricao.umidade !== null) umidadeTotal += (gramas * item.nutricao.umidade) / 100;
    if (item.nutricao.gordurasTotais !== null) gorduraTotal += (gramas * item.nutricao.gordurasTotais) / 100;
    if (item.nutricao.proteinas !== null) proteinaTotal += (gramas * item.nutricao.proteinas) / 100;
    if (item.nutricao.calcio !== null) {
      calcioTotalMg += (gramas * item.nutricao.calcio) / 100;
      calcioInformado = true;
    }
  }
  const umidade = (umidadeTotal / rendimento) * 100;
  const gordura = (gorduraTotal / rendimento) * 100;
  const proteina = (proteinaTotal / rendimento) * 100;
  const calcioMgPor100g = calcioInformado ? (calcioTotalMg / rendimento) * 100 : null;
  const massaSeca = 100 - umidade;
  const calcioBaseSeca =
    calcioMgPor100g !== null && massaSeca > 0
      ? (calcioMgPor100g / 1000 / massaSeca) * 100
      : null;
  return { umidade, gordura, proteina, calcioBaseSeca, calcioMgPor100g, avisos };
}

/**
 * Valida a composição centesimal do produto final contra os limites
 * do RTIQ da linguiça (IN MAPA 4/2000, Anexo III). Retorna a lista de
 * avisos (vazia quando dentro dos limites). Tipo desconhecido ou null
 * → sem validação (retorna []). Avisos, nunca bloqueio.
 */
export function validarCentesimalRTIQ(
  tipo: TipoLinguicaRTIQ | string | null | undefined,
  centesimal: CentesimalProduto,
): string[] {
  if (tipo !== 'frescal' && tipo !== 'cozida' && tipo !== 'dessecada') return [];
  const limites = LIMITES_RTIQ_LINGUICA[tipo];
  const avisos: string[] = [];
  if (centesimal.umidade === null) {
    avisos.push('Umidade não informada — não foi possível validar o limite do RTIQ.');
  } else if (centesimal.umidade > limites.umidadeMax) {
    avisos.push(
      `Umidade ${fmt(centesimal.umidade)}% acima do máximo de ${limites.umidadeMax}% do RTIQ da linguiça ${tipo} (IN MAPA 4/2000).`,
    );
  }
  if (centesimal.gordura === null) {
    avisos.push('Gordura não informada — não foi possível validar o limite do RTIQ.');
  } else if (centesimal.gordura > limites.gorduraMax) {
    avisos.push(
      `Gordura ${fmt(centesimal.gordura)}% acima do máximo de ${limites.gorduraMax}% do RTIQ da linguiça ${tipo} (IN MAPA 4/2000).`,
    );
  }
  if (centesimal.proteina === null) {
    avisos.push('Proteína não informada — não foi possível validar o limite do RTIQ.');
  } else if (centesimal.proteina < limites.proteinaMin) {
    avisos.push(
      `Proteína ${fmt(centesimal.proteina)}% abaixo do mínimo de ${limites.proteinaMin}% do RTIQ da linguiça ${tipo} (IN MAPA 4/2000).`,
    );
  }
  if (centesimal.calcioBaseSeca === null) {
    avisos.push('Cálcio (base seca) não informado — não foi possível validar o limite do RTIQ.');
  } else if (centesimal.calcioBaseSeca > limites.calcioBaseSecaMax) {
    avisos.push(
      `Cálcio (base seca) ${fmt(centesimal.calcioBaseSeca, 3)}% acima do máximo de ${fmt(limites.calcioBaseSecaMax, 1)}% do RTIQ da linguiça ${tipo} (IN MAPA 4/2000).`,
    );
  }
  return avisos;
}

/**
 * Regra da CMS na rotulagem (IN MAPA 4/2000, Anexo III, 4.2.3) —
 * reexposição de validarCMSLinguica (fichaTecnicaLogic.ts) para a
 * aba de rotulagem: além da proibição/limite, o aviso da cozida
 * lembra a declaração obrigatória da CMS no rótulo. `teorCMS` é o
 * % de CMS na massa líquida da ficha (ver calcularTeoresRTIQ em
 * fichaTecnicaLogic.ts); null = teor não informado. `temCMS` é a
 * presença de insumo de categoria 'cms' na ficha. Avisos, nunca
 * bloqueio. Limites centesimais conferidos por subtipo (§29):
 * FRESCAL 70/30/12/0,1; COZIDA 60/35/14/0,3; DESSECADA 55/30/15/0,1
 * — os valores em dadosRotulagem.ts (LIMITES_RTIQ_LINGUICA) já
 * estavam certos; esta correção não os alterou.
 */
export function validarCMSRotulagem(
  subtipo: SubtipoLinguica | string | null | undefined,
  tipoEspecial: TipoEspecialLinguica | string | null | undefined,
  teorCMS: number | null | undefined,
  temCMS: boolean,
): string[] {
  return validarCMSLinguica(subtipo, tipoEspecial, teorCMS, temCMS);
}

// ---------------------------------------------------------------------------
// Nº de porções na embalagem — IN 75/2020, Anexo VI; RDC 429/2020,
// art. 10 (parágrafo único: não se aplica a embalagens individuais e
// a alimentos de peso variável pesados no ponto de venda).
// ---------------------------------------------------------------------------

export interface NumeroPorcoes {
  /** Nº de porções (inteiro, já arredondado quando for o caso). */
  porcoes: number;
  /** true quando a expressão é "Cerca de ...". */
  cercaDe: boolean;
  /** false p/ embalagens individuais (≤ 2 porções) — o nº não precisa
   *  ser declarado. */
  declarar: boolean;
  texto: string;
}

/**
 * Calcula o nº de porções da embalagem: ≥ 3 porções inteiras →
 * número inteiro; > 2 porções não inteiras → inteiro mais próximo,
 * expresso como "Cerca de ..."; ≤ 2 porções → embalagem individual
 * (não declarar).
 */
export function calcularNumeroPorcoes(
  pesoEmbalagemGramas: number,
  porcaoGramas: number,
): NumeroPorcoes {
  const peso = num(pesoEmbalagemGramas);
  const porcao = num(porcaoGramas);
  if (peso <= 0) throw new Error('O peso da embalagem deve ser maior que zero.');
  if (porcao <= 0) throw new Error('A porção deve ser maior que zero.');
  const n = peso / porcao;
  const inteiro = Math.abs(n - Math.round(n)) < 1e-9;
  if (n <= 2) {
    return {
      porcoes: Math.round(n),
      cercaDe: false,
      declarar: false,
      texto: 'Embalagem individual — o nº de porções não precisa ser declarado (RDC 429/2020, art. 10, parágrafo único).',
    };
  }
  if (inteiro) {
    return {
      porcoes: Math.round(n),
      cercaDe: false,
      declarar: true,
      texto: `Porções por embalagem: ${Math.round(n)}`,
    };
  }
  const arredondado = arredondarMeioParaCima(n, 0);
  return {
    porcoes: arredondado,
    cercaDe: true,
    declarar: true,
    texto: `Porções por embalagem: Cerca de ${arredondado}`,
  };
}

// ---------------------------------------------------------------------------
// Instruções de preparo p/ carne crua suína e de aves — RDC 727/2022,
// art. 34 e Anexo IV.
// ---------------------------------------------------------------------------

/**
 * Instruções obrigatórias de preparo, uso e conservação p/ produtos
 * de carne suína crua e de aves (RDC 727/2022, art. 34 e Anexo IV).
 * A primeira linha vai em negrito no rótulo.
 */
export function gerarInstrucoesCarneCrua(
  conservacao: 'refrigerado' | 'congelado',
): string[] {
  return [...INSTRUCOES_CARNE_CRUA_ANEXO_IV_RDC727[conservacao]];
}

// ---------------------------------------------------------------------------
// Formato do nº de registro do produto no SIM — Rodada 8, onda de normas
// municipais. Os dois decretos concordam: nº do produto com 4 dígitos
// sequenciais + nº de registro do estabelecimento (ex.: 0001/123; sem
// registro, 0000/XXX) — Rio dos Índios, Decreto 028/2024, art. 83;
// Frederico Westphalen, Decreto 020/2023, art. 99.
// AVISO, NUNCA BLOQUEIO: o campo continua texto livre e o salvamento
// nunca é travado — só se avisa quando o formato difere do esperado.
// ---------------------------------------------------------------------------

export const FORMATO_REGISTRO_SIM_ESPERADO = 'NNNN/estabelecimento' as const;

export const AVISO_FORMATO_REGISTRO_SIM =
  'Formato diferente do esperado (4 dígitos do produto + nº do estabelecimento, ex.: 0001/123) — confira antes de aprovar o rótulo.';

/**
 * Avalia o formato do nº de registro do produto no SIM (função pura).
 * Vazio (ainda não informado) ou no formato NNNN/estabelecimento não
 * gera aviso; qualquer outro texto gera o aviso suave acima.
 */
export function avaliarFormatoRegistroSim(valor: string | null | undefined): {
  formatoEsperado: typeof FORMATO_REGISTRO_SIM_ESPERADO;
  aviso: string | null;
} {
  const texto = (valor ?? '').trim();
  if (texto === '' || /^\d{4}\/\d+$/.test(texto)) {
    return { formatoEsperado: FORMATO_REGISTRO_SIM_ESPERADO, aviso: null };
  }
  return { formatoEsperado: FORMATO_REGISTRO_SIM_ESPERADO, aviso: AVISO_FORMATO_REGISTRO_SIM };
}
