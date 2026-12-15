import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcularValorTempo,
  calcularValorTempoDePremissas,
  formatarCustoUnitario,
  formatarNumeroRecibo,
  formatarValorBRL,
  maiorNumeroReciboNoAno,
  parseValorDecimal,
  preverProximoNumeroRecibo,
  proximoNumeroRecibo,
  subtituloReciboForm,
  validarFinanceiroInput,
  validarFormaPagamentoNoPagamento,
} from './financeiroLogic';
import {
  mapAgendaAppToRow,
  mapAgendaRowToApp,
  mapFinanceiroAppToRow,
  mapFinanceiroRowToApp,
  mapRotinaAppToRow,
  mapRotinaRowToApp,
  mapTempoAppToRow,
  mapTempoRowToApp,
} from './mappers';
import type {
  AgendaRow,
  FinanceiroRow,
  RotinaRow,
  TempoRow,
} from '../types/domain';

test('formatarNumeroRecibo pads the sequence to 4 digits and keeps the year', () => {
  assert.equal(formatarNumeroRecibo(2026, 1), 'REC-2026-0001');
  assert.equal(formatarNumeroRecibo(2026, 42), 'REC-2026-0042');
  assert.equal(formatarNumeroRecibo(2026, 1234), 'REC-2026-1234');
  assert.equal(formatarNumeroRecibo(2027, 7), 'REC-2027-0007');
});

test('proximoNumeroRecibo advances the sequence and never decreases or reuses a number', () => {
  // Fresh counter: first receipt of the year.
  assert.deepEqual(proximoNumeroRecibo(0, 2026), {
    numero: 'REC-2026-0001',
    novoContador: 1,
  });
  assert.deepEqual(proximoNumeroRecibo(5, 2026), {
    numero: 'REC-2026-0006',
    novoContador: 6,
  });

  // Counter ahead of the largest existing number: advances from the counter.
  assert.deepEqual(proximoNumeroRecibo(10, 2026, 3), {
    numero: 'REC-2026-0011',
    novoContador: 11,
  });

  // Counter behind the largest existing number: never reuses — advances from the max.
  assert.deepEqual(proximoNumeroRecibo(3, 2026, 5), {
    numero: 'REC-2026-0006',
    novoContador: 6,
  });

  // Negative inputs are treated as 0.
  assert.deepEqual(proximoNumeroRecibo(-4, 2026, -2), {
    numero: 'REC-2026-0001',
    novoContador: 1,
  });
});

test('parseValorDecimal accepts dot or comma decimals, thousands and R$ prefix', () => {
  assert.equal(parseValorDecimal('350.50'), 350.5);
  assert.equal(parseValorDecimal('350,50'), 350.5);
  assert.equal(parseValorDecimal('1.234,56'), 1234.56);
  assert.equal(parseValorDecimal('350'), 350);
  assert.equal(parseValorDecimal('R$ 1.200,00'), 1200);
  assert.equal(parseValorDecimal('  12,5  '), 12.5);
  assert.equal(parseValorDecimal('0'), 0);
  assert.equal(parseValorDecimal('0,00'), 0);

  assert.equal(parseValorDecimal(''), null);
  assert.equal(parseValorDecimal('   '), null);
  assert.equal(parseValorDecimal('abc'), null);
  assert.equal(parseValorDecimal('-10'), null);
  assert.equal(parseValorDecimal('-10,50'), null);
  assert.equal(parseValorDecimal('12.34.56'), null);
  assert.equal(parseValorDecimal('1,234,56'), null);
  assert.equal(parseValorDecimal('R$'), null);
});

test('formatarValorBRL formats in Brazilian reais', () => {
  assert.equal(formatarValorBRL(350.5), 'R$ 350,50');
  assert.equal(formatarValorBRL(1200), 'R$ 1.200,00');
  assert.equal(formatarValorBRL(0), 'R$ 0,00');
});

test('calcularValorTempo combines hours and km and rounds to 2 decimals', () => {
  assert.equal(calcularValorTempo(2, 10, 150, 1.2), 312);
  assert.equal(calcularValorTempo(0.1, 0, 150, 1.2), 15);
  assert.equal(calcularValorTempo(1.111, 0, 100, 0), 111.1);
  assert.equal(calcularValorTempo(0, 0, 150, 1.2), 0);

  // Negative inputs are treated as 0.
  assert.equal(calcularValorTempo(-2, 10, 150, 1.2), 12);
  assert.equal(calcularValorTempo(2, -10, 150, 1.2), 300);
  assert.equal(calcularValorTempo(2, 10, -150, 1.2), 12);
  assert.equal(calcularValorTempo(2, 10, 150, -1.2), 300);
  assert.equal(calcularValorTempo(-1, -1, -1, -1), 0);
});

