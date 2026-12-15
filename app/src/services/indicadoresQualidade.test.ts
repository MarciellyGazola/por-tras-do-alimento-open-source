import test from 'node:test';
import assert from 'node:assert/strict';
import {
  alertasVerificacaoEficacia,
  licoesAprendidas,
  resumoNaoConformidades,
  resumoPacsPorStatus,
  taxaReincidenciaDesvio,
  tempoMedioRespostaExigencias,
  tempoMedioVerificacaoEficacia,
  treinamentosVencidosPorCliente,
} from './indicadoresQualidade';
import type {
  Caso,
  ChecklistItem,
  Exigencia,
  Pac,
  Resposta,
  VerificacaoEficacia,
  Visita,
  VisitaNc,
} from '../types/domain';

// Base ampliada — Implementação B (§58): 4 KPIs calculados só de dados
// que o sistema já tem (frente 3 §(d) P3.1–P3.4). Fixtures mínimas com
// só os campos que cada função lê (o resto é dado fictício de teste).

function visita(
  overrides: Partial<Visita> & { id: string; estabId: string }
): Visita {
  return {
    data: '2026-12-01',
    tipo: 'rotina',
    status: 'Concluída',
    itens: [],
    nc: 0,
    ncs: [],
    temps: [],
    setores: [],
    obs: null,
    pct: 100,
    criadoEm: '2026-12-01T00:00:00.000Z',
    atualizadoEm: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

function exigencia(
  overrides: Partial<Exigencia> & { id: string; estabId: string }
): Exigencia {
  return {
    origem: 'SIM',
    numero: null,
    titulo: null,
    arquivoNome: null,
    arquivoAssetId: null,
    arquivoUrl: null,
    textoExtraido: null,
    classificacao: null,
    prazo: null,
    dataRecebimento: '2026-12-01',
    status: 'recebida',
    obs: null,
    criadoEm: '2026-12-01T00:00:00.000Z',
    atualizadoEm: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

function resposta(
  overrides: Partial<Resposta> & { id: string; exigenciaId: string }
): Resposta {
  return {
    minuta: 'minuta',
    normasCitadas: null,
    planoAcao: null,
    status: 'enviado',
    geradaPor: 'rt',
    aprovadoPor: null,
    aprovadoEm: null,
    enviadoEm: '2026-12-05T10:00:00.000Z',
    obs: null,
    criadoEm: '2026-12-05T00:00:00.000Z',
    atualizadoEm: '2026-12-05T00:00:00.000Z',
    ...overrides,
  };
}

function pac(overrides: Partial<Pac> & { id: string; estabId: string }): Pac {
  return {
    numero: 'PAC 01',
    titulo: 'PAC de teste',
    descricao: null,
    versao: '00',
    status: 'vigente',
    dataRevisao: null,
    dataElaboracao: null,
    frequenciaMonitoramento: null,
    frequenciaVerificacao: null,
    responsavelMonitoramento: null,
    campoAplicacao: null,
    prazoArquivamentoMeses: 12,
    anexoId: null,
    criadoEm: '2026-12-01T00:00:00.000Z',
    atualizadoEm: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

function checklistItem(
  overrides: Partial<ChecklistItem> & { id: string; estabId: string }
): ChecklistItem {
  return {
    key: 'capacitacao_manipuladores',
    status: 'tem',
    anexoId: null,
    validade: null,
    origemTem: null,
    temEm: null,
    temArquivoId: null,
    criadoEm: '2026-12-01T00:00:00.000Z',
    atualizadoEm: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

// (a) Não conformidades -------------------------------------------------------

test('(a) NCs: soma ncs de visitas + exigências não encerradas como abertas; encerradas como fechadas', () => {
  const visitas = [
    visita({
      id: 'v1',
      estabId: 'estab-a',
      ncs: [
        { id: 'nc1', setor: 'produção', descricao: 'x', acaoCorretiva: 'y', prazo: null, responsavel: null },
        { id: 'nc2', setor: 'produção', descricao: 'x', acaoCorretiva: 'y', prazo: null, responsavel: null },
      ],
    }),
    visita({ id: 'v2', estabId: 'estab-b', ncs: [] }),
  ];
  const exigencias = [
    exigencia({ id: 'e1', estabId: 'estab-a', status: 'recebida' }),
    exigencia({ id: 'e2', estabId: 'estab-a', status: 'respondida' }),
    exigencia({ id: 'e3', estabId: 'estab-b', status: 'encerrada' }),
  ];
  const resumo = resumoNaoConformidades(visitas, exigencias);
  assert.equal(resumo.abertas, 4); // 2 ncs + 2 exigências abertas
  assert.equal(resumo.fechadas, 1);
  assert.deepEqual(resumo.porCliente['estab-a'], { abertas: 4, fechadas: 0 });
  assert.deepEqual(resumo.porCliente['estab-b'], { abertas: 0, fechadas: 1 });
});

test('(a) NCs: período filtra visitas pela data e exigências pela data de recebimento', () => {
  const visitas = [
    visita({ id: 'v1', estabId: 'estab-a', data: '2026-11-15', ncs: [{ id: 'nc1', setor: 's', descricao: 'x', acaoCorretiva: 'y', prazo: null, responsavel: null }] }),
    visita({ id: 'v2', estabId: 'estab-a', data: '2026-12-10', ncs: [{ id: 'nc2', setor: 's', descricao: 'x', acaoCorretiva: 'y', prazo: null, responsavel: null }] }),
  ];
  const exigencias = [
    exigencia({ id: 'e1', estabId: 'estab-a', dataRecebimento: '2026-11-20', status: 'encerrada' }),
    exigencia({ id: 'e2', estabId: 'estab-a', dataRecebimento: '2026-12-05', status: 'recebida' }),
  ];
  const resumo = resumoNaoConformidades(visitas, exigencias, {
    inicio: '2026-12-01',
    fim: '2026-12-31',
  });
  assert.equal(resumo.abertas, 2); // nc de dez + e2
  assert.equal(resumo.fechadas, 0); // e1 é de novembro
});

test('(a) NCs: sem dados, tudo zero e porCliente vazio', () => {
  assert.deepEqual(resumoNaoConformidades([], []), {
    abertas: 0,
    fechadas: 0,
    porCliente: {},
  });
});

// (b) PACs por status ---------------------------------------------------------

test('(b) PACs: contagem e percentual por status', () => {
  const pacs = [
    pac({ id: 'p1', estabId: 'estab-a', status: 'vigente' }),
    pac({ id: 'p2', estabId: 'estab-a', status: 'vigente' }),
    pac({ id: 'p3', estabId: 'estab-a', status: 'em_revisao' }),
    pac({ id: 'p4', estabId: 'estab-a', status: 'desatualizado' }),
  ];
  const resumo = resumoPacsPorStatus(pacs);
  assert.equal(resumo.total, 4);
  assert.equal(resumo.vigente, 2);
  assert.equal(resumo.emRevisao, 1);
  assert.equal(resumo.desatualizado, 1);
  assert.equal(resumo.pctVigente, 50);
  assert.equal(resumo.pctEmRevisao, 25);
  assert.equal(resumo.pctDesatualizado, 25);
});

test('(b) PACs: filtro por estabelecimento e sem PACs (percentual null)', () => {
  const pacs = [
    pac({ id: 'p1', estabId: 'estab-a', status: 'vigente' }),
    pac({ id: 'p2', estabId: 'estab-b', status: 'desatualizado' }),
  ];
  const resumoA = resumoPacsPorStatus(pacs, 'estab-a');
  assert.equal(resumoA.total, 1);
  assert.equal(resumoA.pctVigente, 100);
  assert.equal(resumoA.pctDesatualizado, 0);

  const vazio = resumoPacsPorStatus([]);
  assert.equal(vazio.total, 0);
  assert.equal(vazio.pctVigente, null);
  assert.equal(vazio.pctEmRevisao, null);
  assert.equal(vazio.pctDesatualizado, null);
});

// (c) Tempo médio de resposta -------------------------------------------------

test('(c) tempo médio: dataRecebimento → enviadoEm da primeira resposta enviada', () => {
  const exigencias = [
    exigencia({ id: 'e1', estabId: 'estab-a', dataRecebimento: '2026-12-01' }),
    exigencia({ id: 'e2', estabId: 'estab-a', dataRecebimento: '2026-12-01' }),
    exigencia({ id: 'e3', estabId: 'estab-b', dataRecebimento: '2026-12-10' }),
  ];
  const respostas = [
    resposta({ id: 'r1', exigenciaId: 'e1', enviadoEm: '2026-12-03T10:00:00.000Z' }),
    // e1 tem uma segunda resposta enviada depois — vale a primeira.
    resposta({ id: 'r1b', exigenciaId: 'e1', enviadoEm: '2026-12-20T10:00:00.000Z' }),
    resposta({ id: 'r2', exigenciaId: 'e2', enviadoEm: '2026-12-06T10:00:00.000Z' }),
    resposta({ id: 'r3', exigenciaId: 'e3', enviadoEm: '2026-12-12T10:00:00.000Z' }),
  ];
  const resumo = tempoMedioRespostaExigencias(exigencias, respostas);
  assert.equal(resumo.pares, 3);
  assert.equal(resumo.mediaDias, 3); // (2 + 5 + 2) / 3 = 3
  assert.deepEqual(resumo.porCliente['estab-a'], { pares: 2, mediaDias: 3.5 });
  assert.deepEqual(resumo.porCliente['estab-b'], { pares: 1, mediaDias: 2 });
});

test('(c) tempo médio: ignora exigência sem data de recebimento, sem resposta enviada e envio anterior ao recebimento', () => {
  const exigencias = [
    exigencia({ id: 'e1', estabId: 'estab-a', dataRecebimento: null }),
    exigencia({ id: 'e2', estabId: 'estab-a', dataRecebimento: '2026-12-01' }),
    exigencia({ id: 'e3', estabId: 'estab-a', dataRecebimento: '2026-12-10' }),
    exigencia({ id: 'e4', estabId: 'estab-a', dataRecebimento: '2026-12-01' }),
  ];
  const respostas = [
    resposta({ id: 'r1', exigenciaId: 'e1', enviadoEm: '2026-12-03T10:00:00.000Z' }),
    // e2 só tem rascunho — não conta.
    resposta({ id: 'r2', exigenciaId: 'e2', status: 'rascunho', enviadoEm: null }),
    // e3 foi "enviada" antes de ser recebida — dado inconsistente, fora.
    resposta({ id: 'r3', exigenciaId: 'e3', enviadoEm: '2026-12-05T10:00:00.000Z' }),
    resposta({ id: 'r4', exigenciaId: 'e4', enviadoEm: '2026-12-04T10:00:00.000Z' }),
  ];
  const resumo = tempoMedioRespostaExigencias(exigencias, respostas);
  assert.equal(resumo.pares, 1);
  assert.equal(resumo.mediaDias, 3);
  assert.deepEqual(Object.keys(resumo.porCliente), ['estab-a']);
});

test('(c) tempo médio: sem pares, mediaDias é null', () => {
  const resumo = tempoMedioRespostaExigencias([], []);
  assert.equal(resumo.pares, 0);
  assert.equal(resumo.mediaDias, null);
  assert.deepEqual(resumo.porCliente, {});
});

// (d) Treinamentos vencidos ---------------------------------------------------

test('(d) treinamentos vencidos: capacitação e ASO com validade anterior à referência', () => {
  const checklist = [
    checklistItem({ id: 'c1', estabId: 'estab-a', key: 'capacitacao_manipuladores', validade: '2026-12-01' }),
    checklistItem({ id: 'c2', estabId: 'estab-a', key: 'aso_manipuladores', validade: '2026-11-20' }),
    checklistItem({ id: 'c3', estabId: 'estab-a', key: 'capacitacao_manipuladores', validade: '2027-01-15' }),
    checklistItem({ id: 'c4', estabId: 'estab-b', key: 'aso_manipuladores', validade: '2026-12-09' }),
    // 'n.a.' não conta, mesmo com validade antiga.
    checklistItem({ id: 'c5', estabId: 'estab-b', key: 'aso_manipuladores', status: 'n.a.', validade: '2020-01-01' }),
    // Outro item com validade antiga não é treinamento — não conta.
    checklistItem({ id: 'c6', estabId: 'estab-b', key: 'alvara_sanitario', validade: '2020-01-01' }),
  ];
  const resultado = treinamentosVencidosPorCliente(checklist, '2026-12-10');
  assert.equal(resultado.length, 2);
  assert.equal(resultado[0].estabId, 'estab-a');
  assert.deepEqual(resultado[0].vencidos, [
    { key: 'aso_manipuladores', validade: '2026-11-20', diasVencido: 20 },
    { key: 'capacitacao_manipuladores', validade: '2026-12-01', diasVencido: 9 },
  ]);
  assert.equal(resultado[1].estabId, 'estab-b');
  assert.deepEqual(resultado[1].vencidos, [
    { key: 'aso_manipuladores', validade: '2026-12-09', diasVencido: 1 },
  ]);
});

test('(d) treinamentos vencidos: validade no dia da referência não é vencida; sem vencidos, lista vazia', () => {
  const checklist = [
    checklistItem({ id: 'c1', estabId: 'estab-a', key: 'capacitacao_manipuladores', validade: '2026-12-10' }),
    checklistItem({ id: 'c2', estabId: 'estab-a', key: 'aso_manipuladores', validade: null }),
  ];
  assert.deepEqual(treinamentosVencidosPorCliente(checklist, '2026-12-10'), []);
  assert.deepEqual(treinamentosVencidosPorCliente([], '2026-12-10'), []);
});

// Onda §59 — RNC inteligente: fechamento derivado de NC, taxa de
// reincidência, tempo médio de verificação, lições aprendidas e
// alertas de verificação de eficácia.

function nc(
  overrides: Partial<VisitaNc> & { id: string }
): VisitaNc {
  return {
    setor: 'Armazenamento',
    descricao: 'Temperatura da câmara acima do limite.',
    acaoCorretiva: 'Recalibrar o termostato.',
    prazo: '2026-12-10',
    responsavel: null,
    casoId: null,
    criticidade: 'media',
    causaRaiz: null,
    porques: [],
    evidenciaCausaRaiz: null,
    prazoVerificacao: null,
    origemAcao: null,
    causaRaizParcial: false,
    ...overrides,
  };
}

function casoRnc(overrides: Partial<Caso> & { id: string }): Caso {
  return {
    problema: 'Temperatura da câmara variou.',
    setor: 'Armazenamento',
    solucao: 'Recalibrar o termostato.',
    status: 'em_andamento',
    tipoDesvio: 'temperatura',
    criticidade: 'media',
    produto: null,
    pacNumero: null,
    pacTitulo: null,
    normaSlug: null,
    porques: [],
    causaRaiz: null,
    prazoVerificacao: null,
    criadoEm: '2026-12-01T00:00:00.000Z',
    atualizadoEm: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

function verificacaoEficacia(
  overrides: Partial<VerificacaoEficacia> & { id: string; casoId: string }
): VerificacaoEficacia {
  return {
    verificadoEm: '2026-12-05',
    resultado: 'eficaz',
    obs: null,
    por: 'RT (modo demonstração)',
    criadoEm: '2026-12-05T00:00:00.000Z',
    atualizadoEm: '2026-12-05T00:00:00.000Z',
    ...overrides,
  };
}

test('(§59) resumoNaoConformidades: NC com caso vinculado e verificação eficaz fecha (mesmo dia conta)', () => {
  const visitas = [
    visita({
      id: 'v1',
      estabId: 'estab-a',
      data: '2026-12-01',
      ncs: [
        nc({ id: 'n1', casoId: 'c1' }),
        nc({ id: 'n2', casoId: null }),
        nc({ id: 'n3', casoId: 'c2' }),
      ],
      nc: 3,
    }),
  ];
  const casos = [casoRnc({ id: 'c1' }), casoRnc({ id: 'c2' })];
  const verificacoes = [
    // Mesmo dia da visita conta como fechamento.
    verificacaoEficacia({ id: 'v1', casoId: 'c1', verificadoEm: '2026-12-01' }),
    // Ineficaz não fecha.
    verificacaoEficacia({ id: 'v2', casoId: 'c2', resultado: 'ineficaz' }),
  ];
  const resumo = resumoNaoConformidades(visitas, [], undefined, casos, verificacoes);
  assert.equal(resumo.fechadas, 1);
  assert.equal(resumo.abertas, 2);
  assert.deepEqual(resumo.porCliente['estab-a'], { abertas: 2, fechadas: 1 });
});

test('(§59) resumoNaoConformidades: verificação anterior à visita não fecha; retrocompat sem os novos parâmetros', () => {
  const visitas = [
    visita({
      id: 'v1',
      estabId: 'estab-a',
      data: '2026-12-05',
      ncs: [nc({ id: 'n1', casoId: 'c1' })],
      nc: 1,
    }),
  ];
  const casos = [casoRnc({ id: 'c1' })];
  const verificacoes = [
    verificacaoEficacia({ id: 'v1', casoId: 'c1', verificadoEm: '2026-12-04' }),
  ];
  const resumo = resumoNaoConformidades(visitas, [], undefined, casos, verificacoes);
  assert.equal(resumo.fechadas, 0);
  assert.equal(resumo.abertas, 1);

  // Sem os novos parâmetros, mantém o comportamento antigo: toda NC aberta.
  const antigo = resumoNaoConformidades(visitas, []);
  assert.equal(antigo.abertas, 1);
  assert.equal(antigo.fechadas, 0);
});

test('(§59) taxaReincidenciaDesvio: reincidências ÷ casos com verificação; null sem denominador', () => {
  const casos = [
    casoRnc({ id: 'c1', tipoDesvio: 'temperatura' }),
    casoRnc({ id: 'c2', tipoDesvio: 'temperatura' }),
    casoRnc({ id: 'c3', tipoDesvio: 'higiene_pessoal' }),
    casoRnc({ id: 'c4', tipoDesvio: 'temperatura' }),
  ];
  const verificacoes = [
    verificacaoEficacia({ id: 'v1', casoId: 'c1', resultado: 'eficaz' }),
    verificacaoEficacia({ id: 'v2', casoId: 'c2', resultado: 'reincidiu' }),
    verificacaoEficacia({ id: 'v3', casoId: 'c3', resultado: 'reincidiu' }),
  ];
  const geral = taxaReincidenciaDesvio(casos, verificacoes);
  assert.deepEqual(geral, { total: 4, comVerificacao: 3, reincidencias: 2, taxa: 66.7 });

  const temperatura = taxaReincidenciaDesvio(casos, verificacoes, 'temperatura');
  assert.deepEqual(temperatura, { total: 3, comVerificacao: 2, reincidencias: 1, taxa: 50 });

  const semDenominador = taxaReincidenciaDesvio(casos, []);
  assert.deepEqual(semDenominador, { total: 4, comVerificacao: 0, reincidencias: 0, taxa: null });
});

test('(§59) tempoMedioVerificacaoEficacia: base atualizadoEm, primeira eficaz, exclui pares negativos', () => {
  const casos = [
    casoRnc({ id: 'c1', atualizadoEm: '2026-12-01T10:00:00.000Z' }),
    casoRnc({ id: 'c2', atualizadoEm: '2026-12-01T10:00:00.000Z' }),
    casoRnc({ id: 'c3', atualizadoEm: '2026-12-01T10:00:00.000Z' }),
  ];
  const verificacoes = [
    verificacaoEficacia({ id: 'v1', casoId: 'c1', verificadoEm: '2026-12-11' }),
    verificacaoEficacia({ id: 'v2', casoId: 'c1', verificadoEm: '2026-12-21' }),
    // Par negativo (verificação anterior à base) é excluído.
    verificacaoEficacia({ id: 'v3', casoId: 'c2', verificadoEm: '2026-11-30' }),
    // Sem eficaz: fora da conta.
    verificacaoEficacia({ id: 'v4', casoId: 'c3', resultado: 'ineficaz' }),
  ];
  assert.deepEqual(tempoMedioVerificacaoEficacia(casos, verificacoes), {
    pares: 1,
    mediaDias: 10,
  });
  assert.deepEqual(tempoMedioVerificacaoEficacia([], []), { pares: 0, mediaDias: null });
});

test('(§59) licoesAprendidas: agregações, "funcionou" vs "reincidiu", null = sem classificação', () => {
  const casos = [
    casoRnc({ id: 'c1', tipoDesvio: 'temperatura', setor: 'Armazenamento' }),
    casoRnc({ id: 'c2', tipoDesvio: 'temperatura', setor: 'Armazenamento' }),
    casoRnc({ id: 'c3', tipoDesvio: null, setor: 'Produção' }),
  ];
  const verificacoes = [
    verificacaoEficacia({ id: 'v1', casoId: 'c1', resultado: 'eficaz' }),
    verificacaoEficacia({ id: 'v2', casoId: 'c1', resultado: 'eficaz', verificadoEm: '2026-12-06' }),
    verificacaoEficacia({ id: 'v3', casoId: 'c2', resultado: 'reincidiu' }),
    verificacaoEficacia({ id: 'v4', casoId: 'c2', resultado: 'eficaz', verificadoEm: '2026-12-07' }),
  ];
  const licoes = licoesAprendidas(casos, verificacoes);
  assert.equal(licoes.casosConsiderados, 3);
  assert.equal(licoes.baseVerificacoes, 4);
  assert.equal(licoes.ncsSemCaso, 0);
  // Frequência: temperatura 2 (1 reincidência), sem classificação 1.
  assert.deepEqual(licoes.desviosMaisFrequentes, [
    { tipoDesvio: 'temperatura', total: 2, reincidencias: 1 },
    { tipoDesvio: null, total: 1, reincidencias: 0 },
  ]);
  // Funcionou: só c1 (≥1 eficaz e 0 reincidiu); c2 reincidiu.
  assert.deepEqual(licoes.acoesQueFuncionaram, [
    { casoId: 'c1', problema: 'Temperatura da câmara variou.', solucao: 'Recalibrar o termostato.', eficazes: 2 },
  ]);
  assert.deepEqual(licoes.oQueReincidiu, [
    { casoId: 'c2', problema: 'Temperatura da câmara variou.', solucao: 'Recalibrar o termostato.', reincidencias: 1 },
  ]);
  assert.deepEqual(licoes.porSetor['Armazenamento'], { total: 2, reincidencias: 1, eficazes: 1 });
});

test('(§59) licoesAprendidas: escopo por cliente — NCs sem casoId ficam fora e são declaradas', () => {
  const casos = [casoRnc({ id: 'c1' }), casoRnc({ id: 'c2' })];
  const verificacoes = [
    verificacaoEficacia({ id: 'v1', casoId: 'c1', resultado: 'eficaz' }),
    verificacaoEficacia({ id: 'v2', casoId: 'c2', resultado: 'eficaz' }),
  ];
  const visitas = [
    visita({
      id: 'v1',
      estabId: 'estab-a',
      data: '2026-12-01',
      ncs: [nc({ id: 'n1', casoId: 'c1' }), nc({ id: 'n2', casoId: null })],
      nc: 2,
    }),
    // Outro cliente: fora do escopo (nem o caso, nem a NC sem casoId).
    visita({
      id: 'v2',
      estabId: 'estab-b',
      data: '2026-12-01',
      ncs: [nc({ id: 'n3', casoId: 'c2' }), nc({ id: 'n4', casoId: null })],
      nc: 2,
    }),
  ];
  const licoes = licoesAprendidas(casos, verificacoes, visitas, 'estab-a');
  assert.equal(licoes.casosConsiderados, 1);
  assert.equal(licoes.ncsSemCaso, 1);
  assert.equal(licoes.acoesQueFuncionaram.length, 1);
  assert.equal(licoes.acoesQueFuncionaram[0].casoId, 'c1');
});

test('(§59) alertasVerificacaoEficacia: vencida antes, vencendo depois; sem caso não há alerta', () => {
  const visitas = [
    visita({
      id: 'v1',
      estabId: 'estab-a',
      data: '2026-12-01',
      ncs: [
        nc({ id: 'n1', casoId: 'c1', criticidade: 'critica', prazo: '2026-12-01' }),
        nc({ id: 'n2', casoId: 'c2', criticidade: 'media', prazo: '2026-12-10' }),
        nc({ id: 'n3', casoId: null }),
      ],
      nc: 3,
    }),
  ];
  // n1: crítica 7d do prazo 2026-12-01 → prazo 2026-12-08 (vencida em 2026-12-10).
  // n2: média 30d do prazo 2026-12-10 → prazo 2027-01-09 (fora da janela).
  const alertas = alertasVerificacaoEficacia(visitas, [], '2026-12-10');
  assert.equal(alertas.length, 1);
  assert.equal(alertas[0].ncId, 'n1');
  assert.equal(alertas[0].estado, 'vencida');
  assert.equal(alertas[0].diasRestantes, -2);
  assert.equal(alertas[0].prazoVerificacao, '2026-12-08');

  // Em 2026-12-06 a n1 vence em 2 dias (dentro da janela de 3 dias).
  const vencendo = alertasVerificacaoEficacia(visitas, [], '2026-12-06');
  assert.equal(vencendo.length, 1);
  assert.equal(vencendo[0].estado, 'vencendo');
  assert.equal(vencendo[0].diasRestantes, 2);

  // Com verificação eficaz registrada, o alerta some.
  const semAlerta = alertasVerificacaoEficacia(
    visitas,
    [verificacaoEficacia({ id: 'v1', casoId: 'c1', resultado: 'eficaz' })],
    '2026-12-10'
  );
  assert.equal(semAlerta.length, 0);
});
