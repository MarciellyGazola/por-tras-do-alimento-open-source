import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calcularProgressoChecklist,
  editarValorMedido,
  gerarFaixaDias,
  progressoTemperaturasDia,
  resumoCopiavelChecklist,
  resumoCopiavelTemperaturasDia,
} from './interacaoPlanilhas';
import type { Visita, VisitaTemp } from '../types/domain';

// Onda "planilhas como aplicativo" (trabalhador 2: checklist +
// temperaturas). TODOS os dados são FICTÍCIOS — nenhum dado real de
// cliente. Estabelecimento fictício "Frios Exemplo Ltda." e visita
// fictícia de 10/12/2026.

const HOJE = new Date(2026, 11, 10, 12, 0, 0); // 10/12/2026 (quinta)

function tempFicticia(over: Partial<VisitaTemp> & { id: string; local: string }): VisitaTemp {
  return {
    valorMedido: 4,
    operador: '<=',
    limiteRef: 5,
    normaOrigem: 'Norma fictícia de referência',
    confirmada: true,
    conforme: true,
    obs: null,
    ...over,
  };
}

const VISITA_10_12: Pick<Visita, 'data' | 'temps'> = {
  data: '2026-12-10',
  temps: [
    tempFicticia({ id: 't1', local: 'Câmara fria — Resfriados em geral', valorMedido: 3, conforme: true }),
    tempFicticia({ id: 't2', local: 'Câmara / Freezer — Congelados', valorMedido: -16, limiteRef: -18, conforme: false }),
    tempFicticia({ id: 't3', local: 'Câmara fria — Resfriados em geral', valorMedido: 4, conforme: true }),
  ],
};

const VISITA_09_12: Pick<Visita, 'data' | 'temps'> = {
  data: '2026-12-09',
  temps: [tempFicticia({ id: 't4', local: 'Balcão expositor refrigerado', valorMedido: 6, limiteRef: 5, conforme: false })],
};

const REFERENCIAS = [
  { local: 'Câmara fria — Resfriados em geral' },
  { local: 'Câmara / Freezer — Congelados' },
  { local: 'Balcão expositor refrigerado' },
];

test('gerarFaixaDias: 7 dias, hoje no meio e marcado', () => {
  const dias = gerarFaixaDias(HOJE);
  assert.equal(dias.length, 7);
  assert.deepEqual(
    dias.map((d) => d.iso),
    ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'],
  );
  assert.equal(dias.filter((d) => d.ehHoje).length, 1);
  assert.equal(dias[3].ehHoje, true);
  assert.equal(dias[3].rotulo, '10/12/2026');
  assert.equal(dias[3].diaSemana, 'qui');
  assert.equal(dias[3].dia, 10);
  assert.equal(dias[0].diaSemana, 'seg');
  assert.equal(dias[6].diaSemana, 'dom');
});

test('calcularProgressoChecklist: "x de y aplicáveis", N.A. fora do denominador', () => {
  const progresso = calcularProgressoChecklist([
    { status: 'tem' },
    { status: 'tem' },
    { status: 'falta' },
    { status: 'n.a.' },
  ]);
  assert.deepEqual(progresso, { tem: 2, aplicaveis: 3, pct: 67, rotulo: '2 de 3 aplicáveis' });
});

test('calcularProgressoChecklist: "a conferir" conta como aplicável sem ser "tem"', () => {
  const progresso = calcularProgressoChecklist([
    { status: 'tem' },
    { status: 'a_conferir' },
    { status: 'a_conferir' },
    { status: 'n.a.' },
  ]);
  assert.deepEqual(progresso, { tem: 1, aplicaveis: 3, pct: 33, rotulo: '1 de 3 aplicáveis' });
});

test('calcularProgressoChecklist: sem item aplicável não divide por zero', () => {
  const progresso = calcularProgressoChecklist([{ status: 'n.a.' }, { status: 'n.a.' }]);
  assert.deepEqual(progresso, { tem: 0, aplicaveis: 0, pct: 0, rotulo: '0 de 0 aplicáveis' });
});

test('progressoTemperaturasDia: pontos distintos medidos sobre referências', () => {
  const progresso = progressoTemperaturasDia(
    [VISITA_10_12, VISITA_09_12],
    '2026-12-10',
    REFERENCIAS,
  );
  // 2 pontos distintos medidos no dia (a 3ª medição repete o ponto),
  // sobre 3 referências; 2 conformes, 1 fora, 0 a conferir.
  assert.equal(progresso.medidos, 2);
  assert.equal(progresso.totalPontos, 3);
  assert.equal(progresso.pct, 67);
  assert.equal(progresso.totalMedicoes, 3);
  assert.equal(progresso.conformes, 2);
  assert.equal(progresso.naoConformes, 1);
  assert.equal(progresso.aConferir, 0);
  assert.equal(progresso.rotulo, '2 de 3 pontos medidos');
});

