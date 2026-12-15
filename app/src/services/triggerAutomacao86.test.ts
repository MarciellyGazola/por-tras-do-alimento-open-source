import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// §86 correção Claude: trigger da 043 era lista de BLOQUEIO e deixava a
// automação alterar as colunas jurídicas da 042 (vigencia_inicio,
// escopo_*, resumo_mudanca). Agora é lista de PERMISSÃO sobre a linha
// inteira — coluna nova nasce protegida.
const ler = (rel: string) =>
  readFileSync(new URL(`../../../${rel}`, import.meta.url), 'utf8');
const m043 = ler('supabase/migrations/043_automacao_vigilancia.sql');
const script = ler('scripts/seguranca/teste-automacao-043.mjs');

const PERMITIDAS = [
  'hash_conteudo',
  'verificada_em',
  'ultima_tentativa',
  'status_fonte',
  'atualizado_em',
];

test('§86/043 trigger monitor é lista de permissão (jsonb menos permitidas)', () => {
  assert.ok(m043.includes('to_jsonb(new)'), 'comparação da linha inteira (new)');
  assert.ok(m043.includes('to_jsonb(old)'), 'comparação da linha inteira (old)');
  for (const coluna of PERMITIDAS) {
    const ocorrencias = m043.split(`- '${coluna}'`).length - 1;
    assert.equal(ocorrencias, 2, `${coluna} removida dos dois lados`);
  }
});

test('§86/043 sem lista de bloqueio (coluna esquecida não passa)', () => {
  assert.ok(!m043.includes('new.status is distinct from old.status'),
    'blocklist antiga de volta');
  assert.ok(!m043.includes('new.norma is distinct from old.norma'));
  // As colunas jurídicas da 042 não são permitidas: protegidas por
  // construção, sem precisar citá-las no trigger.
  const corpoTrigger = m043.slice(
    m043.indexOf('cercar_update_automacao_monitor()'),
    m043.indexOf('trg_monitor_cerca_automacao on public.monitor'),
  );
  for (const coluna of ['vigencia_inicio', 'escopo_segmentos',
    'escopo_jurisdicoes', 'resumo_mudanca']) {
    assert.ok(!corpoTrigger.includes(`- '${coluna}'`),
      `${coluna} não pode estar na lista de permissão`);
  }
});

test('§86/043 sanidade dos valores permitidos (sem frescor forjado)', () => {
  assert.ok(m043.includes("new.verificada_em > now() + interval '1 day'"));
  assert.ok(m043.includes("new.ultima_tentativa > now() + interval '1 day'"));
  assert.ok(m043.includes('length(coalesce(new.hash_conteudo'));
});

test('§86/043 verificacoes: insert só do job, norma existente, recente', () => {
  assert.ok(m043.includes("por = 'job-verificacao-diaria'"));
  assert.ok(m043.includes('from public.monitor m where m.norma = verificacoes.norma'),
    'norma precisa existir no monitor');
  assert.ok(m043.includes("verificado_em between now() - interval '2 days'"));
  assert.ok(m043.includes('length(coalesce(detalhe'));
  assert.ok(m043.includes("link like 'https://%'"));
  for (const policy of ['automacao_verificacoes_sem_select',
    'automacao_verificacoes_sem_update', 'automacao_verificacoes_sem_delete',
    'automacao_monitor_sem_insert', 'automacao_monitor_sem_delete']) {
    assert.ok(m043.includes(policy), policy);
  }
});

test('§86/043 storage negado: objects e buckets', () => {
  assert.ok(m043.includes("array['objects', 'buckets']"));
  assert.ok(m043.includes('storage.%I'));
  assert.ok(m043.includes('as restrictive for all to authenticated'));
});

test('§86 script de teste da automação existe e recusa produção', () => {
  assert.ok(script.includes('luaoktnigqvqhqmtjmtx'), 'trava anti-produção');
  assert.ok(script.includes('vigencia_inicio'), 'testa coluna da 042');
  assert.ok(script.includes('job-verificacao-diaria'));
});
