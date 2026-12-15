// Auditoria de UX, #13 — cartão "Próximo passo" em listas curtas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { deveMostrarProximoPasso } from './listasLogic';

test('deveMostrarProximoPasso — 1 a 3 itens mostram o cartão', () => {
  assert.equal(deveMostrarProximoPasso(1), true);
  assert.equal(deveMostrarProximoPasso(2), true);
  assert.equal(deveMostrarProximoPasso(3), true);
});

test('deveMostrarProximoPasso — lista vazia não mostra (já tem estado vazio)', () => {
  assert.equal(deveMostrarProximoPasso(0), false);
});

test('deveMostrarProximoPasso — 4 ou mais itens não mostram o cartão', () => {
  assert.equal(deveMostrarProximoPasso(4), false);
  assert.equal(deveMostrarProximoPasso(18), false);
});
