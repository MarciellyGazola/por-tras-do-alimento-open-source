import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_STORAGE_KEY, DemoRepository } from './repository';
import { createDemoSeedData } from './demoData';
import type { ChecklistSetor } from '../types/domain';

// Rodada 8 — onda de normas municipais: botão "Confirmar" do extra por
// ramo (updateChecklistSetor). O DemoRepository lê/escreve o estado em
// localStorage — no Node ele não existe, então o teste instala um stub
// em memória antes de construir o repositório. O seed demo tem
// checklistSetor vazio (nenhum extra conferido ainda); o extra é
// semeado no teste sobre o seed completo de createDemoSeedData.
//
// O caminho Supabase NÃO tem teste aqui: não há padrão de mock do
// cliente Supabase no repo (o cliente é module-level em
// supabaseClient.ts, sem injeção) — o método espelha decidirRevisao e
// a confirmação é verificada no Demo + na tela.

function instalarLocalStorageStub(): Map<string, string> {
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
    key: (index: number) => [...store.keys()][index] ?? null,
    get length() {
      return store.size;
    },
  } as Storage;
  return store;
}

const EXTRA_A_CONFERIR: ChecklistSetor = {
  id: 'extra-teste-sim-ri',
  segmento: 'SIM — Rio dos Índios/RS',
  checklistKey: 'sim_ri_cronograma_analises',
  normaSlug: 'decreto-municipal-rio-dos-indios-028-2024',
  status: 'a_conferir',
  criadoEm: '2026-12-10T00:00:00.000Z',
  atualizadoEm: '2026-12-10T00:00:00.000Z',
};

function repositorioComExtra(extra: ChecklistSetor): DemoRepository {
  const store = instalarLocalStorageStub();
  const seed = createDemoSeedData();
  store.set(
    DEMO_STORAGE_KEY,
    JSON.stringify({ ...seed, checklistSetor: [extra] })
  );
  return new DemoRepository();
}

beforeEach(() => {
  instalarLocalStorageStub();
});

test('updateChecklistSetor (Demo): confirma um extra a_conferir', async () => {
  const repo = repositorioComExtra(EXTRA_A_CONFERIR);

  const antes = await repo.loadChecklistSetor();
  assert.equal(antes.length, 1);
  assert.equal(antes[0].status, 'a_conferir');

  const confirmado = await repo.updateChecklistSetor(EXTRA_A_CONFERIR.id, 'confirmado');
  assert.equal(confirmado.id, EXTRA_A_CONFERIR.id);
  assert.equal(confirmado.status, 'confirmado');
  assert.equal(confirmado.segmento, EXTRA_A_CONFERIR.segmento);
  assert.equal(confirmado.checklistKey, EXTRA_A_CONFERIR.checklistKey);
  assert.equal(confirmado.normaSlug, EXTRA_A_CONFERIR.normaSlug);

  // Persistido: um novo load devolve o extra confirmado.
  const depois = await repo.loadChecklistSetor();
  assert.equal(depois.length, 1);
  assert.equal(depois[0].status, 'confirmado');
});

test('updateChecklistSetor (Demo): confirmar de novo mantém confirmado', async () => {
  const repo = repositorioComExtra({ ...EXTRA_A_CONFERIR, status: 'confirmado' });
  const confirmado = await repo.updateChecklistSetor(EXTRA_A_CONFERIR.id, 'confirmado');
  assert.equal(confirmado.status, 'confirmado');
  assert.equal((await repo.loadChecklistSetor()).length, 1);
});

test('updateChecklistSetor (Demo): id inexistente lança erro', async () => {
  const repo = repositorioComExtra(EXTRA_A_CONFERIR);
  await assert.rejects(
    () => repo.updateChecklistSetor('id-que-nao-existe', 'confirmado'),
    /Extra por ramo não encontrado/
  );
});

// Base ampliada — Implementação B (§58): criar um extra por ramo no
// app (migração 023 semeia plano_appcc e ppho_pso; aqui o caminho é o
// da RT na tela, que nasce sempre 'a_conferir').

test('createChecklistSetor (Demo): cria um extra a_conferir e persiste', async () => {
  const repo = repositorioComExtra(EXTRA_A_CONFERIR);

  const criado = await repo.createChecklistSetor({
    segmento: 'Indústria de alimentos (POA)',
    checklistKey: 'plano_appcc',
    normaSlug: 'rdc-anvisa-275-2002',
  });
  assert.equal(criado.status, 'a_conferir');
  assert.equal(criado.segmento, 'Indústria de alimentos (POA)');
  assert.equal(criado.checklistKey, 'plano_appcc');
  assert.equal(criado.normaSlug, 'rdc-anvisa-275-2002');
  assert.ok(criado.id.length > 0);

  // Persistido: um novo load devolve os dois extras, ordenados.
  const depois = await repo.loadChecklistSetor();
  assert.equal(depois.length, 2);
  assert.ok(depois.some((e) => e.checklistKey === 'plano_appcc'));
});

test('createChecklistSetor (Demo): normaSlug opcional vira null', async () => {
  const repo = repositorioComExtra(EXTRA_A_CONFERIR);
  const criado = await repo.createChecklistSetor({
    segmento: 'Indústria de alimentos (POA)',
    checklistKey: 'ppho_pso',
  });
  assert.equal(criado.normaSlug, null);
  assert.equal(criado.status, 'a_conferir');
});

test('createChecklistSetor (Demo): segmento ou chave vazios lançam erro', async () => {
  const repo = repositorioComExtra(EXTRA_A_CONFERIR);
  await assert.rejects(
    () =>
      repo.createChecklistSetor({ segmento: '   ', checklistKey: 'plano_appcc' }),
    /ramo \(segmento\)/
  );
  await assert.rejects(
    () =>
      repo.createChecklistSetor({
        segmento: 'Indústria de alimentos (POA)',
        checklistKey: '  ',
      }),
    /chave do item extra/
  );
  assert.equal((await repo.loadChecklistSetor()).length, 1);
});

test('createChecklistSetor (Demo): duplicata de (segmento, chave) lança erro', async () => {
  const repo = repositorioComExtra(EXTRA_A_CONFERIR);
  await assert.rejects(
    () =>
      repo.createChecklistSetor({
        segmento: EXTRA_A_CONFERIR.segmento,
        checklistKey: EXTRA_A_CONFERIR.checklistKey,
      }),
    /Já existe um extra por ramo/
  );
  assert.equal((await repo.loadChecklistSetor()).length, 1);
});

test('createChecklistSetor (Demo): o extra criado pode ser confirmado depois', async () => {
  const repo = repositorioComExtra(EXTRA_A_CONFERIR);
  const criado = await repo.createChecklistSetor({
    segmento: 'Indústria de alimentos (POA)',
    checklistKey: 'plano_appcc',
    normaSlug: 'rdc-anvisa-275-2002',
  });
  const confirmado = await repo.updateChecklistSetor(criado.id, 'confirmado');
  assert.equal(confirmado.status, 'confirmado');
  assert.equal(confirmado.checklistKey, 'plano_appcc');
});
