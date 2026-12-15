import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DEMO_PRODUTOS_PADRAO } from './demoProdutosPadrao';
import {
  CATALOGO_NIVEL3_FONTES,
  PAC_TEMAS_POR_CATEGORIA,
  enriquecerProdutoPadraoNivel3,
  resumoCatalogoNivel3,
  rotuloJurisdicaoEsfera,
} from './catalogoNivel3Logic';
import { filtrarProdutosPadrao } from './produtosPadraoLogic';

test('§91+onda4 resumo nível 3: 173 = 126 RTIQ confirmado + 47 quarentena (28 sem RTIQ de parâmetros, 0 espelho)', () => {
  const r = resumoCatalogoNivel3(DEMO_PRODUTOS_PADRAO);
  assert.equal(r.total, 173);
  assert.equal(r.rtiqConfirmado, 126);
  assert.equal(r.quarentena, 47);
  assert.equal(r.semRtiqParametros, 28);
  assert.equal(r.porCategoria.carnes.total, 50);
  assert.equal(r.porCategoria.leite.confirmado, 54);
  assert.equal(r.porCategoria.pescado.quarentena, 13);
  assert.equal(r.porCategoria.pescado.confirmado, 24);
  assert.equal(r.porCategoria.ovos.confirmado, 2);
});

test('§91 quarentena: nível 2, espelho e definição em portaria nunca viram confirmado', () => {
  for (const p of DEMO_PRODUTOS_PADRAO) {
    const n3 = enriquecerProdutoPadraoNivel3(p);
    if (p.nivel === 2) {
      assert.equal(n3.rtiq.status, 'sem-rtiq-parametros', p.id);
      assert.equal(n3.emQuarentena, true, p.id);
    }
    if (!p.fonteOficial || p.fonteTipo !== 'rtiq') {
      assert.notEqual(n3.rtiq.status, 'confirmado', p.id);
    }
    // RTIQ declarado é sempre a norma já curada no §60.
    assert.equal(n3.rtiq.normaRef, p.normaRef, p.id);
    assert.ok(n3.rtiq.motivo.length > 20, p.id);
  }
});

test('§91 jurisdição e PACs: toda linha declara SIF/SIE/SIM e temas do vocabulário dos perigos', () => {
  const temasPerigos = new Set(
    Object.values(PAC_TEMAS_POR_CATEGORIA).flat()
  );
  for (const p of DEMO_PRODUTOS_PADRAO) {
    const n3 = enriquecerProdutoPadraoNivel3(p);
    assert.match(n3.jurisdicao.regra, /SIF/);
    assert.match(n3.jurisdicao.observacao, /Não impor regra SIF\/DIPOA/);
    assert.equal(n3.jurisdicao.conferirNormaLocal, true);
    assert.ok(n3.pacTemas.length >= 8, p.id);
    for (const tema of n3.pacTemas) assert.ok(temasPerigos.has(tema));
  }
  assert.ok(
    PAC_TEMAS_POR_CATEGORIA.mel_apicolas.includes(
      'Boas práticas agropecuárias/apícolas'
    )
  );
  assert.match(CATALOGO_NIVEL3_FONTES.riispoa273, /art\. 273/);
  assert.match(CATALOGO_NIVEL3_FONTES.lei7889, /7\.889\/1989/);
});

test('§91 filtro quarentena e busca por tema de PAC', () => {
  const base = {
    busca: '',
    categoria: 'todas' as const,
    nivel: 'todos' as const,
    status: 'todos' as const,
  };
  assert.equal(
    filtrarProdutosPadrao(DEMO_PRODUTOS_PADRAO, {
      ...base,
      quarentena: 'confirmado',
    }).length,
    126
  );
  assert.equal(
    filtrarProdutosPadrao(DEMO_PRODUTOS_PADRAO, {
      ...base,
      quarentena: 'quarentena',
    }).length,
    47
  );
  const porPac = filtrarProdutosPadrao(DEMO_PRODUTOS_PADRAO, {
    ...base,
    busca: 'apícolas',
  });
  assert.ok(porPac.length >= 14);
  assert.ok(porPac.every((p) => p.categoria === 'mel_apicolas'));
});

test('§91 migração 050 gerada, idempotente e sem backfill inventado', () => {
  const sql = readFileSync(
    new URL(
      '../../../supabase/migrations/050_catalogo_nivel3_rtiq.sql',
      import.meta.url
    ),
    'utf-8'
  );
  assert.match(sql, /add column if not exists rtiq_status/);
  assert.match(sql, /'confirmado', 'quarentena', 'sem-rtiq-parametros'/);
  assert.doesNotMatch(sql, /update public\.produtos_padrao/i);
  assert.doesNotMatch(sql, /delete\s+from/i);
});

