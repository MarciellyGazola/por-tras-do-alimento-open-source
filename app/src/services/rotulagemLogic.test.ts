import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ALERGENICOS_ANEXO_III,
  ALIMENTOS_LUPA_VEDADA_ANEXO_XVI,
  COMPOSICAO_REFERENCIA,
  LIMITES_LUPA_ANEXO_XV,
  PORCOES_ANEXO_V_GRUPO_V,
  VDR_ANEXO_II,
} from './dadosRotulagem';
import {
  arredondarAnexoIII,
  avaliarFormatoRegistroSim,
  avaliarLupa,
  calcularCentesimalPor100g,
  calcularNumeroPorcoes,
  calcularTabelaNutricional,
  etiquetaFonteNutricional,
  formatarValorComUnidade,
  gerarAdvertencias,
  gerarInstrucoesCarneCrua,
  gerarListaIngredientes,
  validarCentesimalRTIQ,
  validarCMSRotulagem,
  valorDeclaradoPor100g,
  vereditoEnergia,
} from './rotulagemLogic';
import type { ItemRotulagem } from './rotulagemLogic';
import type { NutricaoPor100g } from '../types/domain';

// Onda 3C — rotulagem (PLANO-ONDA3 §3.3; DECISOES-ONDA2 §29).
// Receita de referência (§29, caso de teste fixo): linguiça frescal
// de 1 kg — pernil suíno 800 g líquida, toucinho 100 g, sal 20 g,
// alho 5 g, pimenta-do-reino 3 g, água/gelo 70 g; rendimento 998 g;
// porção 50 g (IN 75/2020, Anexo V, Grupo V — "Linguiça, salsicha,
// todos os tipos"). Valores conferidos À MÃO a partir da TBCA 7.3
// (USP/FoRC, 2025) — 5 ingredientes — e da TACO 4ª ed. p/ o pernil
// (ver dadosRotulagem.ts). Nenhum dado real de cliente — só a receita
// fictícia de referência.

function nutricaoPorNome(nome: string): NutricaoPor100g {
  const item = COMPOSICAO_REFERENCIA.find((c) => c.nome === nome);
  if (!item) throw new Error(`Ingrediente de referência não encontrado: ${nome}`);
  return item.nutricao;
}

/** Itens da receita de referência (quantidades LÍQUIDAS). */
function itensReferencia(): ItemRotulagem[] {
  return [
    { nome: 'pernil suíno', unidade: 'g', quantidadeLiquida: 800, nutricao: nutricaoPorNome('Pernil suíno, cru') },
    { nome: 'toucinho', unidade: 'g', quantidadeLiquida: 100, nutricao: nutricaoPorNome('Toucinho suíno, cru') },
    { nome: 'sal', unidade: 'g', quantidadeLiquida: 20, nutricao: nutricaoPorNome('Sal') },
    { nome: 'alho', unidade: 'g', quantidadeLiquida: 5, nutricao: nutricaoPorNome('Alho, cru') },
    { nome: 'pimenta-do-reino', unidade: 'g', quantidadeLiquida: 3, nutricao: nutricaoPorNome('Pimenta-do-reino') },
    { nome: 'água', unidade: 'g', quantidadeLiquida: 70, nutricao: nutricaoPorNome('Água / gelo') },
  ];
}

function tabelaReferencia() {
  return calcularTabelaNutricional(itensReferencia(), 998, 50, {
    porcaoOrigem: 'anexo-v',
    porcaoItem: 'Linguiça, salsicha, todos os tipos',
    medidaCaseira: 'Unidades ou frações',
  });
}

function linha(tabela: ReturnType<typeof tabelaReferencia>, nutriente: string) {
  const l = tabela.linhas.find((x) => x.nutriente === nutriente);
  if (!l) throw new Error(`Linha não encontrada: ${nutriente}`);
  return l;
}

function pertoDe(valor: number, esperado: number, delta = 0.05): void {
  assert.ok(
    Math.abs(valor - esperado) <= delta,
    `esperado ${esperado} ± ${delta}, recebido ${valor}`,
  );
}

// ---------------------------------------------------------------------------
// Dados normativos — guarda contra os valores antigos da RDC 360/2003.
// ---------------------------------------------------------------------------

test('VDR Anexo II: valores novos (proteínas 50 g, gorduras 65 g, saturadas 20 g, sódio 2.000 mg)', () => {
  assert.equal(VDR_ANEXO_II.proteinas.valor, 50);
  assert.equal(VDR_ANEXO_II.gordurasTotais.valor, 65);
  assert.equal(VDR_ANEXO_II.gordurasSaturadas.valor, 20);
  assert.equal(VDR_ANEXO_II.sodio.valor, 2000);
  assert.equal(VDR_ANEXO_II.valorEnergetico.valor, 2000);
  assert.equal(VDR_ANEXO_II.carboidratos.valor, 300);
  assert.equal(VDR_ANEXO_II.acucaresAdicionados.valor, 50);
  assert.equal(VDR_ANEXO_II.gordurasTrans.valor, 2);
  assert.equal(VDR_ANEXO_II.fibras.valor, 25);
  assert.equal(VDR_ANEXO_II.calcio.valor, 1000);
});

test('Limites da lupa Anexo XV: sólidos 15/6/600, líquidos 7,5/3/300', () => {
  assert.deepEqual(LIMITES_LUPA_ANEXO_XV.solido, { acucaresAdicionados: 15, gordurasSaturadas: 6, sodio: 600 });
  assert.deepEqual(LIMITES_LUPA_ANEXO_XV.liquido, { acucaresAdicionados: 7.5, gordurasSaturadas: 3, sodio: 300 });
});

