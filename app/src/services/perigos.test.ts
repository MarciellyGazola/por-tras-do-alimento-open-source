import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { DEMO_PERIGOS } from './demoPerigos';
import { DEMO_PRODUTOS_PADRAO } from './demoProdutosPadrao';
import { createDemoSeedData } from './demoData';
import {
  mapPerigoAppToRow,
  mapPerigoRowToApp,
  normalizarPerigo,
} from './mappers';
import { PERIGO_AREAS, PERIGO_CATEGORIAS } from '../types/domain';
import { contarQualidadeFraude, perigoNaVisao } from './perigosLogic';
import type { Perigo, PerigoRow } from '../types/domain';

// Ondas §64/§65 — biblioteca de perigos com evidência (migrações
// 030/031). Fonte única: scripts/perigos/perigos-v1.json, do qual
// scripts/perigos/gerar-031.py gera a migração 031 e este seed. Estes
// testes travam seed≡JSON, a proveniência de cada limite (norma +
// artigo + URL oficial), a ausência da IN MAPA 21/2017 revogada e os
// vínculos com o catálogo §60.

interface PerigoJson {
  id: string;
  nome: string;
  categoria: string;
  areas: string[];
  onde_aparece: string | null;
  setores: string[];
  limites_legais: Array<Record<string, string | null>>;
  parametros_laudo: Array<Record<string, string | null>>;
  controles: string;
  referencias_cientificas: Array<{
    autores: string;
    ano: number | null;
    titulo: string;
    fonte: string;
    url: string;
    achado_resumo: string | null;
  }>;
  fontes_oficiais: Array<{
    titulo: string;
    orgao: string | null;
    ano: number | null;
    url: string | null;
    uso: string | null;
  }>;
  produtos_padrao_ids: string[];
  pac_temas: string[];
  observacao: string | null;
  verificado_em: string;
  qualidade_fraude: boolean;
}

const jsonPath = fileURLToPath(
  new URL('../../../scripts/perigos/perigos-v1.json', import.meta.url)
);
const PERIGOS_JSON = JSON.parse(
  readFileSync(jsonPath, 'utf-8')
) as PerigoJson[];

test('biblioteca §90: 95 fichas, contagens por categoria e área', () => {
  assert.equal(DEMO_PERIGOS.length, 95);
  const porCategoria = new Map<string, number>();
  const porArea = new Map<string, number>();
  for (const p of DEMO_PERIGOS) {
    porCategoria.set(p.categoria, (porCategoria.get(p.categoria) ?? 0) + 1);
    for (const a of p.areas ?? []) {
      porArea.set(a, (porArea.get(a) ?? 0) + 1);
    }
  }
  assert.equal(porCategoria.get('biologico'), 46);
  assert.equal(porCategoria.get('quimico'), 37);
  assert.equal(porCategoria.get('fisico'), 4);
  assert.equal(porCategoria.get('alergenico'), 8);
  // Clientes reais primeiro: pescado (Balbinotti) e mercado (Razia).
  assert.equal(porArea.get('pescado'), 26);
  assert.equal(porArea.get('mercado'), 43);
  assert.equal(porArea.get('carnes'), 26);
  assert.equal(porArea.get('leite'), 19);
  assert.equal(porArea.get('ovos'), 10);
  assert.equal(porArea.get('mel_apicolas'), 10);
  assert.equal(porArea.get('hortifruti'), 11);
  assert.equal(porArea.get('refeicoes_prontas'), 19);
  assert.equal(porArea.get('panificacao'), 6);
  assert.equal(porArea.get('graos_cereais'), 9);
  assert.equal(porArea.get('agua'), 2);
  assert.equal(porArea.get('transversal'), 18);
  assert.equal(
    DEMO_PERIGOS.filter((p) => p.limitesLegais.length > 0).length,
    49,
    '49 fichas com limite legal verificado em fonte oficial (§93: Listeria ambiente sem limite)'
  );
});

