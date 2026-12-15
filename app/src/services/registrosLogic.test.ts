import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { OperacaoRegistro } from '../types/domain';
import {
  PRESETS_LIMITE,
  avaliarTemperatura,
  equipamentosSemRegistro,
  filaPropostasNc,
  gerarCsvFormulario,
  lerLimite,
  limitePronto,
  montarDadosTemperatura,
  montarDecisaoPropostaNc,
  precisaPropostaNc,
  recalcularAvaliacao,
  registrosDoDia,
  registrosDoMes,
  validarRegistroDiario,
  destinoPadraoNc,
  lerAgendaF01,
  momentosEsperadosF01,
  type LimiteEquipamento,
} from './registrosLogic';
import { gerarFaixaDias } from './interacaoPlanilhas';

function reg(patch: Partial<OperacaoRegistro>): OperacaoRegistro {
  return {
    id: 'op-1',
    estabId: 'estab-1',
    tipo: 'equipamento',
    titulo: 'Câmara de congelados 01 (demonstração)',
    dados: {},
    vencimento: null,
    ativo: true,
    criadoEm: '2026-12-01T00:00:00.000Z',
    atualizadoEm: '2026-12-01T00:00:00.000Z',
    ...patch,
  };
}

const limiteCongeladoConfirmado: LimiteEquipamento = {
  limiteMin: null,
  limiteMax: -18,
  limiteMinExclusivo: false,
  limiteMaxExclusivo: false,
  fonteLimite: 'RDC ANVISA 216/2004, item 4.8.16',
  limiteConfirmado: true,
};