test('Anexo III da RDC 727/2022: 18 alergênicos', () => {
  assert.equal(ALERGENICOS_ANEXO_III.length, 18);
  assert.equal(ALERGENICOS_ANEXO_III[0].nomeAnexoIII, 'Trigo, centeio, cevada, aveia e suas estirpes hibridizadas');
  assert.equal(ALERGENICOS_ANEXO_III[17].nomeAnexoIII, 'Látex natural');
});

test('Porções Anexo V Grupo V: linguiça 50 g; ovo sem número (null)', () => {
  const linguica = PORCOES_ANEXO_V_GRUPO_V.find((p) => p.produto.startsWith('Linguiça'));
  assert.equal(linguica?.porcaoGramas, 50);
  assert.equal(linguica?.medidaCaseira, 'Unidades ou frações');
  assert.equal(PORCOES_ANEXO_V_GRUPO_V.length, 15);
  const ovo = PORCOES_ANEXO_V_GRUPO_V.find((p) => p.produto === 'Ovo');
  assert.equal(ovo?.porcaoGramas, null);
  assert.ok(ovo?.nota?.includes('x gramas'));
});

// ---------------------------------------------------------------------------
// Arredondamento — IN 75/2020, Anexo III.
// ---------------------------------------------------------------------------

test('arredondarAnexoIII: ≥ 10 → inteiro (15,0709 → 15; 887,2817 mg → 887)', () => {
  assert.equal(arredondarAnexoIII(15.0709, 'g'), 15);
  assert.equal(arredondarAnexoIII(887.2817, 'mg'), 887);
  assert.equal(arredondarAnexoIII(17.15, 'g'), 17);
});

test('arredondarAnexoIII: ≥ 1 e < 10 → 1 casa decimal (2,5701 → 2,6; 8,6498 → 8,6)', () => {
  assert.equal(arredondarAnexoIII(2.5701, 'g'), 2.6);
  assert.equal(arredondarAnexoIII(8.6498, 'g'), 8.6);
  assert.equal(arredondarAnexoIII(5.5252, 'g'), 5.5);
  assert.equal(arredondarAnexoIII(7.4704, 'g'), 7.5);
});

test('arredondarAnexoIII: < 1 em g → 1 casa decimal (0,5022 → 0,5; 0,04 → 0)', () => {
  assert.equal(arredondarAnexoIII(0.5022, 'g'), 0.5);
  assert.equal(arredondarAnexoIII(0.04, 'g'), 0);
});

test('arredondarAnexoIII: < 1 em mg → 2 casas decimais (0,06 → 0,06)', () => {
  assert.equal(arredondarAnexoIII(0.06, 'mg'), 0.06);
  assert.equal(arredondarAnexoIII(0.065, 'mg'), 0.07);
});

// ---------------------------------------------------------------------------
// Receita de referência — tabela completa conferida à mão.
// Valores brutos por 100 g (TBCA 7.3, conferida em 10/12/2026;
// pernil na TACO 4ª ed.): energia 210,62; carboidratos 0,5022;
// proteínas 17,15; gorduras 15,0709; saturadas 5,5252; sódio
// 887,2817 mg; fibra 0,092. Energia DECLARADA (RDC 429, art. 32,
// §1º — fatores 4/4/9 sobre os nutrientes arredondados): 100 g →
// 4×0,5 + 4×17 + 9×15 = 205 kcal; porção → 4×0,3 + 4×8,6 +
// 9×7,5 = 103,1 → 103 kcal. JUSTIFICATIVA DA MUDANÇA (onda de
// verificação de legislações, 10/12/2026): a fonte dos 5
// ingredientes passou da TACO 4ª ed. p/ a TBCA 7.3 (USP/FoRC,
// 2025); o carboidrato cru (0,5022) passou raspando o limiar de
// não-significativo do Anexo IV (0,5 g) e agora é declarado
// (0,5 g/100 g; 0,3 g/porção), o que eleva a energia declarada
// de 203 p/ 205 kcal/100 g; as saturadas subiram de 5,1 p/ 5,5
// g/100 g (TBCA do toucinho: 21,5 vs 17,7 na TACO).
// ---------------------------------------------------------------------------

test('tabela referência: energia declarada 205 kcal/100 g e 103 kcal/porção (%VD 5%)', () => {
  const tabela = tabelaReferencia();
  const energia = linha(tabela, 'valorEnergetico');
  assert.equal(energia.por100g, 205);
  assert.equal(energia.porcao, 103);
  assert.equal(energia.unidade, 'kcal');
  assert.equal(energia.vdPercentual, 5);
  assert.equal(energia.naoSignificativo, false);
  // Checagem: soma das energias TBCA/TACO por 100 g (≈ 210,6) — não é o
  // valor declarado; a diferença vem do arredondamento dos nutrientes.
  pertoDe(tabela.energiaChecagemKcalPor100g ?? 0, 210.6, 0.05);
});

test('tabela referência: proteínas 17 g/100 g e 8,6 g/porção (%VD 17%)', () => {
  const tabela = tabelaReferencia();
  const p = linha(tabela, 'proteinas');
  assert.equal(p.por100g, 17);
  assert.equal(p.porcao, 8.6);
  assert.equal(p.vdPercentual, 17);
});

test('tabela referência: gorduras totais 15 g/100 g e 7,5 g/porção (%VD 12%)', () => {
  const tabela = tabelaReferencia();
  const g = linha(tabela, 'gordurasTotais');
  assert.equal(g.por100g, 15);
  assert.equal(g.porcao, 7.5);
  assert.equal(g.vdPercentual, 12);
});

test('tabela referência: saturadas 5,5 g/100 g e 2,8 g/porção (%VD 14%)', () => {
  const tabela = tabelaReferencia();
  const s = linha(tabela, 'gordurasSaturadas');
  assert.equal(s.por100g, 5.5);
  assert.equal(s.porcao, 2.8);
  assert.equal(s.vdPercentual, 14);
});

