import assert from 'node:assert/strict';
import test from 'node:test';

import type { MonitorNorma, Verificacao } from '../types/domain';
import type { VencimentoCliente } from './alertaClienteLogic';
import {
  acaoParaItemFila,
  acaoParaRotaCliente,
  acaoParaVencimento,
  alertaDeadManVigilancia,
} from './alertaRotaLogic';

const AGORA = new Date('2026-12-11T12:00:00Z');

function vencimento(parcial: Partial<VencimentoCliente>): VencimentoCliente {
  return {
    estabId: 'e1',
    clienteNome: 'Cliente Demo',
    categoria: 'alvara',
    rotulo: 'Alvará sanitário',
    data: '2026-12-20',
    dias: 9,
    estado: 'vencendo',
    ...parcial,
  };
}

function verificacao(horasAtras: number): Verificacao {
  const em = new Date(AGORA.getTime() - horasAtras * 3_600_000).toISOString();
  return {
    id: `v-${horasAtras}`,
    norma: 'rdc-anvisa-999-2026',
    resultado: 'sem_mudanca',
    detalhe: null,
    link: 'https://www.gov.br/anvisa',
    verificadoEm: em,
    por: 'job',
    criadoEm: em,
    atualizadoEm: em,
  };
}

test('vencimento: cada categoria tem ação de 1 clique com destino', () => {
  const casos: Array<[VencimentoCliente['categoria'], unknown]> = [
    ['alvara', { acao: 'abrir-cliente', estabId: 'e1', aba: 'documentos' }],
    ['aso', { acao: 'abrir-cliente', estabId: 'e1', aba: 'operacao' }],
    ['capacitacao', { acao: 'abrir-cliente', estabId: 'e1', aba: 'treinamentos' }],
    ['calibracao', { acao: 'abrir-cliente', estabId: 'e1', aba: 'operacao' }],
    ['art', { acao: 'navegar', secao: 'arts' }],
    ['exigencia', { acao: 'navegar', secao: 'exigencias' }],
    ['nc', { acao: 'abrir-cliente', estabId: 'e1', aba: 'visitas' }],
  ];
  for (const [categoria, destino] of casos) {
    const acao = acaoParaVencimento(vencimento({ categoria }));
    assert.deepEqual(acao.destino, destino, categoria);
    assert.ok(acao.rotulo.length > 0);
  }
});

test('vencimento: vencido é prioridade alta; vencendo é normal; motivo com dias', () => {
  const vencido = acaoParaVencimento(
    vencimento({ estado: 'vencido', dias: -3 })
  );
  assert.equal(vencido.prioridade, 'alta');
  assert.match(vencido.motivo, /venceu há 3 dia/);
  const hoje = acaoParaVencimento(vencimento({ dias: 0 }));
  assert.equal(hoje.prioridade, 'normal');
  assert.match(hoje.motivo, /vence hoje/);
});

test('fila a conferir: ação leva à Legislação com o motivo do item', () => {
  const norma = { id: 'm1', norma: 'rdc-anvisa-999-2026' } as MonitorNorma;
  const acao = acaoParaItemFila({
    norma,
    motivo: 'Mudança detectada na fonte oficial.',
    fonte: 'https://www.gov.br/anvisa',
    data: '2026-12-11T06:00:00Z',
  });
  assert.deepEqual(acao.destino, { acao: 'navegar', secao: 'legislacao' });
  assert.equal(acao.motivo, 'Mudança detectada na fonte oficial.');
  assert.equal(acao.prioridade, 'alta');
});

test('rota do cliente: afetado abre o cliente; incerto confirma escopo (não afirma afetado)', () => {
  const base = {
    motivos: [],
    passos: ['Conferir na fonte oficial o que muda.'],
    documentosAfetados: [],
    avisoRascunho: 'RASCUNHO',
  };
  const afetado = acaoParaRotaCliente('e1', { ...base, afetado: true, incerto: false });
  assert.deepEqual(afetado.destino, {
    acao: 'abrir-cliente',
    estabId: 'e1',
    aba: 'resumo',
  });
  const incerto = acaoParaRotaCliente('e1', { ...base, afetado: false, incerto: true });
  assert.deepEqual(incerto.destino, { acao: 'navegar', secao: 'legislacao' });
  assert.match(incerto.rotulo, /Confirmar escopo/);
});

test('dead-man: em dia (inclusive borda de 36h) não alerta', () => {
  assert.equal(alertaDeadManVigilancia([verificacao(1)], AGORA), null);
  assert.equal(alertaDeadManVigilancia([verificacao(36)], AGORA), null);
});

test('dead-man: >36h gera alerta crítico com ação para a Legislação', () => {
  const alerta = alertaDeadManVigilancia([verificacao(40)], AGORA);
  assert.ok(alerta);
  assert.equal(alerta.severidade, 'critica');
  assert.equal(alerta.nuncaVerificado, false);
  assert.equal(alerta.horasDesdeUltima, 40);
  assert.equal(alerta.limiteHoras, 36);
  assert.match(alerta.mensagem, /CRÍTICO/);
  assert.match(alerta.mensagem, /40h/);
  assert.deepEqual(alerta.acao.destino, { acao: 'navegar', secao: 'legislacao' });
  assert.equal(alerta.acao.prioridade, 'critica');
});

test('dead-man: nunca verificado é crítico, sem horas inventadas', () => {
  const alerta = alertaDeadManVigilancia([], AGORA);
  assert.ok(alerta);
  assert.equal(alerta.severidade, 'critica');
  assert.equal(alerta.nuncaVerificado, true);
  assert.equal(alerta.horasDesdeUltima, null);
  assert.match(alerta.mensagem, /nenhuma verificação/);
});

test('dead-man: vale a verificação mais recente de qualquer norma; limite customizável', () => {
  assert.equal(
    alertaDeadManVigilancia([verificacao(100), verificacao(2)], AGORA),
    null
  );
  const alerta = alertaDeadManVigilancia([verificacao(10)], AGORA, 8);
  assert.ok(alerta);
  assert.equal(alerta.limiteHoras, 8);
});
