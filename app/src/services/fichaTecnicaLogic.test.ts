import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calcularFC,
  calcularTeoresRTIQ,
  custoIngredientes,
  custoPorPorcao,
  validarCMSLinguica,
  validarComposicaoRTIQ,
  validarProdutoInsumo,
  validarProteinaNaoCarnea,
} from './fichaTecnicaLogic';

// Onda 3A — ficha técnica (PLANO-ONDA3 §3.1; DECISOES-ONDA2 §29,
// Rodada 5, Q2/Q3): FC = bruta ÷ líquida (≥ 1, 4 casas); custo de
// ingredientes = Σ (quantidade BRUTA × custo unitário) — a correção
// crítica da Rodada 5: usar a líquida subestima o CMV; custo por
// porção = custo total ÷ rendimento (null sem rendimento).
// Receita de referência (adendo §29, 10/12/2026): linguiça frescal de
// 1 kg dentro dos limites do RTIQ (IN MAPA 4/2000) — caso fixo de custo.

test('calcularFC: 10 ÷ 9,5 = 1,0526 (4 casas)', () => {
  assert.equal(calcularFC(10, 9.5), 1.0526);
});

test('calcularFC: bruta igual à líquida → 1', () => {
  assert.equal(calcularFC(10, 10), 1);
});

test('calcularFC: 10 ÷ 3 = 3,3333 (arredondamento meio para cima, 4 casas)', () => {
  assert.equal(calcularFC(10, 3), 3.3333);
});

test('calcularFC: líquida 0 → erro', () => {
  assert.throws(() => calcularFC(10, 0), /quantidade líquida deve ser maior que zero/);
});

test('calcularFC: líquida nula → erro', () => {
  assert.throws(() => calcularFC(10, null), /quantidade líquida deve ser maior que zero/);
});

test('calcularFC: bruta menor que a líquida → erro (FC < 1 inválido)', () => {
  assert.throws(() => calcularFC(9, 10), /não pode ser menor que a quantidade líquida/);
});

test('calcularFC: receita de referência — pernil 850 ÷ 800 = 1,0625', () => {
  assert.equal(calcularFC(850, 800), 1.0625);
});

test('calcularFC: receita de referência — alho 6 ÷ 5 = 1,2', () => {
  assert.equal(calcularFC(6, 5), 1.2);
});

test('custoIngredientes: usa a quantidade BRUTA: bruta 10, líquida 9, custo 5 → 50 (não 45)', () => {
  // A função só recebe bruta + custo unitário: a líquida (9) nem
  // entra na conta — se entrasse, o resultado seria 45. O caso prova
  // que o custo é bruta × custo unitário (Rodada 5, §29).
  assert.equal(custoIngredientes([{ quantidadeBruta: 10, custoUnitario: 5 }]), 50);
});

test('custoIngredientes: soma de vários itens, 2 casas', () => {
  // 10 × 5 + 2,5 × 4,2 + 0,5 × 10 = 50 + 10,5 + 5
  assert.equal(
    custoIngredientes([
      { quantidadeBruta: 10, custoUnitario: 5 },
      { quantidadeBruta: 2.5, custoUnitario: 4.2 },
      { quantidadeBruta: 0.5, custoUnitario: 10 },
    ]),
    65.5,
  );
});

test('custoIngredientes: lista vazia → 0', () => {
  assert.equal(custoIngredientes([]), 0);
});

test('custoIngredientes: arredonda para 2 casas (meio para cima)', () => {
  // 1 × 0,125 = 0,125 → 0,13
  assert.equal(custoIngredientes([{ quantidadeBruta: 1, custoUnitario: 0.125 }]), 0.13);
});

test('custoIngredientes: receita de referência (linguiça 1 kg) → R$ 25,50', () => {
  // Adendo §29: pernil 850 g × R$ 0,028 + toucinho 100 g × R$ 0,012 +
  // sal 20 g × R$ 0,004 + alho 6 g × R$ 0,030 + pimenta 3 g × R$ 0,080 +
  // água 70 g × R$ 0 = 23,80 + 1,20 + 0,08 + 0,18 + 0,24 + 0 = 25,50.
  // Custo pela BRUTA (Rodada 5): a líquida total (998 g) não entra.
  assert.equal(
    custoIngredientes([
      { quantidadeBruta: 850, custoUnitario: 0.028 },
      { quantidadeBruta: 100, custoUnitario: 0.012 },
      { quantidadeBruta: 20, custoUnitario: 0.004 },
      { quantidadeBruta: 6, custoUnitario: 0.03 },
      { quantidadeBruta: 3, custoUnitario: 0.08 },
      { quantidadeBruta: 70, custoUnitario: 0 },
    ]),
    25.5,
  );
});

