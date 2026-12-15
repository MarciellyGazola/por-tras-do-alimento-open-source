import test from 'node:test';
import assert from 'node:assert/strict';

import {
  alertaJobAtrasado,
  classificarFonte,
  deveSalvarUrlFonteNaNorma,
  exigeLinkParaResultado,
  formatarNomeNorma,
  montarVerificacaoJob,
  podeMarcarVigente,
  resumoFontes,
  resumoVerificacaoHonesto,
  rotuloResultado,
  rotuloStatusMonitor,
  statusFontePorNorma,
  validarPayloadJob,
} from './legislacaoLogic';
import { mapMonitorNorma } from './mappers';
import type {
  MonitorNorma,
  MonitorNormaRow,
  Verificacao,
  VerificacaoResultado,
} from '../types/domain';

test('podeMarcarVigente: bloqueado sem URL da fonte oficial', () => {
  assert.equal(podeMarcarVigente({ urlFonte: null }), false);
  assert.equal(podeMarcarVigente({ urlFonte: '' }), false);
  assert.equal(podeMarcarVigente({ urlFonte: '   ' }), false);
});

test('podeMarcarVigente: liberado com URL da fonte oficial', () => {
  assert.equal(
    podeMarcarVigente({
      urlFonte: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/d9013.htm',
    }),
    true,
  );
});

test('exigeLinkParaResultado: mudança e falha exigem link; sem mudança não', () => {
  assert.equal(exigeLinkParaResultado('mudanca'), true);
  assert.equal(exigeLinkParaResultado('falha'), true);
  assert.equal(exigeLinkParaResultado('sem_mudanca'), false);
});

test('deveSalvarUrlFonteNaNorma: link informado vira fonte oficial só quando a norma não tem URL', () => {
  assert.equal(deveSalvarUrlFonteNaNorma(null, 'https://www.in.gov.br/...'), true);
  assert.equal(deveSalvarUrlFonteNaNorma(undefined, 'https://www.in.gov.br/...'), true);
  assert.equal(deveSalvarUrlFonteNaNorma('', 'https://www.in.gov.br/...'), true);
  // Norma que já tem URL nunca é sobrescrita.
  assert.equal(
    deveSalvarUrlFonteNaNorma('https://www.planalto.gov.br/...', 'https://www.in.gov.br/...'),
    false,
  );
  // Sem link informado, nada a salvar.
  assert.equal(deveSalvarUrlFonteNaNorma(null, null), false);
  assert.equal(deveSalvarUrlFonteNaNorma(null, ''), false);
  assert.equal(deveSalvarUrlFonteNaNorma(null, '   '), false);
});

test('rotuloResultado: rótulos exatos', () => {
  assert.equal(rotuloResultado('sem_mudanca'), 'Sem mudança');
  assert.equal(rotuloResultado('mudanca'), 'Mudança detectada');
  assert.equal(rotuloResultado('falha'), 'Falha na consulta');
});

test('rotuloStatusMonitor: mesmo texto do status', () => {
  assert.equal(rotuloStatusMonitor('a conferir'), 'a conferir');
  assert.equal(rotuloStatusMonitor('vigente'), 'vigente');
  assert.equal(rotuloStatusMonitor('revogada'), 'revogada');
});

// ============================================================================
// VERIFICAÇÃO DIÁRIA — lógica de detecção + estado da fonte (Q9 ABERTA)
// ============================================================================

const AGORA = new Date('2026-12-10T12:00:00.000Z');

function isoHorasAtras(horas: number): string {
  return new Date(AGORA.getTime() - horas * 3_600_000).toISOString();
}

function verificacao(
  norma: string,
  resultado: VerificacaoResultado,
  verificadoEm: string
): Verificacao {
  return {
    id: `verif-${norma}-${resultado}-${verificadoEm}`,
    norma,
    resultado,
    detalhe: null,
    link: null,
    verificadoEm,
    por: 'demo',
    criadoEm: verificadoEm,
    atualizadoEm: verificadoEm,
  };
}

function normaMonitor(
  norma: string,
  urlFonte: string | null
): Pick<MonitorNorma, 'norma' | 'urlFonte'> {
  return { norma, urlFonte };
}

const URL_FONTE = 'https://www.in.gov.br/en/web/dou/-/resolucao-rdc-n-727-de-1-de-julho-de-2022-413249279';

