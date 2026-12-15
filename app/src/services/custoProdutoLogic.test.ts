import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ajustarPercentual,
  aplicarArredondamentoProduto,
  calcularCustoProduto,
  converterRendimentoParaUnidadeVenda,
  descreverIndiceCoccao,
  type CustoProdutoInput,
  type PremissasProdutoInput,
} from './custoProdutoLogic';

// Onda 3B — custo/preço do produto (PLANO-ONDA3 §3.2; DECISOES-ONDA2
// §29, Rodada 5, Q2/Q3): custoInsumos = Σ (bruta × custo unitário);
// custoDireto = insumos + extras (embalagem, mão de obra, energia);
// custoPorUnidade = custoDireto ÷ quantidade da unidade de venda;
// margem sobre o custo por unidade; imposto por gross-up ÷ (1 − i/100),
// como na 2C; desconto sempre 0 (fora da v1); preço final conforme o
// seletor de `premissas_produto` (padrão: psicológico ,90).
//
// Caso fixo — receita de referência (adendo §29, 10/12/2026): linguiça
// frescal de 1 kg — bruta 1.049 g, líquida 998 g, custo de ingredientes
// pela BRUTA R$ 25,50. O caso discrimina bruta × líquida: se o custo
// viesse da quantidade LÍQUIDA (998 g em vez de 1.049 g), o custo de
// ingredientes daria R$ 24,07 (pernil 800 × 0,028 + toucinho 100 × 0,012
// + sal 20 × 0,004 + alho 5 × 0,030 + pimenta 3 × 0,080 + água 70 × 0
// = 22,40 + 1,20 + 0,08 + 0,15 + 0,24 + 0 = 24,07) e não R$ 25,50 —
// por isso o input já traz 25,50, calculado pela bruta em
// fichaTecnicaLogic.custoIngredientes.

const BASE: CustoProdutoInput = {
  custoInsumos: 25.5,
  custoEmbalagem: 0,
  custoMaoObra: 0,
  custoEnergia: 0,
  rendimento: 998,
  unidadeRendimento: 'g',
  somaLiquida: 998,
};

function premissas(
  arredondamento: PremissasProdutoInput['arredondamento'],
): PremissasProdutoInput {
  return { margem: 40, imposto: 6, arredondamento };
}

test('receita de referência — custo por kg: 25,50 ÷ 0,998 kg = 25,55', () => {
  const r = calcularCustoProduto(BASE, premissas('psicologico-90'));
  assert.equal(r.custoInsumos, 25.5);
  assert.equal(r.custosExtras, 0);
  assert.equal(r.custoDireto, 25.5);
  assert.equal(r.custoPorUnidade, 25.55);
  assert.equal(r.unidadeVenda, 'kg');
});

test('receita de referência — margem 40%: 10,22; tabela 35,77', () => {
  const r = calcularCustoProduto(BASE, premissas('psicologico-90'));
  assert.equal(r.margemValor, 10.22);
  assert.equal(r.precoTabela, 35.77);
});

test('receita de referência — imposto 6% (gross-up ÷ 0,94): 38,05; imposto 2,28', () => {
  const r = calcularCustoProduto(BASE, premissas('psicologico-90'));
  assert.equal(r.precoComImposto, 38.05);
  assert.equal(r.impostoValor, 2.28);
});

test('receita de referência — desconto sempre 0', () => {
  const r = calcularCustoProduto(BASE, premissas('psicologico-90'));
  assert.equal(r.descontoValor, 0);
});

test('receita de referência — psicológico ,90: 38,05 → 38,90/kg', () => {
  const r = calcularCustoProduto(BASE, premissas('psicologico-90'));
  assert.equal(r.precoFinal, 38.9);
});

test('receita de referência — exato: 38,05', () => {
  const r = calcularCustoProduto(BASE, premissas('exato'));
  assert.equal(r.precoFinal, 38.05);
});

test('receita de referência — próximo R$ 0,50: 38,05 → 38,50', () => {
  const r = calcularCustoProduto(BASE, premissas('proximo-0-50'));
  assert.equal(r.precoFinal, 38.5);
});

test('receita de referência — próximo R$ 1,00: 38,05 → 39,00', () => {
  const r = calcularCustoProduto(BASE, premissas('proximo-1-00'));
  assert.equal(r.precoFinal, 39);
});

test('segundo caso — extras 2,00 + 1,50 + 0,50 = 4,00; direto 29,50', () => {
  const r = calcularCustoProduto(
    { ...BASE, custoEmbalagem: 2, custoMaoObra: 1.5, custoEnergia: 0.5 },
    premissas('psicologico-90'),
  );
  assert.equal(r.custosExtras, 4);
  assert.equal(r.custoDireto, 29.5);
  assert.equal(r.custoPorUnidade, 29.56);
});

