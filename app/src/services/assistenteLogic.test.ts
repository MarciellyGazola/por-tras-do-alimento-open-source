import test from 'node:test';
import assert from 'node:assert/strict';
import type {
  Anexo,
  AssistenteRecebido,
  ChecklistItem,
  Estab,
  Exigencia,
  RevisaoClassificacao,
  Visita,
} from '../types/domain';
import {
  buscarEstruturado,
  responderNcsAbertas,
  responderPendenciasCliente,
  responderVencemEm30Dias,
  type AssistenteDados,
} from './assistenteLogic';

// Onda §63, frente A: assistente v1 determinístico (sem IA). Só dados
// fictícios. "Hoje" fixo: 11/12/2026 (data local, como o App usa).

const HOJE = new Date(2026, 11, 11);

function estab(id: string, nome: string): Estab {
  return {
    id,
    nome,
    razao: null,
    cnpj: null,
    segmento: 'Indústria de alimentos',
    cidade: 'Cidade Fictícia',
    endereco: null,
    responsavel: null,
    contato: null,
    situacao: 'Em diagnóstico',
    arquivado: false,
    arquivadoEm: null,
    obs: null,
    criadoEm: '2026-01-01T00:00:00.000Z',
    atualizadoEm: '2026-01-01T00:00:00.000Z',
  };
}

function anexo(id: string, estabId: string, nome: string, validade: string | null): Anexo {
  return {
    id,
    estabId,
    visitaId: null,
    pasta: '1 · Documentos',
    nome,
    tipo: 'application/pdf',
    tamanho: 1000,
    assetId: `ficticio/${id}.pdf`,
    url: null,
    validade,
    obs: null,
    enviadoEm: '2026-01-01T00:00:00.000Z',
    criadoEm: '2026-01-01T00:00:00.000Z',
    atualizadoEm: '2026-01-01T00:00:00.000Z',
  };
}

function checklist(
  estabId: string,
  key: string,
  status: ChecklistItem['status'],
  validade: string | null = null
): ChecklistItem {
  return {
    id: `${estabId}__${key}`,
    estabId,
    key,
    status,
    anexoId: null,
    validade,
    origemTem: null,
    temEm: null,
    temArquivoId: null,
    criadoEm: '2026-01-01T00:00:00.000Z',
    atualizadoEm: '2026-01-01T00:00:00.000Z',
  };
}

function visita(id: string, estabId: string, data: string, ncs: Visita['ncs']): Visita {
  return {
    id,
    estabId,
    data,
    tipo: 'Rotina',
    status: 'Concluída',
    itens: [],
    nc: ncs.length,
    ncs,
    temps: [],
    setores: [],
    obs: null,
    pct: 0,
    criadoEm: '2026-01-01T00:00:00.000Z',
    atualizadoEm: '2026-01-01T00:00:00.000Z',
  };
}

function dadosBase(): AssistenteDados {
  return {
    estabs: [estab('cli-1', 'Frigorífico Fictício'), estab('cli-2', 'Laticínio Exemplo')],
    anexos: [],
    checklist: [],
    visitas: [],
    exigencias: [],
  };
}

test('(§63) vencem em 30 dias: vencido entra, 30 dias entra, 31 não; contagens e fontes', () => {
  const dados = dadosBase();
  dados.anexos = [
    anexo('anx-vencido', 'cli-1', 'Alvará antigo.pdf', '2026-12-01'), // -10 dias
    anexo('anx-30', 'cli-1', 'Licença.pdf', '2027-01-10'), // exatamente +30
    anexo('anx-31', 'cli-2', 'Certificado.pdf', '2027-01-11'), // +31: fora
    anexo('anx-sem-validade', 'cli-2', 'Contrato.pdf', null),
  ];
  dados.checklist = [
    checklist('cli-2', 'controle_pragas', 'tem', '2026-12-11'), // vence hoje
    checklist('cli-1', 'manual_bpf', 'n.a.', '2026-12-01'), // n.a. não alerta
  ];

  const resposta = responderVencemEm30Dias(dados, HOJE);

  assert.equal(resposta.resumo, '1 vencido, 2 vencem em até 30 dias.');
  assert.equal(resposta.itens.length, 3);
  // Ordenado por dias restantes: vencido, hoje, +30.
  assert.deepEqual(
    resposta.itens.map((i) => i.fonte.id),
    ['anx-vencido', 'cli-2__controle_pragas', 'anx-30']
  );
  assert.deepEqual(resposta.itens[0].fonte, {
    tipo: 'anexo',
    id: 'anx-vencido',
    estabId: 'cli-1',
    rotulo: 'Alvará antigo.pdf',
  });
  assert.equal(resposta.itens[1].fonte.tipo, 'checklist');
  assert.match(resposta.itens[0].detalhe ?? '', /Vencido há 10 dias/);
  assert.match(resposta.itens[2].detalhe ?? '', /Vence em 30 dias/);
});