test('classificarFonte: sem urlFonte → sem_fonte (vence até erro)', () => {
  assert.equal(
    classificarFonte({ urlFonte: null, hashAnterior: 'a', hashNovo: 'b' }),
    'sem_fonte'
  );
  assert.equal(
    classificarFonte({ urlFonte: '   ', hashAnterior: null, hashNovo: 'x' }),
    'sem_fonte'
  );
  assert.equal(
    classificarFonte({ hashAnterior: 'a', hashNovo: 'b', erro: true }),
    'sem_fonte'
  );
});

test('classificarFonte: erro na consulta → falha', () => {
  assert.equal(
    classificarFonte({ urlFonte: URL_FONTE, hashAnterior: 'a', hashNovo: 'a', erro: true }),
    'falha'
  );
});

test('classificarFonte: nenhum hash obtido, sem erro explícito → falha', () => {
  assert.equal(
    classificarFonte({ urlFonte: URL_FONTE, hashAnterior: 'a', hashNovo: null }),
    'falha'
  );
});

test('classificarFonte: primeira verificação é linha de base, nunca mudança', () => {
  assert.equal(
    classificarFonte({ urlFonte: URL_FONTE, hashAnterior: null, hashNovo: 'abc123' }),
    'sem_mudanca'
  );
});

test('classificarFonte: hash diferente → mudanca; hash igual → sem_mudanca', () => {
  assert.equal(
    classificarFonte({ urlFonte: URL_FONTE, hashAnterior: 'aaa', hashNovo: 'bbb' }),
    'mudanca'
  );
  assert.equal(
    classificarFonte({ urlFonte: URL_FONTE, hashAnterior: 'aaa', hashNovo: 'aaa' }),
    'sem_mudanca'
  );
});

test('statusFontePorNorma: sem urlFonte → sem_fonte, mesmo com verificações', () => {
  const vs = [verificacao('rdc-216', 'sem_mudanca', isoHorasAtras(1))];
  assert.equal(statusFontePorNorma(normaMonitor('rdc-216', null), vs, AGORA), 'sem_fonte');
});

test('statusFontePorNorma: sem nenhuma verificação → sem_verificacao', () => {
  assert.equal(
    statusFontePorNorma(normaMonitor('rdc-216', URL_FONTE), [], AGORA),
    'sem_verificacao'
  );
});

test('statusFontePorNorma: última falha → falha; última mudança → mudanca_pendente', () => {
  const norma = normaMonitor('rdc-216', URL_FONTE);
  assert.equal(
    statusFontePorNorma(norma, [verificacao('rdc-216', 'falha', isoHorasAtras(1))], AGORA),
    'falha'
  );
  assert.equal(
    statusFontePorNorma(norma, [verificacao('rdc-216', 'mudanca', isoHorasAtras(1))], AGORA),
    'mudanca_pendente'
  );
});

test('statusFontePorNorma: sem_mudanca recente → em_dia; borda exata de 36h', () => {
  const norma = normaMonitor('rdc-216', URL_FONTE);
  assert.equal(
    statusFontePorNorma(norma, [verificacao('rdc-216', 'sem_mudanca', isoHorasAtras(1))], AGORA),
    'em_dia'
  );
  // 36h cravadas ainda é em_dia.
  assert.equal(
    statusFontePorNorma(norma, [verificacao('rdc-216', 'sem_mudanca', isoHorasAtras(36))], AGORA),
    'em_dia'
  );
});

test('statusFontePorNorma: sem_mudanca além de 36h → atrasada', () => {
  const norma = normaMonitor('rdc-216', URL_FONTE);
  // 36h + 1 segundo já é atrasada (borda exata).
  const borda = new Date(AGORA.getTime() - 36 * 3_600_000 - 1_000).toISOString();
  assert.equal(
    statusFontePorNorma(norma, [verificacao('rdc-216', 'sem_mudanca', borda)], AGORA),
    'atrasada'
  );
  assert.equal(
    statusFontePorNorma(norma, [verificacao('rdc-216', 'sem_mudanca', isoHorasAtras(37))], AGORA),
    'atrasada'
  );
});

test('statusFontePorNorma: só vale a verificação mais recente da própria norma', () => {
  const norma = normaMonitor('rdc-216', URL_FONTE);
  // Falha antiga + sem_mudanca recente → em_dia (a falha não pesa mais).
  const vs = [
    verificacao('rdc-216', 'falha', isoHorasAtras(100)),
    verificacao('rdc-216', 'sem_mudanca', isoHorasAtras(1)),
    // Verificação recente de OUTRA norma não conta para esta.
    verificacao('portaria-1712', 'falha', isoHorasAtras(1)),
  ];
  assert.equal(statusFontePorNorma(norma, vs, AGORA), 'em_dia');
});

