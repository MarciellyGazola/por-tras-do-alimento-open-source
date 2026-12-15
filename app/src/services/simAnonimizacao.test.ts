import test from 'node:test';
import assert from 'node:assert/strict';
import {
  anonimizar,
  detectarIdentificadores,
  validarCnpj,
  validarCpf,
} from './simAnonimizacao';

// ---------------------------------------------------------------------------
// Identificadores abaixo são FICTÍCIOS, gerados só para estes testes
// (dígitos verificadores calculados, sem vínculo com nenhum CNPJ/CPF real):
// CNPJ 12.345.678/0001-95, CPF 111.444.777-35, CPF 529.982.247-25.
// Nenhum dado real de cliente aparece neste arquivo.
// ---------------------------------------------------------------------------

test('anonimizar: CNPJ formatado válido é mascarado', () => {
  assert.equal(anonimizar('CNPJ 12.345.678/0001-95.'), 'CNPJ [CNPJ REMOVIDO].');
  assert.equal(validarCnpj('12.345.678/0001-95'), true);
});

test('anonimizar: CNPJ sem formatação válido é mascarado', () => {
  assert.equal(anonimizar('CNPJ 12345678000195.'), 'CNPJ [CNPJ REMOVIDO].');
  assert.equal(validarCnpj('12345678000195'), true);
});

test('anonimizar: CNPJ sem formatação com dígito inválido NÃO é mascarado', () => {
  // Mesmo número-base, dígitos verificadores errados (00 em vez de 95).
  assert.equal(anonimizar('CNPJ 12345678000100.'), 'CNPJ 12345678000100.');
  assert.equal(validarCnpj('12345678000100'), false);
});

test('anonimizar: CPF formatado válido é mascarado', () => {
  assert.equal(anonimizar('CPF 111.444.777-35.'), 'CPF [CPF REMOVIDO].');
  assert.equal(validarCpf('111.444.777-35'), true);
});

test('anonimizar: CPF sem formatação válido é mascarado', () => {
  assert.equal(anonimizar('CPF 11144477735.'), 'CPF [CPF REMOVIDO].');
  assert.equal(anonimizar('CPF 52998224725.'), 'CPF [CPF REMOVIDO].');
  assert.equal(validarCpf('529.982.247-25'), true);
});

test('anonimizar: CPF sem formatação com dígito inválido NÃO é mascarado', () => {
  assert.equal(anonimizar('CPF 11144477700.'), 'CPF 11144477700.');
  assert.equal(validarCpf('11144477700'), false);
});

test('anonimizar: e-mail é mascarado (regex igual ao Code.gs)', () => {
  assert.equal(
    anonimizar('Contato: contato.exemplo@teste.com.br.'),
    'Contato: [E-MAIL REMOVIDO].',
  );
});

test('anonimizar: mapa de códigos substitui antes dos regex', () => {
  // Nome fictício usado SÓ como stand-in para testar o mapa — não é
  // nome real de cliente nem aparece em nenhum outro artefato do teste.
  const out = anonimizar('A Empresa Fictícia de Teste Ltda. enviou o documento.', [
    { real: 'Empresa Fictícia de Teste Ltda.', codigo: 'Cliente A' },
  ]);
  assert.equal(out, 'A Cliente A enviou o documento.');
});

test('anonimizar: NÃO-casos — protocolo, datas e número de documento passam intactos', () => {
  // Protocolo de 14 dígitos com dígito verificador INVÁLIDO como CNPJ
  // (os dígitos corretos para essa base seriam 57, não 01).
  assert.equal(validarCnpj('20260000000001'), false);
  const texto =
    'Protocolo 20260000000001, RNC 001/2026 de 06/07/2026, resposta em 13/07/2026, prazo de 5 dias úteis, prorrogação de 60 dias.';
  assert.equal(anonimizar(texto), texto);
});

test('anonimizar: sequências de dígitos iguais não são CPF/CNPJ válidos', () => {
  assert.equal(anonimizar('00000000000 e 00000000000000.'), '00000000000 e 00000000000000.');
  assert.equal(validarCpf('00000000000'), false);
  assert.equal(validarCnpj('00000000000000'), false);
});

test('anonimizar: número longo que contém um CPF válido como substring NÃO é parcialmente mascarado', () => {
  // 13 dígitos: o CPF válido 11144477735 está dentro, mas com fronteira
  // de dígito dos dois lados — não pode ser recortado e mascarado.
  assert.equal(anonimizar('Ref. 1111444777359.'), 'Ref. 1111444777359.');
});

test('detectarIdentificadores: encontra formatados e sem formatação válidos; vazio no texto limpo', () => {
  const achados = detectarIdentificadores(
    'CNPJ 12.345.678/0001-95, CPF 11144477735 e a@teste.com.',
  );
  assert.deepEqual(
    achados.map((a) => a.tipo).sort(),
    ['CNPJ', 'CPF', 'e-mail'],
  );
  assert.deepEqual(detectarIdentificadores('RNC 001/2026 de 06/07/2026, prazo de 5 dias úteis.'), []);
  assert.deepEqual(detectarIdentificadores('Protocolo 20260000000001.'), []);
});

test('anonimizar: fidelidade ao Code.gs — marcadores idênticos aos do original', () => {
  const out = anonimizar('12.345.678/0001-95 111.444.777-35 a@teste.com');
  assert.equal(out, '[CNPJ REMOVIDO] [CPF REMOVIDO] [E-MAIL REMOVIDO]');
});
