import test from 'node:test';
import assert from 'node:assert/strict';

import { createDemoSeedData } from './demoData';
import { calcularCustoProduto } from './custoProdutoLogic';
import {
  montarResumoFicha,
  type ResumoFichaPremissas,
} from './resumoFicha';

// Onda "planilhas como aplicativo" — resumo copiável da ficha +
// custo/preço (botão "Copiar resumo" da aba "Custo e preço").
// Nenhum cálculo novo: o texto formata o que fichaTecnicaLogic e
// custoProdutoLogic já calculam; os números conferem com os casos
// fixos da 3A/3B.
//
// Caso fixo — receita de referência (adendo §29, 10/12/2026): linguiça
// frescal fictícia do seed demo — bruta 1.049 g, líquida 998 g, custo
// de ingredientes pela BRUTA R$ 25,50; com margem 40% e imposto 6%,
// preço final psicológico ,90 = R$ 38,90 por kg (caso fixo da 3B).

function fixture() {
  const seed = createDemoSeedData();
  const produto = seed.produtos.find((p) => p.id === 'produto-demo-linguica');
  assert.ok(produto, 'produto demo da linguiça ausente do seed');
  const itens = seed.produtoInsumos.filter(
    (i) => i.produtoId === produto.id,
  );
  assert.equal(itens.length, 6, 'a receita de referência tem 6 itens');
  return { produto, itens, insumos: seed.insumos };
}

function premissas(
  confirmadas: boolean,
  simulacao?: { margem: number; imposto: number },
): ResumoFichaPremissas {
  return {
    margem: 40,
    imposto: 6,
    arredondamentoLabel: 'Preço psicológico — termina em ,90',
    confirmadas,
    simulacao: simulacao ?? null,
  };
}

test('receita de referência — resumo traz ficha, custo total e preço final', () => {
  const { produto, itens, insumos } = fixture();
  const calculo = calcularCustoProduto(
    {
      custoInsumos: 25.5,
      custoEmbalagem: 0,
      custoMaoObra: 0,
      custoEnergia: 0,
      rendimento: 998,
      unidadeRendimento: 'g',
      somaLiquida: 998,
    },
    { margem: 40, imposto: 6, arredondamento: 'psicologico-90' },
  );
  const texto = montarResumoFicha(produto, itens, insumos, calculo, premissas(false), {
    custoEmbalagem: 0,
    custoMaoObra: 0,
    custoEnergia: 0,
  });

  assert.match(texto, /Ficha técnica — Linguiça/);
  assert.match(texto, /Rendimento: 998 g/);
  assert.match(texto, /Ingredientes \(6\):/);
  // Linha do pernil: bruta 850 g, líquida 800 g, FC 1,0625, R$ 23,80.
  assert.match(
    texto,
    /1\. Pernil suíno — bruta 850 g, líquida 800 g, FC 1,0625, R\$ 23,80/,
  );
  // Linha do alho: bruta 6 g, líquida 5 g, FC 1,2, R$ 0,18.
  assert.match(
    texto,
    /4\. Alho — bruta 6 g, líquida 5 g, FC 1,2, R\$ 0,18/,
  );
  assert.match(texto, /Custo total de ingredientes: R\$ 25,50/);
  assert.match(texto, /Custo por kg: R\$ 25,55/);
  assert.match(texto, /Custos extras: R\$ 0,00/);
  assert.match(texto, /Custo direto do lote: R\$ 25,50/);
  assert.match(texto, /Margem \(40%\): R\$ 10,22/);
  assert.match(texto, /Preço de tabela: R\$ 35,77/);
  assert.match(texto, /Imposto \(6% por dentro\): R\$ 2,28/);
  assert.match(texto, /Preço com imposto: R\$ 38,05/);
  assert.match(
    texto,
    /Preço final: R\$ 38,90 por kg \(arredondamento: Preço psicológico — termina em ,90\)/,
  );
  assert.match(
    texto,
    /Premissas de produto: NÃO confirmadas — valores de exemplo, não preço final\./,
  );
});