test('alertaJobAtrasado: em dia → null (inclusive na borda de 36h)', () => {
  assert.equal(
    alertaJobAtrasado([verificacao('rdc-216', 'sem_mudanca', isoHorasAtras(1))], AGORA),
    null
  );
  assert.equal(
    alertaJobAtrasado([verificacao('rdc-216', 'sem_mudanca', isoHorasAtras(36))], AGORA),
    null
  );
});

test('alertaJobAtrasado: atrasado → horas desde a última, nuncaVerificado false', () => {
  const alerta = alertaJobAtrasado(
    [verificacao('rdc-216', 'sem_mudanca', isoHorasAtras(40))],
    AGORA
  );
  assert.notEqual(alerta, null);
  assert.equal(alerta?.horasDesdeUltima, 40);
  assert.equal(alerta?.nuncaVerificado, false);
});

test('alertaJobAtrasado: nunca verificado → nuncaVerificado true', () => {
  const alerta = alertaJobAtrasado([], AGORA);
  assert.notEqual(alerta, null);
  assert.equal(alerta?.nuncaVerificado, true);
  assert.equal(alerta?.horasDesdeUltima, Infinity);
});

test('alertaJobAtrasado: é GLOBAL — vale a verificação mais recente de qualquer norma; limite customizável', () => {
  const vs = [
    verificacao('rdc-216', 'sem_mudanca', isoHorasAtras(100)),
    verificacao('portaria-1712', 'falha', isoHorasAtras(1)),
  ];
  // A mais recente (1h) está em dia → null, mesmo com outra norma há 100h.
  assert.equal(alertaJobAtrasado(vs, AGORA), null);
  // Com limite de 24h, uma verificação de 40h já é atraso.
  assert.notEqual(
    alertaJobAtrasado([verificacao('rdc-216', 'sem_mudanca', isoHorasAtras(40))], AGORA, 24),
    null
  );
  assert.equal(
    alertaJobAtrasado([verificacao('rdc-216', 'sem_mudanca', isoHorasAtras(40))], AGORA, 48),
    null
  );
});

test('montarVerificacaoJob: sem_mudanca não exige link; payload nunca inclui status', () => {
  const payload = montarVerificacaoJob({
    norma: 'rdc-216',
    resultado: 'sem_mudanca',
    detalhe: 'Nada mudou.',
    por: 'job',
  });
  assert.equal(payload.norma, 'rdc-216');
  assert.equal(payload.resultado, 'sem_mudanca');
  assert.equal(payload.link, null);
  assert.equal('status' in payload, false);
});

test('montarVerificacaoJob: mudanca e falha exigem link', () => {
  assert.throws(
    () => montarVerificacaoJob({ norma: 'rdc-216', resultado: 'mudanca' }),
    /link da fonte oficial/
  );
  assert.throws(
    () => montarVerificacaoJob({ norma: 'rdc-216', resultado: 'falha', link: '   ' }),
    /link da fonte oficial/
  );
  const payload = montarVerificacaoJob({
    norma: 'rdc-216',
    resultado: 'mudanca',
    link: URL_FONTE,
    por: 'job',
  });
  assert.equal(payload.link, URL_FONTE);
  assert.equal('status' in payload, false);
});

test('montarVerificacaoJob: rejeita payload com status de norma', () => {
  assert.throws(
    () =>
      montarVerificacaoJob({
        norma: 'rdc-216',
        resultado: 'sem_mudanca',
        status: 'vigente',
      }),
    /não pode incluir status/
  );
  assert.throws(
    () => montarVerificacaoJob({ norma: '   ', resultado: 'sem_mudanca' }),
    /Informe a norma/
  );
});

test('validarPayloadJob: aceita payload sem status; rejeita qualquer tentativa de alterar monitor.status', () => {
  validarPayloadJob({});
  validarPayloadJob({ hash_conteudo: 'abc123', ultima_tentativa: isoHorasAtras(1) });
  validarPayloadJob(null);
  validarPayloadJob({ status: undefined });
  assert.throws(() => validarPayloadJob({ status: 'vigente' }), /não pode alterar o status/);
  assert.throws(() => validarPayloadJob({ status: null }), /não pode alterar o status/);
});

function normaCompleta(
  id: string,
  norma: string,
  urlFonte: string | null
): MonitorNorma {
  return {
    id,
    norma,
    urlFonte,
    hashConteudo: null,
    verificadaEm: null,
    status: 'a conferir',
    por: null,
    ultimaTentativa: null,
    statusFonte: null,
    criadoEm: '2026-12-01T00:00:00.000Z',
    atualizadoEm: '2026-12-01T00:00:00.000Z',
  };
}

