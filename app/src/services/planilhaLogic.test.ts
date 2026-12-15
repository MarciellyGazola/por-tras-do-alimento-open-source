import test from 'node:test';
import assert from 'node:assert/strict';

import { calcularCustoProduto } from './custoProdutoLogic';
import { custoIngredientes } from './fichaTecnicaLogic';
import {
  montarPlanilhaChecklist,
  montarPlanilhaFichaProduto,
  montarPlanilhaTemperatura,
  origemTemLabel,
  type Planilha,
} from './planilhaLogic';
import type {
  ChecklistItem,
  Estab,
  Insumo,
  Produto,
  ProdutoInsumo,
  TempReferenciaLocal,
} from '../types/domain';

// Onda 3D — planilhas .xlsx (PLANO-ONDA3 §3.4; DECISOES-ONDA2 §29 Q10).
// Caso fixo — receita de referência (adendo §29, 10/12/2026): linguiça
// frescal de 1 kg — bruta 1.049 g, líquida 998 g, custo de ingredientes
// pela BRUTA R$ 25,50. TODOS os valores são FICTÍCIOS, da receita de
// referência do §29 — nenhum dado real de cliente.

const DATA = new Date('2026-12-10T12:00:00Z'); // 10/12/2026
const HOJE = new Date('2026-12-10T12:00:00Z');

const PRODUTO: Produto = {
  id: 'produto-teste-linguica',
  estabId: 'estab-teste',
  nome: 'Linguiça',
  tipoProduto: 'linguica',
  descricao: 'Linguiça suína fresca — receita de referência (§29).',
  rendimento: 998,
  unidadeRendimento: 'g',
  status: 'rascunho',
  obs: null,
  custoEmbalagem: 0,
  custoMaoObra: 0,
  custoEnergia: 0,
  custoCalculado: null,
  precoSugerido: null,
  precoConfirmado: null,
  registroSim: null,
  linguicaSubtipo: 'frescal',
  linguicaTipoEspecial: null,
  produtoPadraoId: null,
  criadoEm: '2026-12-10T00:00:00.000Z',
  atualizadoEm: '2026-12-10T00:00:00.000Z',
};

function insumo(
  id: string,
  nome: string,
  custoUnitario: number,
  categoria: Insumo['categoria'],
): Insumo {
  return {
    id,
    estabId: null,
    nome,
    unidade: 'g',
    custoUnitario,
    fornecedor: 'Fornecedor Exemplo',
    fonteNutricional: 'taco',
    fonteDetalhe: 'TACO 4ª ed. 2011',
    categoria,
    nutricao: null,
    alergenicos: [],
    contemGluten: null,
    lactoseMgPor100g: null,
    obs: null,
    criadoEm: '2026-12-10T00:00:00.000Z',
    atualizadoEm: '2026-12-10T00:00:00.000Z',
  };
}

const INSUMOS: Insumo[] = [
  insumo('insumo-pernil', 'Pernil suíno', 0.028, 'carne'),
  insumo('insumo-toucinho', 'Toucinho', 0.012, 'gordura'),
  insumo('insumo-sal', 'Sal refinado', 0.004, 'sal'),
  insumo('insumo-alho', 'Alho', 0.03, 'condimento'),
  insumo('insumo-pimenta', 'Pimenta-do-reino moída', 0.08, 'especiaria'),
  insumo('insumo-agua', 'Água/gelo', 0, 'agua'),
];

function item(
  id: string,
  insumoId: string,
  bruta: number,
  liquida: number,
  fc: number,
  ordem: number,
): ProdutoInsumo {
  return {
    id,
    produtoId: PRODUTO.id,
    insumoId,
    quantidadeBruta: bruta,
    quantidadeLiquida: liquida,
    fatorCorrecao: fc,
    ordem,
    obs: null,
    criadoEm: '2026-12-10T00:00:00.000Z',
    atualizadoEm: '2026-12-10T00:00:00.000Z',
  };
}

const ITENS: ProdutoInsumo[] = [
  item('pi-01', 'insumo-pernil', 850, 800, 1.0625, 1),
  item('pi-02', 'insumo-toucinho', 100, 100, 1, 2),
  item('pi-03', 'insumo-sal', 20, 20, 1, 3),
  item('pi-04', 'insumo-alho', 6, 5, 1.2, 4),
  item('pi-05', 'insumo-pimenta', 3, 3, 1, 5),
  item('pi-06', 'insumo-agua', 70, 70, 1, 6),
];

