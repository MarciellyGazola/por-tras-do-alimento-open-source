import assert from 'node:assert/strict';
import test from 'node:test';

import { montarRegistroLogLeitura } from './logLeituraLogic';

test('log leitura: registro válido, ação padrão leitura', () => {
  assert.deepEqual(
    montarRegistroLogLeitura({ recurso: 'anexo', recursoId: 'abc-123' }),
    { recurso: 'anexo', recurso_id: 'abc-123', acao: 'leitura' }
  );
  assert.deepEqual(
    montarRegistroLogLeitura({ recurso: 'backup', acao: 'exportacao' }),
    { recurso: 'backup', recurso_id: null, acao: 'exportacao' }
  );
});

test('log leitura: fora da allowlist não entra (sem texto livre)', () => {
  assert.equal(montarRegistroLogLeitura({ recurso: 'aso-do-funcionario' }), null);
  assert.equal(montarRegistroLogLeitura({ recurso: 'anexo', acao: 'apagar' }), null);
  assert.equal(montarRegistroLogLeitura({ recurso: 42 }), null);
});

test('log leitura: id com cara de dado pessoal é recusado', () => {
  assert.equal(
    montarRegistroLogLeitura({ recurso: 'anexo', recursoId: 'Maria Silva ASO.pdf' }),
    null
  );
  assert.equal(
    montarRegistroLogLeitura({ recurso: 'anexo', recursoId: '123.456.789-00' }),
    null
  );
  assert.equal(
    montarRegistroLogLeitura({ recurso: 'anexo', recursoId: 'a@b.com' }),
    null
  );
  assert.equal(
    montarRegistroLogLeitura({ recurso: 'anexo', recursoId: 'x'.repeat(129) }),
    null
  );
  assert.equal(montarRegistroLogLeitura({ recurso: 'anexo', recursoId: '  ' }), null);
});

import {
  criarDeduplicadorLogLeitura,
  resumirLogLeitura,
} from './logLeituraLogic';

test('log leitura: id estrito recusa caminho/URL/CPF sem formato/JWT', () => {
  for (const id of [
    'pasta/ASO.pdf',
    'https://exemplo.com/x?token=abc',
    '12345678901',
    'eyJhbGciOiJIUzI1NiJ9',
    'arquivo.pdf',
    'nome+sobrenome',
  ]) {
    assert.equal(
      montarRegistroLogLeitura({ recurso: 'anexo', recursoId: id }),
      null,
      id
    );
  }
  // UUID e id composto do checklist continuam válidos.
  assert.ok(
    montarRegistroLogLeitura({
      recurso: 'anexo',
      recursoId: '550e8400-e29b-41d4-a716-446655440000',
    })
  );
  assert.ok(
    montarRegistroLogLeitura({
      recurso: 'checklist',
      recursoId: 'estab-1__alvara-sanitario',
    })
  );
});

test('log leitura: dedupe suprime repetição na janela, não fora dela', () => {
  const dedupe = criarDeduplicadorLogLeitura(60_000);
  const reg = montarRegistroLogLeitura({ recurso: 'anexo', recursoId: 'a-1' })!;
  assert.equal(dedupe.deveRegistrar(reg, 0), true);
  assert.equal(dedupe.deveRegistrar(reg, 30_000), false);
  assert.equal(dedupe.deveRegistrar(reg, 61_000), true);
  const outro = montarRegistroLogLeitura({
    recurso: 'anexo',
    recursoId: 'a-1',
    acao: 'download',
  })!;
  assert.equal(dedupe.deveRegistrar(outro, 62_000), true);
});

test('log leitura: resumo conta sem expor conteúdo', () => {
  const resumo = resumirLogLeitura([
    { recurso: 'anexo', recurso_id: 'a-1', acao: 'leitura', criado_em: '2026-12-13T10:00:00Z' },
    { recurso: 'anexo', recurso_id: 'a-1', acao: 'download', criado_em: '2026-12-13T11:00:00Z' },
    { recurso: 'exigencia', recurso_id: 'e-1', acao: 'leitura', criado_em: '2026-12-13T09:00:00Z' },
  ]);
  assert.equal(resumo.total, 3);
  assert.deepEqual(resumo.porRecurso, { anexo: 2, exigencia: 1 });
  assert.equal(resumo.recursosDistintos, 2);
  assert.equal(resumo.primeiraEm, '2026-12-13T09:00:00Z');
  assert.equal(resumo.ultimaEm, '2026-12-13T11:00:00Z');
  assert.equal(resumirLogLeitura([]).total, 0);
});
