// Onda §75 frente C — financeiro recorrente, CSV do contador, resumo.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  competenciasDoContrato,
  exportarFinanceiroCsv,
  gerarLancamentosRecorrentes,
  resumoPeriodo,
  vencimentoDaCompetencia,
  type ContratoRecorrente,
} from './financeiroRecorrente';
import type { Financeiro } from '../types/domain';

function contrato(over: Partial<ContratoRecorrente> = {}): ContratoRecorrente {
  return {
    id: 'contrato-1',
    estabId: 'estab-1',
    tipo: 'receber',
    descricao: 'Assessoria mensal 10h',
    valor: 833.33,
    diaVencimento: 10,
    inicio: '2026-11',
    fim: null,
    ativo: true,
    formaPagamento: 'Pix',
    obs: null,
    ...over,
  };
}

function lancamento(over: Partial<Financeiro> & { id: string }): Financeiro {
  return {
    estabId: 'estab-1',
    tipo: 'receber',
    descricao: 'Assessoria mensal 10h',
    valor: 833.33,
    vencimento: '2026-11-10',
    pago: false,
    pagoEm: null,
    numero: null,
    formaPagamento: 'Pix',
    cpfCnpjPagador: null,
    criadoEm: '2026-11-01T00:00:00.000Z',
    atualizadoEm: '2026-11-01T00:00:00.000Z',
    ...over,
  };
}

let seq = 0;
const gerarId = () => `gerado-${++seq}`;
const AGORA = '2026-12-11T10:00:00.000Z';

// --- vencimentoDaCompetencia: clamp de fim de mês --------------------------

test('vencimento clampa dia 31 em fevereiro não bissexto e bissexto', () => {
  assert.equal(vencimentoDaCompetencia(31, '2026-02'), '2026-02-28');
  assert.equal(vencimentoDaCompetencia(31, '2028-02'), '2028-02-29');
  assert.equal(vencimentoDaCompetencia(29, '2026-02'), '2026-02-28');
  assert.equal(vencimentoDaCompetencia(29, '2028-02'), '2028-02-29');
});

test('vencimento clampa dia 31 em mês de 30 dias e mantém nos demais', () => {
  assert.equal(vencimentoDaCompetencia(31, '2026-04'), '2026-04-30');
  assert.equal(vencimentoDaCompetencia(31, '2026-01'), '2026-01-31');
  assert.equal(vencimentoDaCompetencia(10, '2026-12'), '2026-12-10');
  assert.equal(vencimentoDaCompetencia(0, '2026-12'), '2026-12-01');
  assert.equal(vencimentoDaCompetencia(10, '2026-13'), null);
  assert.equal(vencimentoDaCompetencia(10, 'lixo'), null);
});

// --- competenciasDoContrato -------------------------------------------------

test('competências respeitam inicio, fim, janela e ativo', () => {
  const c = contrato({ inicio: '2026-11', fim: '2027-02' });
  assert.deepEqual(competenciasDoContrato(c, '2026-01-01', '2027-12-31'), [
    '2026-11',
    '2026-12',
    '2027-01',
    '2027-02',
  ]);
  assert.deepEqual(competenciasDoContrato(c, '2026-12-15', '2027-01-20'), [
    '2026-12',
    '2027-01',
  ]);
  assert.deepEqual(
    competenciasDoContrato(contrato({ ativo: false }), '2026-01', '2027-12'),
    []
  );
  assert.deepEqual(competenciasDoContrato(c, '2027-03', '2027-12'), []);
  assert.deepEqual(competenciasDoContrato(c, 'lixo', '2027-12'), []);
});

// --- gerarLancamentosRecorrentes --------------------------------------------