// §52 — decisão da Marci em 10/12/2026: o valor do registro de tempo é
// calculado automaticamente das premissas (horas × hora técnica + km ×
// valor do km), sem campo manual. Premissas da v17: hora R$ 150,00 e
// km R$ 1,20.
test('calcularValorTempoDePremissas usa hora e km das premissas (decisão §52)', () => {
  const premissas = { hora: 150, km: 1.2 };
  assert.equal(calcularValorTempoDePremissas(2, 10, premissas), 312);
  assert.equal(calcularValorTempoDePremissas(0.1, 0, premissas), 15);
  assert.equal(calcularValorTempoDePremissas(0, 0, premissas), 0);

  // Os dois casos demo que divergiam das premissas (§50.4 pergunta #1):
  // 2,00 h → R$ 300,00 (era R$ 200,00); 3,50 h + 42 km → R$ 575,40
  // (era R$ 350,00).
  assert.equal(calcularValorTempoDePremissas(2, 0, premissas), 300);
  assert.equal(calcularValorTempoDePremissas(3.5, 42, premissas), 575.4);

  // Premissas ausentes (null) contam como 0, como nas demais fórmulas
  // de precificação; sem registro de premissas o valor é 0.
  assert.equal(calcularValorTempoDePremissas(2, 10, null), 0);
  assert.equal(calcularValorTempoDePremissas(2, 10, { hora: null, km: 1.2 }), 12);
  assert.equal(calcularValorTempoDePremissas(2, 10, { hora: 150, km: null }), 300);
  assert.equal(
    calcularValorTempoDePremissas(2, 10, { hora: null, km: null }),
    0
  );

  // Negativos viram 0 (mesma regra de calcularValorTempo).
  assert.equal(calcularValorTempoDePremissas(-2, 10, premissas), 12);
  assert.equal(calcularValorTempoDePremissas(2, -10, premissas), 300);
});

test('validarFinanceiroInput flags missing description, negative value and invalid due date', () => {
  assert.deepEqual(validarFinanceiroInput({ descricao: '', valor: 100, vencimento: null }), [
    'Descrição é obrigatória.',
  ]);
  assert.deepEqual(validarFinanceiroInput({ descricao: '   ', valor: 100, vencimento: null }), [
    'Descrição é obrigatória.',
  ]);
  assert.deepEqual(
    validarFinanceiroInput({ descricao: 'Consultoria', valor: -10, vencimento: null }),
    ['Valor deve ser um número maior ou igual a zero.']
  );
  assert.deepEqual(
    validarFinanceiroInput({ descricao: 'Consultoria', valor: NaN, vencimento: null }),
    ['Valor deve ser um número maior ou igual a zero.']
  );
  assert.deepEqual(
    validarFinanceiroInput({ descricao: 'Consultoria', valor: 100, vencimento: '31/02/2026' }),
    ['Vencimento deve ser uma data válida no formato AAAA-MM-DD.']
  );
  assert.deepEqual(
    validarFinanceiroInput({ descricao: 'Consultoria', valor: 100, vencimento: '2026-02-31' }),
    ['Vencimento deve ser uma data válida no formato AAAA-MM-DD.']
  );
  assert.deepEqual(
    validarFinanceiroInput({ descricao: 'Consultoria', valor: 100, vencimento: '2026-13-01' }),
    ['Vencimento deve ser uma data válida no formato AAAA-MM-DD.']
  );

  // Valid: value 0 and no due date are allowed.
  assert.deepEqual(validarFinanceiroInput({ descricao: 'Consultoria', valor: 0, vencimento: null }), []);
  assert.deepEqual(
    validarFinanceiroInput({ descricao: 'Consultoria mensal', valor: 350.5, vencimento: '2026-12-10' }),
    []
  );
});

test('Financeiro snake_case <-> camelCase mapping normalizes type, numbers and dates', () => {
  const row: FinanceiroRow = {
    id: 'f1',
    estab_id: 'e1',
    tipo: 'pagar',
    descricao: 'Aluguel do escritório',
    valor: 1200.5,
    vencimento: '2026-12-10',
    pago: true,
    pago_em: '2026-12-09',
    numero: 'REC-2026-0003',
    forma_pagamento: 'Pix',
    cpf_cnpj_pagador: '123.456.789-00',
    criado_em: '2026-12-01T10:00:00.000Z',
    atualizado_em: '2026-12-09T10:00:00.000Z',
  };
  const app = mapFinanceiroRowToApp(row);
  assert.equal(app.estabId, 'e1');
  assert.equal(app.tipo, 'pagar');
  assert.equal(app.numero, 'REC-2026-0003');
  assert.equal(app.pagoEm, '2026-12-09');
  assert.deepEqual(mapFinanceiroAppToRow(app), row);

  // Invalid tipo falls back to 'receber'; invalid valor falls back to 0.
  const dirty = mapFinanceiroRowToApp({
    ...row,
    id: 'f2',
    tipo: 'outro',
    valor: 'não-numérico' as unknown as number,
    vencimento: '10/12/2026',
    numero: '  ',
  });
  assert.equal(dirty.tipo, 'receber');
  assert.equal(dirty.valor, 0);
  assert.equal(dirty.vencimento, '2026-12-10');
  assert.equal(mapFinanceiroAppToRow(dirty).numero, null);
});

