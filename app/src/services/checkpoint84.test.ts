import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// §84 correções do checkpoint Claude (044/045 não liberadas → corrigidas).
const ler = (rel: string) =>
  readFileSync(new URL(`../../../${rel}`, import.meta.url), 'utf8');
const m044 = ler('supabase/migrations/044_pos_completa.sql');
const m045 = ler('supabase/migrations/045_seguranca_rls_dono.sql');
const gerar044 = ler('scripts/modelos-rt/gerar-044.py');
const importV17 = ler('scripts/import-v17-to-sql.mjs');
const demoData = ler('app/src/services/demoData.ts');
const modelos68 = ler('scripts/modelos-rt/modelos-68.json');

test('§84/044 RDC 655 nunca vigente (041 rebaixou; §103 conferiu, 052 não aplicada)', () => {
  // 044 é migração histórica imutável: nela a 655 segue 'a conferir'.
  assert.ok(!m044.includes('655/2022 (vigente'), '655 vigente vazou na 044');
  assert.ok(m044.includes('655/2022 (a conferir'));
  // §103 (normas-103.md, 12/12/2026) conferiu a 655 em fonte oficial e
  // preparou a 052 (não aplicada): o modelo atual cita essa conferência
  // com a ressalva da 052, nunca 'vigente' solto.
  assert.ok(!modelos68.includes('655/2022 (vigente'), '655 vigente vazou nos modelos');
  assert.ok(modelos68.includes('655/2022 (conferida em fonte oficial registrada em 12/12/2026'));
  assert.ok(modelos68.includes('migração 052 preparada e ainda não aplicada'));
});

test('§84/044 monitor: URL específica + verificada_em nas 7 normas', () => {
  assert.ok(!m044.includes('inspecao/produtos-animal/legislacao\', \'vigente\''),
    'URL genérica de legislação no monitor');
  assert.ok(m044.includes('insert into public.monitor (norma, url_fonte, status, verificada_em)'));
  assert.ok(m044.includes('verificada_em = excluded.verificada_em'));
  const linhas = m044.split('\n').filter((l) => l.includes("'vigente', '2026-12-11"));
  assert.equal(linhas.length, 7);
  for (const norma of ['portaria-sda-mapa-1358-2025', 'in-mapa-56-2007', 'in-mapa-78-2003',
    'in-mapa-113-2020', 'in-mapa-76-2018', 'in-mapa-77-2018', 'in-mapa-50-2013']) {
    assert.ok(m044.includes(norma), norma);
    assert.ok(gerar044.includes(norma), `gerador sem ${norma}`);
    assert.ok(demoData.includes(`norma: '${norma}'`), `demo sem ${norma}`);
  }
});

test('§84/044 upsert modelos com guarda anti-sobrescrita da RT', () => {
  assert.ok(m044.includes('where modelos.atualizado_em = modelos.criado_em;'));
  assert.ok(gerar044.includes('where modelos.atualizado_em = modelos.criado_em;'));
});

test('§84/045 storage dono robusto uuid/text + insert amarrado', () => {
  assert.ok(m045.includes("column_name = 'owner_id'"));
  assert.ok(m045.includes("column_name = 'owner'"));
  assert.ok(m045.includes('owner_id::text = (select auth.uid())::text'));
  assert.ok(m045.includes('owner::text = (select auth.uid())::text'));
  assert.ok(m045.includes('dono_insert'));
  assert.ok(!m045.includes("with check (bucket_id = 'anexos')$p$"),
    'insert storage solto por bucket');
  assert.ok(!m045.includes('owner = (select auth.uid())'),
    'comparação owner sem cast');
});

test('§84/045 restore honesto: backup sem owner_id, sem reescrita', () => {
  assert.ok(m045.includes('Backup do app NÃO inclui owner_id'));
  assert.ok(!m045.includes('restore em conta nova deve reescrever owner_id'));
});

test('§84 import-v17 owner_id parametrizado, sem UUID hardcode', () => {
  assert.ok(importV17.includes('IMPORT_OWNER_ID'));
  assert.ok(importV17.includes("'__OWNER_ID__'"));
  assert.ok(importV17.includes("owner_id"));
  assert.ok(!/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(importV17),
    'UUID hardcode no import');
});
