// ============================================================================
// Planilhas .xlsx — lógica pura e determinística (sem acesso a banco, sem
// DOM). CONTRATO (v1.5) §3 regra 10; PLANO-ONDA3 §3.4 (Onda 3D);
// DECISOES-ONDA2 §29 Q10 (`.xlsx` client-side + módulos interativos no
// app; sem certificado na v1).
//
// O QUE ESTE ARQUIVO FAZ: monta a ESTRUTURA das planilhas (abas e linhas)
// a partir dos dados que já existem no app — ficha técnica (3A), custo e
// preço do produto (3B), checklist de documentos e referências de
// temperatura (Onda 1). A escrita do arquivo .xlsx em si fica em
// app/src/utils/xlsxGenerator.ts (lib `xlsx`/SheetJS, client-side).
//
// REGRAS:
//   - Nenhum valor é inventado: tudo vem dos dados recebidos (ficha,
//     premissas, checklist, referências). Célula sem dado é `null`
//     (vira célula vazia no .xlsx), NUNCA 0 inventado — e o motivo vai
//     para a seção "Avisos" da aba, para a RT revisar.
//   - O custo de insumos usa a quantidade BRUTA (fichaTecnicaLogic —
//     Rodada 5, §29: usar a líquida subestima o CMV). O cálculo de
//     custo/preço NÃO é refeito aqui: quem calcula é custoProdutoLogic
//     e o resultado pronto (`CalculoCustoProduto`) entra como parâmetro
//     — null quando ainda não calculado.
//   - Nenhuma norma é recalculada nem inventada: a norma de origem da
//     temperatura é a que está cadastrada na referência; referência sem
//     limite/norma confirmado sai como "a conferir" (CONTRATO §3
//     regra 2; visitaRules.ts).
//   - Datas no formato DD/MM/AAAA (CONTRATO §4). Nenhum dado real de
//     cliente nos testes — só os dados fictícios da receita de
//     referência (§29) e estabelecimentos fictícios.
// ============================================================================

import type { CalculoCustoProduto } from './custoProdutoLogic';
import { custoIngredientes } from './fichaTecnicaLogic';
import type {
  ChecklistItem,
  Estab,
  FonteNutricional,
  Insumo,
  Produto,
  ProdutoInsumo,
  TempReferenciaLocal,
  ValidadeStatus,
} from '../types/domain';
import { getCatDocByKey } from '../utils/catDocs';
import { formatDateBR, getValidadeStatus } from '../utils/date';
import { slugificar } from '../utils/docxGenerator';
import { pluralizar } from '../utils/pluralizar';

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

export type CelulaPlanilha = string | number | null;

export interface PlanilhaAba {
  nome: string;
  linhas: CelulaPlanilha[][];
  /** Índices (0-based) das linhas de cabeçalho da aba — o gerador aplica
   *  negrito nelas. Uma aba pode ter mais de um cabeçalho (ex.: o
   *  registro de temperatura tem a tabela de referências e a tabela de
   *  preenchimento manual). */
  cabecalhos?: number[];
  /** Largura de cada coluna, em caracteres (vira `!cols` no .xlsx). */
  largurasColuna?: number[];
}

export interface Planilha {
  nomeArquivo: string;
  abas: PlanilhaAba[];
}

// ---------------------------------------------------------------------------
// Rótulos
// ---------------------------------------------------------------------------

const FONTE_NUTRICIONAL_LABEL: Record<FonteNutricional, string> = {
  tbca: 'TBCA/USP',
  taco: 'TACO/UNICAMP',
  fornecedor: 'Fornecedor',
  outra: 'Outra',
};

const STATUS_CHECKLIST_LABEL: Record<ChecklistItem['status'], string> = {
  tem: 'Tem',
  falta: 'Falta',
  'n.a.': 'N.A.',
  a_conferir: 'A conferir',
};

const SITUACAO_VALIDADE_LABEL: Record<ValidadeStatus, string> = {
  vencido: 'Vencido',
  vencendo: 'Vencendo em até 60 dias',
  em_dia: 'Em dia',
  sem_validade: 'Sem validade',
};

/** "Tem (automático)" × "Tem (confirmado pela RT)" (CONTRATO §3 regra 1). */
export function origemTemLabel(origem: ChecklistItem['origemTem']): string | null {
  if (origem === 'automatico') return 'Tem (automático)';
  if (origem === 'confirmado_rt') return 'Tem (confirmado pela RT)';
  return null;
}

/** Limite de referência como texto ("≤ 5 °C"); null sem limite cadastrado. */
export function limiteReferenciaLabel(ref: TempReferenciaLocal): string | null {
  if (ref.limiteRef === null || ref.limiteRef === undefined) return null;
  const operador = ref.operador === '>=' ? '≥' : '≤';
  return `${operador} ${ref.limiteRef} °C`;
}

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

