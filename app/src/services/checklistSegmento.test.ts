import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEGMENTOS_VISITA,
  SETORES_VISITA_EXTENDIDOS,
  inferirSegmentoVisita,
  itensTemplateSegmento,
  montarItensVisita,
  resumoAvaliacaoChecklist,
  setoresDoTemplate,
  type SegmentoVisitaId,
} from './checklistSegmento';
import { VISITA_ITENS_TEMPLATE, VISITA_SETORES_PADRAO } from '../utils/visitaRules';
import type { VisitaItem } from '../types/domain';

// Onda §75 (frente A) — checklist de visita por segmento.

const IDS: SegmentoVisitaId[] = SEGMENTOS_VISITA.map((s) => s.id);
const ESPECIFICOS = IDS.filter((id) => id !== 'geral');

test('SEGMENTOS_VISITA tem os 11 segmentos (§75 + granja/leiteira §77), sem id repetido', () => {
  assert.deepEqual(IDS, [
    'geral',
    'pescado-reembalagem',
    'mercado-varejo',
    'carnes-embutidos',
    'leite',
    'ovos',
    'mel',
    'refeicoes-prontas',
    'granja-aves',
    'granja-suinos',
    'propriedade-leiteira',
  ]);
  for (const segmento of SEGMENTOS_VISITA) assert.ok(segmento.rotulo.trim());
});

test("'geral' reexporta os 8 itens atuais sem duplicar texto", () => {
  const itens = itensTemplateSegmento('geral');
  assert.equal(itens.length, 8);
  assert.deepEqual(
    itens.map((i) => [i.setor, i.descricao]),
    VISITA_ITENS_TEMPLATE.map((i) => [i.setor, i.descricao])
  );
});

test('cada segmento específico tem itens próprios, distintos do geral e dos demais', () => {
  const descricoesGeral = new Set(itensTemplateSegmento('geral').map((i) => i.descricao));
  const vistos = new Map<string, SegmentoVisitaId>();
  for (const id of ESPECIFICOS) {
    const itens = itensTemplateSegmento(id);
    const proprios = itens.filter((i) => !descricoesGeral.has(i.descricao));
    // Base comum (9) + específicos: nenhum item é cópia do template geral
    // e pelo menos 7 itens são exclusivos do segmento (não da base comum).
    assert.equal(proprios.length, itens.length, `${id} repete item do geral`);
    const exclusivos = itens.filter((i) => !vistos.has(i.descricao));
    assert.ok(exclusivos.length >= 7, `${id} tem só ${exclusivos.length} itens exclusivos`);
    for (const item of itens) {
      if (!vistos.has(item.descricao)) vistos.set(item.descricao, id);
    }
  }
});

test('tamanhos: pescado 18-24 itens, demais específicos 14-22', () => {
  const pescado = itensTemplateSegmento('pescado-reembalagem').length;
  assert.ok(pescado >= 18 && pescado <= 24, `pescado com ${pescado} itens`);
  for (const id of ESPECIFICOS.filter((i) => i !== 'pescado-reembalagem')) {
    const n = itensTemplateSegmento(id).length;
    assert.ok(n >= 14 && n <= 22, `${id} com ${n} itens`);
  }
});

test('ids de template (setor+descricao) únicos dentro de cada segmento', () => {
  for (const id of IDS) {
    const chaves = itensTemplateSegmento(id).map((i) => `${i.setor}::${i.descricao}`);
    assert.equal(new Set(chaves).size, chaves.length, `${id} tem item duplicado`);
  }
});

test('setores dos templates são padrão ou estendidos declarados', () => {
  const permitidos = new Set<string>([...VISITA_SETORES_PADRAO, ...SETORES_VISITA_EXTENDIDOS]);
  for (const id of IDS) {
    for (const item of itensTemplateSegmento(id)) {
      assert.ok(permitidos.has(item.setor), `${id}: setor não declarado "${item.setor}"`);
    }
    assert.deepEqual(
      setoresDoTemplate(id),
      [...VISITA_SETORES_PADRAO, ...SETORES_VISITA_EXTENDIDOS].filter((setor) =>
        itensTemplateSegmento(id).some((i) => i.setor === setor)
      )
    );
  }
});

test('nenhuma descrição traz limite numérico legal sem fonte no mesmo item', () => {
  // Regressão: número com unidade de limite (temperatura, tempo, %,
  // concentração) exige `fonte` — limite sem norma não entra.
  const limiteNumerico = /°C|\bmg\/kg\b|\b\d+(?:[.,]\d+)?\s*(?:h\b|horas?\b|%)/;
  for (const id of IDS) {
    for (const item of itensTemplateSegmento(id)) {
      if (limiteNumerico.test(item.descricao)) {
        assert.ok(item.fonte, `${id}: "${item.descricao}" tem limite sem fonte`);
      }
    }
  }
});

