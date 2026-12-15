// §78 frente B — escopos normativos: ritos do recolhimento, escopo
// IN 9/2009, notas com fonte+data e rótulo de vigência honesto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  avaliarEscopoIn9Listeria,
  notaEscopoNorma,
  ritoRecolhimentoSugerido,
  rotuloVigencia,
} from './escoposNormativos';

test('§78: rito POA/SIF não se confunde com Anvisa nem com SIM local', () => {
  assert.equal(ritoRecolhimentoSugerido('SIF nº 1234').rito, 'poa-sif-riispoa');
  assert.equal(ritoRecolhimentoSugerido('SISBI-POA').rito, 'poa-sif-riispoa');
  assert.equal(ritoRecolhimentoSugerido('SIM nº 12').rito, 'local-sim-sie');
  assert.equal(ritoRecolhimentoSugerido('inspeção municipal').rito, 'local-sim-sie');
  assert.equal(ritoRecolhimentoSugerido('vigilância sanitária').rito, 'anvisa-solicita');
  assert.equal(ritoRecolhimentoSugerido('').rito, 'declarar');
  assert.equal(ritoRecolhimentoSugerido(null).rito, 'declarar');
  // SIM sem SISBI nunca cai no rito SIF.
  assert.match(ritoRecolhimentoSugerido('SIM').descricao, /Não impor rito SIF/);
});

test('§78: IN 9/2009 só RTE pH>4,4/Aw>0,92/NaCl<10% — cru fora', () => {
  assert.equal(
    avaliarEscopoIn9Listeria({ prontoParaConsumo: false, ph: 6, aw: 0.99, naclPct: 2 }).dentro,
    false
  );
  assert.equal(
    avaliarEscopoIn9Listeria({ prontoParaConsumo: true, ph: 6, aw: 0.99, naclPct: 2 }).dentro,
    true
  );
  // Fronteiras são estritas: pH = 4,4 está fora.
  assert.equal(
    avaliarEscopoIn9Listeria({ prontoParaConsumo: true, ph: 4.4, aw: 0.99, naclPct: 2 }).dentro,
    false
  );
  assert.equal(
    avaliarEscopoIn9Listeria({ prontoParaConsumo: true, ph: 6, aw: 0.92, naclPct: 2 }).dentro,
    false
  );
  assert.equal(
    avaliarEscopoIn9Listeria({ prontoParaConsumo: true, ph: 6, aw: 0.99, naclPct: 10 }).dentro,
    false
  );
  // Sem declarar parâmetro, não conclui.
  assert.equal(
    avaliarEscopoIn9Listeria({ prontoParaConsumo: true, ph: null, aw: 0.99, naclPct: 2 }).dentro,
    null
  );
  assert.equal(
    avaliarEscopoIn9Listeria({ prontoParaConsumo: null, ph: 6, aw: 0.99, naclPct: 2 }).dentro,
    null
  );
});

test('§78: notas de escopo têm fonte oficial + data; 1.485 não impõe a SIM sem SISBI', () => {
  for (const slug of [
    'rdc-anvisa-655-2022',
    'in-mapa-9-2009',
    'portaria-sda-mapa-1485-2025',
    'rdc-anvisa-56-2012',
    'rdc-anvisa-589-2021',
  ]) {
    const nota = notaEscopoNorma(slug);
    assert.ok(nota, slug);
    assert.equal(nota!.conferidoEm, '11/12/2026');
    assert.ok(nota!.fonte.length > 10);
  }
  assert.match(notaEscopoNorma('portaria-sda-mapa-1485-2025')!.escopo, /SIM sem SISBI/);
  assert.match(notaEscopoNorma('in-mapa-9-2009')!.escopo, /produto cru/);
  assert.match(notaEscopoNorma('rdc-anvisa-56-2012')!.escopo, /0,05 mg\/kg/);
  assert.match(notaEscopoNorma('rdc-anvisa-56-2012')!.escopo, /UE é mais rígida/);
  assert.equal(notaEscopoNorma('norma-inexistente'), null);
});

test('§78: vigência só afirma com data de conferência registrada', () => {
  assert.equal(
    rotuloVigencia('vigente', '2026-12-11'),
    'Vigente — fonte conferida em 11/12/2026'
  );
  assert.equal(
    rotuloVigencia('vigente', null),
    'Vigente — sem data de conferência registrada'
  );
  assert.equal(rotuloVigencia('a conferir', '2026-12-11'), 'A conferir');
});

test('§78 revisão Claude: LME BPA 0,05 mg/kg presente na ficha demo (regressão)', async () => {
  const { DEMO_PERIGOS } = await import('./demoPerigos');
  const ficha = DEMO_PERIGOS.find((p: { id: string }) => p.id === 'migracao-embalagem-bpa-plasticos') as
    | { limitesLegais?: Array<{ limite?: string; unidade?: string }> }
    | undefined;
  assert.ok(ficha, 'ficha BPA existe no seed demo');
  assert.ok(
    (ficha!.limitesLegais ?? []).some((l) => l.limite === '0,05' && /mg\/kg/.test(l.unidade ?? '')),
    'limite 0,05 mg/kg gravado (não falhou silencioso)'
  );
});

test('§82 checkpoint Claude: 040 não sobrescreve edição da RT; 041 sem guarda de datas', () => {
  const m040 = readFileSync(
    new URL('../../../supabase/migrations/040_onda78_correcoes.sql', import.meta.url),
    'utf8'
  );
  assert.match(m040, /where modelos\.atualizado_em = modelos\.criado_em;/);
  const m041 = readFileSync(
    new URL('../../../supabase/migrations/041_revisao_claude_78.sql', import.meta.url),
    'utf8'
  );
  assert.doesNotMatch(m041, /atualizado_em = criado_em/);
  assert.match(
    m041,
    /where corpo like '%a Portaria SDA\/MAPA nº 1\.712\/2026 revogou a IN MAPA 21\/2017 e o texto integral segue a conferir%';/
  );
});

test('§82: IN 9/2009 e 1.485/2025 rotuladas fonte oficial (página/lista), texto integral a conferir', () => {
  for (const slug of ['in-mapa-9-2009', 'portaria-sda-mapa-1485-2025']) {
    assert.match(
      notaEscopoNorma(slug)!.fonte,
      /fonte oficial \(página\/lista\), texto integral a conferir/
    );
  }
});
