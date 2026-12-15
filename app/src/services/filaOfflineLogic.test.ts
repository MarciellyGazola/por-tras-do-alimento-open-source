// §100 onda 5 — fila offline criptografada com expurgo.
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CHAVE_FILA_OFFLINE,
  CHAVE_SESSAO_FILA,
  EXPURGO_MS,
  enfileirarItem,
  expurgarFila,
  expurgarFilaGravada,
  gravarRascunhoOffline,
  lerFilaGravada,
  lerRascunhoOffline,
  motivoExpurgo,
  tipoPermitido,
  type ArmazenamentoMinimo,
  type ItemFilaOffline,
} from './filaOfflineLogic';

function memoria(): ArmazenamentoMinimo & { mapa: Map<string, string> } {
  const mapa = new Map<string, string>();
  return {
    mapa,
    getItem: (k) => mapa.get(k) ?? null,
    setItem: (k, v) => void mapa.set(k, v),
    removeItem: (k) => void mapa.delete(k),
  };
}

const AGORA = new Date('2026-12-11T20:00:00.000Z');
const iso = (ms: number) => new Date(ms).toISOString();

function item(parcial: Partial<ItemFilaOffline>): ItemFilaOffline {
  return {
    id: 'x',
    tipo: 'visita',
    estabId: null,
    criadoEm: AGORA.toISOString(),
    atualizadoEm: AGORA.toISOString(),
    sincronizadoEm: null,
    iv: 'aXY=',
    dados: 'ZGFkb3M=',
    modoChave: 'sessao',
    salt: null,
    ...parcial,
  };
}

test('escopo fechado: só visita/checklist/temperaturas/RNC entram', () => {
  for (const t of ['visita', 'checklist', 'temperaturas', 'rnc']) {
    assert.equal(tipoPermitido(t), true);
  }
  for (const t of ['cliente', 'documento', 'financeiro', 'anexo', '']) {
    assert.equal(tipoPermitido(t), false);
  }
  assert.throws(
    () => enfileirarItem([], item({ tipo: 'cliente' as never })),
    /não entra na fila offline/
  );
});

test('expurgo: sincronizado sai na hora; 24h sai mesmo sem sincronizar (borda inclusa)', () => {
  assert.equal(
    motivoExpurgo(item({ sincronizadoEm: AGORA.toISOString() }), AGORA),
    'sincronizado'
  );
  assert.equal(
    motivoExpurgo(item({ criadoEm: iso(AGORA.getTime() - EXPURGO_MS) }), AGORA),
    'vencido-24h'
  );
  assert.equal(
    motivoExpurgo(item({ criadoEm: iso(AGORA.getTime() - EXPURGO_MS + 1) }), AGORA),
    null
  );
  assert.equal(motivoExpurgo(item({ criadoEm: 'lixo' }), AGORA), 'vencido-24h');
  assert.equal(motivoExpurgo(item({}), AGORA, 'logout'), 'logout');
});

test('expurgarFila separa mantidos e registra motivo sem conteúdo', () => {
  const r = expurgarFila(
    [
      item({ id: 'novo' }),
      item({ id: 'velho', criadoEm: iso(AGORA.getTime() - EXPURGO_MS - 1) }),
      item({ id: 'subiu', sincronizadoEm: AGORA.toISOString() }),
    ],
    AGORA
  );
  assert.deepEqual(r.mantidos.map((i) => i.id), ['novo']);
  assert.deepEqual(r.expurgados, [
    { id: 'velho', tipo: 'visita', motivo: 'vencido-24h' },
    { id: 'subiu', tipo: 'visita', motivo: 'sincronizado' },
  ]);
});

