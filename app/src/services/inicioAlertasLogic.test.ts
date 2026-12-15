import test from 'node:test';
import assert from 'node:assert/strict';
import { acaoPrimariaDoAlerta } from './inicioAlertasLogic';

// Onda §62, frente C (item 5): ação primária de cada alerta da Início.
// Decisão testada aqui: vencido e vencendo têm o mesmo rótulo e destino
// (a ação que resolve é a mesma; a urgência fica no selo da linha).

test('(§62) validade de anexo: "Renovar documento" abre o cliente na aba checklist', () => {
  for (const status of ['vencido', 'vencendo'] as const) {
    assert.deepEqual(
      acaoPrimariaDoAlerta({ tipo: 'validade-anexo', estabId: 'estab-1', status }),
      {
        rotulo: 'Renovar documento',
        destino: { acao: 'abrir-cliente', estabId: 'estab-1', aba: 'checklist' },
      }
    );
  }
});

test('(§62) validade de checklist: "Atualizar checklist" abre o cliente na aba checklist', () => {
  for (const status of ['vencido', 'vencendo'] as const) {
    assert.deepEqual(
      acaoPrimariaDoAlerta({ tipo: 'validade-checklist', estabId: 'estab-2', status }),
      {
        rotulo: 'Atualizar checklist',
        destino: { acao: 'abrir-cliente', estabId: 'estab-2', aba: 'checklist' },
      }
    );
  }
});

test('(§62) exigência com prazo: "Responder exigência" abre a exigência', () => {
  for (const status of ['vencido', 'vence_hoje', 'vencendo'] as const) {
    assert.deepEqual(
      acaoPrimariaDoAlerta({ tipo: 'exigencia-prazo', exigenciaId: 'exig-1', status }),
      {
        rotulo: 'Responder exigência',
        destino: { acao: 'abrir-exigencia', exigenciaId: 'exig-1' },
      }
    );
  }
});

test('(§62) verificação de eficácia: "Registrar verificação" abre a RNC da visita/NC', () => {
  for (const estado of ['vencida', 'vencendo'] as const) {
    assert.deepEqual(
      acaoPrimariaDoAlerta({
        tipo: 'verificacao-eficacia',
        visitaId: 'visita-1',
        ncId: 'nc-1',
        estado,
      }),
      {
        rotulo: 'Registrar verificação',
        destino: { acao: 'abrir-rnc', visitaId: 'visita-1', ncId: 'nc-1' },
      }
    );
  }
});

test('(§62) verificação diária de normas: "Revisar normas" navega para Legislação, qualquer motivo', () => {
  for (const motivo of [
    'mudanca-pendente',
    'falha',
    'atraso',
    'nunca-verificado',
  ] as const) {
    assert.deepEqual(acaoPrimariaDoAlerta({ tipo: 'verificacao-normas', motivo }), {
      rotulo: 'Revisar normas',
      destino: { acao: 'navegar', secao: 'legislacao' },
    });
  }
});