test('(§63) vencem em 30 dias: nada na janela → resposta vazia honesta', () => {
  const dados = dadosBase();
  dados.anexos = [anexo('anx-longe', 'cli-1', 'Licença.pdf', '2027-06-01')];
  const resposta = responderVencemEm30Dias(dados, HOJE);
  assert.equal(resposta.itens.length, 0);
  assert.match(resposta.resumo, /Nada vencido/);
});

test('(§63) NCs abertas: toda NC de visita conta (critério §63), prazo vencido primeiro, fonte nc', () => {
  const dados = dadosBase();
  dados.visitas = [
    visita('vis-1', 'cli-1', '2026-11-20', [
      {
        id: 'nc-sem-prazo',
        setor: 'Produção',
        descricao: 'Piso danificado',
        acaoCorretiva: 'Reparar',
        prazo: null,
        responsavel: null,
      },
      {
        id: 'nc-vencida',
        setor: 'Câmara fria',
        descricao: 'Borracha da porta rompida',
        acaoCorretiva: 'Trocar',
        prazo: '2026-12-01',
        responsavel: null,
      },
    ]),
    visita('vis-2', 'cli-2', '2026-12-05', [
      {
        id: 'nc-futura',
        setor: 'Expedição',
        descricao: 'Termômetro sem calibração',
        acaoCorretiva: 'Calibrar',
        prazo: '2026-12-20',
        responsavel: null,
      },
    ]),
    visita('vis-3', 'cli-1', '2026-12-08', []),
  ];

  const resposta = responderNcsAbertas(dados, HOJE);

  assert.equal(resposta.resumo, '3 NCs abertas em 2 clientes, 1 com prazo vencido.');
  assert.deepEqual(
    resposta.itens.map((i) => i.fonte.id),
    ['nc-vencida', 'nc-futura', 'nc-sem-prazo']
  );
  assert.deepEqual(resposta.itens[0].fonte, {
    tipo: 'nc',
    id: 'nc-vencida',
    estabId: 'cli-1',
    rotulo: 'Borracha da porta rompida',
  });
  assert.match(resposta.itens[0].detalhe ?? '', /prazo vencido há 10 dias/);
  assert.match(resposta.itens[2].detalhe ?? '', /sem prazo registrado/);
});

test('(§63) NCs abertas: nenhuma NC → resumo honesto', () => {
  const resposta = responderNcsAbertas(dadosBase(), HOJE);
  assert.equal(resposta.itens.length, 0);
  assert.match(resposta.resumo, /Nenhuma NC aberta/);
});