test('gera competências vencidas até ateISO, sem a do mês ainda não vencida', () => {
  // Dia 10: em 05/12, novembro venceu, dezembro ainda não.
  const gerados = gerarLancamentosRecorrentes(contrato(), [], '2026-12-05', gerarId, AGORA);
  assert.deepEqual(
    gerados.map((g) => g.competencia),
    ['2026-11']
  );
  assert.equal(gerados[0].lancamento.vencimento, '2026-11-10');
  assert.equal(gerados[0].lancamento.valor, 833.33);
  assert.equal(gerados[0].lancamento.pago, false);
  assert.equal(gerados[0].lancamento.numero, null);
  assert.equal(gerados[0].lancamento.pagoEm, null);
  assert.equal(gerados[0].lancamento.cpfCnpjPagador, null);
  assert.equal(gerados[0].lancamento.formaPagamento, 'Pix');
  assert.equal(gerados[0].lancamento.criadoEm, AGORA);

  const ateFimDoMes = gerarLancamentosRecorrentes(
    contrato(),
    [],
    '2026-12-31',
    gerarId,
    AGORA
  );
  assert.deepEqual(
    ateFimDoMes.map((g) => g.lancamento.vencimento),
    ['2026-11-10', '2026-12-10']
  );
});

test('geração é idempotente: rodar 2× não duplica', () => {
  const primeira = gerarLancamentosRecorrentes(contrato(), [], '2027-02-28', gerarId, AGORA);
  assert.equal(primeira.length, 4); // nov, dez, jan, fev
  const existentes = primeira.map((g) => g.lancamento);
  const segunda = gerarLancamentosRecorrentes(
    contrato(),
    existentes,
    '2027-02-28',
    gerarId,
    AGORA
  );
  assert.deepEqual(segunda, []);
});

test('dedupe ignora valor (reajuste não duplica) e normaliza descrição', () => {
  const existentes = [
    lancamento({
      id: 'manual-1',
      descricao: '  assessoria   mensal 10h ',
      valor: 700, // valor antigo, antes do reajuste
      vencimento: '2026-11-10',
    }),
  ];
  const gerados = gerarLancamentosRecorrentes(
    contrato(),
    existentes,
    '2026-12-31',
    gerarId,
    AGORA
  );
  assert.deepEqual(
    gerados.map((g) => g.competencia),
    ['2026-12']
  );
});

test('dedupe não confunde outro cliente, tipo ou vencimento', () => {
  const existentes = [
    lancamento({ id: 'a', estabId: 'outro-estab', vencimento: '2026-11-10' }),
    lancamento({ id: 'b', tipo: 'pagar', vencimento: '2026-12-10' }),
  ];
  const gerados = gerarLancamentosRecorrentes(
    contrato(),
    existentes,
    '2026-12-31',
    gerarId,
    AGORA
  );
  assert.deepEqual(
    gerados.map((g) => g.competencia),
    ['2026-11', '2026-12']
  );
});

test('contrato inativo, encerrado ou valor inválido não gera nada', () => {
  assert.deepEqual(
    gerarLancamentosRecorrentes(contrato({ ativo: false }), [], '2027-12-31', gerarId, AGORA),
    []
  );
  const encerrado = contrato({ inicio: '2026-11', fim: '2026-12' });
  assert.deepEqual(
    gerarLancamentosRecorrentes(encerrado, [], '2027-12-31', gerarId, AGORA).map(
      (g) => g.competencia
    ),
    ['2026-11', '2026-12']
  );
  assert.deepEqual(
    gerarLancamentosRecorrentes(contrato({ valor: -1 }), [], '2027-12-31', gerarId, AGORA),
    []
  );
  assert.deepEqual(
    gerarLancamentosRecorrentes(contrato(), [], 'data-invalida', gerarId, AGORA),
    []
  );
});

test('vencimento dia 31 gera fevereiro clampado na geração', () => {
  const c = contrato({ diaVencimento: 31, inicio: '2026-01' });
  const gerados = gerarLancamentosRecorrentes(c, [], '2026-03-31', gerarId, AGORA);
  assert.deepEqual(
    gerados.map((g) => g.lancamento.vencimento),
    ['2026-01-31', '2026-02-28', '2026-03-31']
  );
});