test('custoPorPorcao: 50 ÷ 10 porções = 5', () => {
  assert.equal(custoPorPorcao(50, 10), 5);
});

test('custoPorPorcao: 50 ÷ 3 porções = 16,67', () => {
  assert.equal(custoPorPorcao(50, 3), 16.67);
});

test('custoPorPorcao: rendimento null → null', () => {
  assert.equal(custoPorPorcao(50, null), null);
});

test('custoPorPorcao: rendimento 0 → null', () => {
  assert.equal(custoPorPorcao(50, 0), null);
});

test('custoPorPorcao: rendimento negativo → null', () => {
  assert.equal(custoPorPorcao(50, -2), null);
});

test('validarProdutoInsumo: bruta 10, líquida 9,5 → sem erros', () => {
  assert.deepEqual(validarProdutoInsumo(10, 9.5), []);
});

test('validarProdutoInsumo: bruta igual à líquida → sem erros', () => {
  assert.deepEqual(validarProdutoInsumo(10, 10), []);
});

test('validarProdutoInsumo: líquida 0 → erro de líquida', () => {
  assert.deepEqual(validarProdutoInsumo(10, 0), [
    'A quantidade líquida deve ser maior que zero.',
  ]);
});

test('validarProdutoInsumo: bruta 0 → erro de bruta', () => {
  assert.deepEqual(validarProdutoInsumo(0, 9), [
    'A quantidade bruta deve ser maior que zero.',
  ]);
});

test('validarProdutoInsumo: bruta menor que a líquida → erro de bruta ≥ líquida', () => {
  assert.deepEqual(validarProdutoInsumo(9, 10), [
    'A quantidade bruta deve ser maior ou igual à quantidade líquida.',
  ]);
});

test('validarProdutoInsumo: bruta e líquida zeradas → dois erros (bruta e líquida)', () => {
  assert.deepEqual(validarProdutoInsumo(0, 0), [
    'A quantidade bruta deve ser maior que zero.',
    'A quantidade líquida deve ser maior que zero.',
  ]);
});

// Validação RTIQ da composição (adendo §29 — IN MAPA 4/2000, Anexo III).
// Receita de referência: carne + sal + gordura + água + condimento.

test('validarComposicaoRTIQ: linguiça com carne, sal, gordura, água e condimento → sem avisos', () => {
  assert.deepEqual(
    validarComposicaoRTIQ('linguica', ['carne', 'gordura', 'sal', 'condimento', 'agua']),
    [],
  );
});

test('validarComposicaoRTIQ: linguiça sem carne → aviso de ingrediente obrigatório', () => {
  assert.deepEqual(validarComposicaoRTIQ('linguica', ['sal', 'gordura']), [
    'A linguiça precisa de carne como ingrediente obrigatório (RTIQ — IN MAPA 4/2000).',
  ]);
});

test('validarComposicaoRTIQ: linguiça sem sal → aviso de ingrediente obrigatório', () => {
  assert.deepEqual(validarComposicaoRTIQ('linguica', ['carne', 'gordura']), [
    'A linguiça precisa de sal como ingrediente obrigatório (RTIQ — IN MAPA 4/2000).',
  ]);
});

test('validarComposicaoRTIQ: linguiça sem ingredientes → dois avisos (carne e sal)', () => {
  assert.deepEqual(validarComposicaoRTIQ('linguica', []), [
    'A linguiça precisa de carne como ingrediente obrigatório (RTIQ — IN MAPA 4/2000).',
    'A linguiça precisa de sal como ingrediente obrigatório (RTIQ — IN MAPA 4/2000).',
  ]);
});

test('validarComposicaoRTIQ: linguiça frescal com CMS → aviso de proibição (IN MAPA 4/2000, 4.2.3.1)', () => {
  assert.deepEqual(
    validarComposicaoRTIQ('linguica', ['carne', 'sal', 'cms'], { subtipo: 'frescal' }),
    [
      'Carne mecanicamente separada (CMS) é proibida na linguiça frescal (RTIQ — IN MAPA 4/2000, Anexo III, 4.2.3.1).',
    ],
  );
});

test('validarComposicaoRTIQ: linguiça com CMS e sem subtipo → aviso de subtipo não informado (não afirma proibição)', () => {
  // Correção de normas (Rodada 6): sem subtipo não dá para afirmar
  // proibição nem permissão — a CMS só é permitida em cozida.
  assert.deepEqual(validarComposicaoRTIQ('linguica', ['carne', 'sal', 'cms']), [
    'Subtipo da linguiça não informado — a CMS só é permitida em linguiça cozida, até 20% (com declaração no rótulo); informe o subtipo no cadastro do produto (RTIQ — IN MAPA 4/2000, Anexo III, 4.2.3).',
  ]);
});