test('(§63) pendências do cliente: agrega checklist, validade, NC, exigência, revisão e recebido com fontes', () => {
  const dados = dadosBase();
  dados.checklist = [
    checklist('cli-1', 'manual_bpf', 'falta'),
    checklist('cli-1', 'pops_higienizacao', 'a_conferir'),
    checklist('cli-1', 'alvara_sanitario', 'tem', '2026-12-20'), // vencendo
    checklist('cli-1', 'controle_pragas', 'falta', '2026-12-01'), // falta E vencido: uma vez só
    checklist('cli-2', 'manual_bpf', 'falta'), // outro cliente: fora
  ];
  dados.anexos = [anexo('anx-vencido', 'cli-1', 'Laudo água.pdf', '2026-11-30')];
  dados.visitas = [
    visita('vis-1', 'cli-1', '2026-12-01', [
      {
        id: 'nc-1',
        setor: 'Produção',
        descricao: 'Ralo sem tela',
        acaoCorretiva: 'Instalar tela',
        prazo: '2026-12-15',
        responsavel: null,
      },
    ]),
  ];
  const exigencia: Exigencia = {
    id: 'exg-1',
    estabId: 'cli-1',
    origem: 'SIM',
    numero: '123/2026',
    titulo: 'Apresentar laudo de água',
    arquivoNome: null,
    arquivoAssetId: null,
    arquivoUrl: null,
    textoExtraido: null,
    classificacao: null,
    prazo: '2026-12-05',
    dataRecebimento: '2026-11-25',
    status: 'recebida',
    obs: null,
    criadoEm: '2026-11-25T00:00:00.000Z',
    atualizadoEm: '2026-11-25T00:00:00.000Z',
  };
  dados.exigencias = [
    exigencia,
    { ...exigencia, id: 'exg-encerrada', status: 'encerrada' },
  ];
  const revisao: RevisaoClassificacao = {
    id: 'rev-1',
    estabId: 'cli-1',
    anexoId: 'anx-revisao',
    classificacaoSugerida: 'laudo_potabilidade_agua',
    confianca: 0.7,
    trechoLido: null,
    motivo: 'confianca_baixa',
    fonteLeitura: 'local',
    status: 'pendente',
    decididoPor: null,
    decididoEm: null,
    criadoEm: '2026-12-10T00:00:00.000Z',
    atualizadoEm: '2026-12-10T00:00:00.000Z',
  };
  dados.revisoes = [revisao, { ...revisao, id: 'rev-aceita', status: 'aceito' }];
  const recebido: AssistenteRecebido = {
    id: 'rec-1',
    estabId: 'cli-1',
    nome: 'foto-alvara.jpg',
    tipo: 'image/jpeg',
    tamanho: 5000,
    assetId: 'recebidos/rec-1.jpg',
    status: 'a_revisar',
    classificacaoSugerida: null,
    confianca: null,
    motivo: 'imagem_sem_leitura_local',
    validadeSugerida: null,
    pastaSugerida: null,
    ehAso: false,
    anexoId: null,
    criadoEm: '2026-12-11T00:00:00.000Z',
    atualizadoEm: '2026-12-11T00:00:00.000Z',
  };
  dados.recebidos = [recebido, { ...recebido, id: 'rec-arquivado', status: 'arquivado' }];

  const resposta = responderPendenciasCliente(dados, 'cli-1', HOJE);

  // falta, a_conferir, falta+vencido (1x), checklist vencendo, anexo
  // vencido, NC, exigência, revisão, recebido = 9
  assert.equal(resposta.itens.length, 9);
  assert.equal(resposta.resumo, '9 pendências para Frigorífico Fictício.');
  const fontes = resposta.itens.map((i) => `${i.fonte.tipo}:${i.fonte.id}`);
  assert.ok(fontes.includes('checklist:cli-1__manual_bpf'));
  assert.ok(fontes.includes('checklist:cli-1__controle_pragas'));
  assert.equal(
    fontes.filter((f) => f === 'checklist:cli-1__controle_pragas').length,
    1,
    'item falta e vencido não duplica'
  );
  assert.ok(fontes.includes('anexo:anx-vencido'));
  assert.ok(fontes.includes('nc:nc-1'));
  assert.ok(fontes.includes('exigencia:exg-1'));
  assert.ok(fontes.includes('anexo:anx-revisao'));
  assert.ok(fontes.includes('recebido:rec-1'));
  assert.ok(resposta.itens.every((i) => i.fonte.estabId === 'cli-1'));
});

test('(§63) pendências: cliente inexistente → vazio honesto, sem lançar; cliente sem pendência idem', () => {
  const dados = dadosBase();
  const inexistente = responderPendenciasCliente(dados, 'cli-999', HOJE);
  assert.equal(inexistente.itens.length, 0);
  assert.match(inexistente.resumo, /Não encontrei/);

  const semPendencia = responderPendenciasCliente(dados, 'cli-1', HOJE);
  assert.equal(semPendencia.itens.length, 0);
  assert.match(semPendencia.resumo, /Nenhuma pendência/);
});

test('(§63) busca estruturada: mapeia fonte com id puro; query curta orienta; sem resultado é honesto', () => {
  const dados = dadosBase();
  dados.anexos = [anexo('anx-1', 'cli-1', 'Alvará sanitário 2026.pdf', null)];
  dados.checklist = [checklist('cli-1', 'alvara_sanitario', 'tem')];
  dados.visitas = [visita('vis-1', 'cli-1', '2026-12-01', [])];

  const resposta = buscarEstruturado('alvara', dados);
  const fontes = resposta.itens.map((i) => `${i.fonte.tipo}:${i.fonte.id}`);
  assert.ok(fontes.includes('anexo:anx-1'));
  assert.ok(fontes.includes('checklist:cli-1__alvara_sanitario'));
  assert.ok(resposta.itens.every((i) => !i.fonte.id.includes(':')));

  const cliente = buscarEstruturado('frigorifico', dados);
  assert.deepEqual(cliente.itens[0].fonte, {
    tipo: 'cliente',
    id: 'cli-1',
    estabId: 'cli-1',
    rotulo: 'Frigorífico Fictício',
  });

  const curta = buscarEstruturado('a', dados);
  assert.equal(curta.itens.length, 0);
  assert.match(curta.resumo, /pelo menos 2 letras/);

  const nada = buscarEstruturado('xyzinexistente', dados);
  assert.equal(nada.itens.length, 0);
  assert.match(nada.resumo, /Nada encontrado/);
});
