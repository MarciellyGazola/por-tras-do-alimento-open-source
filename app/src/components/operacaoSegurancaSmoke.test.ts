import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';

import { OperacaoSegurancaPanel } from './OperacaoSegurancaPanel';

// Smoke: sem registro nenhum, o painel diz "nunca feito"/"sem dado"
// (não finge em dia) e mostra retenção + incidente.
test('OperacaoSegurancaPanel: estado vazio é honesto e completo', () => {
  const html = renderToString(
    createElement(OperacaoSegurancaPanel, { storageBytes: 123_000_000 })
  ).replace(/<!-- -->/g, '');
  assert.match(html, /Operação de segurança/);
  assert.match(html, /nunca feito/);
  assert.match(html, /sem dado/);
  assert.match(html, /Restore nunca testado/);
  assert.match(html, /Próxima ação/);
  assert.match(html, /Não descartar cópia antiga/);
  assert.match(html, /ASO \(dado sensível de saúde\)/);
  assert.match(html, /Eliminação nunca é automática/);
  assert.match(html, /Se houver incidente \(0\/6\)/);
  assert.match(html, /Próximo passo: Conter/);
});