test('contrato sem cliente gera estabId vazio', () => {
  const c = contrato({ estabId: null, tipo: 'pagar', descricao: 'Aluguel' });
  const gerados = gerarLancamentosRecorrentes(c, [], '2026-11-30', gerarId, AGORA);
  assert.equal(gerados.length, 1);
  assert.equal(gerados[0].lancamento.estabId, '');
  assert.equal(gerados[0].lancamento.tipo, 'pagar');
});

// --- exportarFinanceiroCsv ----------------------------------------------------

const nomeCliente = (id: string) =>
  ({ 'estab-1': 'Pescados Balbinotti', 'estab-2': 'Mercado Razia' })[id] ?? null;

test('CSV tem BOM, cabeçalho, decimal com vírgula e ordena por vencimento', () => {
  const csv = exportarFinanceiroCsv(
    [
      lancamento({ id: '2', vencimento: '2026-12-10', valor: 1234.5 }),
      lancamento({
        id: '1',
        vencimento: '2026-11-10',
        pago: true,
        pagoEm: '2026-11-09',
        numero: 'REC-2026-0001',
      }),
    ],
    { de: null, ate: null },
    nomeCliente
  );
  assert.ok(csv.startsWith('\uFEFF'));
  const linhas = csv.slice(1).trimEnd().split('\r\n');
  assert.equal(
    linhas[0],
    'Data vencimento;Data pagamento;Tipo;Cliente;Descrição;Valor;Status;Forma de pagamento;Nº recibo'
  );
  assert.equal(
    linhas[1],
    '10/11/2026;09/11/2026;A receber;Pescados Balbinotti;Assessoria mensal 10h;833,33;Recebido;Pix;REC-2026-0001'
  );
  assert.equal(
    linhas[2],
    '10/12/2026;;A receber;Pescados Balbinotti;Assessoria mensal 10h;1.234,50;Pendente;Pix;'
  );
});

test('CSV escapa ponto-e-vírgula, aspas e quebra de linha', () => {
  const csv = exportarFinanceiroCsv(
    [
      lancamento({
        id: 'x',
        descricao: 'Visita; "extra"\nsegunda linha',
        estabId: 'estab-2',
        tipo: 'pagar',
        pago: true,
        pagoEm: '2026-11-10',
      }),
    ],
    { de: null, ate: null },
    nomeCliente
  );
  assert.ok(csv.includes('"Visita; ""extra""\nsegunda linha"'));
  assert.ok(csv.includes('A pagar;Mercado Razia;'));
  assert.ok(csv.includes(';Pago;'));
});

test('CSV filtra pelo período, exclui sem vencimento com filtro e nunca leva CPF/CNPJ', () => {
  const csv = exportarFinanceiroCsv(
    [
      lancamento({ id: 'dentro', vencimento: '2026-11-10', cpfCnpjPagador: '123.456.789-00' }),
      lancamento({ id: 'fora', vencimento: '2026-09-10', descricao: 'Antigo' }),
      lancamento({ id: 'sem-data', vencimento: null, descricao: 'Sem vencimento' }),
    ],
    { de: '2026-11-01', ate: '2026-11-30' },
    nomeCliente
  );
  assert.ok(csv.includes('Assessoria mensal 10h'));
  assert.ok(!csv.includes('Antigo'));
  assert.ok(!csv.includes('Sem vencimento'));
  assert.ok(!csv.includes('123.456.789-00'));

  const semFiltro = exportarFinanceiroCsv(
    [lancamento({ id: 'sem-data', vencimento: null, descricao: 'Sem vencimento' })],
    { de: null, ate: null },
    nomeCliente
  );
  assert.ok(semFiltro.includes('Sem vencimento'));
});

test('CSV vazio é só cabeçalho com BOM', () => {
  const csv = exportarFinanceiroCsv([], { de: null, ate: null }, nomeCliente);
  assert.equal(csv.slice(1).trimEnd().split('\r\n').length, 1);
});

