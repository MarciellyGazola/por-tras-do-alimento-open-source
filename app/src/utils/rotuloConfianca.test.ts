import test from 'node:test';
import assert from 'node:assert/strict';
import { rotuloConfianca } from './rotuloConfianca';

// Auditoria de UX (A7/C3): "Confiança 85%" vira "Quase certo — confira";
// o número e o limiar (0,90) nunca aparecem na tela.

test('rotuloConfianca: 85% é "Quase certo — confira"', () => {
  assert.equal(rotuloConfianca(0.85), 'Quase certo — confira');
  assert.equal(rotuloConfianca(0.95), 'Quase certo — confira');
  assert.equal(rotuloConfianca(0.9), 'Quase certo — confira');
  assert.equal(rotuloConfianca(85), 'Quase certo — confira');
});

test('rotuloConfianca: certeza menor pede mais atenção', () => {
  assert.equal(rotuloConfianca(0.7), 'Pouco certo — confira com atenção');
  assert.equal(rotuloConfianca(0.8), 'Pouco certo — confira com atenção');
  assert.equal(rotuloConfianca(0.5), 'Sem certeza — confira o documento');
  assert.equal(rotuloConfianca(0), 'Sem certeza — confira o documento');
});

test('rotuloConfianca: sem leitura devolve null', () => {
  assert.equal(rotuloConfianca(null), null);
  assert.equal(rotuloConfianca(undefined), null);
});
