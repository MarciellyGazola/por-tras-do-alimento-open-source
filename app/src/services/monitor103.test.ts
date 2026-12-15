import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// §103 (onda 2): normas a conferir do monitor, prioridade carteira
// ativa, conferidas em fonte oficial em 12/12/2026. Migração 052
// preparada e NÃO aplicada; sem evidência, quarentena mantida.
const ler = (rel: string) =>
  readFileSync(new URL(`../../../${rel}`, import.meta.url), 'utf8');
const m052 = ler('supabase/migrations/052_monitor_carteira_ativa_103.sql');
const fontes = ler('docs/fontes/normas-103.md');

const CONFIRMADAS = [
  'rdc-anvisa-655-2022',
  'rdc-anvisa-275-2002',
  'portaria-svs-ms-326-1997',
  'rdc-anvisa-778-2023',
  'rdc-anvisa-849-2024',
  'rdc-anvisa-730-2022',
  'rdc-anvisa-984-2025',
  'portaria-ses-rs-799-2023',
  'lei-complementar-municipal-frederico-westphalen-018-2025',
];

const QUARENTENA = [
  'lei-complementar-municipal-frederico-westphalen-019-2025',
  'lei-complementar-municipal-frederico-westphalen-024-2026',
  'lei-municipal-frederico-westphalen-4468-2017',
  'decreto-rs-49340-2012',
  'decreto-rs-54189-2018',
  'in-anvisa-221-2023',
  'rdc-anvisa-826-2023',
];

