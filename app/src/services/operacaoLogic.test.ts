import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { OperacaoRegistro } from '../types/domain';
import {
  JANELA_ALERTA_CERTIFICADO_FORNECEDOR_DIAS,
  PERIODICIDADE_MOCK_RECALL_MESES,
  PERIODICIDADE_MOCK_RECALL_ROTULO,
  alertasMockRecall,
  alertasOperacao,
  avaliarCertificadoFornecedor,
  calcularMockRecall,
  conferirLote,
  dataValidaISO,
  rotuloCertificadoFornecedor,
  validarOperacaoInput,
} from './operacaoLogic';

function reg(patch: Partial<OperacaoRegistro>): OperacaoRegistro {
  return {
    id: 'op-1',
    estabId: 'estab-1',
    tipo: 'manipulador',
    titulo: 'Manipuladora Demo',
    dados: {},
    vencimento: null,
    ativo: true,
    criadoEm: '2026-01-01T00:00:00.000Z',
    atualizadoEm: '2026-01-01T00:00:00.000Z',
    ...patch,
  };
}

describe('§75 alertasOperacao', () => {
  it('alerta ASO vencido e capacitação vencendo; ignora inativo e distante', () => {
    const alertas = alertasOperacao(
      [
        reg({ dados: { asoValidade: '2026-12-01', capacitacaoValidade: '2026-12-25' } }),
        reg({ id: 'op-2', ativo: false, dados: { asoValidade: '2026-01-01' } }),
        reg({ id: 'op-3', tipo: 'instrumento', titulo: 'Termômetro 01', vencimento: '2027-06-01' }),
      ],
      '2026-12-11'
    );
    assert.equal(alertas.length, 2);
    assert.deepEqual([alertas[0].item, alertas[0].estado, alertas[0].dias], ['ASO', 'vencido', -10]);
    assert.deepEqual([alertas[1].item, alertas[1].estado, alertas[1].dias], ['Capacitação de manipulador', 'vencendo', 14]);
  });

  it('isca com inspeção vencida e lote vencendo alertam', () => {
    const alertas = alertasOperacao(
      [
        reg({ tipo: 'isca-pragas', titulo: 'Isca 03 — depósito', dados: { proximaInspecao: '2026-12-05' } }),
        reg({ id: 'op-9', tipo: 'lote', titulo: 'Lote T-01', dados: { validade: '2026-12-20' } }),
      ],
      '2026-12-11'
    );
    assert.deepEqual(alertas.map((a) => a.tipo), ['isca-pragas', 'lote']);
  });
});

describe('§75 mock recall', () => {
  it('calcula % recuperado e tempo', () => {
    const r = calcularMockRecall({
      quantidadeTotal: 200,
      quantidadeRecuperada: 190,
      horaInicio: '09:00',
      horaFim: '10:35',
      destinosIdentificados: true,
    });
    assert.equal(r.pctRecuperado, 95);
    assert.equal(r.tempoMinutos, 95);
    assert.ok(r.leitura.includes('95%'), r.leitura);
  });

  it('alerta simulado antigo (>12 meses) só do último por cliente', () => {
    const alertas = alertasMockRecall(
      [
        reg({ tipo: 'mock-recall', titulo: 'Simulado 2025', dados: { data: '2025-01-10' } }),
        reg({ id: 'op-2', tipo: 'mock-recall', titulo: 'Simulado 2026', dados: { data: '2026-11-01' } }),
      ],
      '2026-12-11'
    );
    assert.equal(alertas.length, 0);
    const antigos = alertasMockRecall(
      [reg({ tipo: 'mock-recall', titulo: 'Simulado 2025', dados: { data: '2025-01-10' } })],
      '2026-12-11'
    );
    assert.equal(antigos.length, 1);
    assert.equal(antigos[0].estado, 'vencido');
  });
});