/** Arredonda para 2 casas decimais, meio para cima (mesmo padrão da 3A/3B). */
function arredondar2(valor: number): number {
  return Math.round(valor * 100) / 100;
}

/** Data como AAAA-MM-DD (para o nome do arquivo, como no .docx). */
function dataArquivo(data: Date): string {
  return data.toISOString().slice(0, 10);
}

/** `AAAA-MM-DD_<prefixo>_<slug>.xlsx` */
function nomeArquivoPlanilha(prefixo: string, nome: string, data: Date): string {
  const slug = slugificar(nome) || 'planilha';
  return `${dataArquivo(data)}_${prefixo}_${slug}.xlsx`;
}

/** Rendimento como texto ("998 g"); null sem rendimento. */
function rendimentoLabel(produto: Produto): string | null {
  if (produto.rendimento === null || produto.rendimento === undefined) return null;
  return produto.unidadeRendimento
    ? `${produto.rendimento} ${produto.unidadeRendimento}`
    : String(produto.rendimento);
}

/** Bloco "Avisos" no fim da aba — uma linha por aviso, primeira coluna. */
function linhasAvisos(avisos: string[]): CelulaPlanilha[][] {
  if (avisos.length === 0) return [];
  return [[], ['Avisos'], ...avisos.map((aviso) => [`• ${aviso}` as CelulaPlanilha])];
}

// ---------------------------------------------------------------------------
// Ficha técnica + custo e preço
// ---------------------------------------------------------------------------

/**
 * Monta a planilha da ficha técnica de um produto, com duas abas:
 * "Ficha técnica" (ingredientes em ordem, quantidades bruta/líquida,
 * FC, fonte nutricional por ingrediente) e "Custo e preço" (custo de
 * insumos pela BRUTA, extras, custo direto, preço — do resultado pronto
 * de `calcularCustoProduto`, nunca recalculado aqui).
 *
 * `custo` null = custo/preço ainda não calculado: as células de preço
 * ficam vazias, com aviso — nunca se inventa preço.
 * Item cuja insumo não foi encontrado em `insumos`: nome, unidade,
 * custo e fonte ficam vazios, com aviso — nunca se inventa nome nem
 * custo 0. Se algum ingrediente estiver sem custo conhecido, o total
 * de custo da ficha fica vazio também (um total parcial seria
 * enganoso), com aviso.
 */