test('segundo caso — margem 40%: 11,82; tabela 41,38; ÷ 0,94 → 44,02; ,90 → 44,90', () => {
  const r = calcularCustoProduto(
    { ...BASE, custoEmbalagem: 2, custoMaoObra: 1.5, custoEnergia: 0.5 },
    premissas('psicologico-90'),
  );
  assert.equal(r.margemValor, 11.82);
  assert.equal(r.precoTabela, 41.38);
  assert.equal(r.precoComImposto, 44.02);
  assert.equal(r.impostoValor, 2.64);
  assert.equal(r.precoFinal, 44.9);
});

test('borda — rendimento null → custoPorUnidade null e precoFinal null', () => {
  const r = calcularCustoProduto(
    { ...BASE, rendimento: null, unidadeRendimento: null },
    premissas('psicologico-90'),
  );
  assert.equal(r.custoPorUnidade, null);
  assert.equal(r.unidadeVenda, null);
  assert.equal(r.precoFinal, null);
  // O custo direto continua calculado — só não há unidade para dividir.
  assert.equal(r.custoDireto, 25.5);
});

test('borda — rendimento 0 → custoPorUnidade null e precoFinal null', () => {
  const r = calcularCustoProduto(
    { ...BASE, rendimento: 0 },
    premissas('psicologico-90'),
  );
  assert.equal(r.custoPorUnidade, null);
  assert.equal(r.precoFinal, null);
});

test('borda — extras null → 0', () => {
  const r = calcularCustoProduto(
    { ...BASE, custoEmbalagem: null, custoMaoObra: null, custoEnergia: null },
    premissas('psicologico-90'),
  );
  assert.equal(r.custosExtras, 0);
  assert.equal(r.custoDireto, 25.5);
});

test('borda — margem e imposto null → 0 (tabela = custo; final arredondado do custo)', () => {
  const r = calcularCustoProduto(BASE, { margem: null, imposto: null, arredondamento: 'exato' });
  assert.equal(r.margemValor, 0);
  assert.equal(r.precoTabela, 25.55);
  assert.equal(r.precoComImposto, 25.55);
  assert.equal(r.impostoValor, 0);
  assert.equal(r.precoFinal, 25.55);
});

test('borda — imposto 100 → divisor travado em 0,01', () => {
  const r = calcularCustoProduto(BASE, { margem: 40, imposto: 100, arredondamento: 'exato' });
  // precoTabela 35,77 ÷ 0,01 = 3.577,00 (não infinito nem erro).
  assert.equal(r.precoComImposto, 3577);
  assert.equal(r.impostoValor, 3541.23);
});

test('borda — custoInsumos null → 0; extras negativos → 0', () => {
  const r = calcularCustoProduto(
    { ...BASE, custoInsumos: null, custoEmbalagem: -5, custoMaoObra: -1, custoEnergia: -2 },
    premissas('exato'),
  );
  assert.equal(r.custoInsumos, 0);
  assert.equal(r.custosExtras, 0);
  assert.equal(r.custoDireto, 0);
  assert.equal(r.custoPorUnidade, 0);
  assert.equal(r.precoFinal, 0);
});

// Arredondamento psicológico ,90 nos limites (em centavos, sem float).
test('aplicarArredondamentoProduto — psicológico ,90: 38,90 → 38,90 (já terminado em ,90)', () => {
  assert.equal(aplicarArredondamentoProduto(38.9, 'psicologico-90'), 38.9);
});

test('aplicarArredondamentoProduto — psicológico ,90: 38,95 → 39,90', () => {
  assert.equal(aplicarArredondamentoProduto(38.95, 'psicologico-90'), 39.9);
});

test('aplicarArredondamentoProduto — psicológico ,90: 23,12 → 23,90 (exemplo da Marci, §29)', () => {
  assert.equal(aplicarArredondamentoProduto(23.12, 'psicologico-90'), 23.9);
});

test('aplicarArredondamentoProduto — próximo 0,50 sobre valor exato: 38,50 → 38,50', () => {
  assert.equal(aplicarArredondamentoProduto(38.5, 'proximo-0-50'), 38.5);
});

test('aplicarArredondamentoProduto — próximo 1,00 sobre valor exato: 39,00 → 39,00', () => {
  assert.equal(aplicarArredondamentoProduto(39, 'proximo-1-00'), 39);
});

test('aplicarArredondamentoProduto — exato arredonda para 2 casas: 38,055 → 38,06', () => {
  assert.equal(aplicarArredondamentoProduto(38.055, 'exato'), 38.06);
});

// Conversão de unidade de rendimento para unidade de venda.
test('converterRendimentoParaUnidadeVenda — g → kg (÷ 1000)', () => {
  assert.deepEqual(converterRendimentoParaUnidadeVenda(998, 'g'), {
    quantidade: 0.998,
    unidade: 'kg',
  });
});

test('converterRendimentoParaUnidadeVenda — kg → kg', () => {
  assert.deepEqual(converterRendimentoParaUnidadeVenda(2.5, 'kg'), {
    quantidade: 2.5,
    unidade: 'kg',
  });
});

