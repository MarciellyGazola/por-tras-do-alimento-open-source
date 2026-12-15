import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ROTULO_CHECKLIST_SETOR_EXTRA,
  getCatDocByKey,
  rotuloChecklistSetor,
} from './catDocs';

// Rodada 8 — onda de normas municipais: rótulos dos 7 extras por ramo
// do SIM de Rio dos Índios/RS (migração 021, Decreto 028/2024).
// Onda dos extras de FW (§55): rótulos dos 7 extras por ramo do SIM de
// Frederico Westphalen/RS (migração 022, Decreto 020/2023).
// Base ampliada — Implementação B (§58): + 2 extras APPCC/PPHO
// (migração 023, segmento 'Indústria de alimentos (POA)').

const TITULOS_ESPERADOS: Record<string, string> = {
  sim_ri_documentos_projeto:
    'Documentos de projeto para registro no SIM (plantas, memoriais, fluxograma, CND)',
  sim_ri_programas_autocontrole:
    'Programas de autocontrole por categoria (PPHO, PSO, APPCC)',
  sim_ri_cronograma_analises: 'Cronograma oficial de análises laboratoriais',
  sim_ri_cloro_residual_diario: 'Cloro residual da água, leitura e registro diários',
  sim_ri_rastreabilidade_recall: 'Rastreabilidade e recall',
  sim_ri_registro_diario: 'Registro diário de entradas e saídas',
  sim_ri_renovacao_anual: 'Renovação anual do registro no SIM',
  sim_fw_documentos_projeto:
    'Documentos de projeto para registro no SIM (plantas, memoriais, fluxograma)',
  sim_fw_programas_autocontrole:
    'Programas de autocontrole por categoria (PPHO, PSO, APPCC)',
  sim_fw_cronograma_analises: 'Cronograma oficial de análises laboratoriais',
  sim_fw_cloro_residual_diario: 'Cloro residual da água, leitura e registro diários',
  sim_fw_rastreabilidade_recall: 'Rastreabilidade e recall',
  sim_fw_registro_diario: 'Registro diário de entradas e saídas',
  sim_fw_renovacao_anual: 'Renovação anual do registro no SIM',
  plano_appcc: 'Plano APPCC',
  ppho_pso:
    'PPHO / PSO (Procedimentos Padrão de Higiene Operacional / Procedimento Sanitário Operacional)',
};

test('rotuloChecklistSetor: os 7 extras do SIM de Rio dos Índios têm título', () => {
  const chaves = Object.keys(TITULOS_ESPERADOS).filter((c) => c.startsWith('sim_ri_'));
  assert.equal(chaves.length, 7);
  for (const chave of chaves) {
    assert.equal(ROTULO_CHECKLIST_SETOR_EXTRA[chave], TITULOS_ESPERADOS[chave]);
    assert.equal(rotuloChecklistSetor(chave), TITULOS_ESPERADOS[chave]);
  }
});

test('rotuloChecklistSetor: os 7 extras do SIM de Frederico Westphalen têm título', () => {
  const chaves = Object.keys(TITULOS_ESPERADOS).filter((c) => c.startsWith('sim_fw_'));
  assert.equal(chaves.length, 7);
  for (const chave of chaves) {
    assert.equal(ROTULO_CHECKLIST_SETOR_EXTRA[chave], TITULOS_ESPERADOS[chave]);
    assert.equal(rotuloChecklistSetor(chave), TITULOS_ESPERADOS[chave]);
  }
});

test('rotuloChecklistSetor: os 2 extras APPCC/PPHO têm título', () => {
  const chaves = ['plano_appcc', 'ppho_pso'];
  for (const chave of chaves) {
    assert.equal(ROTULO_CHECKLIST_SETOR_EXTRA[chave], TITULOS_ESPERADOS[chave]);
    assert.equal(rotuloChecklistSetor(chave), TITULOS_ESPERADOS[chave]);
  }
});

test('rotuloChecklistSetor: o mapa de extras tem 16 entradas (7 RI + 7 FW + 2 APPCC/PPHO)', () => {
  assert.equal(Object.keys(ROTULO_CHECKLIST_SETOR_EXTRA).length, 16);
});

test('rotuloChecklistSetor: chave CAT_DOCS existente devolve o título da base', () => {
  assert.equal(
    rotuloChecklistSetor('manual_bpf'),
    getCatDocByKey('manual_bpf')?.titulo
  );
  assert.equal(
    rotuloChecklistSetor('registro_inspecao'),
    'Registro no Serviço de Inspeção (SIM / CISPOA / SIF)'
  );
});

test('rotuloChecklistSetor: chave desconhecida devolve a própria chave', () => {
  assert.equal(rotuloChecklistSetor('item_que_nao_existe'), 'item_que_nao_existe');
  assert.equal(rotuloChecklistSetor('sim_fw_futuro'), 'sim_fw_futuro');
});