test('progressoTemperaturasDia: sem referência cadastrada não inventa denominador', () => {
  const progresso = progressoTemperaturasDia([VISITA_10_12], '2026-12-10', []);
  assert.equal(progresso.pct, null);
  assert.equal(progresso.rotulo, '3 medições neste dia');
  const vazio = progressoTemperaturasDia([VISITA_10_12], '2026-12-11', []);
  assert.equal(vazio.rotulo, 'Nenhuma medição neste dia');
  assert.equal(vazio.totalMedicoes, 0);
});

test('editarValorMedido: troca o valor e recalcula a conformidade pela mesma regra', () => {
  const temps = VISITA_10_12.temps as VisitaTemp[];
  // t1: 3 °C, limite ≤ 5 °C, conforme. Passa a 7 °C → não conforme.
  const editado = editarValorMedido(temps, 't1', 7);
  assert.equal(editado.find((t) => t.id === 't1')?.valorMedido, 7);
  assert.equal(editado.find((t) => t.id === 't1')?.conforme, false);
  // Os demais não mudam; a lista original não é mutada.
  assert.equal(editado.find((t) => t.id === 't2')?.valorMedido, -16);
  assert.equal(temps.find((t) => t.id === 't1')?.valorMedido, 3);
  // Volta a 4 °C → conforme de novo.
  assert.equal(editarValorMedido(editado, 't1', 4).find((t) => t.id === 't1')?.conforme, true);
});

test('editarValorMedido: referência não confirmada fica "a conferir" (conforme null)', () => {
  const temps: VisitaTemp[] = [
    tempFicticia({
      id: 't9',
      local: 'Ponto a conferir',
      valorMedido: 2,
      limiteRef: null,
      normaOrigem: null,
      confirmada: false,
      conforme: null,
    }),
  ];
  const editado = editarValorMedido(temps, 't9', 9);
  assert.equal(editado[0].valorMedido, 9);
  assert.equal(editado[0].conforme, null);
});

test('editarValorMedido: id desconhecido ou valor inválido não altera nada', () => {
  const temps = VISITA_10_12.temps as VisitaTemp[];
  assert.deepEqual(editarValorMedido(temps, 'inexistente', 7), temps);
  assert.deepEqual(editarValorMedido(temps, 't1', Number.NaN), temps);
});

test('resumoCopiavelTemperaturasDia: texto com as medições e o total do dia', () => {
  const resumo = resumoCopiavelTemperaturasDia([VISITA_10_12, VISITA_09_12], '2026-12-10', 'Frios Exemplo Ltda.');
  assert.equal(
    resumo,
    [
      'Temperaturas — 10/12/2026 — Frios Exemplo Ltda.',
      '• Câmara fria — Resfriados em geral: 3,0 °C — Conforme',
      '• Câmara / Freezer — Congelados: -16,0 °C — Não conforme',
      '• Câmara fria — Resfriados em geral: 4,0 °C — Conforme',
      'Total: 3 medições (2 conformes, 1 fora do limite, 0 a conferir).',
    ].join('\n'),
  );
});

test('resumoCopiavelTemperaturasDia: dia sem medição não inventa linha', () => {
  assert.equal(
    resumoCopiavelTemperaturasDia([VISITA_10_12], '2026-12-11'),
    'Temperaturas — 11/12/2026\nNenhuma medição registrada neste dia.',
  );
});

test('resumoCopiavelChecklist: progresso + lista do que falta', () => {
  const resumo = resumoCopiavelChecklist(
    'Frios Exemplo Ltda.',
    { tem: 2, aplicaveis: 3, pct: 67, rotulo: '2 de 3 com tem' },
    ['Alvará de funcionamento'],
  );
  assert.equal(
    resumo,
    [
      'Checklist documental — Frios Exemplo Ltda.',
      '2 de 3 com tem (67%).',
      'Faltam (1):',
      '• Alvará de funcionamento',
    ].join('\n'),
  );
  const completo = resumoCopiavelChecklist('Frios Exemplo Ltda.', { tem: 3, aplicaveis: 3, pct: 100, rotulo: '3 de 3 com tem' }, []);
  assert.match(completo, /Nenhum documento faltando\./);
});