function custoReferencia() {
  const custoInsumos = custoIngredientes(
    ITENS.map((pi) => ({
      quantidadeBruta: pi.quantidadeBruta,
      custoUnitario: INSUMOS.find((i) => i.id === pi.insumoId)?.custoUnitario ?? 0,
    })),
  );
  return calcularCustoProduto(
    {
      custoInsumos,
      custoEmbalagem: PRODUTO.custoEmbalagem,
      custoMaoObra: PRODUTO.custoMaoObra,
      custoEnergia: PRODUTO.custoEnergia,
      rendimento: PRODUTO.rendimento,
      unidadeRendimento: PRODUTO.unidadeRendimento,
      somaLiquida: 998,
    },
    { margem: 40, imposto: 6, arredondamento: 'psicologico-90' },
  );
}

/** Linha da aba cuja primeira célula é `primeiraCelula` (ou undefined). */
function linhaCom(
  planilha: Planilha,
  indiceAba: number,
  primeiraCelula: string,
): (string | number | null)[] | undefined {
  return planilha.abas[indiceAba].linhas.find((linha) => linha[0] === primeiraCelula);
}

// ---------------------------------------------------------------------------
// Ficha técnica
// ---------------------------------------------------------------------------

test('ficha: abas "Ficha técnica" + "Custo e preço" e nome do arquivo', () => {
  const planilha = montarPlanilhaFichaProduto(PRODUTO, ITENS, INSUMOS, custoReferencia(), DATA);
  assert.deepEqual(
    planilha.abas.map((aba) => aba.nome),
    ['Ficha técnica', 'Custo e preço'],
  );
  assert.equal(planilha.nomeArquivo, '2026-12-10_ficha-tecnica_linguica.xlsx');
});

test('ficha: ingredientes em ordem, com bruta/líquida/FC', () => {
  const planilha = montarPlanilhaFichaProduto(PRODUTO, ITENS, INSUMOS, custoReferencia(), DATA);
  const linhas = planilha.abas[0].linhas;
  const cabecalho = linhas.findIndex((linha) => linha[0] === 'Ordem');
  assert.notEqual(cabecalho, -1);
  const ingredientes = linhas.slice(cabecalho + 1, cabecalho + 7);
  assert.deepEqual(
    ingredientes.map((linha) => [linha[0], linha[1], linha[2], linha[3], linha[5]]),
    [
      [1, 'Pernil suíno', 850, 800, 1.0625],
      [2, 'Toucinho', 100, 100, 1],
      [3, 'Sal refinado', 20, 20, 1],
      [4, 'Alho', 6, 5, 1.2],
      [5, 'Pimenta-do-reino moída', 3, 3, 1],
      [6, 'Água/gelo', 70, 70, 1],
    ],
  );
});

test('ficha: totais — bruta 1.049 g, líquida 998 g, custo R$ 25,50', () => {
  const planilha = montarPlanilhaFichaProduto(PRODUTO, ITENS, INSUMOS, custoReferencia(), DATA);
  const total = linhaCom(planilha, 0, 'Total');
  assert.ok(total);
  assert.equal(total[2], 1049); // bruta
  assert.equal(total[3], 998); // líquida
  assert.equal(total[7], 25.5); // custo pela BRUTA (não 24,07 da líquida)
});

test('ficha: fonte nutricional por ingrediente (TACO/UNICAMP + detalhe)', () => {
  const planilha = montarPlanilhaFichaProduto(PRODUTO, ITENS, INSUMOS, custoReferencia(), DATA);
  const linhas = planilha.abas[0].linhas;
  const pernil = linhas.find((linha) => linha[1] === 'Pernil suíno');
  assert.ok(pernil);
  assert.equal(pernil[8], 'TACO/UNICAMP');
  assert.equal(pernil[9], 'TACO 4ª ed. 2011');
  assert.equal(pernil[10], 'Fornecedor Exemplo');
});

test('ficha: custo por ingrediente usa a BRUTA (pernil 850 × 0,028 = 23,80)', () => {
  const planilha = montarPlanilhaFichaProduto(PRODUTO, ITENS, INSUMOS, custoReferencia(), DATA);
  const linhas = planilha.abas[0].linhas;
  const pernil = linhas.find((linha) => linha[1] === 'Pernil suíno');
  assert.ok(pernil);
  assert.equal(pernil[7], 23.8);
});

test('custo e preço: valores da receita de referência (direto 25,50; kg 25,55; final 38,90)', () => {
  const planilha = montarPlanilhaFichaProduto(PRODUTO, ITENS, INSUMOS, custoReferencia(), DATA);
  const valor = (rotulo: string): number | null => {
    const linha = linhaCom(planilha, 1, rotulo);
    assert.ok(linha, `linha "${rotulo}" não encontrada`);
    return linha[1] as number | null;
  };
  assert.equal(valor('Custo de insumos (quantidade bruta)'), 25.5);
  assert.equal(valor('Custo direto'), 25.5);
  assert.equal(valor('Custo por unidade de venda'), 25.55);
  assert.equal(valor('Margem'), 10.22);
  assert.equal(valor('Preço de tabela'), 35.77);
  assert.equal(valor('Imposto (gross-up)'), 2.28);
  assert.equal(valor('Preço com imposto'), 38.05);
  assert.equal(valor('Desconto'), 0);
  assert.equal(valor('Preço final'), 38.9);
});