test('tabela referência: sódio 887 mg/100 g e 444 mg/porção (%VD 22%)', () => {
  const tabela = tabelaReferencia();
  const s = linha(tabela, 'sodio');
  assert.equal(s.por100g, 887);
  assert.equal(s.porcao, 444);
  assert.equal(s.vdPercentual, 22);
});

// Portão do coordenador: os valores crus por 100 g (não arredondados)
// são a base da lupa (RDC 429/2020, art. 19) e passam a viajar na
// tabela — a aba não pode recalcular por conta própria.
test('tabela referência: por100gCru traz os valores crus (lupa usa estes, não os declarados)', () => {
  const tabela = tabelaReferencia();
  pertoDe(tabela.por100gCru.energiaKcal ?? -1, 210.6202, 0.01);
  pertoDe(tabela.por100gCru.proteinas ?? -1, 17.15, 0.01);
  pertoDe(tabela.por100gCru.gordurasSaturadas ?? -1, 5.5252, 0.01);
  pertoDe(tabela.por100gCru.sodio ?? -1, 887.2817, 0.01);
  assert.equal(tabela.por100gCru.acucaresAdicionados, 0);
  // E a lupa avaliada sobre os crus aciona só o sódio.
  const lupa = avaliarLupa(tabela.por100gCru, { forma: 'solido' });
  assert.equal(lupa.aciona, true);
  assert.deepEqual(lupa.nutrientes, ['sodio']);
});

test('tabela referência: carboidratos AGORA significativos (0,5 g/100 g) — TBCA 7.3', () => {
  // Onda de verificação de legislações (10/12/2026): o carboidrato
  // cru subiu de 0,1197 (TACO) p/ 0,5022 g/100 g (TBCA 7.3 — toucinho
  // 1,64, alho 25,8, pimenta 69,4) e passou raspando o limiar de
  // não-significativo do Anexo IV (0,5 g/100 g E por porção): agora
  // é declarado 0,5 g/100 g e 0,3 g/porção, com %VD 0 (0,3/300 → 0).
  const tabela = tabelaReferencia();
  const c = linha(tabela, 'carboidratos');
  assert.equal(c.por100g, 0.5);
  assert.equal(c.porcao, 0.3);
  assert.equal(c.naoSignificativo, false);
  assert.equal(c.vdPercentual, 0);
});

test('tabela referência: açúcares e fibra não significativos → "0" e %VD 0', () => {
  const tabela = tabelaReferencia();
  for (const nutriente of ['acucaresTotais', 'acucaresAdicionados', 'gordurasTrans', 'fibras']) {
    const l = linha(tabela, nutriente);
    assert.equal(l.por100g, 0, nutriente);
    assert.equal(l.porcao, 0, nutriente);
    assert.equal(l.naoSignificativo, true, nutriente);
    assert.equal(l.vdPercentual, 0, nutriente);
  }
  // Açúcares totais não têm VDR, mas como são não significativos o
  // %VD é 0 (RDC 429/2020, art. 12, §2º).
  assert.equal(linha(tabela, 'acucaresTotais').vdPercentual, 0);
  assert.deepEqual(tabela.naoSignificativos, [
    'Açúcares totais',
    'Açúcares adicionados',
    'Gorduras trans',
    'Fibra alimentar',
  ]);
});

test('tabela referência: ordem dos itens (RDC 429, art. 5º), porção e nota de rodapé', () => {
  const tabela = tabelaReferencia();
  assert.deepEqual(
    tabela.linhas.map((l) => l.nutriente),
    [
      'valorEnergetico',
      'carboidratos',
      'acucaresTotais',
      'acucaresAdicionados',
      'proteinas',
      'gordurasTotais',
      'gordurasSaturadas',
      'gordurasTrans',
      'fibras',
      'sodio',
    ],
  );
  assert.equal(tabela.porcaoGramas, 50);
  assert.equal(tabela.porcaoOrigem, 'anexo-v');
  assert.equal(tabela.porcaoItem, 'Linguiça, salsicha, todos os tipos');
  assert.equal(tabela.medidaCaseira, 'Unidades ou frações');
  assert.equal(tabela.notaRodape, '*Percentual de valores diários fornecidos pela porção');
});

test('tabela referência: avisos de dados ausentes (trans/fibra do pernil, açúcares do toucinho/alho/pimenta)', () => {
  // Onda de verificação de legislações (10/12/2026): a TBCA 7.3
  // preencheu os nulos do toucinho (trans, fibra), do sal (cálcio),
  // do alho (saturadas, trans) e da água (cálcio) — os avisos caíram
  // de 10 p/ 6. Restam: trans e fibra do pernil (TACO, sem entrada
  // na TBCA); açúcares totais do alho e da pimenta (não informados
  // na TBCA); açúcares totais e adicionados do toucinho ("Added
  // sugar" NA na TBCA).
  const tabela = tabelaReferencia();
  assert.equal(tabela.avisos.length, 6);
  const texto = tabela.avisos.join(' | ');
  assert.match(texto, /gorduras trans.*pernil/i);
  assert.match(texto, /fibras alimentares.*pernil/i);
  assert.match(texto, /açúcares totais.*alho/i);
  assert.match(texto, /açúcares totais.*toucinho/i);
  assert.match(texto, /pimenta-do-reino/i);
});

// ---------------------------------------------------------------------------
// Bloqueios e avisos de entrada.
// ---------------------------------------------------------------------------

test('item "un" sem peso por unidade BLOQUEIA o cálculo', () => {
  const itens: ItemRotulagem[] = [
    { nome: 'ovo', unidade: 'un', quantidadeLiquida: 2, nutricao: nutricaoPorNome('Alho, cru') },
  ];
  assert.throws(
    () => calcularTabelaNutricional(itens, 100, 50),
    /sem peso por unidade informado/,
  );
});