test('validarComposicaoRTIQ: linguiça com categoria fora da lista → aviso', () => {
  assert.deepEqual(validarComposicaoRTIQ('linguica', ['carne', 'sal', 'outra']), [
    'Ingrediente fora da lista do RTIQ da linguiça: outra (IN MAPA 4/2000).',
  ]);
});

test('validarComposicaoRTIQ: linguiça com ingrediente sem categoria → aviso', () => {
  assert.deepEqual(validarComposicaoRTIQ('linguica', ['carne', 'sal', null]), [
    'Há ingrediente sem categoria — classifique o insumo para validar a ficha no RTIQ.',
  ]);
});

test('validarComposicaoRTIQ: tipo null → sem validação', () => {
  assert.deepEqual(validarComposicaoRTIQ(null, ['cms']), []);
});

test('validarComposicaoRTIQ: tipo outro → sem validação', () => {
  assert.deepEqual(validarComposicaoRTIQ('outro', ['cms']), []);
});

test('validarComposicaoRTIQ: tipo desconhecido → sem validação', () => {
  assert.deepEqual(validarComposicaoRTIQ('queijo', ['cms']), []);
});

// ---------------------------------------------------------------------------
// Correção de normas (Rodada 6) — CMS por subtipo/tipo especial
// (IN MAPA 4/2000, Anexo III, 4.2.3) e proteína não cárnea
// (IN SDA 33/2017, art. 1º — subitem 4.1.2).
// ---------------------------------------------------------------------------

test('calcularTeoresRTIQ: CMS e proteína não cárnea em % da massa líquida', () => {
  // Total líquida 1000 g: CMS 200 g → 20%; proteína vegetal 25 g → 2,5%.
  assert.deepEqual(
    calcularTeoresRTIQ([
      { categoria: 'carne', quantidadeLiquida: 700 },
      { categoria: 'cms', quantidadeLiquida: 200 },
      { categoria: 'proteina_vegetal', quantidadeLiquida: 25 },
      { categoria: 'sal', quantidadeLiquida: 20 },
      { categoria: 'agua', quantidadeLiquida: 55 },
    ]),
    { teorCMS: 20, teorProteinaNaoCarnea: 2.5 },
  );
});

test('calcularTeoresRTIQ: sem CMS nem proteína não cárnea → null (nunca 0 inventado)', () => {
  assert.deepEqual(
    calcularTeoresRTIQ([
      { categoria: 'carne', quantidadeLiquida: 800 },
      { categoria: 'sal', quantidadeLiquida: 20 },
    ]),
    { teorCMS: null, teorProteinaNaoCarnea: null },
  );
});

test('calcularTeoresRTIQ: ficha sem quantidades → null', () => {
  assert.deepEqual(
    calcularTeoresRTIQ([{ categoria: 'cms', quantidadeLiquida: 0 }]),
    { teorCMS: null, teorProteinaNaoCarnea: null },
  );
});

test('validarCMSLinguica: cozida com CMS 20% → permitido, com aviso de declaração no rótulo', () => {
  assert.deepEqual(validarCMSLinguica('cozida', null, 20, true), [
    'CMS até 20% permitida na linguiça cozida — declarar a CMS no rótulo (RTIQ — IN MAPA 4/2000, Anexo III, 2.2 e 4.2.3.2).',
  ]);
});

test('validarCMSLinguica: cozida com CMS 21% → acima do máximo de 20%', () => {
  assert.deepEqual(validarCMSLinguica('cozida', null, 21, true), [
    'CMS 21% acima do máximo de 20% para linguiça cozida (RTIQ — IN MAPA 4/2000, Anexo III, 4.2.3.2).',
  ]);
});

test('validarCMSLinguica: cozida com CMS sem teor → aviso para informar o teor', () => {
  const avisos = validarCMSLinguica('cozida', null, null, true);
  assert.equal(avisos.length, 1);
  assert.ok(avisos[0].includes('informe o teor'));
  assert.ok(avisos[0].includes('20%'));
});

test('validarCMSLinguica: frescal e dessecada com CMS → proibida em qualquer teor', () => {
  for (const subtipo of ['frescal', 'dessecada'] as const) {
    assert.deepEqual(validarCMSLinguica(subtipo, null, 5, true), [
      `Carne mecanicamente separada (CMS) é proibida na linguiça ${subtipo} (RTIQ — IN MAPA 4/2000, Anexo III, 4.2.3.1).`,
    ]);
  }
});