// --- resumoPeriodo ------------------------------------------------------------

test('resumo do período separa recebido/aReceber/pago/aPagar e saldos', () => {
  const resumo = resumoPeriodo(
    [
      lancamento({ id: '1', valor: 1000, pago: true, vencimento: '2026-11-10' }),
      lancamento({ id: '2', valor: 500.25, vencimento: '2026-11-20' }),
      lancamento({ id: '3', tipo: 'pagar', valor: 300, pago: true, vencimento: '2026-11-05' }),
      lancamento({ id: '4', tipo: 'pagar', valor: 200.1, vencimento: '2026-11-25' }),
      lancamento({ id: '5', valor: 9999, pago: true, vencimento: '2026-10-10' }), // fora
      lancamento({ id: '6', valor: 8888, vencimento: null }), // sem vencimento, fora c/ filtro
    ],
    '2026-11-01',
    '2026-11-30'
  );
  assert.deepEqual(resumo, {
    recebido: 1000,
    aReceber: 500.25,
    pago: 300,
    aPagar: 200.1,
    saldoRealizado: 700,
    saldoPrevisto: 1000.15,
  });
});

test('resumo sem filtro soma tudo e não acumula erro de float', () => {
  const resumo = resumoPeriodo(
    [
      lancamento({ id: '1', valor: 0.1, pago: true }),
      lancamento({ id: '2', valor: 0.2, pago: true }),
      lancamento({ id: '3', valor: 0.3, vencimento: null }),
    ],
    null,
    null
  );
  assert.equal(resumo.recebido, 0.3);
  assert.equal(resumo.aReceber, 0.3);
  assert.equal(resumo.saldoPrevisto, 0.6);
});

// --- §78: chave única contrato+competência ----------------------------------

test('§78: gerado carrega a chave contrato+competência e reexecutar não duplica', () => {
  const c = contrato();
  const primeira = gerarLancamentosRecorrentes(c, [], '2026-12-11', gerarId, AGORA);
  assert.ok(primeira.length > 0);
  for (const g of primeira) {
    assert.equal(g.lancamento.origemContratoId, 'contrato-1');
    assert.equal(g.lancamento.competencia, g.competencia);
  }
  const existentes = primeira.map((g) => g.lancamento);
  assert.deepEqual(
    gerarLancamentosRecorrentes(c, existentes, '2026-12-11', gerarId, AGORA),
    []
  );
});

test('§78: mudar descrição/dia/valor do contrato não duplica competência já gerada', () => {
  const primeira = gerarLancamentosRecorrentes(
    contrato(), [], '2026-12-11', gerarId, AGORA
  );
  const existentes = primeira.map((g) => g.lancamento);
  const editado = contrato({
    descricao: 'Assessoria RT (renomeada)',
    diaVencimento: 15,
    valor: 900,
  });
  assert.deepEqual(
    gerarLancamentosRecorrentes(editado, existentes, '2026-12-31', gerarId, AGORA),
    []
  );
});

test('§78: lançamento legado sem chave continua bloqueando a competência (fallback)', () => {
  const legado = lancamento({ id: 'legado-1', vencimento: '2026-11-10' });
  const gerados = gerarLancamentosRecorrentes(
    contrato(), [legado], '2026-12-11', gerarId, AGORA
  );
  assert.ok(!gerados.some((g) => g.competencia === '2026-11'));
});

test('§78: outro contrato do mesmo cliente gera a própria competência', () => {
  const primeira = gerarLancamentosRecorrentes(
    contrato(), [], '2026-12-11', gerarId, AGORA
  );
  const existentes = primeira.map((g) => g.lancamento);
  const outro = contrato({ id: 'contrato-2', descricao: 'Auditoria mensal' });
  const gerados = gerarLancamentosRecorrentes(
    outro, existentes, '2026-12-11', gerarId, AGORA
  );
  assert.ok(gerados.length > 0);
  assert.ok(gerados.every((g) => g.lancamento.origemContratoId === 'contrato-2'));
});