describe('§75 lote e validação', () => {
  it('conferirLote lista o que falta sem inventar', () => {
    const c = conferirLote({ produto: 'Filé de tilápia congelado', codigoLote: 'T-01' });
    assert.equal(c.completo, false);
    assert.ok(c.faltando.includes('origem/fornecedor (um passo atrás)'));
    assert.ok(c.faltando.includes('destinos/clientes (um passo à frente)'));
    const ok = conferirLote({
      produto: 'Filé', codigoLote: 'T-01', fornecedorNome: 'Fornecedor SISBI',
      dataProducao: '2026-12-01', validade: '2027-06-01', quantidade: 500,
      destinos: 'Mercado Demo',
    });
    assert.equal(ok.completo, true);
  });

  it('CPF é recusado (LGPD) e lote sem código é recusado', () => {
    assert.ok(validarOperacaoInput({ titulo: 'X', tipo: 'manipulador', dados: { cpf: '000' } })?.includes('CPF'));
    assert.ok(validarOperacaoInput({ titulo: 'Lote', tipo: 'lote', dados: {} })?.includes('código'));
    assert.equal(validarOperacaoInput({ titulo: 'Lote', tipo: 'lote', dados: { codigoLote: 'T-1' } }), null);
  });
});


describe('§80 mock recall anual', () => {
  it('periodicidade anual declarada como padrão do sistema/POP', () => {
    assert.equal(PERIODICIDADE_MOCK_RECALL_MESES, 12);
    assert.match(PERIODICIDADE_MOCK_RECALL_ROTULO, /anual \(12 meses\)/);
    assert.match(PERIODICIDADE_MOCK_RECALL_ROTULO, /padrão do sistema/);
  });
});