test('Agenda snake_case <-> camelCase mapping normalizes HH:MM and rotina_id', () => {
  const row: AgendaRow = {
    id: 'ag1',
    titulo: 'Visita Balbinotti',
    dia: '2026-12-14',
    inicio: '9:30',
    fim: '11:00',
    area: 'Produção',
    obs: null,
    feito: false,
    rotina_id: 'r1',
    criado_em: '2026-12-01T10:00:00.000Z',
    atualizado_em: '2026-12-01T10:00:00.000Z',
  };
  const app = mapAgendaRowToApp(row);
  assert.equal(app.dia, '2026-12-14');
  assert.equal(app.inicio, '09:30');
  assert.equal(app.fim, '11:00');
  assert.equal(app.rotinaId, 'r1');
  assert.deepEqual(mapAgendaAppToRow(app), { ...row, inicio: '09:30' });

  // Empty or invalid hours become null.
  const dirty = mapAgendaRowToApp({ ...row, id: 'ag2', inicio: ' ', fim: '25:99' });
  assert.equal(dirty.inicio, null);
  assert.equal(dirty.fim, null);
});

test('Rotina and Tempo snake_case <-> camelCase mappings preserve all fields', () => {
  const rotinaRow: RotinaRow = {
    id: 'r1',
    titulo: 'Revisão de POPs',
    inicio: '08:00',
    area: 'Documentação',
    obs: 'Toda segunda',
    criado_em: '2026-12-01T10:00:00.000Z',
    atualizado_em: '2026-12-01T10:00:00.000Z',
  };
  const rotinaApp = mapRotinaRowToApp(rotinaRow);
  assert.equal(rotinaApp.inicio, '08:00');
  assert.deepEqual(mapRotinaAppToRow(rotinaApp), rotinaRow);

  const tempoRow: TempoRow = {
    id: 't1',
    estab_id: 'e1',
    data: '2026-12-09',
    atividade: 'Visita técnica + deslocamento',
    horas: 2.5,
    km: 40,
    valor: 423,
    criado_em: '2026-12-09T18:00:00.000Z',
    atualizado_em: '2026-12-09T18:00:00.000Z',
  };
  const tempoApp = mapTempoRowToApp(tempoRow);
  assert.equal(tempoApp.estabId, 'e1');
  assert.equal(tempoApp.horas, 2.5);
  assert.deepEqual(mapTempoAppToRow(tempoApp), tempoRow);

  // Invalid numbers fall back to 0.
  const dirty = mapTempoRowToApp({
    ...tempoRow,
    id: 't2',
    horas: 'x' as unknown as number,
    km: null as unknown as number,
  });
  assert.equal(dirty.horas, 0);
  assert.equal(dirty.km, 0);
});

// ============================================================================
// Confirmação de pagamento (bugs 1 e 4 da simulação, 10/12/2026):
// o diálogo de "Marcar como pago" mostra o próximo número REC (prévia
// somente-leitura — abrir e cancelar o diálogo não queima número) e
// exige a forma de pagamento no ato, porque o lançamento pago não pode
// ser editado depois. Dados fictícios, sem cliente real.
// ============================================================================

test('maiorNumeroReciboNoAno ignora outros anos e números fora do formato', () => {
  assert.equal(
    maiorNumeroReciboNoAno(
      ['REC-2026-0002', 'REC-2026-0007', 'REC-2025-0099', 'REC-2026-x', null, undefined],
      2026,
    ),
    7,
  );
  assert.equal(maiorNumeroReciboNoAno([], 2026), 0);
  assert.equal(maiorNumeroReciboNoAno(['REC-2025-0003'], 2026), 0);
});

test('preverProximoNumeroRecibo é prévia somente-leitura (não avança nada)', () => {
  // Estado do seed de demonstração: contador 1 (REC-2026-0001 já usado).
  assert.equal(
    preverProximoNumeroRecibo(1, 2026, ['REC-2026-0001']),
    'REC-2026-0002',
  );
  // Sem recibos no ano: primeiro número.
  assert.equal(preverProximoNumeroRecibo(0, 2026, []), 'REC-2026-0001');
  // Contador dessincronizado para trás: a prévia segue o maior número
  // existente, nunca reutiliza.
  assert.equal(
    preverProximoNumeroRecibo(3, 2026, ['REC-2026-0005']),
    'REC-2026-0006',
  );
  // Contador à frente do maior existente: a prévia segue o contador.
  assert.equal(
    preverProximoNumeroRecibo(10, 2026, ['REC-2026-0003']),
    'REC-2026-0011',
  );
  // Chamar duas vezes devolve o mesmo número: prever não consome.
  const primeira = preverProximoNumeroRecibo(1, 2026, ['REC-2026-0001']);
  const segunda = preverProximoNumeroRecibo(1, 2026, ['REC-2026-0001']);
  assert.equal(primeira, segunda);
  assert.equal(primeira, 'REC-2026-0002');
});

