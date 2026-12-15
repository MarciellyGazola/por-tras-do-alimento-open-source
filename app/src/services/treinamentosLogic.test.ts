import test from 'node:test';
import assert from 'node:assert/strict';

import {
  licoesConcluidas,
  moduloConcluido,
  percentualModulo,
  proximaLicao,
} from './treinamentosLogic';
import type {
  Treinamento,
  TreinamentoLicao,
  TreinamentoProgresso,
} from '../types/domain';

// Onda 3D — treinamentos (PLANO-ONDA3 §3.4; DECISOES-ONDA2 §29 Q10).
// Dados fictícios, só para testar a lógica — nenhum dado real de cliente.

function licao(id: string, ordem: number): TreinamentoLicao {
  return { id, titulo: `Lição ${ordem}`, ordem, paragrafos: ['Texto.'] };
}

function treinamento(id: string, nLicoes: number): Treinamento {
  const licoes = Array.from({ length: nLicoes }, (_, i) => licao(`${id}-l${i + 1}`, i + 1));
  return { id, titulo: `Módulo ${id}`, descricao: 'Descrição.', ordem: 1, ativo: true, licoes };
}

function progressoDe(
  treinamentoId: string,
  licaoIds: string[],
): TreinamentoProgresso[] {
  return licaoIds.map((licaoId, i) => ({
    id: `prog-${i + 1}`,
    treinamentoId,
    licaoId,
    estabId: null,
    concluidoEm: '2026-12-10T10:00:00.000Z',
    por: 'RT',
  }));
}

test('módulo vazio: 0%, nunca concluído, sem próxima lição', () => {
  const t = treinamento('mod-vazio', 0);
  assert.deepEqual(licoesConcluidas(t, []), []);
  assert.equal(moduloConcluido(t, []), false);
  assert.equal(percentualModulo(t, []), 0);
  assert.equal(proximaLicao(t, []), null);
});

test('módulo sem progresso: 0% e próxima lição é a primeira, por ordem', () => {
  const t = treinamento('mod-a', 3);
  assert.deepEqual(licoesConcluidas(t, []), []);
  assert.equal(moduloConcluido(t, []), false);
  assert.equal(percentualModulo(t, []), 0);
  assert.equal(proximaLicao(t, [])?.id, 'mod-a-l1');
});

test('progresso parcial: percentual arredondado e próxima lição pula a concluída', () => {
  const t = treinamento('mod-b', 3);
  const p = progressoDe('mod-b', ['mod-b-l1']);
  assert.deepEqual(licoesConcluidas(t, p), ['mod-b-l1']);
  assert.equal(moduloConcluido(t, p), false);
  assert.equal(percentualModulo(t, p), 33); // 1/3 arredondado
  assert.equal(proximaLicao(t, p)?.id, 'mod-b-l2');
});

test('lição fora de ordem: próxima é a de menor ordem ainda não concluída', () => {
  const t = treinamento('mod-c', 3);
  // Conclui a 2ª e a 3ª, mas não a 1ª: a próxima é a 1ª.
  const p = progressoDe('mod-c', ['mod-c-l2', 'mod-c-l3']);
  assert.equal(percentualModulo(t, p), 67); // 2/3 arredondado
  assert.equal(proximaLicao(t, p)?.id, 'mod-c-l1');
  assert.equal(moduloConcluido(t, p), false);
});

test('módulo completo: 100%, concluído, sem próxima lição', () => {
  const t = treinamento('mod-d', 3);
  const p = progressoDe('mod-d', ['mod-d-l1', 'mod-d-l2', 'mod-d-l3']);
  assert.deepEqual(licoesConcluidas(t, p).sort(), ['mod-d-l1', 'mod-d-l2', 'mod-d-l3']);
  assert.equal(moduloConcluido(t, p), true);
  assert.equal(percentualModulo(t, p), 100);
  assert.equal(proximaLicao(t, p), null);
});

test('registro duplicado da mesma lição conta uma só vez', () => {
  const t = treinamento('mod-e', 2);
  const p = progressoDe('mod-e', ['mod-e-l1', 'mod-e-l1']);
  assert.deepEqual(licoesConcluidas(t, p), ['mod-e-l1']);
  assert.equal(percentualModulo(t, p), 50);
  assert.equal(moduloConcluido(t, p), false);
});

test('progresso de outro módulo não infla este módulo', () => {
  const t = treinamento('mod-f', 2);
  const p = progressoDe('outro-modulo', ['mod-f-l1', 'mod-f-l2']);
  assert.deepEqual(licoesConcluidas(t, p), []);
  assert.equal(percentualModulo(t, p), 0);
  assert.equal(proximaLicao(t, p)?.id, 'mod-f-l1');
});

test('registro de lição que não existe no módulo é ignorado', () => {
  const t = treinamento('mod-g', 2);
  const p = progressoDe('mod-g', ['mod-g-l1', 'licao-inexistente']);
  assert.deepEqual(licoesConcluidas(t, p), ['mod-g-l1']);
  assert.equal(percentualModulo(t, p), 50);
});
