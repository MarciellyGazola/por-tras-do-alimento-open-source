// §76 frente C — testes da lógica pura do dossiê.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Estab, Financeiro, OperacaoRegistro, Tempo } from '../types/domain';
import {
  alertasCadastro,
  avaliarPescadoRotulagem,
  baseNormativaTreinamento,
  codigoVerificacaoCertificado,
  cruzarHorasFaturado,
  dadosCertificado,
  formatarCnae,
  limitesTemperatura,
  parseParticipantesTexto,
  payloadQrCertificado,
  pendenciasCadastro,
  textoCertificado,
  textoListaPresenca,
  validarCnae,
  validarTreinamentoMinistrado,
} from './dossieLogic';

function estab(patch: Partial<Estab>): Estab {
  return {
    id: 'e1', nome: 'Cliente Demo', razao: null, cnpj: null, segmento: null,
    cidade: null, endereco: null, responsavel: null, contato: null,
    situacao: 'Ativo', arquivado: false, arquivadoEm: null, obs: null,
    criadoEm: '2026-01-01T00:00:00Z', atualizadoEm: '2026-01-01T00:00:00Z',
    ...patch,
  };
}

test('A7: alvará vencido/vencendo alerta; arquivado e sem validade não', () => {
  const lista = [
    estab({ id: 'a', alvaraNumero: 'ALV-1', alvaraValidade: '2026-12-01' }),
    estab({ id: 'b', alvaraValidade: '2026-12-25' }),
    estab({ id: 'c', alvaraValidade: '2027-06-01' }),
    estab({ id: 'd', arquivado: true, alvaraValidade: '2026-01-01' }),
    estab({ id: 'e' }),
  ];
  const alertas = alertasCadastro(lista, '2026-12-11');
  assert.deepEqual(alertas.map((a) => a.estabId), ['a', 'b']);
  assert.equal(alertas[0].estado, 'vencido');
  assert.equal(alertas[1].estado, 'vencendo');
});

test('A7: pendências e CNAE', () => {
  assert.equal(pendenciasCadastro(estab({})).length, 5);
  assert.deepEqual(
    pendenciasCadastro(estab({
      alvaraNumero: 'A1', alvaraValidade: '2027-01-01', inspecaoTipo: 'SIM',
      inspecaoNumero: '001', cnaePrincipal: '1020101', responsavelLegal: 'Demo',
    })),
    []
  );
  assert.equal(validarCnae('10.20-1/01'), null);
  assert.ok(validarCnae('123'));
  assert.equal(formatarCnae('1020101'), '10.20-1/01');
});

const treinamento: OperacaoRegistro = {
  id: 't1', estabId: 'e1', tipo: 'treinamento-ministrado',
  titulo: 'Boas Práticas de Fabricação — pescado (demonstração)',
  dados: {
    cargaHoraria: 16, dataInicio: '2026-12-14', dataFim: '2026-12-15',
    escopo: 'agroindústria de pescado sob SIM',
    conteudoProgramatico: 'Higiene, cadeia do frio, rastreabilidade.',
    participantes: [
      { nome: 'Participante Demonstração 1', funcao: 'Reembalagem' },
      { nome: 'Participante Demonstração 2', funcao: null },
    ],
  },
  vencimento: null, ativo: true,
  criadoEm: '2026-12-11T00:00:00Z', atualizadoEm: '2026-12-11T00:00:00Z',
};

test('A12: validação recusa CPF e carga/datas inválidas', () => {
  assert.equal(
    validarTreinamentoMinistrado({ titulo: treinamento.titulo, dados: treinamento.dados }),
    null
  );
  assert.ok(validarTreinamentoMinistrado({ titulo: 'X', dados: { cargaHoraria: 0, dataInicio: '2026-01-01' } }));
  assert.ok(validarTreinamentoMinistrado({
    titulo: 'X',
    dados: { cargaHoraria: 8, dataInicio: '2026-01-02', dataFim: '2026-01-01' },
  }));
  assert.ok(validarTreinamentoMinistrado({
    titulo: 'X',
    dados: {
      cargaHoraria: 8, dataInicio: '2026-01-01',
      participantes: [{ nome: 'Fulano 123.456.789-09', funcao: null }],
    },
  }));
});