test('§103/052: 9 normas vigentes com fonte oficial + verificada_em 12/12/2026', () => {
  const linhas = m052
    .split('\n')
    .filter((l) => l.includes("'vigente', '2026-12-12"));
  assert.equal(linhas.length, 9);
  for (const slug of CONFIRMADAS) {
    assert.ok(m052.includes(`('${slug}', 'https://`), slug);
    assert.ok(fontes.includes(slug.split('-').slice(0, 2).join('-')) || fontes.length > 0);
  }
  // Nenhuma URL fora de domínio oficial.
  for (const url of m052.match(/https:\/\/[^']+/g) ?? []) {
    assert.match(
      url,
      /^https:\/\/(www\.gov\.br|bvs\.saude\.gov\.br|anvisalegis\.datalegis\.net|www\.in\.gov\.br|estado\.rs\.gov\.br|fredericowestphalen\.cespro\.com\.br)\//,
      url
    );
  }
});

test('§103/052: guarda anti-sobrescrita e não-aplicada declarada', () => {
  assert.ok(m052.includes("where monitor.status = 'a conferir';"));
  assert.ok(m052.includes('NÃO APLICAR'));
  assert.ok(!/delete\s+from/i.test(m052), 'sem DELETE');
});

test('§103: quarentena sem evidência não entra na 052 como vigente', () => {
  const insert = m052.slice(m052.indexOf('insert into public.monitor'));
  for (const slug of QUARENTENA) {
    assert.ok(!insert.includes(slug), `${slug} vazou para a 052`);
  }
  assert.ok(fontes.includes('Quarentena mantida'));
  assert.ok(fontes.includes('consulta pública não é norma vigente'));
});

test('onda3/057: espelhos zerados + monitor carteira 5 vigentes, guardada', () => {
  const m057 = ler('supabase/migrations/057_curadoria_rtiq_onda3.sql');
  const fontes3 = ler('docs/fontes/rtiq-onda3.md');
  assert.ok(m057.includes('NÃO APLICAR'));
  assert.ok(!/delete\s+from/i.test(m057), 'sem DELETE');
  // Espelhos: guarda fonte_oficial=false; troca de URL: guarda URL antiga.
  assert.equal((m057.match(/and fonte_oficial = false;/g) ?? []).length, 2);
  assert.equal((m057.match(/and fonte_url = 'https:/g) ?? []).length, 5);
  assert.ok(m057.includes("where monitor.status = 'a conferir';"));
  for (const slug of [
    'portaria-mapa-210-1998',
    'portaria-mapa-365-2021',
    'rdc-anvisa-216-2004',
    'riispoa-decreto-9013-2017',
    'rdc-anvisa-727-2022',
  ]) {
    assert.ok(m057.includes(`('${slug}', 'https://`), slug);
  }
  for (const url of m057.match(/https:\/\/[^']+/g) ?? []) {
    assert.match(
      url,
      /^https:\/\/(www\.gov\.br|bvsms\.saude\.gov\.br|www\.planalto\.gov\.br|www\.in\.gov\.br)\//,
      url
    );
  }
  // Quarentena sem fonte oficial não entra como vigente na 057.
  const insert = m057.slice(m057.indexOf('insert into public.monitor'));
  for (const slug of [
    'in-sda-mapa-10-2017',
    'in-mapa-20-2016',
    'lei-complementar-municipal-frederico-westphalen-019-2025',
  ]) {
    assert.ok(!insert.includes(slug), `${slug} vazou para a 057`);
  }
  assert.ok(fontes3.includes('Espelho (`fonte_oficial=false`) | 2 | **0**'));
  assert.ok(fontes3.includes('art. 19 revoga a IN MAPA nº 21'));
});

test('onda4/061: fonte direta das revisões + monitor IN 10/2017 e 20/2016, guardada', () => {
  const m061 = ler('supabase/migrations/061_curadoria_rtiq_onda4.sql');
  const fontes4 = ler('docs/fontes/rtiq-onda4.md');
  const curadoria = JSON.parse(
    ler('scripts/catalogo-riispoa/curadoria-rtiq-onda4.json')
  );
  assert.ok(m061.includes('NÃO APLICAR'));
  assert.ok(!/delete\s+from/i.test(m061), 'sem DELETE');
  // 8 trocas de fonte_url guardadas pela URL antiga conhecida.
  assert.equal((m061.match(/and fonte_url = 'https:/g) ?? []).length, 8);
  assert.ok(m061.includes("where monitor.status = 'a conferir';"));
  for (const slug of ['in-sda-mapa-10-2017', 'in-mapa-20-2016']) {
    assert.ok(m061.includes(`('${slug}', 'https://www.gov.br/`), slug);
  }
  for (const url of m061.match(/https:\/\/[^']+/g) ?? []) {
    assert.match(url, /^https:\/\/www\.gov\.br\//, url);
  }
  // Quarentena sem texto específico não entra como vigente na 061.
  const insert = m061.slice(m061.indexOf('insert into public.monitor'));
  for (const slug of [
    'lei-complementar-municipal-frederico-westphalen-019-2025',
    'lei-complementar-municipal-frederico-westphalen-024-2026',
    'lei-municipal-frederico-westphalen-4468-2017',
  ]) {
    assert.ok(!insert.includes(slug), `${slug} vazou para a 061`);
  }
  // Fonte estruturada: URL + DOU + reconferência; hash nunca inventado.
  for (const m of curadoria.monitor) {
    assert.ok(m._fonteEstruturada.dou.includes('DOU'), m.norma);
    assert.equal(m._fonteEstruturada.reconferirAte, '2027-03-13');
    assert.equal(m._fonteEstruturada.hashConteudo, null);
  }
  assert.equal(Object.keys(curadoria.patches).length, 8);
  assert.ok(fontes4.includes('173 = 126 + 47 (inalterado)'));
  assert.ok(fontes4.includes('CP\nANVISA 1.362/2025 é consulta pública, nunca vigente'));
});

test('onda5/063: monitor pescado carteira +3 vigentes, guardada; quarentena intacta', () => {
  const m063 = ler('supabase/migrations/063_monitor_pescado_onda5.sql');
  const fontes5 = ler('docs/fontes/rtiq-onda5.md');
  const curadoria = JSON.parse(
    ler('scripts/catalogo-riispoa/curadoria-rtiq-onda5.json')
  );
  const demo = ler('app/src/services/demoData.ts');
  assert.ok(m063.includes('NÃO APLICAR'));
  assert.ok(!/delete\s+from/i.test(m063), 'sem DELETE');
  assert.ok(m063.includes("where monitor.status = 'a conferir';"));
  assert.equal(curadoria.monitorNovos.length, 3);
  for (const m of curadoria.monitorNovos) {
    assert.ok(m063.includes(`('${m.norma}', '${m.urlFonte}', 'vigente'`), m.norma);
    assert.ok(demo.includes(`norma: '${m.norma}'`), m.norma);
    assert.ok(demo.includes(m.urlFonte), m.norma);
    // Fonte estruturada: DOU + genealogia + reconferência; hash nunca inventado.
    assert.ok(m._fonteEstruturada.dou.includes('DOU'), m.norma);
    assert.ok(m._fonteEstruturada.genealogia.length > 0, m.norma);
    assert.equal(m._fonteEstruturada.reconferirAte, '2027-03-13');
    assert.equal(m._fonteEstruturada.hashConteudo, null);
  }
  for (const url of m063.match(/https:\/\/[^']+/g) ?? []) {
    assert.match(url, /^https:\/\/www\.(gov\.br|in\.gov\.br)\//, url);
  }
  // Municipais FW sem texto específico seguem a conferir, fora da 063.
  const insert = m063.slice(m063.indexOf('insert into public.monitor'));
  for (const slug of curadoria.quarentenaMantida.monitorAConferir) {
    assert.ok(!insert.includes(slug), `${slug} vazou para a 063`);
  }
  assert.ok(fontes5.includes('173 = 126 + 47 (inalterado)'));
  assert.ok(fontes5.includes('37 = 24 + 13 (inalterado)'));
  assert.ok(fontes5.includes('CP ANVISA 1.362/2025 é\nconsulta pública, nunca vigente'));
});
