import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { OperacaoRegistro, Pac } from '../types/domain';
import {
  alertasFilaPos87,
  avaliarAutoInfracao,
  avaliarGrsc,
  avaliarIndicadorBea,
  avaliarPacSimplificado,
  buscarFichasIn50,
  calcularCarencia,
  FICHAS_NOTIFICACAO_IN50,
  gerarTextoPacSimplificado,
  GRSC_ITENS,
  INDICADORES_BEA,
  indicadoresBeaDoSegmento,
  PAC_SIMPLIFICADO_BLOCOS,
  validarFilaPos87,
  verificarRotulo2,
} from './filaPos87Logic';

const pac = (titulo: string, status: Pac['status'] = 'vigente'): Pac => ({
  id: titulo, estabId: 'c1', numero: 'PAC 01', titulo, descricao: null,
  versao: '00', status, dataRevisao: null, dataElaboracao: null,
  frequenciaMonitoramento: null, frequenciaVerificacao: null,
  responsavelMonitoramento: null, campoAplicacao: null,
  prazoArquivamentoMeses: 12, anexoId: null, criadoEm: '', atualizadoEm: '',
});

test('§87 PAC simplificado: 8 blocos, cobertura e faltando', () => {
  assert.equal(PAC_SIMPLIFICADO_BLOCOS.length, 8);
  const av = avaliarPacSimplificado([
    pac('Controle da água e potabilidade'),
    pac('Higienização de instalações'),
    pac('Controle de pragas', 'desatualizado'), // não cobre
  ]);
  assert.equal(av.cobertos, 2);
  assert.equal(av.pct, 25);
  assert.ok(av.faltando.includes('Controle de pragas'));
  const texto = gerarTextoPacSimplificado('Cliente X', [], 'SIM');
  assert.match(texto, /\[preencher/);
  assert.match(texto, /CRMV-RS 25629/);
  assert.doesNotMatch(texto, /Quali AC/);
});

test('§87 auto de infração: estados do prazo', () => {
  assert.equal(avaliarAutoInfracao({}, '2026-12-11').estado, 'sem-prazo');
  assert.equal(
    avaliarAutoInfracao({ prazoDefesa: '2026-12-20', dataRecebimento: '2026-12-01' }, '2026-12-11').estado,
    'metade',
  );
  assert.equal(avaliarAutoInfracao({ prazoDefesa: '2026-12-12' }, '2026-12-11').estado, 'critico');
  assert.equal(avaliarAutoInfracao({ prazoDefesa: '2026-12-01' }, '2026-12-11').estado, 'vencido');
  assert.equal(
    avaliarAutoInfracao({ prazoDefesa: '2026-12-01', protocoloDefesa: '123' }, '2026-12-11').estado,
    'protocolado',
  );
});

test('§87 antimicrobiano: carência calculada, destino antes bloqueia leitura', () => {
  const em = calcularCarencia(
    { dataUltimaAplicacao: '2026-12-01', carenciaDias: 21 },
    '2026-12-11',
  );
  assert.equal(em.estado, 'em-carencia');
  assert.equal(em.dataLiberacao, '2026-12-22');
  assert.equal(em.diasRestantes, 11);
  const lib = calcularCarencia(
    { dataUltimaAplicacao: '2026-11-01', carenciaDias: 21 },
    '2026-12-11',
  );
  assert.equal(lib.estado, 'liberado');
  const antes = calcularCarencia(
    { dataUltimaAplicacao: '2026-12-01', carenciaDias: 21, dataDestinoPrevista: '2026-12-15' },
    '2026-12-11',
  );
  assert.equal(antes.estado, 'destino-antes-da-liberacao');
  assert.equal(calcularCarencia({}, '2026-12-11').estado, 'sem-dados');
});

test('§87 dose é recusada; validações mínimas', () => {
  assert.match(
    validarFilaPos87({ tipo: 'antimicrobiano-lote', dados: { codigoLote: 'L1', doseMgKg: 10 } }) ?? '',
    /Dose não/,
  );
  assert.match(validarFilaPos87({ tipo: 'auto-infracao', dados: {} }) ?? '', /órgão/);
  assert.equal(
    validarFilaPos87({ tipo: 'antimicrobiano-lote', dados: { codigoLote: 'L1', carenciaDias: 21 } }),
    null,
  );
});

test('§87 BEA: indicadores por segmento e meta da RT', () => {
  assert.ok(INDICADORES_BEA.length >= 10);
  for (const seg of ['granja-aves', 'granja-suinos', 'propriedade-leiteira', 'abate'] as const) {
    assert.ok(indicadoresBeaDoSegmento(seg).length >= 2, seg);
  }
  assert.equal(avaliarIndicadorBea(3, 5, 'maximo').estado, 'dentro-da-meta');
  assert.match(avaliarIndicadorBea(9, 5, 'maximo').leitura, /não é NC legal/);
  assert.equal(avaliarIndicadorBea(null, 5, 'maximo').estado, 'sem-dados');
});

test('§87 rótulo 2.0: alegações, trans, saúde e RDC 54 revogada', () => {
  const achados = verificarRotulo2(
    'Fonte de fibras. Zero gordura trans. Previne doenças! Conforme RDC 54/2012.',
  );
  const tipos = achados.map((a) => a.tipo);
  assert.ok(tipos.includes('alegacao-nutricional'));
  assert.ok(tipos.includes('gordura-trans'));
  assert.ok(tipos.includes('alegacao-saude'));
  assert.ok(tipos.includes('norma-revogada'));
  assert.equal(verificarRotulo2('Filé de tilápia congelado. Peso líq. 1 kg.').length, 0);
  assert.ok(verificarRotulo2('Produto light').some((a) => a.tipo === 'light-sem-referencia'));
});

test('§87 GRSC: completude e validade do certificado', () => {
  assert.equal(GRSC_ITENS.length, 15);
  const parcial = avaliarGrsc({ itens: { certificado: true, art: true } }, '2026-12-11');
  assert.equal(parcial.feitos, 2);
  assert.equal(parcial.faltando.length, 13);
  const vencendo = avaliarGrsc({ itens: {}, validadeCertificado: '2027-01-15' }, '2026-12-11');
  assert.match(vencendo.leitura, /vence em 35 dia/);
});

test('§87 IN 50/2013: fichas com lista, prazo 24h e busca', () => {
  assert.ok(FICHAS_NOTIFICACAO_IN50.length >= 18);
  assert.ok(FICHAS_NOTIFICACAO_IN50.every((f) => /24h/.test(f.prazo)));
  assert.ok(buscarFichasIn50('suína africana').length === 1);
  assert.ok(buscarFichasIn50('aves').length >= 4);
  assert.equal(buscarFichasIn50('').length, FICHAS_NOTIFICACAO_IN50.length);
});

test('§87 alertas derivados: defesa, carência e GRSC', () => {
  const reg = (tipo: OperacaoRegistro['tipo'], dados: Record<string, unknown>): OperacaoRegistro => ({
    id: tipo, estabId: 'c1', tipo, titulo: tipo, dados, vencimento: null,
    ativo: true, criadoEm: '', atualizadoEm: '',
  });
  const alertas = alertasFilaPos87(
    [
      reg('auto-infracao', { orgao: 'SIM', prazoDefesa: '2026-12-12' }),
      reg('antimicrobiano-lote', { codigoLote: 'L1', dataUltimaAplicacao: '2026-12-01', carenciaDias: 21, dataDestinoPrevista: '2026-12-15' }),
      reg('grsc-dossie', { validadeCertificado: '2027-02-01' }),
      reg('auto-infracao', { orgao: 'SIM', prazoDefesa: '2027-06-01' }),
    ],
    '2026-12-11',
  );
  assert.equal(alertas.length, 3);
});