test('inferirSegmentoVisita mapeia texto livre do cadastro', () => {
  assert.equal(inferirSegmentoVisita('Pescados'), 'pescado-reembalagem');
  assert.equal(inferirSegmentoVisita('Reembalagem de pescado'), 'pescado-reembalagem');
  assert.equal(inferirSegmentoVisita('Mercado'), 'mercado-varejo');
  assert.equal(inferirSegmentoVisita('Supermercado'), 'mercado-varejo');
  assert.equal(inferirSegmentoVisita('Açougue'), 'carnes-embutidos');
  assert.equal(inferirSegmentoVisita('Fábrica de embutidos'), 'carnes-embutidos');
  assert.equal(inferirSegmentoVisita('Laticínio'), 'leite');
  assert.equal(inferirSegmentoVisita('Queijaria artesanal'), 'leite');
  assert.equal(inferirSegmentoVisita('Granja de ovos'), 'ovos');
  assert.equal(inferirSegmentoVisita('Granja de aves'), 'granja-aves');
  assert.equal(inferirSegmentoVisita('Suinocultura'), 'granja-suinos');
  assert.equal(inferirSegmentoVisita('Propriedade leiteira'), 'propriedade-leiteira');
  assert.equal(inferirSegmentoVisita('Apicultura'), 'mel');
  assert.equal(inferirSegmentoVisita('Restaurante'), 'refeicoes-prontas');
  assert.equal(inferirSegmentoVisita('Refeições prontas / marmitas'), 'refeicoes-prontas');
  assert.equal(inferirSegmentoVisita('Padaria e confeitaria'), 'refeicoes-prontas');
});

test('inferirSegmentoVisita: segmento manda, nome é reserva, default geral', () => {
  assert.equal(inferirSegmentoVisita('Mercado', 'Pescados do Vale'), 'mercado-varejo');
  assert.equal(inferirSegmentoVisita(null, 'Pescados do Vale'), 'pescado-reembalagem');
  assert.equal(inferirSegmentoVisita('', 'Açougue Central'), 'carnes-embutidos');
  assert.equal(inferirSegmentoVisita(undefined, undefined), 'geral');
  assert.equal(inferirSegmentoVisita(null, null), 'geral');
  assert.equal(inferirSegmentoVisita('Outro'), 'geral');
  // Fronteira de palavra: "melhor"/"novo" não são mel/ovos.
  assert.equal(inferirSegmentoVisita('Comércio novo e melhor'), 'geral');
});

test('montarItensVisita: NE, obs null, ids do gerador e fonte como sufixo', () => {
  let n = 0;
  const itens = montarItensVisita('refeicoes-prontas', () => `id-${++n}`);
  assert.equal(itens.length, itensTemplateSegmento('refeicoes-prontas').length);
  assert.equal(new Set(itens.map((i) => i.id)).size, itens.length);
  for (const item of itens) {
    assert.equal(item.situacao, 'NE');
    assert.equal(item.obs, null);
  }
  const coccao = itens.find((i) => i.descricao.includes('70 °C'));
  assert.ok(coccao?.descricao.endsWith('[RDC ANVISA 216/2004]'));
  const semFonte = itens.find((i) => i.descricao.startsWith('Higienização de hortifrúti'));
  assert.ok(semFonte && !semFonte.descricao.includes('['));
});

test('montarItensVisita: geral mantém as 8 descrições originais; id desconhecido cai p/ geral', () => {
  const geral = montarItensVisita('geral', () => 'x');
  assert.deepEqual(
    geral.map((i) => i.descricao),
    VISITA_ITENS_TEMPLATE.map((i) => i.descricao)
  );
  const desconhecido = montarItensVisita('segmento-que-nao-existe' as SegmentoVisitaId, () => 'x');
  assert.equal(desconhecido.length, 8);
});

function itensCom(situacoes: VisitaItem['situacao'][]): VisitaItem[] {
  return situacoes.map((situacao, i) => ({
    id: `i${i}`,
    setor: 'Recebimento',
    descricao: `item ${i}`,
    situacao,
    obs: null,
  }));
}

test('resumoAvaliacaoChecklist: zero itens não inventa %', () => {
  assert.deepEqual(resumoAvaliacaoChecklist([]), {
    total: 0,
    avaliados: 0,
    conformes: 0,
    naoConformes: 0,
    naoSeAplica: 0,
    naoAvaliados: 0,
    julgados: 0,
    pctConformidade: null,
    rotulo: '0 de 0 avaliados',
  });
});

test('resumoAvaliacaoChecklist: % sobre C+NC, rótulo expõe o denominador (A29)', () => {
  // 2 conformes de 22 itens: 100% sozinho inflaria; o rótulo corrige.
  const poucos = resumoAvaliacaoChecklist(
    itensCom(['C', 'C', ...Array<VisitaItem['situacao']>(20).fill('NE')])
  );
  assert.equal(poucos.pctConformidade, 100);
  assert.equal(poucos.rotulo, '2 de 22 avaliados');
  assert.equal(poucos.naoAvaliados, 20);

  const misto = resumoAvaliacaoChecklist(itensCom(['C', 'C', 'C', 'NC', 'NA', 'NE']));
  assert.deepEqual(misto, {
    total: 6,
    avaliados: 5,
    conformes: 3,
    naoConformes: 1,
    naoSeAplica: 1,
    naoAvaliados: 1,
    julgados: 4,
    pctConformidade: 75,
    rotulo: '5 de 6 avaliados',
  });

  // Só NA/NE: nada julgado como C/NC, % é null (não 0 nem 100).
  const semJulgados = resumoAvaliacaoChecklist(itensCom(['NA', 'NA', 'NE']));
  assert.equal(semJulgados.pctConformidade, null);
  assert.equal(semJulgados.avaliados, 2);
  assert.equal(semJulgados.rotulo, '2 de 3 avaliados');
});