test('biblioteca §90: seed demo ≡ JSON curado', () => {
  assert.equal(PERIGOS_JSON.length, DEMO_PERIGOS.length);
  const porId = new Map(DEMO_PERIGOS.map((p) => [p.id, p]));
  for (const j of PERIGOS_JSON) {
    const p = porId.get(j.id);
    assert.ok(p, `${j.id} ausente no seed`);
    assert.equal(p.nome, j.nome);
    assert.equal(p.categoria, j.categoria);
    assert.deepEqual(p.areas, j.areas);
    assert.equal(p.ondeAparece, j.onde_aparece);
    assert.deepEqual(p.setores, j.setores);
    assert.equal(p.controles, j.controles);
    assert.deepEqual(p.produtosPadraoIds, j.produtos_padrao_ids);
    assert.deepEqual(p.pacTemas, j.pac_temas);
    assert.equal(p.observacao, j.observacao);
    assert.equal(p.qualidadeFraude, j.qualidade_fraude);
    assert.equal(p.limitesLegais.length, j.limites_legais.length);
    assert.equal(p.parametrosLaudo.length, j.parametros_laudo.length);
    assert.equal(
      p.referenciasCientificas.length,
      j.referencias_cientificas.length
    );
    assert.equal(p.fontesOficiais.length, j.fontes_oficiais.length);
    for (let i = 0; i < j.limites_legais.length; i++) {
      assert.equal(p.limitesLegais[i].parametro, j.limites_legais[i].parametro);
      assert.equal(p.limitesLegais[i].limite, j.limites_legais[i].limite);
      assert.equal(p.limitesLegais[i].norma, j.limites_legais[i].norma);
      assert.equal(p.limitesLegais[i].fonteUrl, j.limites_legais[i].fonte_url);
    }
    for (let i = 0; i < j.referencias_cientificas.length; i++) {
      assert.equal(
        p.referenciasCientificas[i].titulo,
        j.referencias_cientificas[i].titulo
      );
      assert.equal(p.referenciasCientificas[i].url, j.referencias_cientificas[i].url);
    }
  }
});

test('biblioteca §90: toda ficha tem evidência clicável e enums válidos', () => {
  const ids = DEMO_PERIGOS.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length, 'ids duplicados');
  const categorias = new Set<string>(PERIGO_CATEGORIAS);
  const areas = new Set<string>(PERIGO_AREAS);
  for (const p of DEMO_PERIGOS) {
    assert.ok(categorias.has(p.categoria), `${p.id} categoria inválida`);
    assert.ok((p.areas ?? []).length > 0, `${p.id} sem área`);
    for (const a of p.areas ?? []) {
      assert.ok(areas.has(a), `${p.id} área inválida: ${a}`);
    }
    assert.ok(p.controles?.trim(), `${p.id} sem controles/ideias de ação`);
    const urls = [
      ...p.referenciasCientificas.map((r) => r.url),
      ...p.fontesOficiais.map((f) => f.url ?? ''),
    ].filter((u) => /^https?:\/\/\S+$/.test(u));
    assert.ok(urls.length > 0, `${p.id} sem fonte clicável`);
    for (const r of p.referenciasCientificas) {
      assert.match(r.url, /^https?:\/\/\S+$/, `${p.id} referência sem URL`);
      assert.ok(
        r.autores.trim() || r.fonte.trim(),
        `${p.id} referência sem autor/fonte`
      );
    }
  }
});

test('biblioteca §90: limite só com norma, artigo e URL oficial; nunca IN MAPA 21/2017', () => {
  for (const p of DEMO_PERIGOS) {
    for (const l of [...p.limitesLegais, ...p.parametrosLaudo]) {
      assert.ok(l.norma?.trim(), `${p.id} limite sem norma`);
      assert.ok(l.artigo?.trim(), `${p.id} limite sem artigo`);
      assert.match(
        l.fonteUrl ?? '',
        /^https?:\/\/\S+$/,
        `${p.id} limite sem URL oficial`
      );
      assert.ok(
        !/21\/2017/.test(l.norma ?? ''),
        `${p.id} cita a IN MAPA 21/2017 revogada como norma de limite`
      );
    }
  }
});