describe('certificado de fornecedor — alerta de vencimento', () => {
  const HOJE = '2026-12-13';
  const fornecedor = (patch: Partial<OperacaoRegistro>) =>
    reg({ tipo: 'fornecedor', titulo: 'Fornecedor SISBI', ...patch });

  it('janela de 60 dias: alerta a 45 dias (fora da janela geral de 30), com certificado identificado', () => {
    assert.equal(JANELA_ALERTA_CERTIFICADO_FORNECEDOR_DIAS, 60);
    const alertas = alertasOperacao(
      [
        fornecedor({
          vencimento: '2027-01-27', // 45 dias
          dados: {
            documento: 'Registro SISBI',
            certificadoNumero: '123/2026',
            certificadoEmissor: 'SIM',
            status: 'homologado',
          },
        }),
      ],
      HOJE
    );
    assert.equal(alertas.length, 1);
    assert.equal(alertas[0].estado, 'vencendo');
    assert.equal(alertas[0].dias, 45);
    assert.equal(
      alertas[0].item,
      'Certificado do fornecedor: Registro SISBI nº 123/2026 (emissor: SIM)'
    );
  });

  it('fronteiras: 60 dias alerta, 61 não; vencido e vence hoje alertam', () => {
    const em = (vencimento: string) =>
      alertasOperacao([fornecedor({ vencimento })], HOJE);
    assert.equal(em('2027-02-11').length, 1); // exatamente 60 dias
    assert.equal(em('2027-02-12').length, 0); // 61 dias: em dia
    assert.deepEqual(
      em('2026-12-01').map((a) => [a.estado, a.dias]),
      [['vencido', -12]]
    );
    assert.deepEqual(
      em(HOJE).map((a) => [a.estado, a.dias]),
      [['vencendo', 0]]
    );
    assert.match(
      avaliarCertificadoFornecedor(fornecedor({ vencimento: HOJE }), HOJE).leitura,
      /vence hoje/
    );
    assert.match(
      avaliarCertificadoFornecedor(fornecedor({ vencimento: '2026-12-01' }), HOJE).leitura,
      /cobrar o certificado renovado/
    );
  });

  it('legado sem identificação: rótulo genérico, alerta igual', () => {
    assert.equal(rotuloCertificadoFornecedor({}), 'Certificado do fornecedor');
    assert.equal(
      rotuloCertificadoFornecedor({ certificadoNumero: '9' }),
      'Certificado do fornecedor: nº 9'
    );
    const alertas = alertasOperacao([fornecedor({ vencimento: '2026-12-20' })], HOJE);
    assert.equal(alertas[0].item, 'Certificado do fornecedor');
  });

  it('suspenso e inativo não alertam vencimento (ruído)', () => {
    const vencido = { vencimento: '2026-01-01' };
    assert.equal(
      alertasOperacao(
        [fornecedor({ ...vencido, dados: { status: 'Suspenso' } })],
        HOJE
      ).length,
      0
    );
    assert.equal(
      avaliarCertificadoFornecedor(
        fornecedor({ ...vencido, dados: { status: 'suspenso — aguardando laudo' } }),
        HOJE
      ).estado,
      'suspenso'
    );
    assert.equal(
      alertasOperacao([fornecedor({ ...vencido, ativo: false })], HOJE).length,
      0
    );
  });

  it('sem validade: não inventa alerta, estado sem-validade sinaliza', () => {
    const r = fornecedor({ vencimento: null, dados: { status: 'homologado' } });
    assert.equal(alertasOperacao([r], HOJE).length, 0);
    const av = avaliarCertificadoFornecedor(r, HOJE);
    assert.equal(av.estado, 'sem-validade');
    assert.equal(av.data, null);
    assert.match(av.leitura, /Sem validade do certificado registrada/);
  });

  it('validade em dados.certificadoValidade conta; divergência vale a mais próxima', () => {
    const soDados = fornecedor({ dados: { certificadoValidade: '2026-12-20' } });
    assert.equal(avaliarCertificadoFornecedor(soDados, HOJE).data, '2026-12-20');
    const divergente = fornecedor({
      vencimento: '2027-06-01',
      dados: { certificadoValidade: '2026-12-20' },
    });
    const av = avaliarCertificadoFornecedor(divergente, HOJE);
    assert.equal(av.data, '2026-12-20');
    assert.equal(av.estado, 'vencendo');
  });

  it('data malformada/inexistente não alerta e é recusada na entrada', () => {
    assert.equal(dataValidaISO('2026-02-30'), false);
    assert.equal(dataValidaISO('2026-12-13'), true);
    assert.equal(dataValidaISO('13/12/2026'), false);
    const r = fornecedor({ vencimento: '2026-02-30' });
    assert.equal(avaliarCertificadoFornecedor(r, HOJE).estado, 'sem-validade');
    assert.match(
      validarOperacaoInput({
        titulo: 'Fornecedor', tipo: 'fornecedor', dados: {}, vencimento: '2026-02-30',
      }) ?? '',
      /data válida/
    );
    assert.match(
      validarOperacaoInput({
        titulo: 'Fornecedor', tipo: 'fornecedor',
        dados: { certificadoValidade: 'amanha' },
      }) ?? '',
      /data válida/
    );
    // Sem validade não trava o cadastro (resto é alerta, não trava).
    assert.equal(
      validarOperacaoInput({
        titulo: 'Fornecedor', tipo: 'fornecedor', dados: {}, vencimento: null,
      }),
      null
    );
    assert.equal(
      validarOperacaoInput({
        titulo: 'Fornecedor', tipo: 'fornecedor', dados: {}, vencimento: '2027-01-01',
      }),
      null
    );
  });

  it('ordenação com os demais alertas da operação (mais urgente primeiro)', () => {
    const alertas = alertasOperacao(
      [
        fornecedor({ id: 'op-forn', vencimento: '2027-01-27' }), // 45 dias
        reg({ id: 'op-aso', dados: { asoValidade: '2026-12-20' } }), // 7 dias
      ],
      HOJE
    );
    assert.deepEqual(alertas.map((a) => a.registroId), ['op-aso', 'op-forn']);
  });
});
