import test from 'node:test';
import assert from 'node:assert/strict';

import {
  FLUXOGRAMA_POR_CATEGORIA,
  MODELO_FLUXOGRAMA_MAE,
  PERGUNTAS_FLUXOGRAMA_GUIADO,
  escolherModeloFluxograma,
  montarFluxogramaGuiado,
  montarFluxogramaProduto,
} from './fluxogramaLogic';
import { MODELOS_RT_68 } from './demoModelosRt';
import type { Produto, ProdutoPadrao } from '../types/domain';

// §72: vínculo fluxograma ↔ produto — escolha da variante por categoria do
// catálogo e preenchimento sem inventar dado.

const produtoBase: Produto = {
  id: 'p1',
  estabId: 'e1',
  nome: 'Filé de tilápia congelado 800 g',
  tipoProduto: null,
  descricao: 'Filé sem pele, glaciado, embalagem a vácuo.',
  rendimento: null,
  unidadeRendimento: null,
  status: 'final',
  obs: null,
  custoEmbalagem: 0,
  custoMaoObra: 0,
  custoEnergia: 0,
  custoCalculado: null,
  precoSugerido: null,
  precoConfirmado: null,
  registroSim: 'SIM 123/2026',
  linguicaSubtipo: null,
  linguicaTipoEspecial: null,
  produtoPadraoId: 'peixe-congelado',
  criadoEm: '2026-12-11T12:00:00.000Z',
  atualizadoEm: '2026-12-11T12:00:00.000Z',
} as Produto;

const padraoPescado = {
  id: 'peixe-congelado',
  categoria: 'pescado',
  nomePadrao: 'Peixe congelado',
  normaRef: 'RTIQ de peixe congelado',
  artigoRef: 'art. 1º',
} as ProdutoPadrao;

test('§72: categoria do catálogo escolhe a variante do segmento', () => {
  const escolhido = escolherModeloFluxograma(MODELOS_RT_68, padraoPescado);
  assert.equal(escolhido?.id, 'fluxograma-pescado');
  for (const [categoria, id] of Object.entries(FLUXOGRAMA_POR_CATEGORIA)) {
    const m = escolherModeloFluxograma(MODELOS_RT_68, {
      ...padraoPescado,
      categoria,
    } as ProdutoPadrao);
    assert.equal(m?.id, id, categoria);
  }
});

test('§72: sem vínculo ou sem variante no banco cai para o modelo-mãe', () => {
  assert.equal(
    escolherModeloFluxograma(MODELOS_RT_68, null)?.id,
    MODELO_FLUXOGRAMA_MAE,
  );
  const semVariantes = MODELOS_RT_68.filter((m) => m.id === MODELO_FLUXOGRAMA_MAE);
  assert.equal(
    escolherModeloFluxograma(semVariantes, padraoPescado)?.id,
    MODELO_FLUXOGRAMA_MAE,
  );
  assert.equal(escolherModeloFluxograma([], padraoPescado), null);
});

test('§72: montar preenche produto/denominação/norma/registro e a descrição', () => {
  const modelo = escolherModeloFluxograma(MODELOS_RT_68, padraoPescado);
  assert.ok(modelo);
  const montado = montarFluxogramaProduto(modelo, produtoBase, padraoPescado);
  assert.equal(montado.modeloId, 'fluxograma-pescado');
  assert.equal(montado.titulo, 'Fluxograma de produção — Filé de tilápia congelado 800 g');
  assert.ok(montado.corpo.includes('Produto: Filé de tilápia congelado 800 g'));
  assert.ok(montado.corpo.includes('denominação padrão: Peixe congelado'));
  assert.ok(montado.corpo.includes('norma de identidade: RTIQ de peixe congelado, art. 1º'));
  assert.ok(montado.corpo.includes('registro nº SIM 123/2026'));
  assert.ok(
    montado.corpo.includes('Descrição cadastrada do produto: Filé sem pele, glaciado'),
  );
  assert.deepEqual(montado.camposPendentes, []);
  // placeholders do estabelecimento continuam para o gerador de .docx
  assert.ok(montado.corpo.includes('{{nome}}'));
  assert.ok(!montado.corpo.includes('{{produto}}'));
});

test('§72: dado que falta vira "[preencher: …]" visível, nunca inventado', () => {
  const modelo = escolherModeloFluxograma(MODELOS_RT_68, null);
  assert.ok(modelo);
  const semDados = { ...produtoBase, registroSim: null, descricao: null, produtoPadraoId: null };
  const montado = montarFluxogramaProduto(modelo, semDados, null);
  assert.ok(montado.corpo.includes('[preencher: denominação padrão'));
  assert.ok(montado.corpo.includes('[preencher: norma de identidade do produto]'));
  assert.ok(montado.corpo.includes('[preencher: número de registro do produto'));
  assert.equal(montado.camposPendentes.length, 3);
  assert.ok(!montado.corpo.includes('Descrição cadastrada'));
});


test('§80: geração guiada monta pelo padrão a partir da explicação, sem editor', () => {
  const modelo = escolherModeloFluxograma(MODELOS_RT_68, padraoPescado);
  assert.ok(modelo);
  assert.equal(PERGUNTAS_FLUXOGRAMA_GUIADO.length, 5);
  const montado = montarFluxogramaGuiado(modelo, produtoBase, padraoPescado, {
    materiaPrima: 'Filé de tilápia congelado de fornecedor sob inspeção federal',
    etapas: 'recebimento; armazenamento\nfracionamento; pesagem; embalagem; rotulagem; expedição',
    reprocesso: 'não há',
    etapaCritica: 'congelamento — controla crescimento microbiano',
    embalagemArmazenamento: 'embalagem primária selada, câmara de congelados',
  });
  assert.ok(montado.corpo.includes('Explicação da RT (geração automática guiada'));
  assert.ok(montado.corpo.includes('1. recebimento'));
  assert.ok(montado.corpo.includes('3. fracionamento'));
  assert.ok(montado.corpo.includes('Reprocesso/reaproveitamento: não há'));
  assert.ok(montado.corpo.includes('Confirmação in loco'));
  assert.deepEqual(montado.camposPendentes, []);
  // resposta vazia vira [preencher] visível, nunca inventado
  const vazio = montarFluxogramaGuiado(modelo, produtoBase, padraoPescado, {});
  assert.ok(vazio.corpo.includes('[preencher: matéria-prima e origem]'));
  assert.ok(vazio.corpo.includes('[preencher: etapas do processo, na ordem]'));
  assert.ok(vazio.camposPendentes.length >= 5);
});