test('biblioteca §90: vínculos com produtos existem no catálogo §60', () => {
  const catalogo = new Set(DEMO_PRODUTOS_PADRAO.map((p) => p.id));
  let vinculos = 0;
  for (const p of DEMO_PERIGOS) {
    for (const id of p.produtosPadraoIds ?? []) {
      vinculos++;
      assert.ok(catalogo.has(id), `${p.id} liga produto inexistente: ${id}`);
    }
    assert.ok((p.pacTemas ?? []).length > 0, `${p.id} sem tema de PAC`);
  }
  assert.equal(vinculos, 166);
  assert.equal(
    DEMO_PERIGOS.filter((p) => (p.produtosPadraoIds ?? []).length > 0).length,
    62
  );
});

test('seed demo: createDemoSeedData inclui a biblioteca de perigos', () => {
  const seed = createDemoSeedData();
  assert.deepEqual(seed.perigos, DEMO_PERIGOS);
});

test('mapper §64: round-trip preserva referências, fontes e vínculos', () => {
  const original = DEMO_PERIGOS.find((p) => p.id === 'histamina-pescado');
  assert.ok(original);
  const row = mapPerigoAppToRow(original);
  assert.deepEqual(row.areas, original.areas);
  assert.deepEqual(row.produtos_padrao_ids, original.produtosPadraoIds);
  assert.deepEqual(row.pac_temas, original.pacTemas);
  const volta = mapPerigoRowToApp(row);
  assert.deepEqual(volta.referenciasCientificas, original.referenciasCientificas);
  assert.deepEqual(volta.fontesOficiais, original.fontesOficiais);
  assert.deepEqual(volta.limitesLegais, original.limitesLegais);
  assert.deepEqual(volta.areas, original.areas);
  assert.equal(volta.observacao, original.observacao);
  const marcada = DEMO_PERIGOS.find((p) => p.id === 'hmf-mel-qualidade');
  assert.ok(marcada);
  const rowMarcada = mapPerigoAppToRow(marcada);
  assert.equal(rowMarcada.qualidade_fraude, true);
  assert.equal(mapPerigoRowToApp(rowMarcada).qualidadeFraude, true);
});

test('mapper §64: registro antigo (strings, sem colunas 030) normaliza sem quebrar', () => {
  const rowAntiga: PerigoRow = {
    id: 'antigo',
    nome: 'Perigo antigo',
    categoria: 'quimico',
    onde_aparece: null,
    setores: null,
    limites_legais: null,
    parametros_laudo: null,
    controles: null,
    referencias_cientificas: ['Referência solta em texto'],
    fontes_oficiais: ['Fonte solta em texto'],
    criado_em: '2026-12-10T00:00:00.000Z',
    atualizado_em: '2026-12-10T00:00:00.000Z',
  };
  const app = mapPerigoRowToApp(rowAntiga);
  assert.equal(app.referenciasCientificas[0].titulo, 'Referência solta em texto');
  assert.equal(app.fontesOficiais[0].titulo, 'Fonte solta em texto');
  assert.deepEqual(app.areas, []);
  assert.deepEqual(app.produtosPadraoIds, []);
  assert.deepEqual(app.pacTemas, []);
  assert.equal(app.observacao, null);
  assert.equal(app.qualidadeFraude, false);

  const demoAntigo = {
    id: 'demo-antigo',
    nome: 'Demo antigo',
    categoria: 'biologico',
    ondeAparece: null,
    setores: [],
    limitesLegais: [],
    parametrosLaudo: [],
    controles: null,
    referenciasCientificas: [],
    fontesOficiais: [],
    criadoEm: '2026-12-10T00:00:00.000Z',
    atualizadoEm: '2026-12-10T00:00:00.000Z',
  } as Perigo;
  const normalizado = normalizarPerigo(demoAntigo);
  assert.deepEqual(normalizado.areas, []);
  assert.deepEqual(normalizado.produtosPadraoIds, []);
  assert.deepEqual(normalizado.pacTemas, []);
  assert.equal(normalizado.qualidadeFraude, false);
});