test('gravar+ler com chave de sessão: gravado não contém texto puro', async () => {
  const armazenamento = memoria();
  const sessao = memoria();
  const { item: gravado } = await gravarRascunhoOffline(
    { id: 'visita-1', tipo: 'visita', estabId: 'e1', conteudo: { obs: 'segredo de campo' } },
    { agora: AGORA, armazenamento, sessao }
  );
  const bruto = armazenamento.getItem(CHAVE_FILA_OFFLINE)!;
  assert.ok(!bruto.includes('segredo de campo'));
  assert.equal(gravado.modoChave, 'sessao');
  // A chave de sessão NÃO fica junto do ciphertext.
  assert.equal(armazenamento.getItem(CHAVE_SESSAO_FILA), null);
  assert.ok(sessao.getItem(CHAVE_SESSAO_FILA));
  assert.deepEqual(await lerRascunhoOffline(gravado, { sessao }), {
    obs: 'segredo de campo',
  });
});

test('PIN: deriva a chave, PIN errado não abre, sem PIN não abre', async () => {
  const armazenamento = memoria();
  const { item: gravado } = await gravarRascunhoOffline(
    { id: 'rnc-1', tipo: 'rnc', conteudo: { descricao: 'NC do balcão' } },
    { pin: '1234', agora: AGORA, armazenamento, sessao: memoria() }
  );
  assert.equal(gravado.modoChave, 'pin');
  assert.ok(gravado.salt);
  assert.deepEqual(await lerRascunhoOffline(gravado, { pin: '1234' }), {
    descricao: 'NC do balcão',
  });
  await assert.rejects(() => lerRascunhoOffline(gravado, { pin: '9999' }), /Não foi possível abrir/);
  await assert.rejects(() => lerRascunhoOffline(gravado, {}), /protegido por PIN/);
});

test('adulterar metadado (AAD) quebra a leitura', async () => {
  const sessao = memoria();
  const { item: gravado } = await gravarRascunhoOffline(
    { id: 'temp-1', tipo: 'temperaturas', conteudo: [4.2] },
    { agora: AGORA, armazenamento: memoria(), sessao }
  );
  await assert.rejects(
    () => lerRascunhoOffline({ ...gravado, tipo: 'checklist' }, { sessao }),
    /Não foi possível abrir/
  );
});

test('sync expurga o item que subiu; logout apaga fila e chave de sessão', async () => {
  const armazenamento = memoria();
  const sessao = memoria();
  await gravarRascunhoOffline(
    { id: 'visita-1', tipo: 'visita', conteudo: {} },
    { agora: AGORA, armazenamento, sessao }
  );
  await gravarRascunhoOffline(
    { id: 'check-1', tipo: 'checklist', conteudo: {} },
    { agora: AGORA, armazenamento, sessao }
  );
  assert.equal(
    expurgarFilaGravada('sincronizou', {
      agora: AGORA,
      idsSincronizados: ['visita-1'],
      armazenamento,
      sessao,
    }),
    1
  );
  assert.deepEqual(
    lerFilaGravada(armazenamento.getItem(CHAVE_FILA_OFFLINE)).map((i) => i.id),
    ['check-1']
  );
  assert.equal(
    expurgarFilaGravada('logout', { armazenamento, sessao }),
    1
  );
  assert.equal(armazenamento.getItem(CHAVE_FILA_OFFLINE), null);
  assert.equal(sessao.getItem(CHAVE_SESSAO_FILA), null);
});

test('gravar expurga vencidos antes; fila corrompida lê vazia', async () => {
  const armazenamento = memoria();
  armazenamento.setItem(
    CHAVE_FILA_OFFLINE,
    JSON.stringify([item({ id: 'velho', criadoEm: iso(AGORA.getTime() - EXPURGO_MS) })])
  );
  const { expurgados } = await gravarRascunhoOffline(
    { id: 'novo', tipo: 'checklist', conteudo: {} },
    { agora: AGORA, armazenamento, sessao: memoria() }
  );
  assert.equal(expurgados, 1);
  assert.deepEqual(lerFilaGravada('não é json'), []);
  assert.deepEqual(lerFilaGravada('{"a":1}'), []);
  assert.deepEqual(lerFilaGravada(JSON.stringify([{ id: 1 }])), []);
});