test('§93 jurisdição: esfera null = "A conferir", nunca conforme/não se aplica', () => {
  assert.equal(rotuloJurisdicaoEsfera(null), 'A conferir');
  assert.equal(rotuloJurisdicaoEsfera(undefined), 'A conferir');
  assert.match(rotuloJurisdicaoEsfera('federal-mapa'), /Federal/);
  assert.match(rotuloJurisdicaoEsfera('multipla'), /Múltiplas/);
  for (const p of DEMO_PRODUTOS_PADRAO) {
    const n3 = enriquecerProdutoPadraoNivel3(p);
    assert.equal(n3.jurisdicao.esfera, null, p.id);
    assert.equal(rotuloJurisdicaoEsfera(n3.jurisdicao.esfera), 'A conferir');
  }
  // 050: domínio fechado da esfera + PAC é termo MAPA, não Anvisa.
  const sql = readFileSync(
    new URL('../../../supabase/migrations/050_catalogo_nivel3_rtiq.sql', import.meta.url),
    'utf8'
  );
  assert.match(sql, /jurisdicao_esfera/);
  assert.match(sql, /'federal-mapa', 'estadual', 'municipal'/);
  assert.match(sql, /PAC é termo do MAPA\/RIISPOA \(art\. 74\), não da Anvisa/);
});

test('onda1 pescado: 19 das 31 confirmadas, 12 quarentena, sardinhas revisão', () => {
  const pesc = DEMO_PRODUTOS_PADRAO.filter((p) => p.categoria === 'pescado');
  const conf = pesc.filter(
    (p) => enriquecerProdutoPadraoNivel3(p).rtiq.status === 'confirmado'
  );
  assert.equal(conf.length, 24);
  for (const id of ['camarao-fresco', 'lagosta-cozida',
    'molusco-cefalopode-pre-cozido', 'conserva-de-peixes',
    'peixe-salgado-seco']) {
    const p = pesc.find((x) => x.id === id)!;
    assert.equal(p.fonteOficial, true, id);
    assert.equal(p.verificadoEm, '2026-12-12', id);
    assert.equal(enriquecerProdutoPadraoNivel3(p).emQuarentena, false, id);
  }
  // Fonte oficial confirmada mas revisão em tramitação = quarentena.
  for (const id of ['conserva-de-atuns', 'conserva-de-bonitos',
    'conserva-de-sardinhas', 'peixe-fresco']) {
    const p = pesc.find((x) => x.id === id)!;
    assert.equal(p.fonteOficial, true, id);
    assert.equal(p.revisaoEmTramitacao, true, id);
    assert.equal(enriquecerProdutoPadraoNivel3(p).emQuarentena, true, id);
  }
  // Nível 2 segue sem RTIQ de parâmetros (9 de pescado).
  assert.equal(pesc.filter((p) => p.nivel === 2).length, 9);
  assert.ok(pesc.filter((p) => p.nivel === 2).every(
    (p) => enriquecerProdutoPadraoNivel3(p).rtiq.status
      === 'sem-rtiq-parametros'));
  // Correção de artigo: formas do camarão são o art. 3º, não o 4º.
  assert.match(pesc.find((p) => p.id === 'camarao-fresco')!.artigoRef,
    /formas art\. 3º/);
  // Migração 053 preparada: só UPDATE, sem DELETE/INSERT.
  const sql = readFileSync(new URL(
    '../../../supabase/migrations/053_curadoria_rtiq_pescado_onda1.sql',
    import.meta.url), 'utf-8');
  assert.match(sql, /PREPARADA, NÃO APLICAR/);
  assert.equal((sql.match(/^update public\.produtos_padrao/gm) ?? []).length, 32);
  assert.doesNotMatch(sql, /delete\s+from|insert\s+into/i);
});

test('onda4: 11 revisões com PDF oficial direto, seguem quarentena (126+47=173)', () => {
  const revisao = DEMO_PRODUTOS_PADRAO.filter((p) => p.revisaoEmTramitacao);
  assert.equal(revisao.length, 11);
  for (const p of revisao) {
    assert.ok(p.fonteUrl.endsWith('.pdf'), `${p.id}: ${p.fonteUrl}`);
    assert.ok(p.fonteUrl.startsWith('https://www.gov.br/'), p.id);
    assert.equal(enriquecerProdutoPadraoNivel3(p).emQuarentena, true, p.id);
  }
  const r = resumoCatalogoNivel3(DEMO_PRODUTOS_PADRAO);
  assert.equal(r.rtiqConfirmado + r.quarentena, 173);
});