test('premissas confirmadas — resumo diz que valem como preço final', () => {
  const { produto, itens, insumos } = fixture();
  const calculo = calcularCustoProduto(
    {
      custoInsumos: 25.5,
      custoEmbalagem: 0,
      custoMaoObra: 0,
      custoEnergia: 0,
      rendimento: 998,
      unidadeRendimento: 'g',
      somaLiquida: 998,
    },
    { margem: 40, imposto: 6, arredondamento: 'psicologico-90' },
  );
  const texto = montarResumoFicha(produto, itens, insumos, calculo, premissas(true));
  assert.match(texto, /Premissas de produto: confirmadas pela RT\./);
  assert.doesNotMatch(texto, /NÃO confirmadas/);
  assert.doesNotMatch(texto, /Simulação/);
});

test('sem cálculo (sem rendimento) — resumo diz que não foi calculado, sem inventar preço', () => {
  const { produto, itens, insumos } = fixture();
  const texto = montarResumoFicha(produto, itens, insumos, null, premissas(false));
  assert.match(texto, /Custo total de ingredientes: R\$ 25,50/);
  assert.match(
    texto,
    /Custo e preço: sem rendimento — custo por unidade e preço não calculados\./,
  );
  assert.doesNotMatch(texto, /Preço final:/);
});

test('simulação — resumo é o simulado e diz que não altera as premissas salvas', () => {
  const { produto, itens, insumos } = fixture();
  // Margem 50%, imposto 10%: 25,55 → margem 12,78 → tabela 38,33 →
  // ÷0,90 = 42,59 → ,90 = R$ 42,90.
  const calculo = calcularCustoProduto(
    {
      custoInsumos: 25.5,
      custoEmbalagem: 0,
      custoMaoObra: 0,
      custoEnergia: 0,
      rendimento: 998,
      unidadeRendimento: 'g',
      somaLiquida: 998,
    },
    { margem: 50, imposto: 10, arredondamento: 'psicologico-90' },
  );
  assert.equal(calculo.precoFinal, 42.9);
  const texto = montarResumoFicha(
    produto,
    itens,
    insumos,
    calculo,
    premissas(false, { margem: 50, imposto: 10 }),
  );
  assert.match(texto, /Margem \(50%\): R\$ 12,78/);
  assert.match(texto, /Imposto \(10% por dentro\): R\$ 4,26/);
  assert.match(texto, /Preço final: R\$ 42,90 por kg/);
  assert.match(
    texto,
    /Simulação \(não altera as premissas salvas\): margem 50%, imposto 10%\./,
  );
  assert.match(
    texto,
    /Premissas de produto salvas: NÃO confirmadas — valores de exemplo\./,
  );
});

test('sem premissas — resumo diz que margem e imposto zeraram', () => {
  const { produto, itens, insumos } = fixture();
  const calculo = calcularCustoProduto(
    {
      custoInsumos: 25.5,
      custoEmbalagem: 0,
      custoMaoObra: 0,
      custoEnergia: 0,
      rendimento: 998,
      unidadeRendimento: 'g',
      somaLiquida: 998,
    },
    { margem: null, imposto: null, arredondamento: 'psicologico-90' },
  );
  const texto = montarResumoFicha(produto, itens, insumos, calculo, null);
  assert.match(
    texto,
    /Premissas de produto: não criadas — margem e imposto zerados no cálculo\./,
  );
  assert.match(texto, /Preço final: R\$ 25,90 por kg/);
});

test('ficha vazia — resumo não inventa ingredientes nem custo', () => {
  const { produto, insumos } = fixture();
  const texto = montarResumoFicha(produto, [], insumos, null, premissas(false));
  assert.match(texto, /Ingredientes \(0\):/);
  assert.match(texto, /Nenhum ingrediente na ficha\./);
  assert.match(texto, /Custo total de ingredientes: R\$ 0,00/);
});

// Rodada 8 — onda de normas municipais: o resumo da ficha traz o
// registro/carimbo do SIM; null vira "não informado".
test('resumo da ficha — traz o registro/carimbo do SIM quando preenchido', () => {
  const { produto, itens, insumos } = fixture();
  const texto = montarResumoFicha(
    { ...produto, registroSim: 'SIM/FW 123/2024' },
    itens,
    insumos,
    null,
    null,
  );
  assert.match(texto, /Registro\/carimbo do SIM: SIM\/FW 123\/2024/);
});

test('resumo da ficha — sem registro mostra "não informado" sem quebrar', () => {
  const { produto, itens, insumos } = fixture();
  assert.equal(produto.registroSim, null);
  const texto = montarResumoFicha(produto, itens, insumos, null, null);
  assert.match(texto, /Registro\/carimbo do SIM: não informado/);
});