test('validarCMSLinguica: toscana com CMS → sempre proibida (toscana é frescal/crua)', () => {
  // Sem subtipo, com subtipo cozida (dado contraditório) e com
  // subtipo frescal: a toscana vence em todos os casos.
  for (const subtipo of [null, 'cozida', 'frescal'] as const) {
    assert.deepEqual(validarCMSLinguica(subtipo, 'toscana', 5, true), [
      'Carne mecanicamente separada (CMS) é proibida na linguiça toscana — a toscana é linguiça frescal (crua) (RTIQ — IN MAPA 4/2000, Anexo III, 4.2.3.1).',
    ]);
  }
});

test('validarCMSLinguica: sem CMS → sem aviso, em qualquer subtipo', () => {
  for (const subtipo of ['frescal', 'cozida', 'dessecada', null] as const) {
    assert.deepEqual(validarCMSLinguica(subtipo, null, null, false), []);
  }
});

test('validarProteinaNaoCarnea: 2,5% no limite → sem aviso; 2,6% → acima do máximo', () => {
  assert.deepEqual(validarProteinaNaoCarnea(null, 2.5, true), []);
  assert.deepEqual(validarProteinaNaoCarnea(null, 2.6, true), [
    'Proteína não cárnea agregada 2,6% acima do máximo de 2,5% (IN SDA 33/2017, art. 1º — subitem 4.1.2 do Anexo III da IN MAPA 4/2000).',
  ]);
});

test('validarProteinaNaoCarnea: proibida nos 5 tipos especiais, em qualquer teor', () => {
  for (const tipo of ['toscana', 'calabresa', 'portuguesa', 'blumenau', 'colonial'] as const) {
    assert.deepEqual(validarProteinaNaoCarnea(tipo, 1, true), [
      `Proteínas não cárneas são proibidas na linguiça ${tipo} (IN SDA 33/2017, art. 1º — subitem 4.1.2 do Anexo III da IN MAPA 4/2000).`,
    ]);
  }
});

test('validarProteinaNaoCarnea: paio/outra sem tipo especial proibido → só o limite de 2,5% vale', () => {
  assert.deepEqual(validarProteinaNaoCarnea('paio', 2.5, true), []);
  assert.deepEqual(validarProteinaNaoCarnea('outra', 2.5, true), []);
  assert.equal(validarProteinaNaoCarnea('paio', 3, true).length, 1);
});

test('validarProteinaNaoCarnea: sem proteína não cárnea → sem aviso', () => {
  assert.deepEqual(validarProteinaNaoCarnea('toscana', null, false), []);
});

test('validarComposicaoRTIQ: cozida com CMS 20% + proteína vegetal 2,5% → só o aviso de declaração da CMS', () => {
  assert.deepEqual(
    validarComposicaoRTIQ('linguica', ['carne', 'sal', 'cms', 'proteina_vegetal'], {
      subtipo: 'cozida',
      teorCMS: 20,
      teorProteinaNaoCarnea: 2.5,
    }),
    [
      'CMS até 20% permitida na linguiça cozida — declarar a CMS no rótulo (RTIQ — IN MAPA 4/2000, Anexo III, 2.2 e 4.2.3.2).',
    ],
  );
});

test('validarComposicaoRTIQ: toscana com CMS e proteína animal → dois avisos (CMS + proteína)', () => {
  assert.deepEqual(
    validarComposicaoRTIQ('linguica', ['carne', 'sal', 'cms', 'proteina_animal'], {
      subtipo: 'frescal',
      tipoEspecial: 'toscana',
      teorCMS: 5,
      teorProteinaNaoCarnea: 1,
    }),
    [
      'Carne mecanicamente separada (CMS) é proibida na linguiça toscana — a toscana é linguiça frescal (crua) (RTIQ — IN MAPA 4/2000, Anexo III, 4.2.3.1).',
      'Proteínas não cárneas são proibidas na linguiça toscana (IN SDA 33/2017, art. 1º — subitem 4.1.2 do Anexo III da IN MAPA 4/2000).',
    ],
  );
});

test('validarComposicaoRTIQ: proteína vegetal/animal é opcional do RTIQ (não é "fora da lista")', () => {
  assert.deepEqual(
    validarComposicaoRTIQ('linguica', ['carne', 'sal', 'proteina_vegetal', 'proteina_animal'], {
      subtipo: 'frescal',
      teorProteinaNaoCarnea: 2.5,
    }),
    [],
  );
});
