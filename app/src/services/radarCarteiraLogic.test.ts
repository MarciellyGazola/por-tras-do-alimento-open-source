import test from 'node:test';
import assert from 'node:assert/strict';
import {
  montarRadarCarteira,
  textoRadarCarteira,
  type DadosRadarCarteira,
} from './radarCarteiraLogic';

// Radar de risco da carteira: sinais com evidência, sem score único,
// sem inventar vencimento de data ausente/inválida.

const HOJE = '2026-12-13';

function dadosBase(): DadosRadarCarteira {
  return {
    estabs: [
      { id: 'a', nome: 'Cliente A', arquivado: false },
      { id: 'b', nome: 'Cliente B', arquivado: false },
      { id: 'c', nome: 'Arquivado', arquivado: true },
    ],
    visitas: [],
    exigencias: [],
    anexos: [],
    checklist: [],
    pacs: [],
  };
}

test('exigência vencida ordena antes de documento vencido; arquivado fora', () => {
  const dados = dadosBase();
  dados.exigencias = [
    { estabId: 'b', prazo: '2026-12-01', status: 'recebida' },
    { estabId: 'b', prazo: '2026-11-20', status: 'em_analise' },
    { estabId: 'b', prazo: '2026-11-01', status: 'encerrada' },
    { estabId: 'c', prazo: '2026-01-01', status: 'recebida' },
  ];
  dados.anexos = [{ estabId: 'a', validade: '2026-12-10' }];
  const radar = montarRadarCarteira(dados, HOJE);
  assert.equal(radar.clientes[0].estabId, 'b');
  const sinal = radar.clientes[0].sinais.find(
    (s) => s.tipo === 'exigencia-vencida'
  );
  assert.equal(sinal?.quantidade, 2);
  assert.equal(sinal?.desde, '2026-11-20');
  assert.equal(radar.totaisPorSinal['exigencia-vencida'], 2);
  assert.ok(!radar.clientes.some((c) => c.estabId === 'c'));
});

test('data ausente/inválida não vira vencimento; NC verificada eficaz sai', () => {
  const dados = dadosBase();
  dados.exigencias = [
    { estabId: 'a', prazo: null, status: 'recebida' },
    { estabId: 'a', prazo: 'não-é-data', status: 'recebida' },
  ];
  dados.visitas = [
    {
      estabId: 'a',
      data: '2026-12-10',
      status: 'Concluída',
      ncs: [
        {
          id: 'nc1', setor: 'S', descricao: 'x', acaoCorretiva: '',
          prazo: '2026-12-01', responsavel: null,
          planoStatus: 'verificada-eficaz', criticidade: 'critica',
        },
        {
          id: 'nc2', setor: 'S', descricao: 'y', acaoCorretiva: '',
          prazo: null, responsavel: null, criticidade: 'alta',
        },
      ],
    },
  ];
  const radar = montarRadarCarteira(dados, HOJE);
  const a = radar.clientes.find((c) => c.estabId === 'a');
  assert.ok(a);
  assert.ok(!a.sinais.some((s) => s.tipo === 'exigencia-vencida'));
  assert.ok(!a.sinais.some((s) => s.tipo === 'nc-vencida'));
  const critica = a.sinais.find((s) => s.tipo === 'nc-critica-aberta');
  assert.equal(critica?.quantidade, 1);
});

test('sem visita: janela operacional declarada, não norma; rascunho não conta', () => {
  const dados = dadosBase();
  dados.visitas = [
    { estabId: 'a', data: '2026-10-01', status: 'Concluída', ncs: [] },
    { estabId: 'b', data: '2026-12-12', status: 'Rascunho', ncs: [] },
  ];
  const radar = montarRadarCarteira(dados, HOJE, 45);
  const a = radar.clientes.find((c) => c.estabId === 'a');
  const sinalA = a?.sinais.find((s) => s.tipo === 'sem-visita-recente');
  assert.match(sinalA?.detalhe ?? '', /não é norma/);
  assert.equal(a?.diasSemVisita, 73);
  const b = radar.clientes.find((c) => c.estabId === 'b');
  assert.match(
    b?.sinais.find((s) => s.tipo === 'sem-visita-recente')?.detalhe ?? '',
    /Sem visita concluída registrada/
  );
  // Janela maior tira o sinal de A sem mudar nenhum outro dado.
  const radar90 = montarRadarCarteira(dados, HOJE, 90);
  assert.ok(
    !radar90.clientes
      .find((c) => c.estabId === 'a')
      ?.sinais.some((s) => s.tipo === 'sem-visita-recente')
  );
});

test('PAC/checklist/documento: sinais separados, n.a. não vence', () => {
  const dados = dadosBase();
  dados.pacs = [
    { estabId: 'a', status: 'desatualizado' },
    { estabId: 'a', status: 'em_revisao' },
    { estabId: 'a', status: 'vigente' },
  ];
  dados.checklist = [
    { estabId: 'a', status: 'falta', validade: null },
    { estabId: 'a', status: 'n.a.', validade: '2026-01-01' },
    { estabId: 'a', status: 'tem', validade: '2026-12-01' },
  ];
  dados.visitas = [
    { estabId: 'a', data: '2026-12-12', status: 'Concluída', ncs: [] },
    { estabId: 'b', data: '2026-12-12', status: 'Concluída', ncs: [] },
  ];
  const radar = montarRadarCarteira(dados, HOJE);
  const a = radar.clientes.find((c) => c.estabId === 'a');
  assert.deepEqual(
    a?.sinais.map((s) => s.tipo),
    ['documento-vencido', 'pac-desatualizado', 'pac-em-revisao', 'checklist-faltante']
  );
  assert.equal(radar.clientesSemSinal, 1);
  assert.match(radar.textoResumo, /sem nota única/);
});

test('texto puro: paridade com sinais e ressalva de sem-sinal ≠ regular', () => {
  const dados = dadosBase();
  dados.visitas = [
    { estabId: 'b', data: '2026-12-12', status: 'Concluída', ncs: [] },
  ];
  const texto = textoRadarCarteira(montarRadarCarteira(dados, HOJE));
  assert.match(texto, /Cliente A/);
  assert.match(texto, /Ação sugerida: Agendar visita de rotina/);
  assert.match(texto, /não é declaração de regularidade/);
  assert.ok(!/score|pontuação de risco: \d/i.test(texto));
});

test('carteira sem sinal: resumo não declara regularidade', () => {
  const dados = dadosBase();
  dados.visitas = [
    { estabId: 'a', data: '2026-12-12', status: 'Concluída', ncs: [] },
    { estabId: 'b', data: '2026-12-12', status: 'Concluída', ncs: [] },
  ];
  const radar = montarRadarCarteira(dados, HOJE);
  assert.equal(radar.clientes.length, 0);
  assert.equal(radar.clientesSemSinal, 2);
  assert.match(radar.textoResumo, /não declara regularidade/);
});
