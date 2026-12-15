import test from 'node:test';
import assert from 'node:assert/strict';
import { pluralizar } from './pluralizar';

// Auditoria de UX (B1/B2): nada de "(s)" na tela — "3 módulos ativos",
// "5 lições", "1 lição", "3 medições" (nunca "3 mediçãoões").

test('pluralizar: singular só com 1, plural nos demais', () => {
  assert.equal(pluralizar(1, 'lição', 'lições'), '1 lição');
  assert.equal(pluralizar(5, 'lição', 'lições'), '5 lições');
  assert.equal(pluralizar(0, 'lição', 'lições'), '0 lições');
  assert.equal(pluralizar(3, 'medição', 'medições'), '3 medições');
  assert.equal(pluralizar(1, 'medição', 'medições'), '1 medição');
});

test('pluralizar: adjetivo concorda junto ("módulo ativo" × "módulos ativos")', () => {
  assert.equal(pluralizar(1, 'módulo ativo', 'módulos ativos'), '1 módulo ativo');
  assert.equal(pluralizar(3, 'módulo ativo', 'módulos ativos'), '3 módulos ativos');
  assert.equal(pluralizar(2, 'modelo cadastrado', 'modelos cadastrados'), '2 modelos cadastrados');
  assert.equal(pluralizar(1, 'minuta pronta', 'minutas prontas'), '1 minuta pronta');
  assert.equal(pluralizar(2, 'minuta pronta', 'minutas prontas'), '2 minutas prontas');
});

test('pluralizar: formas femininas ("nova" × "novas", "substituída" × "substituídas")', () => {
  assert.equal(pluralizar(1, 'nova', 'novas'), '1 nova');
  assert.equal(pluralizar(4, 'nova', 'novas'), '4 novas');
  assert.equal(pluralizar(1, 'substituída', 'substituídas'), '1 substituída');
  assert.equal(pluralizar(2, 'registro pulado', 'registros pulados'), '2 registros pulados');
  assert.equal(pluralizar(1, 'arquivo antigo', 'arquivos antigos'), '1 arquivo antigo');
});
