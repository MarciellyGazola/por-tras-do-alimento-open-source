import assert from 'node:assert/strict';
import test from 'node:test';
import type { Visita, VisitaItem, VisitaItemSituacao } from '../types/domain';
import {
  formatarConformidadeChecklist,
  resumoAvaliacaoChecklist,
} from './checklistSegmento';
import {
  compararComVisitaAnterior,
  encontrarVisitaAnterior,
} from './comparativoVisitaLogic';

function item(
  descricao: string,
  situacao: VisitaItemSituacao,
  setor = 'Recebimento'
): VisitaItem {
  return { id: `${setor}-${descricao}-${situacao}`, setor, descricao, situacao, obs: null };
}

function visita(parcial: Partial<Visita>): Visita {
  return {
    id: 'v-atual',
    estabId: 'estab-1',
    data: '2026-12-10',
    tipo: 'Rotina',
    status: 'Concluída',
    itens: [],
    nc: 0,
    ncs: [],
    temps: [],
    setores: [],
    obs: null,
    pct: 0,
    criadoEm: '2026-12-10T10:00:00.000Z',
    atualizadoEm: '2026-12-10T10:00:00.000Z',
    ...parcial,
  };
}

test('N/A fora do denominador: resumo expõe julgados/naoSeAplica e o texto declara', () => {
  // 3C + 1NC + 2NA + 1NE: denominador é 4 (75%), nunca 6 nem 7.
  const resumo = resumoAvaliacaoChecklist([
    item('a', 'C'), item('b', 'C'), item('c', 'C'),
    item('d', 'NC'), item('e', 'NA'), item('f', 'NA'), item('g', 'NE'),
  ]);
  assert.equal(resumo.julgados, 4);
  assert.equal(resumo.naoSeAplica, 2);
  assert.equal(resumo.pctConformidade, 75);
  assert.equal(
    formatarConformidadeChecklist(resumo),
    '75,0% (3 de 4 julgados C/NC; N/A fora do denominador: 2 · 6 de 7 avaliados)'
  );

  const semJulgados = resumoAvaliacaoChecklist([item('a', 'NA'), item('b', 'NE')]);
  assert.equal(semJulgados.pctConformidade, null);
  assert.match(formatarConformidadeChecklist(semJulgados), /sem % de conformidade/);
  assert.match(formatarConformidadeChecklist(semJulgados), /N\/A fora do denominador: 1/);
});

test('encontrarVisitaAnterior: só concluída anterior do mesmo cliente', () => {
  const atual = visita({ id: 'v3', data: '2026-12-10' });
  const anterior = visita({ id: 'v1', data: '2026-11-10', criadoEm: '2026-11-10T10:00:00.000Z' });
  const rascunhoMaisRecente = visita({
    id: 'v2', data: '2026-12-01', status: 'Rascunho',
    criadoEm: '2026-12-01T10:00:00.000Z',
  });
  const futura = visita({ id: 'v4', data: '2026-12-20', criadoEm: '2026-12-20T10:00:00.000Z' });
  const outroCliente = visita({
    id: 'v5', estabId: 'estab-2', data: '2026-12-05',
    criadoEm: '2026-12-05T10:00:00.000Z',
  });
  assert.equal(
    encontrarVisitaAnterior(atual, [rascunhoMaisRecente, futura, outroCliente, anterior, atual])?.id,
    'v1'
  );
  assert.equal(encontrarVisitaAnterior(atual, [rascunhoMaisRecente, outroCliente]), null);

  // Mesmo dia: desempata por criadoEm (a criada depois não é anterior).
  const mesmoDiaAntes = visita({
    id: 'v-manha', data: '2026-12-10', criadoEm: '2026-12-10T08:00:00.000Z',
  });
  const mesmoDiaDepois = visita({
    id: 'v-noite', data: '2026-12-10', criadoEm: '2026-12-10T20:00:00.000Z',
  });
  assert.equal(encontrarVisitaAnterior(atual, [mesmoDiaDepois, mesmoDiaAntes])?.id, 'v-manha');
});