export function montarPlanilhaFichaProduto(
  produto: Produto,
  itens: ProdutoInsumo[],
  insumos: Insumo[],
  custo: CalculoCustoProduto | null,
  data: Date = new Date(),
): Planilha {
  const avisosFicha: string[] = [];
  const avisosCusto: string[] = [];
  const insumoPorId = new Map(insumos.map((insumo) => [insumo.id, insumo]));
  const itensOrdenados = [...itens].sort((a, b) => a.ordem - b.ordem);

  // ---- Aba "Ficha técnica" ----
  const linhasFicha: CelulaPlanilha[][] = [
    ['Produto', produto.nome],
    ['Tipo de produto', produto.tipoProduto ?? null],
    ['Rendimento', rendimentoLabel(produto)],
    ['Status', produto.status],
    // Rodada 8 — onda de normas municipais: o carimbo/registro do SIM
    // (Produto.registroSim) agora vai para a ficha exportada. Null vira
    // "não informado" — nunca se inventa número de registro.
    ['Registro/carimbo do SIM', produto.registroSim?.trim() || 'não informado'],
    [],
    [
      'Ordem',
      'Ingrediente',
      'Qtd. bruta',
      'Qtd. líquida',
      'Unidade',
      'FC',
      'Custo unitário (R$)',
      'Custo (R$)',
      'Fonte nutricional',
      'Detalhe da fonte',
      'Fornecedor',
    ],
  ];
  const cabecalhoFicha = linhasFicha.length - 1;

  let somaBruta = 0;
  let somaLiquida = 0;
  let custoTotal: number | null = 0;
  for (const item of itensOrdenados) {
    const insumo = insumoPorId.get(item.insumoId);
    somaBruta = arredondar2(somaBruta + item.quantidadeBruta);
    somaLiquida = arredondar2(somaLiquida + item.quantidadeLiquida);
    if (!insumo) {
      avisosFicha.push(
        `Ingrediente da ordem ${item.ordem} sem cadastro de insumo — nome, custo unitário e fonte nutricional ficaram em branco.`,
      );
      custoTotal = null;
      linhasFicha.push([
        item.ordem,
        null,
        item.quantidadeBruta,
        item.quantidadeLiquida,
        null,
        item.fatorCorrecao,
        null,
        null,
        null,
        null,
        null,
      ]);
      continue;
    }
    const custoItem = arredondar2(item.quantidadeBruta * insumo.custoUnitario);
    if (custoTotal !== null) custoTotal = arredondar2(custoTotal + custoItem);
    linhasFicha.push([
      item.ordem,
      insumo.nome,
      item.quantidadeBruta,
      item.quantidadeLiquida,
      insumo.unidade,
      item.fatorCorrecao,
      insumo.custoUnitario,
      custoItem,
      FONTE_NUTRICIONAL_LABEL[insumo.fonteNutricional],
      insumo.fonteDetalhe,
      insumo.fornecedor,
    ]);
  }
  if (custoTotal === null) {
    avisosFicha.push(
      'Custo total da ficha não calculado — há ingrediente sem custo unitário conhecido.',
    );
  } else {
    // Confere o total pela mesma função da 3A (bruta × custo unitário).
    custoTotal = custoIngredientes(
      itensOrdenados.map((item) => ({
        quantidadeBruta: item.quantidadeBruta,
        custoUnitario: insumoPorId.get(item.insumoId)?.custoUnitario ?? 0,
      })),
    );
  }
  linhasFicha.push([
    'Total',
    pluralizar(itensOrdenados.length, 'ingrediente', 'ingredientes'),
    somaBruta,
    somaLiquida,
    null,
    null,
    null,
    custoTotal,
    null,
    null,
    null,
  ]);
  linhasFicha.push(...linhasAvisos(avisosFicha));

  // ---- Aba "Custo e preço" ----
  const custoInsumos =
    custo !== null
      ? custo.custoInsumos
      : custoTotal; // sem cálculo pronto, mostra só o custo da ficha
  if (custo === null) {
    avisosCusto.push(
      'Custo/preço ainda não calculado — rode o cálculo de custo e preço do produto antes de usar esta planilha como preço.',
    );
  }
  if (custo !== null && custo.precoFinal === null) {
    avisosCusto.push(
      'Sem rendimento, o preço por unidade de venda não foi calculado — preencha o rendimento da ficha.',
    );
  }
  const linhasCusto: CelulaPlanilha[][] = [
    ['Produto', produto.nome],
    ['Rendimento', rendimentoLabel(produto)],
    ['Unidade de venda', custo?.unidadeVenda ?? null],
    [],
    ['Item', 'Valor (R$)', 'Detalhe'],
    [
      'Custo de insumos (quantidade bruta)',
      custoInsumos,
      'Σ quantidade bruta × custo unitário',
    ],
    ['Embalagem', produto.custoEmbalagem, null],
    ['Mão de obra', produto.custoMaoObra, null],
    ['Energia', produto.custoEnergia, null],
    ['Custo direto', custo?.custoDireto ?? null, 'Insumos + extras'],
    [
      'Custo por unidade de venda',
      custo?.custoPorUnidade ?? null,
      custo?.unidadeVenda ? `por ${custo.unidadeVenda}` : null,
    ],
    ['Índice de cocção', custo?.indiceCoccao ?? null, 'Peso final ÷ Σ líquida'],
    ['Margem', custo?.margemValor ?? null, null],
    ['Preço de tabela', custo?.precoTabela ?? null, null],
    ['Imposto (gross-up)', custo?.impostoValor ?? null, null],
    ['Preço com imposto', custo?.precoComImposto ?? null, null],
    ['Desconto', custo ? custo.descontoValor : null, 'Fora da v1 de produto'],
    [
      'Preço final',
      custo?.precoFinal ?? null,
      custo?.unidadeVenda ? `por ${custo.unidadeVenda}` : null,
    ],
  ];
  const cabecalhoCusto = 4;
  linhasCusto.push(...linhasAvisos(avisosCusto));

  return {
    nomeArquivo: nomeArquivoPlanilha('ficha-tecnica', produto.nome, data),
    abas: [
      {
        nome: 'Ficha técnica',
        linhas: linhasFicha,
        cabecalhos: [cabecalhoFicha],
        largurasColuna: [8, 28, 12, 13, 9, 8, 18, 12, 17, 20, 28],
      },
      {
        nome: 'Custo e preço',
        linhas: linhasCusto,
        cabecalhos: [cabecalhoCusto],
        largurasColuna: [38, 14, 42],
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// Checklist de documentos
// ---------------------------------------------------------------------------

/**
 * Monta a planilha do checklist de documentos do estabelecimento, aba
 * única "Checklist": documento, status (tem/falta/N.A.), validade
 * (DD/MM/AAAA), situação da validade (vencido / vencendo em até 60
 * dias / em dia / sem validade — mesma regra dos alertas do app),
 * origem do "tem" (automático × confirmado pela RT) e anexo vinculado.
 *
 * `hoje` é a data de referência do cálculo de vencimento (padrão: hoje;
 * injetável nos testes para o resultado ser determinístico). A ordem
 * das linhas é a ordem recebida em `itens` (o app passa na ordem do
 * CAT_DOCS). Documento com chave fora do CAT_DOCS usa a própria chave
 * como título, sem inventar título.
 */
export function montarPlanilhaChecklist(
  estab: Estab,
  itens: ChecklistItem[],
  hoje: Date = new Date(),
  data: Date = new Date(),
): Planilha {
  const linhas: CelulaPlanilha[][] = [
    ['Estabelecimento', estab.nome],
    ['CNPJ', estab.cnpj ?? null],
    ['Data da exportação', formatDateBR(dataArquivo(data))],
    [],
    [
      'Documento',
      'Status',
      'Validade',
      'Situação da validade',
      'Origem do "tem"',
      'Anexo vinculado',
    ],
  ];
  const cabecalho = linhas.length - 1;

  for (const item of itens) {
    const titulo = getCatDocByKey(item.key)?.titulo ?? item.key;
    linhas.push([
      titulo,
      STATUS_CHECKLIST_LABEL[item.status],
      item.validade ? formatDateBR(item.validade) : null,
      SITUACAO_VALIDADE_LABEL[getValidadeStatus(item.validade, hoje)],
      item.status === 'tem' ? origemTemLabel(item.origemTem) : null,
      item.anexoId,
    ]);
  }

  return {
    nomeArquivo: nomeArquivoPlanilha('checklist', estab.nome, data),
    abas: [
      {
        nome: 'Checklist',
        linhas,
        cabecalhos: [cabecalho],
        largurasColuna: [56, 10, 13, 24, 26, 30],
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// Registro de temperatura
// ---------------------------------------------------------------------------

/**
 * Monta a planilha de registro de temperatura, aba única "Registro de
 * temperatura": primeiro a tabela das referências cadastradas (local /
 * equipamento, operador, limite, norma de origem, confirmada) e depois
 * a tabela de preenchimento manual — `linhasEmBranco` linhas VAZIAS
 * (data, hora, local/equipamento, valor medido, responsável), sem
 * nenhum dado inventado. É um modelo de registro: a RT preenche à mão
 * a cada medição e compara com o limite da tabela acima.
 *
 * Referência sem limite, sem norma ou não confirmada sai com a célula
 * vazia e um aviso — a conformidade dela é "a conferir" (CONTRATO
 * §3 regra 2) e não pode ser julgada pela planilha.
 */
export function montarPlanilhaTemperatura(
  referencias: TempReferenciaLocal[],
  linhasEmBranco: number = 20,
  data: Date = new Date(),
): Planilha {
  const avisos: string[] = [];
  const linhas: CelulaPlanilha[][] = [
    ['Registro de temperatura — referências e medições'],
    [],
    ['Referências cadastradas'],
    ['Local / equipamento', 'Operador', 'Limite (°C)', 'Norma de origem', 'Confirmada'],
  ];
  const cabecalhoReferencias = linhas.length - 1;

  for (const ref of referencias) {
    const limite = limiteReferenciaLabel(ref);
    if (!ref.confirmada || limite === null || !ref.normaOrigem) {
      avisos.push(
        `Referência "${ref.local}": limite ou norma de origem a conferir — a conformidade não pode ser julgada por esta planilha.`,
      );
    }
    linhas.push([
      ref.local,
      ref.operador === '>=' ? '≥' : '≤',
      ref.limiteRef,
      ref.normaOrigem,
      ref.confirmada ? 'Sim' : 'Não',
    ]);
  }

  linhas.push(
    [],
    ['Registro (preenchimento manual)'],
    ['Data', 'Hora', 'Local / equipamento', 'Valor medido (°C)', 'Responsável'],
  );
  const cabecalhoRegistro = linhas.length - 1;

  const quantidade = Math.max(0, Math.floor(linhasEmBranco));
  for (let i = 0; i < quantidade; i++) {
    linhas.push([null, null, null, null, null]);
  }

  linhas.push(
    [],
    [
      'Observação: preencha uma linha por medição e compare o valor medido com o limite da tabela de referências acima.',
    ],
  );
  linhas.push(...linhasAvisos(avisos));

  return {
    nomeArquivo: nomeArquivoPlanilha('registro-temperatura', 'temperatura', data),
    abas: [
      {
        nome: 'Registro de temperatura',
        linhas,
        cabecalhos: [cabecalhoReferencias, cabecalhoRegistro],
        largurasColuna: [38, 10, 13, 40, 12],
      },
    ],
  };
}