test('resumoFontes: contagens por status + listas de mudança pendente e falha', () => {
  const normas = [
    normaCompleta('m1', 'rdc-216', URL_FONTE),
    normaCompleta('m2', 'portaria-1712', URL_FONTE),
    normaCompleta('m3', 'riispoa', URL_FONTE),
    normaCompleta('m4', 'lei-municipal', null),
    normaCompleta('m5', 'rdc-429', URL_FONTE),
  ];
  const vs = [
    verificacao('rdc-216', 'sem_mudanca', isoHorasAtras(1)),
    verificacao('portaria-1712', 'falha', isoHorasAtras(1)),
    verificacao('riispoa', 'mudanca', isoHorasAtras(1)),
    // rdc-429 tem urlFonte mas nenhuma verificação → sem_verificacao.
  ];
  const resumo = resumoFontes(normas, vs, AGORA);
  assert.deepEqual(resumo.contagens, {
    em_dia: 1,
    atrasada: 0,
    sem_verificacao: 1,
    falha: 1,
    sem_fonte: 1,
    mudanca_pendente: 1,
  });
  assert.deepEqual(
    resumo.mudancaPendente.map((n) => n.norma),
    ['riispoa']
  );
  assert.deepEqual(
    resumo.falha.map((n) => n.norma),
    ['portaria-1712']
  );
});

test('mapMonitorNorma: linha antiga (sem as colunas da 012) → null nos dois campos', () => {
  const rowCompleta: MonitorNormaRow = {
    id: 'monitor-rdc-216',
    norma: 'rdc-216',
    url_fonte: URL_FONTE,
    hash_conteudo: 'abc123',
    verificada_em: isoHorasAtras(1),
    status: 'a conferir',
    por: 'demo',
    ultima_tentativa: isoHorasAtras(1),
    status_fonte: 'em_dia',
    criado_em: '2026-12-01T00:00:00.000Z',
    atualizado_em: '2026-12-01T00:00:00.000Z',
  };
  // Linha com as colunas: mapeia os valores.
  const comColunas = mapMonitorNorma(rowCompleta);
  assert.equal(comColunas.ultimaTentativa, isoHorasAtras(1));
  assert.equal(comColunas.statusFonte, 'em_dia');

  // Linha de antes da migração 012 (colunas inexistentes): default null.
  const rowAntiga = { ...rowCompleta } as Partial<MonitorNormaRow>;
  delete rowAntiga.ultima_tentativa;
  delete rowAntiga.status_fonte;
  const semColunas = mapMonitorNorma(rowAntiga as MonitorNormaRow);
  assert.equal(semColunas.ultimaTentativa, null);
  assert.equal(semColunas.statusFonte, null);

  // Valor inválido em status_fonte também vira null (não quebra o app).
  const invalida = mapMonitorNorma({ ...rowCompleta, status_fonte: 'qualquer' });
  assert.equal(invalida.statusFonte, null);
});

// ============================================================================
// Onda de correção UX (10/12/2026, F02/F28): status honesto da verificação.
// ============================================================================

test('resumoVerificacaoHonesto: nunca verificada → pendente, nunca "Em dia"', () => {
  const resumo = resumoVerificacaoHonesto(
    [
      normaMonitor('rdc-216', URL_FONTE) as MonitorNorma,
      normaMonitor('rdc-429', URL_FONTE) as MonitorNorma,
    ],
    [verificacao('rdc-216', 'sem_mudanca', isoHorasAtras(1))],
    AGORA,
  );
  assert.equal(resumo.emDia, false);
  assert.equal(resumo.totalSemConferenciaValida, 1);
  assert.equal(resumo.nuncaVerificadas.length, 1);
  assert.equal(resumo.nuncaVerificadas[0].norma, 'rdc-429');
  assert.equal(resumo.comFalha.length, 0);
  assert.equal(resumo.linhaStatus, 'Verificação pendente — 1 norma sem conferência válida.');
});

test('resumoVerificacaoHonesto: falha também conta como sem conferência válida', () => {
  const resumo = resumoVerificacaoHonesto(
    [normaMonitor('rdc-216', URL_FONTE) as MonitorNorma],
    [verificacao('rdc-216', 'falha', isoHorasAtras(1))],
    AGORA,
  );
  assert.equal(resumo.emDia, false);
  assert.equal(resumo.totalSemConferenciaValida, 1);
  assert.equal(resumo.comFalha.length, 1);
  assert.equal(resumo.nuncaVerificadas.length, 0);
  assert.equal(resumo.linhaStatus, 'Verificação pendente — 1 norma sem conferência válida.');
});