test('comparativo: delta em p.p. com N/A fora dos dois denominadores + transições', () => {
  const anterior = visita({
    id: 'v-ant',
    data: '2026-11-10',
    criadoEm: '2026-11-10T10:00:00.000Z',
    // pct gravado errado de propósito: o comparativo recalcula dos itens.
    pct: 10,
    itens: [
      item('Piso íntegro', 'NC'),          // -> C: melhorou
      item('Ralo com tela', 'C'),          // -> NC: piorou
      item('Parede lavável', 'NC'),        // -> NC: reincidente
      item('Teto sem infiltração', 'C'),   // -> C: mantido
      item('Câmara de pescado', 'NA'),     // -> C: saiu do N/A
      item('Item removido do template', 'C'),
      item('Só N/A 1', 'NA'),
      item('Só N/A 2', 'NA'),
      item('Só N/A 3', 'NA'),
    ],
    // Anterior: 3C? não — C: ralo, teto, removido = 3; NC: piso, parede = 2
    // julgados 5 => 60%. N/A = 4 fora do denominador.
  });
  const atual = visita({
    id: 'v-atual',
    data: '2026-12-10',
    pct: 99,
    itens: [
      item('Piso íntegro', 'C'),
      item('Ralo com tela', 'NC'),
      item('Parede lavável', 'NC'),
      item('Teto sem infiltração', 'C'),
      item('Câmara de pescado', 'C'),
      item('Item novo do template', 'NA'),
      item('Só N/A 1', 'NA'),
      item('Só N/A 2', 'NA'),
      item('Só N/A 3', 'NA'),
    ],
    // Atual: C 3, NC 2, julgados 5 => 60%; N/A 4 fora.
  });

  const comp = compararComVisitaAnterior(atual, [anterior, atual]);
  assert.ok(comp);
  assert.equal(comp.anteriorId, 'v-ant');
  assert.equal(comp.diasEntre, 30);
  assert.equal(comp.anterior.pctConformidade, 60);
  assert.equal(comp.atual.pctConformidade, 60);
  assert.equal(comp.anterior.julgados, 5);
  assert.equal(comp.atual.naoSeAplica, 4);
  assert.equal(comp.deltaPctConformidade, 0);
  assert.deepEqual(comp.melhoraram.map((i) => i.descricao), ['Piso íntegro']);
  assert.deepEqual(comp.pioraram.map((i) => i.descricao), ['Ralo com tela']);
  assert.deepEqual(comp.reincidentes.map((i) => i.descricao), ['Parede lavável']);
  assert.deepEqual(comp.mantidosConformes.map((i) => i.descricao), ['Teto sem infiltração']);
  assert.deepEqual(comp.sairamNaoSeAplica.map((i) => i.descricao), ['Câmara de pescado']);
  assert.deepEqual(comp.novos.map((i) => i.descricao), ['Item novo do template']);
  assert.deepEqual(comp.removidos.map((i) => i.descricao), ['Item removido do template']);
  // NCs registradas: itens NC sem NC explícita contam nos dois lados.
  assert.equal(comp.ncsRegistradasAnterior, 2);
  assert.equal(comp.ncsRegistradasAtual, 2);
  assert.equal(comp.deltaNcsRegistradas, 0);
  assert.match(comp.textoResumo, /visita anterior concluída \(10\/11\/2026, 30 dia\(s\) antes\)/);
  assert.match(comp.textoResumo, /60,0% → 60,0% \(0,0 p\.p\./);
  assert.match(comp.textoResumo, /N\/A fora do denominador 4 → 4/);
  assert.match(comp.textoResumo, /melhoraram 1 · pioraram 1 · reincidentes 1/);
});

test('comparativo: melhora real não é inflada por item que virou N/A', () => {
  const anterior = visita({
    id: 'v-ant', data: '2026-11-10', criadoEm: '2026-11-10T10:00:00.000Z',
    itens: [item('a', 'C'), item('b', 'NC'), item('c', 'NC'), item('d', 'NA')],
    // 1 de 3 julgados = 33,3%
  });
  const atual = visita({
    itens: [item('a', 'C'), item('b', 'C'), item('c', 'NA'), item('d', 'NA')],
    // 2 de 2 julgados = 100%; 'c' virou N/A (não é "melhorou").
  });
  const comp = compararComVisitaAnterior(atual, [anterior]);
  assert.ok(comp);
  assert.equal(comp.anterior.pctConformidade, 33.3);
  assert.equal(comp.atual.pctConformidade, 100);
  assert.equal(comp.deltaPctConformidade, 66.7);
  assert.deepEqual(comp.melhoraram.map((i) => i.descricao), ['b']);
  assert.deepEqual(comp.viraramNaoSeAplica.map((i) => i.descricao), ['c']);
  assert.match(comp.textoResumo, /\+66,7 p\.p\./);
});

test('comparativo: sem anterior concluída é null; sem julgados não inventa delta', () => {
  const atual = visita({ itens: [item('a', 'NA'), item('b', 'NE')] });
  assert.equal(compararComVisitaAnterior(atual, [atual]), null);
  assert.equal(
    compararComVisitaAnterior(atual, [
      visita({ id: 'v-rasc', data: '2026-11-01', status: 'Rascunho' }),
    ]),
    null
  );

  const anterior = visita({
    id: 'v-ant', data: '2026-11-10', criadoEm: '2026-11-10T10:00:00.000Z',
    itens: [item('a', 'C'), item('b', 'C')],
  });
  const comp = compararComVisitaAnterior(atual, [anterior]);
  assert.ok(comp);
  assert.equal(comp.atual.pctConformidade, null);
  assert.equal(comp.deltaPctConformidade, null);
  assert.match(comp.textoResumo, /sem % de conformidade comparável/);
});

test('comparativo: casamento ignora acento/caixa e sufixo [fonte] do template', () => {
  const anterior = visita({
    id: 'v-ant', data: '2026-11-10', criadoEm: '2026-11-10T10:00:00.000Z',
    itens: [item('Higienização das mãos [RDC 216/2004]', 'NC', 'Manipulação')],
  });
  const atual = visita({
    itens: [item('higienizacao das maos', 'C', 'manipulação')],
  });
  const comp = compararComVisitaAnterior(atual, [anterior]);
  assert.ok(comp);
  assert.equal(comp.melhoraram.length, 1);
  assert.equal(comp.novos.length, 0);
  assert.equal(comp.removidos.length, 0);
});