test('converterRendimentoParaUnidadeVenda — ml → L (÷ 1000)', () => {
  assert.deepEqual(converterRendimentoParaUnidadeVenda(1500, 'ml'), {
    quantidade: 1.5,
    unidade: 'L',
  });
});

test('converterRendimentoParaUnidadeVenda — l → L', () => {
  assert.deepEqual(converterRendimentoParaUnidadeVenda(3, 'l'), {
    quantidade: 3,
    unidade: 'L',
  });
});

test('converterRendimentoParaUnidadeVenda — porções → porção (contagem)', () => {
  assert.deepEqual(converterRendimentoParaUnidadeVenda(10, 'porções'), {
    quantidade: 10,
    unidade: 'porção',
  });
});

test('converterRendimentoParaUnidadeVenda — porcao → porção', () => {
  assert.deepEqual(converterRendimentoParaUnidadeVenda(10, 'porcao'), {
    quantidade: 10,
    unidade: 'porção',
  });
});

test('converterRendimentoParaUnidadeVenda — unidades → un (contagem)', () => {
  assert.deepEqual(converterRendimentoParaUnidadeVenda(20, 'unidades'), {
    quantidade: 20,
    unidade: 'un',
  });
});

test('converterRendimentoParaUnidadeVenda — unidade desconhecida vira contagem com a própria string', () => {
  assert.deepEqual(converterRendimentoParaUnidadeVenda(12, ' Fatia '), {
    quantidade: 12,
    unidade: 'fatia',
  });
});

test('converterRendimentoParaUnidadeVenda — null → null', () => {
  assert.deepEqual(converterRendimentoParaUnidadeVenda(null, null), {
    quantidade: null,
    unidade: null,
  });
});

test('converterRendimentoParaUnidadeVenda — unidade vazia → null', () => {
  assert.deepEqual(converterRendimentoParaUnidadeVenda(998, '  '), {
    quantidade: null,
    unidade: null,
  });
});

// Índice de cocção: rendimento ÷ soma líquida, 4 casas.
test('indiceCoccao — receita de referência: 998 ÷ 998 = 1 (4 casas)', () => {
  const r = calcularCustoProduto(BASE, premissas('psicologico-90'));
  assert.equal(r.indiceCoccao, 1);
});

test('indiceCoccao — 900 ÷ 1000 = 0,9', () => {
  const r = calcularCustoProduto(
    { ...BASE, rendimento: 900, somaLiquida: 1000 },
    premissas('psicologico-90'),
  );
  assert.equal(r.indiceCoccao, 0.9);
});

test('indiceCoccao — null sem somaLiquida', () => {
  const r = calcularCustoProduto(
    { ...BASE, somaLiquida: null },
    premissas('psicologico-90'),
  );
  assert.equal(r.indiceCoccao, null);
});

test('indiceCoccao — null sem rendimento', () => {
  const r = calcularCustoProduto(
    { ...BASE, rendimento: null, somaLiquida: 998 },
    premissas('psicologico-90'),
  );
  assert.equal(r.indiceCoccao, null);
});

// Onda planilhas interativas — passo do simulador "e se": soma o passo
// e trava no intervalo; não é regra de negócio, só guarda de interface
// para os botões +/− (margem 0–100%, imposto 0–99%).
test('ajustarPercentual — soma o passo dentro do intervalo', () => {
  assert.equal(ajustarPercentual(40, 1, 0, 100), 41);
  assert.equal(ajustarPercentual(40, -1, 0, 100), 39);
  assert.equal(ajustarPercentual(40.5, 1, 0, 100), 41.5);
});

test('ajustarPercentual — trava no mínimo e no máximo', () => {
  assert.equal(ajustarPercentual(100, 1, 0, 100), 100);
  assert.equal(ajustarPercentual(0, -1, 0, 100), 0);
  assert.equal(ajustarPercentual(99, 1, 0, 99), 99);
  assert.equal(ajustarPercentual(0, -5, 0, 99), 0);
});

test('ajustarPercentual — null vira 0 antes do passo', () => {
  assert.equal(ajustarPercentual(null, 1, 0, 100), 1);
  assert.equal(ajustarPercentual(undefined, -1, 0, 100), 0);
});

// F26 (onda de correção de UX, 10/12/2026): o índice de cocção precisa
// de leitura — um "1" sozinho não diz se houve perda no preparo.
test('descreverIndiceCoccao — 1 é sem perda no preparo', () => {
  assert.equal(descreverIndiceCoccao(1), '1,00 — sem perda no preparo');
});

test('descreverIndiceCoccao — abaixo de 1 mostra a perda em %', () => {
  assert.equal(descreverIndiceCoccao(0.92), '0,92 — perda de 8% no preparo');
  assert.equal(descreverIndiceCoccao(0.9), '0,90 — perda de 10% no preparo');
});

test('descreverIndiceCoccao — acima de 1 mostra o ganho em %', () => {
  assert.equal(descreverIndiceCoccao(1.05), '1,05 — ganho de 5% no preparo');
});