test('custo e preço: custo null → células de preço vazias, com aviso (nunca 0 inventado)', () => {
  const planilha = montarPlanilhaFichaProduto(PRODUTO, ITENS, INSUMOS, null, DATA);
  const valor = (rotulo: string): unknown => linhaCom(planilha, 1, rotulo)?.[1];
  assert.equal(valor('Custo direto'), null);
  assert.equal(valor('Custo por unidade de venda'), null);
  assert.equal(valor('Preço final'), null);
  // O custo de insumos da ficha continua visível (vem da ficha, não do cálculo).
  assert.equal(valor('Custo de insumos (quantidade bruta)'), 25.5);
  const avisos = planilha.abas[1].linhas.filter(
    (linha) => typeof linha[0] === 'string' && linha[0].startsWith('• '),
  );
  assert.equal(avisos.length, 1);
  assert.match(avisos[0][0] as string, /ainda não calculado/);
});

test('ficha: insumo ausente → nome/custo vazios e aviso; total de custo vazio', () => {
  const itensComFalha = [
    ...ITENS,
    item('pi-07', 'insumo-inexistente', 10, 10, 1, 7),
  ];
  const planilha = montarPlanilhaFichaProduto(PRODUTO, itensComFalha, INSUMOS, null, DATA);
  const linhas = planilha.abas[0].linhas;
  const falha = linhas.find((linha) => linha[0] === 7);
  assert.ok(falha);
  assert.equal(falha[1], null); // nome vazio, não inventado
  assert.equal(falha[7], null); // custo vazio, não 0 inventado
  assert.equal(linhaCom(planilha, 0, 'Total')?.[7], null);
  const avisos = planilha.abas[0].linhas.filter(
    (linha) => typeof linha[0] === 'string' && linha[0].startsWith('• '),
  );
  assert.ok(avisos.some((linha) => /sem cadastro de insumo/.test(linha[0] as string)));
  assert.ok(avisos.some((linha) => /Custo total da ficha não calculado/.test(linha[0] as string)));
});

// ---------------------------------------------------------------------------
// Checklist
// ---------------------------------------------------------------------------

const ESTAB: Estab = {
  id: 'estab-teste',
  nome: 'Frigorífico Exemplo',
  razao: 'Frigorífico Exemplo Ltda',
  cnpj: '12.345.678/0001-90',
  segmento: 'Beneficiamento de pescado',
  cidade: 'Frederico Westphalen',
  endereco: 'Rua Exemplo, 123',
  responsavel: 'Responsável Exemplo',
  contato: '(55) 99999-0000',
  situacao: 'Ativo',
  arquivado: false,
  arquivadoEm: null,
  obs: null,
  criadoEm: '2026-12-10T00:00:00.000Z',
  atualizadoEm: '2026-12-10T00:00:00.000Z',
};

function checklistItem(
  key: string,
  status: ChecklistItem['status'],
  validade: string | null,
  origemTem: ChecklistItem['origemTem'],
  anexoId: string | null,
): ChecklistItem {
  return {
    id: `estab-teste__${key}`,
    estabId: ESTAB.id,
    key,
    status,
    anexoId,
    validade,
    origemTem,
    temEm: null,
    temArquivoId: null,
    criadoEm: '2026-12-10T00:00:00.000Z',
    atualizadoEm: '2026-12-10T00:00:00.000Z',
  };
}

test('origemTemLabel: automático × confirmado pela RT × null', () => {
  assert.equal(origemTemLabel('automatico'), 'Tem (automático)');
  assert.equal(origemTemLabel('confirmado_rt'), 'Tem (confirmado pela RT)');
  assert.equal(origemTemLabel(null), null);
});