test('validarFormaPagamentoNoPagamento exige a forma no ato do pagamento', () => {
  assert.equal(
    validarFormaPagamentoNoPagamento('Pix'),
    null,
  );
  assert.equal(
    validarFormaPagamentoNoPagamento('  Pix  '),
    null,
  );
  assert.equal(
    validarFormaPagamentoNoPagamento(''),
    'Informe a forma de pagamento.',
  );
  assert.equal(
    validarFormaPagamentoNoPagamento('   '),
    'Informe a forma de pagamento.',
  );
  assert.equal(
    validarFormaPagamentoNoPagamento(null),
    'Informe a forma de pagamento.',
  );
  assert.equal(
    validarFormaPagamentoNoPagamento(undefined),
    'Informe a forma de pagamento.',
  );
});

// F04/F20 (onda de correção de UX, 10/12/2026): o custo unitário por
// grama precisa de 4 casas — com 2 casas a multiplicação visível na
// ficha não reproduz o parcial, e o sal parecia custar zero.
test('formatarCustoUnitario — pernil 0,028/g mostra 4 casas', () => {
  assert.equal(formatarCustoUnitario(0.028, 'g'), 'R$ 0,0280/g');
});

test('formatarCustoUnitario — sal 0,004/g nunca vira R$ 0,00', () => {
  assert.equal(formatarCustoUnitario(0.004, 'g'), 'R$ 0,0040/g');
  assert.notEqual(formatarCustoUnitario(0.004, 'g'), 'R$ 0,00/g');
});

test('formatarCustoUnitario — a multiplicação visível reproduz o parcial', () => {
  // Ficha demo: 850 g × R$ 0,0280 = R$ 23,80; 20 g × R$ 0,0040 =
  // R$ 0,08; 100 g × R$ 0,0120 = R$ 1,20 — os parciais da tela.
  const casos: [number, number, number][] = [
    [0.028, 850, 23.8],
    [0.004, 20, 0.08],
    [0.012, 100, 1.2],
  ];
  for (const [unitario, quantidade, parcial] of casos) {
    const texto = formatarCustoUnitario(unitario, 'g');
    const exibido = Number(
      texto.replace('R$ ', '').replace('/g', '').replace(',', '.'),
    );
    assert.equal(Math.round(exibido * quantidade * 100) / 100, parcial);
  }
});

test('formatarCustoUnitario — zero de verdade diz "sem custo" (F20 residual, w2)', () => {
  // O "R$ 0,00/g" sozinho lia-se como "faltou preencher" — a água
  // do seed demo tem custo 0 documentado ("água potável — sem custo").
  assert.equal(formatarCustoUnitario(0, 'g'), 'R$ 0,00/g (sem custo)');
  assert.equal(formatarCustoUnitario(0, 'kg'), 'R$ 0,00/kg (sem custo)');
});

test('formatarCustoUnitario — unidade maior usa 2 casas, como a RT compra', () => {
  assert.equal(formatarCustoUnitario(28, 'kg'), 'R$ 28,00/kg');
  assert.equal(formatarCustoUnitario(0.5, 'un'), 'R$ 0,50/un');
});

test('formatarCustoUnitario — valor maior que zero nunca formata como R$ 0,00', () => {
  for (const valor of [0.0001, 0.001, 0.004, 0.009, 0.049]) {
    assert.notEqual(formatarCustoUnitario(valor, 'g'), 'R$ 0,00/g');
  }
});

// Auditoria de UX — onda de aprimoramento: o subtítulo do formulário era
// fixo ("...ao marcar o lançamento como pago."), errado para "A receber".
test('subtituloReciboForm — segue o tipo do lançamento', () => {
  assert.equal(
    subtituloReciboForm('receber', false),
    'O número do recibo só é gerado ao marcar o lançamento como recebido.'
  );
  assert.equal(subtituloReciboForm('pagar', false), 'Contas a pagar não geram recibo.');
});

test('subtituloReciboForm — ao editar, o aviso de não edição não muda', () => {
  assert.equal(
    subtituloReciboForm('receber', true),
    'Lançamentos pagos não podem ser editados.'
  );
  assert.equal(
    subtituloReciboForm('pagar', true),
    'Lançamentos pagos não podem ser editados.'
  );
});