describe('§76 F01 avaliação de limite (§62)', () => {
  it('sem limite/fonte/confirmação nunca é Conforme', () => {
    assert.equal(
      avaliarTemperatura(-25, { ...limiteCongeladoConfirmado, limiteMax: null }),
      'sem-limite-confirmado'
    );
    assert.equal(
      avaliarTemperatura(-25, { ...limiteCongeladoConfirmado, fonteLimite: null }),
      'sem-limite-confirmado'
    );
    assert.equal(
      avaliarTemperatura(-25, { ...limiteCongeladoConfirmado, fonteLimite: '[confirmar]' }),
      'sem-limite-confirmado'
    );
    assert.equal(
      avaliarTemperatura(-25, { ...limiteCongeladoConfirmado, limiteConfirmado: false }),
      'sem-limite-confirmado'
    );
  });

  it('congelado ≤ −18: −18 conforme, −17,9 não conforme', () => {
    assert.equal(avaliarTemperatura(-18, limiteCongeladoConfirmado), 'conforme');
    assert.equal(avaliarTemperatura(-17.9, limiteCongeladoConfirmado), 'nao-conforme');
  });

  it('limites exclusivos da RDC 216: refrigerado < 5 e quente > 60', () => {
    const refrig: LimiteEquipamento = {
      limiteMin: null, limiteMax: 5, limiteMinExclusivo: false,
      limiteMaxExclusivo: true, fonteLimite: 'RDC 216/2004 item 4.8.16', limiteConfirmado: true,
    };
    assert.equal(avaliarTemperatura(4.9, refrig), 'conforme');
    assert.equal(avaliarTemperatura(5, refrig), 'nao-conforme');
    const quente: LimiteEquipamento = {
      limiteMin: 60, limiteMax: null, limiteMinExclusivo: true,
      limiteMaxExclusivo: false, fonteLimite: 'RDC 216/2004 item 4.8.15', limiteConfirmado: true,
    };
    assert.equal(avaliarTemperatura(60, quente), 'nao-conforme');
    assert.equal(avaliarTemperatura(60.1, quente), 'conforme');
  });

  it('faixa mín/máx e faixa invertida não julga', () => {
    const faixa: LimiteEquipamento = {
      limiteMin: 2, limiteMax: 8, limiteMinExclusivo: false,
      limiteMaxExclusivo: false, fonteLimite: 'POP do cliente [exemplo demo]', limiteConfirmado: true,
    };
    assert.equal(avaliarTemperatura(1.9, faixa), 'nao-conforme');
    assert.equal(avaliarTemperatura(5, faixa), 'conforme');
    assert.equal(avaliarTemperatura(8.1, faixa), 'nao-conforme');
    assert.equal(limitePronto({ ...faixa, limiteMin: 9 }), false);
  });

  it('presets nascem não confirmados e com [confirmar] de escopo', () => {
    for (const preset of PRESETS_LIMITE) {
      assert.equal(preset.limite.limiteConfirmado, false);
      assert.match(preset.limite.fonteLimite ?? '', /RDC ANVISA 216\/2004/);
      assert.match(preset.limite.fonteLimite ?? '', /\[confirmar/);
      assert.equal(limitePronto(preset.limite), false);
    }
  });

  it('snapshot: editar valor recalcula pelo limite do lançamento, não do equipamento', () => {
    const equip = reg({
      dados: {
        tipoEquipamento: 'câmara', setor: 'Armazenamento',
        limiteMax: -18, fonteLimite: 'RDC 216/2004 item 4.8.16', limiteConfirmado: true,
      },
    });
    const dados = montarDadosTemperatura({
      equipamento: equip, data: '2026-12-11', hora: '08:00', valor: -20, responsavel: 'Demo',
    });
    assert.equal(dados['avaliacao'], 'conforme');
    // Equipamento depois relaxa o limite; o lançamento antigo não muda.
    const editado = { ...dados, valor: -10 };
    assert.equal(recalcularAvaliacao(editado), 'nao-conforme');
    assert.equal(lerLimite(editado).limiteMax, -18);
  });
});

describe('§76 NC proposta (§63)', () => {
  const tempFora = reg({
    id: 'temp-1', tipo: 'registro-temperatura', titulo: 'F01 Câmara 01',
    dados: {
      data: '2026-12-10', hora: '08:00', valor: -10, avaliacao: 'nao-conforme',
      equipamentoNome: 'Câmara 01', limiteMax: -18,
      fonteLimite: 'RDC 216/2004', limiteConfirmado: true, responsavel: 'Demo',
    },
  });
  const recebimentoRecusado = reg({
    id: 'rec-1', tipo: 'registro-recebimento', titulo: 'F04 filé',
    dados: {
      data: '2026-12-10', produto: 'Filé de tilápia (demo)',
      fornecedorNome: 'Fornecedor demo', decisao: 'recusado', responsavel: 'Demo',
    },
  });
  const tempOk = reg({
    id: 'temp-2', tipo: 'registro-temperatura',
    dados: { data: '2026-12-10', valor: -20, avaliacao: 'conforme', responsavel: 'Demo' },
  });

  it('fora do limite e recusa propõem; conforme e sem-limite não', () => {
    assert.equal(precisaPropostaNc(tempFora), true);
    assert.equal(precisaPropostaNc(recebimentoRecusado), true);
    assert.equal(precisaPropostaNc(tempOk), false);
    assert.equal(
      precisaPropostaNc(reg({
        tipo: 'registro-temperatura',
        dados: { avaliacao: 'sem-limite-confirmado' },
      })),
      false
    );
    assert.equal(
      precisaPropostaNc(reg({
        tipo: 'registro-higienizacao',
        dados: { verificacao: 'nao-conforme' },
      })),
      true
    );
  });

  it('fila é derivada e decisão da RT (confirmar/descartar) tira da fila', () => {
    const fila = filaPropostasNc([tempFora, recebimentoRecusado, tempOk]);
    assert.equal(fila.length, 2);
    assert.match(fila[0].descricao, /F01|F04/);
    const decisao = montarDecisaoPropostaNc(fila[0], 'confirmada', 'RT Demo', '2026-12-11');
    assert.equal(decisao.tipo, 'proposta-nc');
    const gravada = reg({ id: 'nc-1', tipo: 'proposta-nc', dados: decisao.dados });
    assert.equal(filaPropostasNc([tempFora, recebimentoRecusado, gravada]).length, 1);
    const descarte = montarDecisaoPropostaNc(fila[1], 'descartada', 'RT Demo', '2026-12-11');
    const gravada2 = reg({ id: 'nc-2', tipo: 'proposta-nc', dados: descarte.dados });
    assert.equal(filaPropostasNc([tempFora, recebimentoRecusado, gravada, gravada2]).length, 0);
  });
});

describe('§76 faixa de 7 dias, dia e alertas', () => {
  it('faixa tem 7 dias com hoje no meio (padrão §44)', () => {
    const faixa = gerarFaixaDias(new Date(2026, 11, 11));
    assert.equal(faixa.length, 7);
    assert.equal(faixa[3].iso, '2026-12-11');
    assert.equal(faixa[3].ehHoje, true);
  });

  it('registrosDoDia filtra tipo/data/cliente e ordena por hora', () => {
    const regs = [
      reg({ id: 'a', tipo: 'registro-temperatura', dados: { data: '2026-12-11', hora: '14:00' } }),
      reg({ id: 'b', tipo: 'registro-temperatura', dados: { data: '2026-12-11', hora: '08:00' } }),
      reg({ id: 'c', tipo: 'registro-temperatura', estabId: 'outro', dados: { data: '2026-12-11', hora: '07:00' } }),
      reg({ id: 'd', tipo: 'registro-temperatura', dados: { data: '2026-12-10', hora: '08:00' } }),
    ];
    assert.deepEqual(
      registrosDoDia(regs, 'registro-temperatura', '2026-12-11', 'estab-1').map((r) => r.id),
      ['b', 'a']
    );
  });

  it('equipamento sem registro em dia fechado alerta; cadastrado hoje não', () => {
    const equip = reg({ id: 'eq-1', criadoEm: '2026-12-01T00:00:00.000Z' });
    const novo = reg({ id: 'eq-2', titulo: 'Freezer novo', criadoEm: '2026-12-11T08:00:00.000Z' });
    const emDia = reg({ id: 'eq-3', titulo: 'Geladeira', criadoEm: '2026-12-01T00:00:00.000Z' });
    const lanc = reg({
      id: 't-1', tipo: 'registro-temperatura',
      dados: { equipamentoId: 'eq-3', data: '2026-12-10', valor: 3, responsavel: 'Demo' },
    });
    const alertas = equipamentosSemRegistro([equip, novo, emDia, lanc], '2026-12-11');
    // §80: eq-3 fez 1 de 2 (entrada sem saída) → também alerta.
    assert.deepEqual(alertas.map((a) => a.equipamentoId), ['eq-1', 'eq-3']);
    assert.equal(alertas[0].ultimoRegistro, null);
    assert.equal(alertas[1].faltantesOntem, 1);
  });
});

describe('§76 exportação do mês', () => {
  const regs = [
    reg({
      id: 't-1', tipo: 'registro-temperatura',
      dados: {
        data: '2026-12-02', hora: '08:00', equipamentoNome: 'Câmara 01', setor: 'Estoque',
        valor: -19.5, limiteMax: -18, fonteLimite: 'RDC 216/2004', limiteConfirmado: true,
        avaliacao: 'conforme', responsavel: 'Demo',
      },
    }),
    reg({
      id: 't-2', tipo: 'registro-temperatura',
      dados: {
        data: '2026-11-30', hora: '08:00', equipamentoNome: 'Câmara 01',
        valor: -19, avaliacao: 'conforme', responsavel: 'Demo',
      },
    }),
    reg({
      id: 't-3', tipo: 'registro-temperatura', estabId: 'outro',
      dados: { data: '2026-12-03', valor: -19, avaliacao: 'conforme', responsavel: 'Demo' },
    }),
  ];

  it('registrosDoMes filtra mês e cliente', () => {
    assert.deepEqual(
      registrosDoMes(regs, 'registro-temperatura', '2026-12', 'estab-1').map((r) => r.id),
      ['t-1']
    );
  });

  it('CSV pt-BR com BOM, ponto e vírgula e decimal vírgula', () => {
    const csv = gerarCsvFormulario(regs, 'registro-temperatura', '2026-12', 'estab-1');
    assert.ok(csv.startsWith('\uFEFFData;Hora;Equipamento'));
    assert.match(csv, /02\/12\/2026;08:00;Câmara 01;Estoque;-19,5;≤ -18,0 °C;RDC 216\/2004;Conforme;Demo/);
    assert.equal(csv.trim().split('\r\n').length, 2);
  });
});

describe('§76 validação', () => {
  it('lançamento exige data e responsável; recebimento exige decisão', () => {
    assert.match(
      validarRegistroDiario({ tipo: 'registro-temperatura', dados: {} }) ?? '',
      /data/
    );
    assert.match(
      validarRegistroDiario({
        tipo: 'registro-recebimento',
        dados: { data: '2026-12-11', responsavel: 'Demo', produto: 'Filé demo' },
      }) ?? '',
      /decisão/
    );
    assert.equal(
      validarRegistroDiario({
        tipo: 'registro-recebimento',
        dados: {
          data: '2026-12-11', responsavel: 'Demo', produto: 'Filé demo', decisao: 'aceito',
        },
      }),
      null
    );
  });

  it('equipamento não confirma limite sem fonte real', () => {
    assert.match(
      validarRegistroDiario({
        tipo: 'equipamento',
        dados: {
          tipoEquipamento: 'freezer', limiteMax: -18,
          fonteLimite: '[confirmar]', limiteConfirmado: true,
        },
      }) ?? '',
      /fonte/
    );
  });
});


describe('§80 respostas da Marci', () => {
  it('F01 padrão 2×/dia entrada/saída; gravado manda; horários configuráveis', () => {
    assert.deepEqual(lerAgendaF01({}), {
      frequenciaDia: 2,
      horarioEntrada: '08:00',
      horarioSaida: '17:00',
    });
    assert.deepEqual(momentosEsperadosF01(lerAgendaF01({})), [
      'entrada (08:00)',
      'saída (17:00)',
    ]);
    const custom = lerAgendaF01({ frequenciaDia: 3, horarioEntrada: '07:30', horarioSaida: '18:15' });
    assert.equal(custom.frequenciaDia, 3);
    assert.equal(custom.horarioEntrada, '07:30');
  });

  it('dia fechado com 1 de 2 lançamentos alerta faltante (entrada/saída)', () => {
    const equip = reg({ id: 'eq-1', tipo: 'equipamento', dados: { tipoEquipamento: 'freezer' } });
    const lanc = reg({
      id: 'l-1',
      tipo: 'registro-temperatura',
      dados: { equipamentoId: 'eq-1', data: '2026-12-10', hora: '08:05', valor: -19 },
    });
    const alertas = equipamentosSemRegistro([equip, lanc], '2026-12-11');
    assert.equal(alertas.length, 1);
    assert.equal(alertas[0].registrosOntem, 1);
    assert.equal(alertas[0].faltantesOntem, 1);
    const lanc2 = reg({
      id: 'l-2',
      tipo: 'registro-temperatura',
      dados: { equipamentoId: 'eq-1', data: '2026-12-10', hora: '17:02', valor: -18.5 },
    });
    assert.equal(equipamentosSemRegistro([equip, lanc, lanc2], '2026-12-11').length, 0);
  });

  it('preset RDC 216 declara escopo e fora-do-escopo (indústria/SIM/pescado)', () => {
    for (const preset of PRESETS_LIMITE) {
      assert.match(preset.escopo, /Serviços de alimentação/);
      assert.match(preset.foraDoEscopo, /SIM\/SIE\/SIF/);
      assert.match(preset.foraDoEscopo, /não afirma conformidade/);
    }
  });

  it('NC pelo papel: fiscal → RNC formal; assessoria → aviso (padrão)', () => {
    assert.equal(destinoPadraoNc('fiscal'), 'rnc-formal');
    assert.equal(destinoPadraoNc('assessoria'), 'aviso-assessoria');
    const proposta = {
      origemId: 'l-1',
      estabId: 'estab-1',
      formulario: 'F01',
      titulo: 'Câmara',
      descricao: 'fora do limite',
      data: '2026-12-10',
    };
    const fiscal = montarDecisaoPropostaNc(proposta, 'confirmada', 'Marci', '2026-12-11', undefined, 'fiscal');
    assert.equal(fiscal.dados['destino'], 'rnc-formal');
    assert.match(fiscal.titulo, /RNC formal/);
    const assessoria = montarDecisaoPropostaNc(proposta, 'confirmada', 'Marci', '2026-12-11');
    assert.equal(assessoria.dados['contexto'], 'assessoria');
    assert.equal(assessoria.dados['destino'], 'aviso-assessoria');
    // troca manual respeitada
    const manual = montarDecisaoPropostaNc(
      proposta, 'confirmada', 'Marci', '2026-12-11', undefined, 'assessoria', 'rnc-formal'
    );
    assert.equal(manual.dados['destino'], 'rnc-formal');
    assert.ok(
      validarRegistroDiario({ tipo: 'proposta-nc', dados: { origemRegistroId: 'l-1', status: 'confirmada', contexto: 'x' } })
    );
  });
});