test('checklist: item vencido com "tem" automático + item "tem" confirmado sem validade', () => {
  const planilha = montarPlanilhaChecklist(
    ESTAB,
    [
      checklistItem('alvara_sanitario', 'tem', '2026-11-01', 'automatico', 'anexo-1'),
      checklistItem('manual_bpf', 'falta', '2027-06-01', null, null),
      checklistItem('contrato_social_cnpj', 'tem', null, 'confirmado_rt', 'anexo-2'),
      checklistItem('aso_manipuladores', 'n.a.', null, null, null),
    ],
    HOJE,
    DATA,
  );
  assert.deepEqual(
    planilha.abas.map((aba) => aba.nome),
    ['Checklist'],
  );
  assert.equal(planilha.nomeArquivo, '2026-12-10_checklist_frigorifico-exemplo.xlsx');
  const linhas = planilha.abas[0].linhas;
  const alvara = linhas.find((linha) => linha[0] === 'Alvará Sanitário (Vigilância Sanitária)');
  assert.ok(alvara);
  assert.deepEqual(alvara.slice(1), [
    'Tem',
    '01/11/2026',
    'Vencido',
    'Tem (automático)',
    'anexo-1',
  ]);
  const manual = linhas.find((linha) => linha[0] === 'Manual de Boas Práticas de Fabricação (BPF)');
  assert.ok(manual);
  assert.deepEqual(manual.slice(1), ['Falta', '01/06/2027', 'Em dia', null, null]);
  const contrato = linhas.find((linha) => linha[0] === 'Contrato Social e Cartão CNPJ');
  assert.ok(contrato);
  assert.deepEqual(contrato.slice(1), ['Tem', null, 'Sem validade', 'Tem (confirmado pela RT)', 'anexo-2']);
  const aso = linhas.find((linha) => linha[0] === 'ASOs (Atestados de Saúde Ocupacional) dos Manipuladores');
  assert.ok(aso);
  assert.deepEqual(aso.slice(1), ['N.A.', null, 'Sem validade', null, null]);
});

// ---------------------------------------------------------------------------
// Temperatura
// ---------------------------------------------------------------------------

const REFERENCIAS: TempReferenciaLocal[] = [
  {
    id: 'ref-1',
    local: 'Câmara fria — Resfriados',
    operador: '<=',
    limiteRef: 5,
    normaOrigem: 'RDC ANVISA 216/2004',
    confirmada: true,
  },
  {
    id: 'ref-2',
    local: 'Câmara / Freezer — Congelados',
    operador: '<=',
    limiteRef: null,
    normaOrigem: null,
    confirmada: false,
  },
];

test('temperatura: referências com limite e norma; não confirmada com aviso', () => {
  const planilha = montarPlanilhaTemperatura(REFERENCIAS, 3, DATA);
  assert.deepEqual(
    planilha.abas.map((aba) => aba.nome),
    ['Registro de temperatura'],
  );
  assert.equal(planilha.nomeArquivo, '2026-12-10_registro-temperatura_temperatura.xlsx');
  const linhas = planilha.abas[0].linhas;
  const ref1 = linhas.find((linha) => linha[0] === 'Câmara fria — Resfriados');
  assert.ok(ref1);
  assert.deepEqual(ref1.slice(1), ['≤', 5, 'RDC ANVISA 216/2004', 'Sim']);
  const ref2 = linhas.find((linha) => linha[0] === 'Câmara / Freezer — Congelados');
  assert.ok(ref2);
  assert.deepEqual(ref2.slice(1), ['≤', null, null, 'Não']);
  const avisos = linhas.filter(
    (linha) => typeof linha[0] === 'string' && linha[0].startsWith('• '),
  );
  assert.equal(avisos.length, 1);
  assert.match(avisos[0][0] as string, /a conferir/);
});

test('temperatura: linhas em branco para preenchimento manual, sem dado inventado', () => {
  const planilha = montarPlanilhaTemperatura(REFERENCIAS, 3, DATA);
  const linhas = planilha.abas[0].linhas;
  const cabecalho = linhas.findIndex((linha) => linha[0] === 'Data');
  assert.notEqual(cabecalho, -1);
  const brancas = linhas.slice(cabecalho + 1, cabecalho + 4);
  assert.equal(brancas.length, 3);
  for (const linha of brancas) {
    assert.deepEqual(linha, [null, null, null, null, null]);
  }
});

test('temperatura: padrão de 20 linhas em branco; quantidade parametrizável', () => {
  const padrao = montarPlanilhaTemperatura(REFERENCIAS, undefined, DATA);
  const linhasPadrao = padrao.abas[0].linhas;
  const cabecalho = linhasPadrao.findIndex((linha) => linha[0] === 'Data');
  const brancasPadrao = linhasPadrao.slice(cabecalho + 1).filter((linha) => linha.length === 5);
  assert.equal(brancasPadrao.length, 20);
  const zero = montarPlanilhaTemperatura(REFERENCIAS, 0, DATA);
  const linhasZero = zero.abas[0].linhas;
  const cabecalhoZero = linhasZero.findIndex((linha) => linha[0] === 'Data');
  const brancasZero = linhasZero.slice(cabecalhoZero + 1).filter((linha) => linha.length === 5);
  assert.equal(brancasZero.length, 0);
});