test('item "un" com peso por unidade calcula (2 un × 50 g)', () => {
  const itens: ItemRotulagem[] = [
    {
      nome: 'ovo',
      unidade: 'un',
      quantidadeLiquida: 2,
      pesoPorUnidade: 50,
      nutricao: {
        energiaKcal: 100, carboidratos: 0, acucaresTotais: 0, acucaresAdicionados: 0,
        proteinas: 10, gordurasTotais: 5, gordurasSaturadas: 1, gordurasTrans: 0,
        fibras: 0, sodio: 100, umidade: 70, calcio: 50,
      },
    },
  ];
  const tabela = calcularTabelaNutricional(itens, 100, 50);
  assert.equal(linha(tabela, 'proteinas').por100g, 10);
});

test('item "ml" entra como gramas com aviso explícito de densidade', () => {
  const itens: ItemRotulagem[] = [
    { nome: 'leite', unidade: 'ml', quantidadeLiquida: 100, nutricao: nutricaoPorNome('Alho, cru') },
  ];
  const tabela = calcularTabelaNutricional(itens, 100, 50);
  assert.ok(tabela.avisos.some((a) => a.includes('Aproximação por densidade')));
  assert.ok(tabela.avisos.some((a) => a.includes('leite')));
});

test('porção manual entra com aviso (RDC 429, art. 9º, VIII/IX)', () => {
  const tabela = calcularTabelaNutricional(itensReferencia(), 998, 60, {
    porcaoOrigem: 'manual',
  });
  assert.equal(tabela.porcaoOrigem, 'manual');
  assert.equal(tabela.porcaoGramas, 60);
  assert.ok(tabela.avisos.some((a) => a.includes('Porção manual')));
});

test('rendimento ou porção ≤ 0 → erro; sem ingredientes → erro', () => {
  assert.throws(() => calcularTabelaNutricional(itensReferencia(), 0, 50), /rendimento/);
  assert.throws(() => calcularTabelaNutricional(itensReferencia(), 998, 0), /porção/);
  assert.throws(() => calcularTabelaNutricional([], 998, 50), /ao menos um ingrediente/);
});

// ---------------------------------------------------------------------------
// Lupa — IN 75/2020, Anexo XV; RDC 429/2020, arts. 18–19.
// ---------------------------------------------------------------------------

function por100gLupa(parcial: Partial<NutricaoPor100g>): NutricaoPor100g {
  return {
    energiaKcal: null, carboidratos: null, acucaresTotais: null,
    acucaresAdicionados: null, proteinas: null, gordurasTotais: null,
    gordurasSaturadas: null, gordurasTrans: null, fibras: null,
    sodio: null, umidade: null, calcio: null,
    ...parcial,
  };
}

test('lupa referência: linguiça com sal adicionado → ALTO EM SÓDIO (só sódio)', () => {
  // Valores brutos por 100 g da receita: açúcares 0; saturadas 5,53;
  // sódio 887,28. Anexo XVI item 3 (carnes embaladas) + adição de sal
  // → a lupa se aplica só ao nutriente alterado (sódio).
  const r = avaliarLupa(
    por100gLupa({ acucaresAdicionados: 0, gordurasSaturadas: 5.5252, sodio: 887.2817 }),
    { forma: 'solido', anexoXVIItem: 3, nutrientesAlteradosPorAdicao: ['sodio'] },
  );
  assert.equal(r.aciona, true);
  assert.deepEqual(r.nutrientes, ['sodio']);
  assert.equal(r.vedada, false);
});

test('lupa: Anexo XVI item 3 SEM adição → vedada', () => {
  const r = avaliarLupa(
    por100gLupa({ acucaresAdicionados: 0, gordurasSaturadas: 5.5252, sodio: 887.2817 }),
    { forma: 'solido', anexoXVIItem: 3 },
  );
  assert.equal(r.aciona, false);
  assert.equal(r.vedada, true);
  assert.match(r.motivoVedacao ?? '', /Anexo XVI, item 3/);
});

test('lupa: Anexo XVI item 7 (leites) → vedação absoluta mesmo com sódio alto', () => {
  const r = avaliarLupa(
    por100gLupa({ acucaresAdicionados: 0, gordurasSaturadas: 0, sodio: 900 }),
    { forma: 'solido', anexoXVIItem: 7 },
  );
  assert.equal(r.aciona, false);
  assert.equal(r.vedada, true);
});