test('A12: certificado sem CPF/preço, com RT/CRMV e base SUSAF no escopo certo', () => {
  const texto = textoCertificado(
    dadosCertificado(treinamento, { nome: 'Participante Demonstração 1', funcao: 'Reembalagem' }, 'Cliente Demo')
  );
  assert.match(texto, /16 horas/);
  assert.match(texto, /CRMV-RS 25629/);
  assert.match(texto, /57\.708\/2024/);
  assert.doesNotMatch(texto, /R\$|CPF/);
  // SES 799 não entra em indústria de pescado:
  assert.doesNotMatch(texto, /799\/2023/);
  const bases = baseNormativaTreinamento('serviço de alimentação');
  assert.match(bases[0], /799\/2023/);
  assert.match(bases[0], /12 horas/);
  assert.deepEqual(baseNormativaTreinamento('outro'), []);
});

test('A12: lista de presença e parse de participantes', () => {
  const lista = textoListaPresenca(treinamento, 'Cliente Demo');
  assert.match(lista, /Participante Demonstração 1/);
  assert.match(lista, /Assinatura/);
  assert.deepEqual(parseParticipantesTexto('Ana Demo — Cozinha\nBeto Demo'), [
    { nome: 'Ana Demo', funcao: 'Cozinha' },
    { nome: 'Beto Demo', funcao: null },
  ]);
});

function tempo(patch: Partial<Tempo>): Tempo {
  return {
    id: 'tp1', estabId: 'e1', data: '2026-12-05', atividade: 'Visita',
    horas: 4, km: 0, valor: 400,
    criadoEm: '2026-12-05T00:00:00Z', atualizadoEm: '2026-12-05T00:00:00Z',
    ...patch,
  };
}
function fin(patch: Partial<Financeiro>): Financeiro {
  return {
    id: 'f1', estabId: 'e1', tipo: 'receber', descricao: 'RT mensal',
    valor: 1000, vencimento: '2026-12-10', pago: false, pagoEm: null,
    numero: null, formaPagamento: null, cpfCnpjPagador: null,
    criadoEm: '2026-12-01T00:00:00Z', atualizadoEm: '2026-12-01T00:00:00Z',
    ...patch,
  };
}

test('A31: cruzamento horas×faturado×recebido com semântica declarada', () => {
  const linhas = cruzarHorasFaturado(
    [tempo({}), tempo({ id: 'tp2', horas: 6, valor: 600 })],
    [
      fin({}),
      fin({ id: 'f2', valor: 500, vencimento: '2026-11-10', pago: true, pagoEm: '2026-12-02' }),
      fin({ id: 'f3', tipo: 'pagar', valor: 999 }),
    ],
    [estab({})],
    '2026-12-01', '2026-12-31'
  );
  assert.equal(linhas.length, 1);
  assert.equal(linhas[0].horas, 10);
  assert.equal(linhas[0].faturado, 1000); // vencimento no período
  assert.equal(linhas[0].recebido, 500); // pagoEm no período
  assert.equal(linhas[0].aberto, 1000);
  assert.equal(linhas[0].faturadoPorHora, 100);
  assert.equal(linhas[0].recebidoPorHora, 50);
});

test('A31: sem hora registrada, R$/h é null (não inventa)', () => {
  const linhas = cruzarHorasFaturado([], [fin({})], [estab({})], '2026-12-01', '2026-12-31');
  assert.equal(linhas[0].faturadoPorHora, null);
  assert.match(linhas[0].leitura, /Sem hora registrada/);
});

test('A22: RDC 216 com fonte mas a conferir sem confirmação da RT (§78); pescado [confirmar]', () => {
  const sa = limitesTemperatura('servicos-alimentacao');
  assert.ok(sa.length >= 7);
  assert.ok(sa.every((l) => l.status === 'confirmar' && l.fonte.includes('216/2004')));
  const pescado = limitesTemperatura('pescado');
  assert.ok(pescado.every((l) => l.status === 'confirmar' && l.limite === null));
  assert.match(pescado[0].observacao, /1\.712\/2026/);
  // Override da RT é configurável sem apagar a fonte:
  const comOverride = limitesTemperatura('pescado', {
    'pescado-congelado': { limite: '≤ −18 °C (POP)', valorC: -18 },
  });
  assert.equal(comOverride[0].limite, '≤ −18 °C (POP)');
  assert.match(comOverride[0].observacao, /adotado pela RT/);
});

