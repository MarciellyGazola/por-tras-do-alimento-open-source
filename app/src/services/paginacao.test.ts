// Onda §75 frente C — paginação completa (achado C4: teto PostgREST).
import test from 'node:test';
import assert from 'node:assert/strict';
import { buscarTodasPaginas } from './paginacao';

/** Fonte fake estilo PostgREST: devolve fatias [de..ate] inclusivas. */
function fonte(total: number) {
  const linhas = Array.from({ length: total }, (_, i) => i);
  const chamadas: [number, number][] = [];
  const buscarPagina = async (de: number, ate: number) => {
    chamadas.push([de, ate]);
    return { data: linhas.slice(de, ate + 1), error: null };
  };
  return { buscarPagina, chamadas };
}

test('tabela vazia: uma página, nada truncado', async () => {
  const { buscarPagina, chamadas } = fonte(0);
  const r = await buscarTodasPaginas(buscarPagina, 1000);
  assert.deepEqual(r, { data: [], paginas: 1, truncado: false });
  assert.deepEqual(chamadas, [[0, 999]]);
});

test('uma página curta: para sem buscar a próxima', async () => {
  const { buscarPagina, chamadas } = fonte(42);
  const r = await buscarTodasPaginas(buscarPagina, 1000);
  assert.equal(r.data.length, 42);
  assert.equal(r.paginas, 1);
  assert.equal(r.truncado, false);
  assert.equal(chamadas.length, 1);
});

test('três páginas: junta tudo na ordem, ranges inclusivos', async () => {
  const { buscarPagina, chamadas } = fonte(2500);
  const r = await buscarTodasPaginas(buscarPagina, 1000);
  assert.equal(r.data.length, 2500);
  assert.equal(r.data[0], 0);
  assert.equal(r.data[2499], 2499);
  assert.equal(r.paginas, 3);
  assert.equal(r.truncado, false);
  assert.deepEqual(chamadas, [
    [0, 999],
    [1000, 1999],
    [2000, 2999],
  ]);
});

test('múltiplo exato do tamanho da página busca uma página vazia a mais', async () => {
  const { buscarPagina } = fonte(2000);
  const r = await buscarTodasPaginas(buscarPagina, 1000);
  assert.equal(r.data.length, 2000);
  assert.equal(r.paginas, 3); // 2 cheias + 1 vazia que confirma o fim
  assert.equal(r.truncado, false);
});

test('data null sem erro conta como fim', async () => {
  const r = await buscarTodasPaginas(async () => ({ data: null, error: null }), 1000);
  assert.deepEqual(r, { data: [], paginas: 1, truncado: false });
});

test('erro na primeira página propaga (Error passa intacto)', async () => {
  const erro = new Error('falha de rede');
  await assert.rejects(
    buscarTodasPaginas(async () => ({ data: null, error: erro }), 1000),
    (e: unknown) => e === erro
  );
});

test('erro no meio propaga e não devolve parcial como se fosse o todo', async () => {
  let chamada = 0;
  const buscarPagina = async (de: number, ate: number) => {
    chamada++;
    if (chamada === 2) {
      // PostgREST devolve objeto simples, não Error.
      return { data: null, error: { message: 'permission denied', code: '42501' } };
    }
    return { data: Array.from({ length: ate - de + 1 }, (_, i) => de + i), error: null };
  };
  await assert.rejects(buscarTodasPaginas(buscarPagina, 1000), (e: unknown) => {
    assert.ok(e instanceof Error);
    assert.equal(e.message, 'permission denied');
    assert.deepEqual((e as Error & { cause: unknown }).cause, {
      message: 'permission denied',
      code: '42501',
    });
    return true;
  });
});

test('teto de segurança declara truncado em vez de cortar em silêncio', async () => {
  const { buscarPagina, chamadas } = fonte(100_000);
  const r = await buscarTodasPaginas(buscarPagina, 1000, 3);
  assert.equal(r.data.length, 3000);
  assert.equal(r.paginas, 3);
  assert.equal(r.truncado, true);
  assert.equal(chamadas.length, 3);
});

test('teto atingido com última página curta não é truncamento', async () => {
  const { buscarPagina } = fonte(2500);
  const r = await buscarTodasPaginas(buscarPagina, 1000, 3);
  assert.equal(r.data.length, 2500);
  assert.equal(r.truncado, false);
});

test('parâmetros inválidos lançam RangeError antes de buscar', async () => {
  const { buscarPagina, chamadas } = fonte(10);
  await assert.rejects(buscarTodasPaginas(buscarPagina, 0), RangeError);
  await assert.rejects(buscarTodasPaginas(buscarPagina, 2.5), RangeError);
  await assert.rejects(buscarTodasPaginas(buscarPagina, 1000, 0), RangeError);
  assert.equal(chamadas.length, 0);
});