test('visão §90: qualidade/fraude é filtro da mesma biblioteca (9 marcadores)', () => {
  const marcadas = DEMO_PERIGOS.filter((p) => perigoNaVisao(p, 'qualidade_fraude'))
    .map((p) => p.id)
    .sort();
  assert.deepEqual(marcadas, [
    'adulteracao-mel-xaropes',
    'adulteracao-quimica-leite',
    'agua-adicionada-aves-rup',
    'amido-nao-declarado-requeijao',
    'glaciamento-peso-liquido-pescado',
    'hmf-mel-qualidade',
    'mel-abelhas-sem-ferrao-identidade',
    'substituicao-especie-carne',
    'substituicao-especie-pescado',
  ]);
  assert.equal(contarQualidadeFraude(DEMO_PERIGOS), 9);
  assert.equal(
    DEMO_PERIGOS.filter((p) => perigoNaVisao(p, 'todas')).length,
    DEMO_PERIGOS.length
  );
  const histamina = DEMO_PERIGOS.find((p) => p.id === 'histamina-pescado');
  assert.ok(histamina);
  assert.equal(perigoNaVisao(histamina, 'qualidade_fraude'), false);
  // Ficha nova da RT marcada entra; legada sem o campo fica fora.
  assert.equal(
    perigoNaVisao({ ...histamina, qualidadeFraude: true }, 'qualidade_fraude'),
    true
  );
  assert.equal(
    perigoNaVisao({ ...histamina, qualidadeFraude: undefined }, 'qualidade_fraude'),
    false
  );
});

test('§90: 6 fichas novas em quarentena declarada, sem limite inventado', () => {
  const novas = [
    'shigella-manipulador-alimentos',
    'hepatite-a-manipulador-alimentos',
    'giardia-cryptosporidium-agua-hortifruti',
    'leptospirose-ambiente-alimentos',
    'resistencia-antimicrobianos-alimentos',
    'listeria-ambiente-monitoramento',
  ];
  for (const id of novas) {
    const p = DEMO_PERIGOS.find((x) => x.id === id);
    assert.ok(p, `${id} ausente`);
    assert.equal(p.categoria, 'biologico');
    assert.match(p.observacao ?? '', /QUARENTENA \(§90, verificado 2026-12-11\)/);
    assert.ok(p.fontesOficiais.length > 0, `${id} sem fonte oficial`);
    assert.equal(p.limitesLegais.length, 0, `${id} com limite sem fonte`);
    assert.equal(p.parametrosLaudo.length, 0, `${id} com parâmetro sem fonte`);
  }
  // Listeria ambiente (§93, relay Claude): limites_legais vazio —
  // o máx. 100 UFC/g da IN 161/2022 é limite de PRODUTO, citado só
  // na observação, nunca critério de swab/ambiente.
  const amb = DEMO_PERIGOS.find(
    (x) => x.id === 'listeria-ambiente-monitoramento'
  );
  assert.ok(amb);
  assert.equal(amb.limitesLegais.length, 0);
  assert.match(amb.observacao ?? '', /100 UFC\/g/);
  assert.match(amb.observacao ?? '', /IN ANVISA nº 161\/2022/);
  assert.match(amb.observacao ?? '', /limite de PRODUTO, não de ambiente/);
  // AMR não se confunde com LMR de resíduo.
  const amr = DEMO_PERIGOS.find(
    (x) => x.id === 'resistencia-antimicrobianos-alimentos'
  );
  assert.match(amr?.observacao ?? '', /não mede resistência/);
});