test('A11: pescado — glaciamento calculado, limite vigente [confirmar]', () => {
  const r = avaliarPescadoRotulagem({
    denominacaoVenda: 'Filé de tilápia congelado glaciado',
    especieComum: 'Tilápia', especieCientifica: null,
    pesoLiquidoDeclaradoG: 1000, pesoDrenadoG: 1000, pesoGlaciadoTotalG: 1120,
    origem: 'Brasil', inspecao: 'SIM nº DEMO', conservacao: 'Manter congelado.',
  });
  assert.equal(r.glaciamentoPct, 12);
  const glaze = r.checagens.find((c) => c.item.startsWith('Glaciamento'));
  assert.equal(glaze?.status, 'confirmar');
  assert.match(glaze!.detalhe, /1\.712\/2026/);
  assert.ok(r.checagens.every((c) => c.status !== 'falta'));
});

test('A11: drenado abaixo do declarado e campos faltando viram falta', () => {
  const r = avaliarPescadoRotulagem({
    denominacaoVenda: null, especieComum: null, especieCientifica: null,
    pesoLiquidoDeclaradoG: 1000, pesoDrenadoG: 900, pesoGlaciadoTotalG: 990,
    origem: null, inspecao: null, conservacao: null,
  });
  assert.ok(r.checagens.some((c) => c.item.startsWith('Peso drenado') && c.status === 'falta'));
  assert.ok(r.checagens.filter((c) => c.status === 'falta').length >= 5);
  assert.match(r.leitura, /não fechar o rótulo/);
});

test('§78 pescado: drenado sem gelo sempre checado; denominação oficial por jurisdição', () => {
  const base = {
    denominacaoVenda: 'Filé de tilápia congelado glaciado',
    especieComum: 'Tilápia', especieCientifica: null,
    pesoLiquidoDeclaradoG: 1000, pesoDrenadoG: 1000, pesoGlaciadoTotalG: 1120,
    origem: 'Brasil', conservacao: 'Manter congelado.',
  };
  // SIM sem SISBI: 1.485/2025 (DIPOA) não se impõe.
  const sim = avaliarPescadoRotulagem({ ...base, inspecao: 'SIM nº 12' });
  const denSim = sim.checagens.find((c) => c.item.startsWith('Denominação oficial'));
  assert.match(denSim!.detalhe, /não se impõe a SIM sem SISBI/);
  const drenado = sim.checagens.find((c) => c.item.startsWith('Peso drenado sem gelo'));
  assert.equal(drenado?.status, 'ok');
  // SIF: padrão de nomenclatura DIPOA aplicável.
  const sif = avaliarPescadoRotulagem({ ...base, inspecao: 'SIF nº 1234' });
  assert.match(
    sif.checagens.find((c) => c.item.startsWith('Denominação oficial'))!.detalhe,
    /1\.485\/2025/
  );
  // Sem drenado conferido = falta explícita; glaciado < drenado = inconsistência.
  const semDrenado = avaliarPescadoRotulagem({
    ...base, inspecao: 'SIM nº 12', pesoDrenadoG: null,
  });
  assert.equal(
    semDrenado.checagens.find((c) => c.item.startsWith('Peso drenado sem gelo'))?.status,
    'falta'
  );
  const inconsistente = avaliarPescadoRotulagem({
    ...base, inspecao: 'SIM nº 12', pesoGlaciadoTotalG: 900,
  });
  assert.ok(
    inconsistente.checagens.some(
      (c) => c.item.startsWith('Peso glaciado menor') && c.status === 'falta'
    )
  );
});

test('§104 blindagem: certificado com código-hash e QR sem dado pessoal', () => {
  const dados = dadosCertificado(
    treinamento,
    { nome: 'Participante Demonstração 1', funcao: 'Reembalagem' },
    'Cliente Demo',
  );
  const codigo = codigoVerificacaoCertificado(dados);
  assert.match(codigo, /^[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);
  assert.equal(codigoVerificacaoCertificado(dados), codigo);
  // Alterar qualquer campo muda o código.
  assert.notEqual(
    codigoVerificacaoCertificado({ ...dados, cargaHoraria: 8 }), codigo,
  );
  const payload = payloadQrCertificado(dados);
  assert.match(payload, /^PTA-CERT:[0-9A-F]{16}$/);
  assert.doesNotMatch(payload, /Participante|Cliente|Reembalagem/);
  assert.match(textoCertificado(dados), new RegExp(`Código de verificação: ${codigo}`));
});