test('lupa: Anexo XVI tem 19 itens — 1–6 condicionais, 7–19 absolutos', () => {
  // O item 19 ("Fórmulas dietoterápicas para erros inatos do
  // metabolismo") foi incluído pela RDC 460/2020, art. 29 (DOU
  // 23/12/2020) e continua no texto vigente da IN 75/2020 — a
  // revogação da RDC 460/2020 pela Res. 976/2025 não desfez a
  // inclusão. A 3C tinha transcrito só 18 itens; conferência da
  // revisão (10/12/2026) no DOU e no texto vigente da IN 75/2020.
  assert.equal(ALIMENTOS_LUPA_VEDADA_ANEXO_XVI.length, 19);
  const ids = ALIMENTOS_LUPA_VEDADA_ANEXO_XVI.map((i) => i.item);
  assert.deepEqual(ids, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
  for (const item of ALIMENTOS_LUPA_VEDADA_ANEXO_XVI) {
    assert.equal(item.condicional, item.item >= 1 && item.item <= 6, `item ${item.item}`);
  }
});

test('lupa: Anexo XVI item 19 (fórmulas dietoterápicas) → vedação absoluta', () => {
  // Vedação absoluta: nem com adição de ingredientes que alterem os
  // nutrientes a lupa se aplica (RDC 429/2020, art. 18, §2º, só
  // condiciona os itens 1–6).
  const r = avaliarLupa(
    por100gLupa({ acucaresAdicionados: 20, gordurasSaturadas: 10, sodio: 900 }),
    { forma: 'solido', anexoXVIItem: 19, nutrientesAlteradosPorAdicao: ['sodio'] },
  );
  assert.equal(r.aciona, false);
  assert.equal(r.vedada, true);
  assert.match(r.motivoVedacao ?? '', /Anexo XVI, item 19/);
});

test('retificação IN 75/2020: pré-visualização com espaço entre número e unidade (caso da linguiça)', () => {
  // Retificação da IN 75/2020 (DOU 02/05/2024, republicada em
  // 17/05/2024) — Anexo XII: espaço obrigatório entre número e
  // unidade nos títulos/subtítulos da tabela ("100 g", "50 g").
  // Caso de referência da 3C (receita da linguiça, porção 50 g):
  // energia 203/102 kcal, proteínas 17/8,6 g, sódio 887/444 mg.
  const casos: Array<[number, string, string]> = [
    [100, 'g', '100 g'],
    [50, 'g', '50 g'],
    [203, 'kcal', '203 kcal'],
    [102, 'kcal', '102 kcal'],
    [17, 'g', '17 g'],
    [8.6, 'g', '8,6 g'],
    [7.5, 'g', '7,5 g'],
    [2.6, 'g', '2,6 g'],
    [887, 'mg', '887 mg'],
    [444, 'mg', '444 mg'],
  ];
  for (const [valor, unidade, esperado] of casos) {
    const formatado = formatarValorComUnidade(valor, unidade);
    assert.equal(formatado, esperado);
    // Guarda: nunca número colado na unidade ("100g", "50g").
    assert.doesNotMatch(formatado, /^\d+(,\d+)?(g|mg|ml|kcal)$/);
    assert.ok(formatado.includes(' '), `sem espaço: ${formatado}`);
  }
});

test('etiquetaFonteNutricional — com dados, mostra fonte + detalhe (w2)', () => {
  const nutricao = nutricaoPorNome('Pernil suíno, cru');
  assert.equal(
    etiquetaFonteNutricional({
      fonteNutricional: 'taco',
      fonteDetalhe: 'TACO 4ª ed. 2011',
      nutricao,
    }),
    'TACO/UNICAMP — TACO 4ª ed. 2011'
  );
  assert.equal(
    etiquetaFonteNutricional({
      fonteNutricional: 'fornecedor',
      fonteDetalhe: null,
      nutricao,
    }),
    'Ficha do fornecedor'
  );
});

test('etiquetaFonteNutricional — sem dados, nunca exibe o selo da fonte (w2)', () => {
  // Insumo sem dados nutricionais (nutricao null OU objeto com os 12
  // nutrientes null): o selo da fonte fazia parecer que os dados
  // existiam, enquanto a rotulagem avisava que faltavam.
  assert.equal(
    etiquetaFonteNutricional({
      fonteNutricional: 'taco',
      fonteDetalhe: 'TACO 4ª ed. 2011',
      nutricao: null,
    }),
    'Sem dados nutricionais'
  );
  assert.equal(
    etiquetaFonteNutricional({
      fonteNutricional: 'taco',
      fonteDetalhe: 'TACO 4ª ed. 2011',
      nutricao: {
        energiaKcal: null,
        carboidratos: null,
        acucaresTotais: null,
        acucaresAdicionados: null,
        proteinas: null,
        gordurasTotais: null,
        gordurasSaturadas: null,
        gordurasTrans: null,
        fibras: null,
        sodio: null,
        umidade: null,
        calcio: null,
      },
    }),
    'Sem dados nutricionais'
  );
  assert.equal(
    etiquetaFonteNutricional({
      fonteNutricional: 'tbca',
      fonteDetalhe: 'TBCA 7.2',
      nutricao: undefined,
    }),
    'Sem dados nutricionais'
  );
});

test('lupa sólidos: cada limiar aciona no valor exato (≥) e não abaixo', () => {
  const base = { forma: 'solido' as const };
  assert.deepEqual(
    avaliarLupa(por100gLupa({ acucaresAdicionados: 15, gordurasSaturadas: 0, sodio: 0 }), base).nutrientes,
    ['acucaresAdicionados'],
  );
  assert.deepEqual(
    avaliarLupa(por100gLupa({ acucaresAdicionados: 14.9, gordurasSaturadas: 0, sodio: 0 }), base).nutrientes,
    [],
  );
  assert.deepEqual(
    avaliarLupa(por100gLupa({ acucaresAdicionados: 0, gordurasSaturadas: 6, sodio: 0 }), base).nutrientes,
    ['gordurasSaturadas'],
  );
  assert.deepEqual(
    avaliarLupa(por100gLupa({ acucaresAdicionados: 0, gordurasSaturadas: 5.9, sodio: 599 }), base).nutrientes,
    [],
  );
  assert.deepEqual(
    avaliarLupa(por100gLupa({ acucaresAdicionados: 20, gordurasSaturadas: 8, sodio: 700 }), base).nutrientes,
    ['acucaresAdicionados', 'gordurasSaturadas', 'sodio'],
  );
});

test('lupa líquidos: limites 7,5 / 3 / 300 por 100 ml', () => {
  const base = { forma: 'liquido' as const };
  assert.deepEqual(
    avaliarLupa(por100gLupa({ acucaresAdicionados: 7.5, gordurasSaturadas: 0, sodio: 0 }), base).nutrientes,
    ['acucaresAdicionados'],
  );
  assert.deepEqual(
    avaliarLupa(por100gLupa({ acucaresAdicionados: 7.4, gordurasSaturadas: 2.9, sodio: 299 }), base).nutrientes,
    [],
  );
  assert.deepEqual(
    avaliarLupa(por100gLupa({ acucaresAdicionados: 0, gordurasSaturadas: 3, sodio: 300 }), base).nutrientes,
    ['gordurasSaturadas', 'sodio'],
  );
});

// ---------------------------------------------------------------------------
// Lista de ingredientes — RDC 727/2022, arts. 11–12.
// ---------------------------------------------------------------------------

test('lista de ingredientes: ordem decrescente de quantidade líquida', () => {
  const texto = gerarListaIngredientes(itensReferencia());
  assert.equal(
    texto,
    'ingredientes: pernil suíno, toucinho, água, sal, alho, pimenta-do-reino.',
  );
});

test('lista de ingredientes: aditivos após os demais, com função + INS', () => {
  const itens = [
    ...itensReferencia(),
    {
      nome: 'nitrito de sódio', unidade: 'g' as const, quantidadeLiquida: 1,
      nutricao: null, ehAditivo: true, funcaoAditivo: 'conservante', insAditivo: '250',
    },
  ];
  const texto = gerarListaIngredientes(itens);
  assert.ok(texto.endsWith('pimenta-do-reino, conservante (INS 250).'));
});

test('lista de ingredientes: sem ingredientes → erro', () => {
  assert.throws(() => gerarListaIngredientes([]), /ao menos um ingrediente/);
});

// ---------------------------------------------------------------------------
// Advertências — RDC 727/2022, arts. 13–15 e 18–19; Lei 10.674/2003.
// ---------------------------------------------------------------------------

test('advertências: contém + derivados + pode conter + lactose + glúten', () => {
  const r = gerarAdvertencias({
    alergenicos: [
      { alergenico: 'leites', forma: 'contem' },
      { alergenico: 'soja', forma: 'derivados' },
    ],
    podeConter: ['amendoim'],
    gluten: 'contem',
    lactoseMgPor100g: 150,
  });
  assert.deepEqual(r.linhas, [
    'ALÉRGICOS: CONTÉM LEITE. CONTÉM DERIVADOS DE SOJA. PODE CONTER AMENDOIM.',
    'CONTÉM LACTOSE',
    'CONTÉM GLÚTEN',
  ]);
  assert.equal(r.texto, r.linhas.join('\n'));
  assert.ok(r.avisos.some((a) => a.includes('Programa de Controle de Alergênicos')));
});

test('advertências: contém o alimento E derivados; sem lactose; sem glúten', () => {
  const r = gerarAdvertencias({
    alergenicos: [{ alergenico: 'ovos', forma: 'contem-e-derivados' }],
    podeConter: [],
    gluten: 'nao-contem',
    lactoseMgPor100g: 50,
  });
  assert.deepEqual(r.linhas, [
    'ALÉRGICOS: CONTÉM OVOS E DERIVADOS.',
    'NÃO CONTÉM GLÚTEN',
  ]);
});

test('advertências: nenhum alergênico, lactose abaixo de 100 mg → só glúten', () => {
  const r = gerarAdvertencias({
    alergenicos: [],
    podeConter: [],
    gluten: 'nao-contem',
    lactoseMgPor100g: 99,
  });
  assert.deepEqual(r.linhas, ['NÃO CONTÉM GLÚTEN']);
});

test('advertências: lactose exatamente 100 mg NÃO aciona (limiar é > 100)', () => {
  const r = gerarAdvertencias({
    alergenicos: [],
    podeConter: [],
    gluten: 'contem',
    lactoseMgPor100g: 100,
  });
  assert.ok(!r.linhas.includes('CONTÉM LACTOSE'));
});

test('advertências: crustáceos com espécies; sem espécies → aviso', () => {
  const comEspecies = gerarAdvertencias({
    alergenicos: [{ alergenico: 'crustaceos', forma: 'contem' }],
    podeConter: [],
    especiesCrustaceos: ['camarão', 'siri'],
    gluten: 'contem',
    lactoseMgPor100g: 0,
  });
  assert.ok(comEspecies.linhas[0].includes('CONTÉM CRUSTÁCEOS (CAMARÃO, SIRI)'));

  const semEspecies = gerarAdvertencias({
    alergenicos: [{ alergenico: 'crustaceos', forma: 'contem' }],
    podeConter: [],
    gluten: 'contem',
    lactoseMgPor100g: 0,
  });
  assert.ok(semEspecies.avisos.some((a) => a.includes('espécies')));
});

test('advertências: glúten e lactose não informados → avisos (não inventa)', () => {
  const r = gerarAdvertencias({
    alergenicos: [],
    podeConter: [],
    gluten: null,
    lactoseMgPor100g: null,
  });
  assert.deepEqual(r.linhas, []);
  assert.ok(r.avisos.some((a) => a.includes('Glúten não informado')));
  assert.ok(r.avisos.some((a) => a.includes('Lactose não informada')));
});

// ---------------------------------------------------------------------------
// RTIQ centesimal — IN MAPA 4/2000, Anexo III (linguiça frescal).
// ---------------------------------------------------------------------------

test('RTIQ: receita de referência dentro dos limites da linguiça frescal', () => {
  // Valores brutos conferidos à mão a partir da TBCA 7.3 (10/12/2026;
  // pernil na TACO): a umidade caiu (toucinho 26,0 vs 27,6; pimenta
  // 12,5 vs ausente), a gordura subiu (toucinho 61,5 vs 60,3), a
  // proteína caiu (toucinho 9,76 vs 11,5) e o cálcio em base seca
  // subiu (sal 23,9 e pimenta 443 mg agora informados).
  const centesimal = calcularCentesimalPor100g(itensReferencia(), 998);
  pertoDe(centesimal.umidade ?? 0, 63.79);
  pertoDe(centesimal.gordura ?? 0, 15.07);
  pertoDe(centesimal.proteina ?? 0, 17.15);
  pertoDe(centesimal.calcioBaseSeca ?? 0, 0.0346, 0.001);
  assert.deepEqual(validarCentesimalRTIQ('frescal', centesimal), []);
});

test('RTIQ: fora dos limites → 4 avisos (umidade, gordura, proteína, cálcio)', () => {
  const avisos = validarCentesimalRTIQ('frescal', {
    umidade: 75,
    gordura: 35,
    proteina: 10,
    calcioBaseSeca: 0.5,
  });
  assert.equal(avisos.length, 4);
  assert.ok(avisos.some((a) => a.includes('Umidade 75,0% acima do máximo de 70%')));
  assert.ok(avisos.some((a) => a.includes('Gordura 35,0% acima do máximo de 30%')));
  assert.ok(avisos.some((a) => a.includes('Proteína 10,0% abaixo do mínimo de 12%')));
  assert.ok(avisos.some((a) => a.includes('Cálcio (base seca)')));
});

test('RTIQ: tipo desconhecido ou null → sem validação (sem avisos)', () => {
  const centesimal = { umidade: 75, gordura: 35, proteina: 10, calcioBaseSeca: 0.5 };
  assert.deepEqual(validarCentesimalRTIQ('outro', centesimal), []);
  assert.deepEqual(validarCentesimalRTIQ(null, centesimal), []);
  assert.deepEqual(validarCentesimalRTIQ(undefined, centesimal), []);
});

test('RTIQ: limites da cozida e da dessecada', () => {
  // Dentro da cozida (60/35/14/0,3), fora da frescal (70/30/12/0,1)
  // por gordura 32% e cálcio 0,2%: frescal reprova 2, cozida aprova.
  const centesimal = { umidade: 55, gordura: 32, proteina: 15, calcioBaseSeca: 0.2 };
  assert.equal(validarCentesimalRTIQ('frescal', centesimal).length, 2);
  assert.deepEqual(validarCentesimalRTIQ('cozida', centesimal), []);
});

test('RTIQ: limites da dessecada (55/30/15/0,1) — fronteira exata aprova, acima reprova', () => {
  // Na fronteira exata da dessecada: tudo dentro.
  const fronteira = { umidade: 55, gordura: 30, proteina: 15, calcioBaseSeca: 0.1 };
  assert.deepEqual(validarCentesimalRTIQ('dessecada', fronteira), []);
  // A mesma composição é reprovada na frescal? Não — frescal é mais
  // permissiva em umidade/gordura/cálcio (70/30/0,1) e menos exigente
  // em proteína (12): também aprova. O que distingue a dessecada é
  // a umidade: 56% passa na frescal (70) e na cozida (60), mas
  // reprova na dessecada (55).
  const umidadeAlta = { umidade: 56, gordura: 30, proteina: 15, calcioBaseSeca: 0.1 };
  assert.deepEqual(validarCentesimalRTIQ('frescal', umidadeAlta), []);
  assert.deepEqual(validarCentesimalRTIQ('cozida', umidadeAlta), []);
  assert.equal(validarCentesimalRTIQ('dessecada', umidadeAlta).length, 1);
  assert.ok(
    validarCentesimalRTIQ('dessecada', umidadeAlta)[0].includes(
      'Umidade 56,0% acima do máximo de 55%',
    ),
  );
});

// ---------------------------------------------------------------------------
// CMS na rotulagem — IN MAPA 4/2000, Anexo III, 4.2.3 (correção de
// normas, Rodada 6): proibida em frescal/dessecada, até 20% em
// cozida com declaração obrigatória no rótulo.
// ---------------------------------------------------------------------------

test('CMS no rótulo: cozida com 20% → permitido, com aviso de declaração no rótulo', () => {
  assert.deepEqual(validarCMSRotulagem('cozida', null, 20, true), [
    'CMS até 20% permitida na linguiça cozida — declarar a CMS no rótulo (RTIQ — IN MAPA 4/2000, Anexo III, 2.2 e 4.2.3.2).',
  ]);
});

test('CMS no rótulo: cozida com 21% → acima do máximo de 20%', () => {
  assert.deepEqual(validarCMSRotulagem('cozida', null, 21, true), [
    'CMS 21% acima do máximo de 20% para linguiça cozida (RTIQ — IN MAPA 4/2000, Anexo III, 4.2.3.2).',
  ]);
});

test('CMS no rótulo: frescal, dessecada e toscana com CMS → proibida em qualquer teor', () => {
  for (const subtipo of ['frescal', 'dessecada'] as const) {
    assert.equal(validarCMSRotulagem(subtipo, null, 5, true).length, 1);
    assert.ok(validarCMSRotulagem(subtipo, null, 5, true)[0].includes('proibida'));
  }
  assert.ok(validarCMSRotulagem(null, 'toscana', 5, true)[0].includes('toscana'));
});

test('CMS no rótulo: sem CMS → sem aviso', () => {
  assert.deepEqual(validarCMSRotulagem('cozida', null, null, false), []);
  assert.deepEqual(validarCMSRotulagem('frescal', 'toscana', null, false), []);
});

// ---------------------------------------------------------------------------
// Nº de porções — IN 75/2020, Anexo VI; RDC 429/2020, art. 10.
// ---------------------------------------------------------------------------

test('nº de porções: 1000 g / 50 g = 20 porções inteiras', () => {
  const r = calcularNumeroPorcoes(1000, 50);
  assert.deepEqual(
    { porcoes: r.porcoes, cercaDe: r.cercaDe, declarar: r.declarar },
    { porcoes: 20, cercaDe: false, declarar: true },
  );
  assert.equal(r.texto, 'Porções por embalagem: 20');
});

test('nº de porções: 998 g / 50 g = Cerca de 20', () => {
  const r = calcularNumeroPorcoes(998, 50);
  assert.equal(r.porcoes, 20);
  assert.equal(r.cercaDe, true);
  assert.equal(r.texto, 'Porções por embalagem: Cerca de 20');
});

test('nº de porções: ≤ 2 porções → embalagem individual, não declarar', () => {
  const r = calcularNumeroPorcoes(100, 50);
  assert.equal(r.declarar, false);
  assert.match(r.texto, /Embalagem individual/);
});

test('nº de porções: 125 g / 50 g = 2,5 → Cerca de 3', () => {
  const r = calcularNumeroPorcoes(125, 50);
  assert.equal(r.porcoes, 3);
  assert.equal(r.cercaDe, true);
});

// ---------------------------------------------------------------------------
// Instruções p/ carne crua — RDC 727/2022, art. 34 e Anexo IV.
// ---------------------------------------------------------------------------

test('instruções carne crua: refrigerado (6 linhas) e congelado (descongelar no refrigerador/micro-ondas)', () => {
  const refrig = gerarInstrucoesCarneCrua('refrigerado');
  assert.equal(refrig.length, 6);
  assert.ok(refrig[0].startsWith('Este alimento, se manuseado incorretamente ou consumido cru'));
  assert.ok(refrig.includes('Mantenha refrigerado até o momento do preparo.'));
  const cong = gerarInstrucoesCarneCrua('congelado');
  assert.ok(cong.includes('Mantenha congelado. Descongele somente no refrigerador ou no micro-ondas.'));
  assert.ok(cong.includes('Consuma somente após cozido, frito ou assado completamente.'));
});

// ============================================================================
// Onda de correção UX (10/12/2026, F12/F17): veredito de energia e valor
// declarado para a lupa.
// ============================================================================

test('vereditoEnergia: dentro da tolerância de 20% (RDC 429/2020, art. 33, I)', () => {
  const v = vereditoEnergia(200, 210);
  assert.equal(v.dentroTolerancia, true);
  assert.equal(v.diferencaKcal, 10);
  assert.equal(v.diferencaPct, 5);
  assert.match(v.texto, /dentro da tolerância de 20%/);
  assert.match(v.texto, /art\. 33, I/);
  assert.match(v.texto, /pode declarar 200,0 kcal/);
});

test('vereditoEnergia: borda exata de 20% ainda é dentro', () => {
  assert.equal(vereditoEnergia(200, 240).dentroTolerancia, true);
  assert.equal(vereditoEnergia(200, 160).dentroTolerancia, true);
});

test('vereditoEnergia: acima de 20% — para cima ou para baixo — é revisar', () => {
  const acima = vereditoEnergia(200, 250);
  assert.equal(acima.dentroTolerancia, false);
  assert.match(acima.texto, /acima da tolerância de 20%/);
  assert.match(acima.texto, /revise os valores antes de declarar/);
  const abaixo = vereditoEnergia(200, 100);
  assert.equal(abaixo.dentroTolerancia, false);
  assert.match(abaixo.texto, /revise os valores antes de declarar/);
});

test('valorDeclaradoPor100g: devolve o valor declarado da tabela (mesmo da lupa)', () => {
  const tabela = calcularTabelaNutricional(
    [
      {
        nome: 'Sal',
        quantidadeLiquida: 100,
        unidade: 'g',
        nutricao: {
          energiaKcal: 0,
          carboidratos: 0,
          acucaresTotais: 0,
          acucaresAdicionados: 0,
          proteinas: 0,
          gordurasTotais: 0,
          gordurasSaturadas: 0,
          gordurasTrans: 0,
          fibras: 0,
          sodio: 39000,
          umidade: 0,
          calcio: 0,
        },
      },
    ],
    100,
    100,
    { porcaoOrigem: 'manual' },
  );
  // Sódio declarado arredondado: 39000 mg por 100 g (valor inteiro, sem
  // casas decimais — é o que a tabela mostra e o que a lupa deve mostrar).
  assert.equal(valorDeclaradoPor100g(tabela, 'sodio'), 39000);
  assert.equal(valorDeclaradoPor100g(tabela, 'acucaresAdicionados'), 0);
});

// Rodada 8 — onda de normas municipais: formato do nº de registro do
// produto no SIM — 4 dígitos + nº do estabelecimento (RI Decreto
// 028/2024, art. 83; FW Decreto 020/2023, art. 99). Aviso suave, nunca
// bloqueio: a função só avalia; nada aqui trava o salvamento.
test('avaliarFormatoRegistroSim: vazio não gera aviso', () => {
  assert.deepEqual(avaliarFormatoRegistroSim(''), {
    formatoEsperado: 'NNNN/estabelecimento',
    aviso: null,
  });
  assert.deepEqual(avaliarFormatoRegistroSim(null), {
    formatoEsperado: 'NNNN/estabelecimento',
    aviso: null,
  });
  assert.deepEqual(avaliarFormatoRegistroSim('   '), {
    formatoEsperado: 'NNNN/estabelecimento',
    aviso: null,
  });
});

test('avaliarFormatoRegistroSim: NNNN/estabelecimento não gera aviso', () => {
  assert.equal(avaliarFormatoRegistroSim('0001/123').aviso, null);
  assert.equal(avaliarFormatoRegistroSim('0000/45').aviso, null);
  assert.equal(avaliarFormatoRegistroSim('0123/1').aviso, null);
});

test('avaliarFormatoRegistroSim: fora do formato gera o aviso suave', () => {
  const esperado =
    'Formato diferente do esperado (4 dígitos do produto + nº do estabelecimento, ex.: 0001/123) — confira antes de aprovar o rótulo.';
  assert.equal(avaliarFormatoRegistroSim('SIM/FW 123/2024').aviso, esperado);
  assert.equal(avaliarFormatoRegistroSim('123').aviso, esperado);
  assert.equal(avaliarFormatoRegistroSim('0001').aviso, esperado);
  assert.equal(avaliarFormatoRegistroSim('001/123').aviso, esperado);
  assert.equal(avaliarFormatoRegistroSim('0001/').aviso, esperado);
  assert.equal(
    avaliarFormatoRegistroSim('SIM/FW 123/2024').formatoEsperado,
    'NNNN/estabelecimento',
  );
});