test('resumoVerificacaoHonesto: todas com conferência válida → em dia', () => {
  const resumo = resumoVerificacaoHonesto(
    [normaMonitor('rdc-216', URL_FONTE) as MonitorNorma],
    [verificacao('rdc-216', 'sem_mudanca', isoHorasAtras(1))],
    AGORA,
  );
  assert.equal(resumo.emDia, true);
  assert.equal(resumo.totalSemConferenciaValida, 0);
  assert.equal(
    resumo.linhaStatus,
    'Verificação em dia — todas as normas têm conferência válida.',
  );
});

test('resumoVerificacaoHonesto: sem normas → sem pendência e sem "Em dia"', () => {
  const resumo = resumoVerificacaoHonesto([], [], AGORA);
  assert.equal(resumo.emDia, false);
  assert.equal(resumo.totalSemConferenciaValida, 0);
  assert.equal(resumo.linhaStatus, 'Nenhuma norma cadastrada para acompanhar.');
});

// Auditoria de UX — jargão residual (#16): o slug interno aparecia como
// título do cartão da norma; a tela mostra o nome legível.
test('formatarNomeNorma — slugs cadastrados viram nome legível', () => {
  assert.equal(
    formatarNomeNorma('portaria-sda-mapa-1712-2026'),
    'Portaria SDA MAPA 1.712/2026'
  );
  assert.equal(formatarNomeNorma('rdc-anvisa-216-2004'), 'RDC ANVISA 216/2004');
  assert.equal(formatarNomeNorma('rdc-anvisa-727-2022'), 'RDC ANVISA 727/2022');
  assert.equal(
    formatarNomeNorma('riispoa-decreto-9013-2017'),
    'RIISPOA Decreto 9.013/2017'
  );
});

test('formatarNomeNorma — slug sem ano e slug vazio não quebram', () => {
  assert.equal(formatarNomeNorma('lei-municipal-1132'), 'Lei Municipal 1.132');
  assert.equal(formatarNomeNorma(''), '');
});

test('formatarNomeNorma — normas municipais da migração 019 viram nome legível', () => {
  const esperados: Readonly<Record<string, string>> = {
    'lei-municipal-rio-dos-indios-1132-2017':
      'Lei Municipal nº 1.132/2017 (Rio dos Índios/RS)',
    'decreto-municipal-rio-dos-indios-028-2024':
      'Decreto Municipal nº 028/2024 (Rio dos Índios/RS)',
    'lei-municipal-frederico-westphalen-4170-2015':
      'Lei Municipal nº 4.170/2015 (Frederico Westphalen/RS)',
    'decreto-municipal-frederico-westphalen-020-2023':
      'Decreto Municipal nº 020/2023 (Frederico Westphalen/RS)',
    'decreto-municipal-frederico-westphalen-124-2024':
      'Decreto Municipal nº 124/2024 (Frederico Westphalen/RS)',
    'lei-municipal-rio-dos-indios-1020-2014':
      'Lei Municipal nº 1.020/2014 (Rio dos Índios/RS)',
    'lei-municipal-rio-dos-indios-823-2009':
      'Lei Municipal nº 823/2009 (Rio dos Índios/RS)',
    'lei-municipal-frederico-westphalen-1996-1995':
      'Lei Municipal nº 1.996/1995 (Frederico Westphalen/RS)',
    'decreto-municipal-frederico-westphalen-062-2015':
      'Decreto Municipal nº 062/2015 (Frederico Westphalen/RS)',
    // Onda §65 — varejo/alimentos de Frederico Westphalen.
    'lei-complementar-municipal-frederico-westphalen-018-2025':
      'Lei Complementar Municipal nº 018/2025 — Código de Posturas (Frederico Westphalen/RS)',
    'lei-complementar-municipal-frederico-westphalen-019-2025':
      'Lei Complementar Municipal nº 019/2025 (Frederico Westphalen/RS)',
    'lei-complementar-municipal-frederico-westphalen-024-2026':
      'Lei Complementar Municipal nº 024/2026 (Frederico Westphalen/RS)',
    'lei-municipal-frederico-westphalen-4468-2017':
      'Lei Municipal nº 4.468/2017 (Frederico Westphalen/RS)',
  };
  for (const [slug, nome] of Object.entries(esperados)) {
    assert.equal(formatarNomeNorma(slug), nome);
  }
});
