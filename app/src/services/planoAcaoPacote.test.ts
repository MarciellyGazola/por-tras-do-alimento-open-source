import test from 'node:test';
import assert from 'node:assert/strict';
import type { Anexo, ChecklistItem, Visita, VisitaNc } from '../types/domain';
import {
  aplicarTransicaoPlano,
  linhaPlanoAcao,
  ncFechadaPlano,
  pendenciasPlano,
  prazoPlanoInfo,
  resumoPlanoAcao,
  statusEfetivoPlano,
} from './planoAcaoLogic';
import { montarPacotePosVisita } from './pacotePosVisitaLogic';
import { normalizarNc } from './mappers';
import { alertasPrazoAcaoCorretiva, alertasVerificacaoEficacia, resumoNaoConformidades } from './indicadoresQualidade';

// Ondas 3+4 (12/12/2026): ciclo de evidência do plano de ação
// (status/evidência/prazo/verificado, JSONB sem migração) + pacote
// pós-visita 1 clique com dossiê.

function nc(sobrescrever: Partial<VisitaNc> = {}): VisitaNc {
  return {
    id: 'nc-1',
    setor: 'Armazenamento',
    descricao: 'Tela da janela com rasgo',
    acaoCorretiva: 'Trocar a tela',
    prazo: '2026-12-20',
    responsavel: 'Carlos',
    casoId: null,
    criticidade: 'media',
    ...sobrescrever,
  };
}

function visita(sobrescrever: Partial<Visita> = {}): Visita {
  return {
    id: 'v-1',
    estabId: 'estab-a',
    data: '2026-12-12',
    tipo: 'Rotina',
    status: 'Concluída',
    itens: [],
    nc: 1,
    ncs: [nc()],
    temps: [],
    setores: ['Armazenamento'],
    obs: null,
    pct: 90,
    criadoEm: '2026-12-12T00:00:00.000Z',
    atualizadoEm: '2026-12-12T00:00:00.000Z',
    ...sobrescrever,
  };
}

test('onda3 legado: sem planoStatus deriva aberta; evidência deriva aguardando verificação; ação/prazo não inventam andamento', () => {
  assert.equal(statusEfetivoPlano(nc()), 'aberta');
  assert.equal(
    statusEfetivoPlano(nc({ evidenciaPlano: 'Foto da tela nova arquivada' })),
    'aguardando-verificacao'
  );
  assert.equal(statusEfetivoPlano(nc({ planoStatus: 'em-andamento' })), 'em-andamento');
  // status inválido gravado não quebra: cai na derivação
  assert.equal(
    statusEfetivoPlano(nc({ planoStatus: 'fechada' as never })),
    'aberta'
  );
});

test('onda3 legado §59: verificação eficaz do caso fecha; anterior à visita não', () => {
  const comCaso = nc({ casoId: 'caso-1' });
  const verificacoes = [
    { id: 'ver-1', casoId: 'caso-1', resultado: 'eficaz' as const, verificadoEm: '2026-12-12', obs: null, por: 'RT', criadoEm: '', atualizadoEm: '' },
  ];
  assert.equal(statusEfetivoPlano(comCaso, '2026-12-12', verificacoes), 'verificada-eficaz');
  assert.equal(ncFechadaPlano(comCaso, '2026-12-13', verificacoes), false);
});

test('onda3 transição: aguardando verificação e verificada exigem evidência', () => {
  const sem = aplicarTransicaoPlano(nc(), 'aguardando-verificacao', { hoje: '2026-12-13' });
  assert.equal(sem.ok, false);
  const com = aplicarTransicaoPlano(nc(), 'aguardando-verificacao', {
    hoje: '2026-12-13',
    evidenciaPlano: 'Foto da tela nova',
  });
  assert.equal(com.ok, true);
  if (com.ok) {
    assert.equal(com.nc.planoStatus, 'aguardando-verificacao');
    assert.equal(com.nc.evidenciaEm, '2026-12-13');
    assert.equal(com.nc.historicoPlano?.length, 1);
    assert.equal(com.nc.historicoPlano?.[0].de, 'aberta');
  }
  const verificadaSemEvidencia = aplicarTransicaoPlano(nc(), 'verificada-eficaz', {
    hoje: '2026-12-13',
    verificadoPor: 'Marcielly',
  });
  assert.equal(verificadaSemEvidencia.ok, false);
});

test('onda3 transição: verificada carimba data/quem; não eficaz exige obs; reabrir preserva trilha', () => {
  const aguardando = nc({
    planoStatus: 'aguardando-verificacao',
    evidenciaPlano: 'Foto',
    evidenciaEm: '2026-12-13',
  });
  const ok = aplicarTransicaoPlano(aguardando, 'verificada-eficaz', {
    hoje: '2026-12-14',
    verificadoPor: 'Marcielly',
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.nc.verificadoEm, '2026-12-14');
    assert.equal(ok.nc.verificadoPor, 'Marcielly');
    assert.deepEqual(pendenciasPlano(ok.nc), []);
    const reaberta = aplicarTransicaoPlano(ok.nc, 'em-andamento', { hoje: '2026-12-15' });
    assert.equal(reaberta.ok, true);
    if (reaberta.ok) {
      assert.equal(reaberta.nc.evidenciaPlano, 'Foto');
      assert.equal(reaberta.nc.verificadoEm, '2026-12-14');
      assert.equal(reaberta.nc.historicoPlano?.length, 2);
    }
  }
  const semObs = aplicarTransicaoPlano(aguardando, 'nao-eficaz', {
    hoje: '2026-12-14',
    verificadoPor: 'Marcielly',
  });
  assert.equal(semObs.ok, false);
  const semQuem = aplicarTransicaoPlano(aguardando, 'verificada-eficaz', { hoje: '2026-12-14' });
  assert.equal(semQuem.ok, false);
});

test('onda3 pendências e prazo cobrado mudam com o status', () => {
  assert.deepEqual(pendenciasPlano(nc({ acaoCorretiva: '', prazo: null, responsavel: null })), [
    'ação corretiva',
    'prazo',
    'responsável',
  ]);
  assert.deepEqual(pendenciasPlano(nc({ planoStatus: 'aguardando-evidencia' })), [
    'evidência da correção',
  ]);
  // prazo da ação vencido
  const vencido = prazoPlanoInfo(nc(), '2026-12-12', '2026-12-22');
  assert.equal(vencido.estado, 'vencido');
  assert.equal(vencido.tipo, 'acao');
  // aguardando verificação cobra o prazo de verificação (média: prazo+30d)
  const aguardando = nc({ planoStatus: 'aguardando-verificacao', evidenciaPlano: 'Foto' });
  const info = prazoPlanoInfo(aguardando, '2026-12-12', '2026-12-22');
  assert.equal(info.tipo, 'verificacao');
  assert.equal(info.data, '2027-01-19');
  assert.equal(info.estado, 'em-dia');
  // verificada não cobra prazo
  const fechada = prazoPlanoInfo(
    nc({ planoStatus: 'verificada-eficaz', verificadoEm: '2026-12-21' }),
    '2026-12-12',
    '2026-12-22'
  );
  assert.equal(fechada.estado, 'concluido');
});

test('onda3 resumo + linha do plano', () => {
  const v = visita({
    ncs: [
      nc({ id: 'a' }),
      nc({ id: 'b', planoStatus: 'aguardando-evidencia' }),
      nc({ id: 'c', planoStatus: 'verificada-eficaz', evidenciaPlano: 'Foto', verificadoEm: '2026-12-11', verificadoPor: 'RT' }),
    ],
  });
  const resumo = resumoPlanoAcao([v], '2026-12-22');
  assert.equal(resumo.total, 3);
  assert.equal(resumo.abertas, 2);
  assert.equal(resumo.verificadas, 1);
  assert.equal(resumo.aguardandoEvidencia, 1);
  assert.equal(resumo.vencidas, 2); // a e b, prazo 20/12
  assert.match(linhaPlanoAcao(v.ncs[2], v.data), /Verificada eficaz/);
  assert.match(linhaPlanoAcao(v.ncs[2], v.data), /verificado em 11\/12\/2026/);
});

test('onda3 mappers: normalizarNc saneia ciclo e descarta lixo', () => {
  const normalizada = normalizarNc(
    nc({
      planoStatus: 'aguardando-evidencia',
      evidenciaPlano: '  Foto  ',
      evidenciaEm: '2026-12-13',
      historicoPlano: [
        { em: '2026-12-13', de: 'aberta', para: 'aguardando-evidencia' },
        { em: 'lixo', de: null, para: 'fechada' as never },
      ],
    })
  );
  assert.equal(normalizada.planoStatus, 'aguardando-evidencia');
  assert.equal(normalizada.evidenciaPlano, 'Foto');
  assert.equal(normalizada.historicoPlano?.length, 1);
  const legada = normalizarNc(nc());
  assert.equal(legada.planoStatus, null);
  assert.deepEqual(legada.historicoPlano, []);
});

test('onda3 indicadores/alertas respeitam o ciclo (verificada fecha sem caso; aguardando verificação alerta sem caso)', () => {
  const v = visita({
    ncs: [
      nc({ id: 'fechada', planoStatus: 'verificada-eficaz', evidenciaPlano: 'Foto', verificadoEm: '2026-12-12', verificadoPor: 'RT' }),
      nc({ id: 'aguardando', planoStatus: 'aguardando-verificacao', evidenciaPlano: 'Foto', prazo: '2026-11-01', prazoVerificacao: '2026-12-10' }),
    ],
  });
  const resumo = resumoNaoConformidades([v], []);
  assert.equal(resumo.fechadas, 1);
  assert.equal(resumo.abertas, 1);
  // prazo da ação não cobra quem já evidenciou nem quem verificou
  assert.equal(alertasPrazoAcaoCorretiva([v], [], '2026-12-12').length, 0);
  // verificação vencida alerta mesmo sem caso técnico
  const alertas = alertasVerificacaoEficacia([v], [], '2026-12-12');
  assert.equal(alertas.length, 1);
  assert.equal(alertas[0].ncId, 'aguardando');
  assert.equal(alertas[0].casoId, null);
});

test('onda4 pacote: manifesto honesto com pendências, dossiê e texto do cliente', () => {
  const v = visita({
    ncs: [
      nc({ id: 'a', planoStatus: 'aguardando-evidencia' }),
      nc({ id: 'b', descricao: 'Ralo sem tampa', acaoCorretiva: '', prazo: null, responsavel: null }),
    ],
  });
  const anexos: Anexo[] = [
    {
      id: 'an-1', estabId: 'estab-a', visitaId: 'v-1', pasta: 'Visitas', nome: 'foto-tela.jpg',
      tipo: 'image/jpeg', tamanho: 10, assetId: 'x', url: null, validade: null, obs: null,
      enviadoEm: '', criadoEm: '', atualizadoEm: '',
    },
    {
      id: 'an-2', estabId: 'outro', visitaId: 'v-1', pasta: 'Visitas', nome: 'de-outro.pdf',
      tipo: null, tamanho: 1, assetId: 'y', url: null, validade: null, obs: null,
      enviadoEm: '', criadoEm: '', atualizadoEm: '',
    },
  ];
  const checklist: ChecklistItem[] = [
    { id: 'estab-a__alvara', estabId: 'estab-a', key: 'alvara', status: 'tem', anexoId: null, validade: null, origemTem: null, temEm: null, temArquivoId: null, criadoEm: '', atualizadoEm: '' },
    { id: 'estab-a__art', estabId: 'estab-a', key: 'art', status: 'falta', anexoId: null, validade: null, origemTem: null, temEm: null, temArquivoId: null, criadoEm: '', atualizadoEm: '' },
  ];
  const pacote = montarPacotePosVisita({
    estab: { id: 'estab-a', nome: 'Pescados Balbinotti' },
    visita: v,
    visitasCliente: [v],
    anexos,
    checklist,
    hoje: '2026-12-12',
  });
  assert.equal(pacote.completo, false);
  assert.equal(pacote.evidenciasAnexadas.length, 1);
  assert.equal(pacote.evidenciasAnexadas[0].nome, 'foto-tela.jpg');
  assert.ok(pacote.pendencias.some((p) => p.includes('evidência da correção')));
  assert.ok(pacote.pendencias.some((p) => p.includes('Ralo sem tampa')));
  assert.equal(pacote.itens.find((i) => i.chave === 'relatorio')?.estado, 'pronto');
  assert.equal(pacote.itens.find((i) => i.chave === 'plano-acao')?.estado, 'pendente');
  assert.equal(pacote.dossie.checklistTem, 1);
  assert.equal(pacote.dossie.checklistFalta, 1);
  assert.match(pacote.textoCliente, /Plano de ação \(2 itens\)/);
  assert.match(pacote.manifestoTexto, /PENDÊNCIAS/);
  assert.match(pacote.nomeArquivoManifesto, /^Pacote_Pos_Visita_Pescados_Balbinotti_2026-12-12\.txt$/);
});

test('onda4 pacote completo: sem NC e visita concluída não inventa pendência; rascunho nunca é pronto', () => {
  // Ciência registrada: sem assinatura/recusa/ausência o pacote é
  // incompleto por pendência declarada (ver nc5w2hAssinaturaLogic.test).
  const limpa = visita({
    ncs: [],
    nc: 0,
    pct: 100,
    assinatura: {
      situacao: 'assinada',
      nome: 'Responsável Demo',
      cargo: null,
      em: '2026-12-12',
      motivo: null,
      testemunha: null,
      registradoPor: null,
    },
  });
  const pacote = montarPacotePosVisita({
    estab: { id: 'estab-a', nome: 'Cliente A' },
    visita: limpa,
    hoje: '2026-12-12',
  });
  assert.equal(pacote.completo, true);
  assert.deepEqual(pacote.pendencias, []);
  assert.equal(pacote.itens.find((i) => i.chave === 'plano-acao')?.estado, 'nao-aplicavel');
  assert.match(pacote.textoCliente, /Não foram registradas não conformidades/);

  const rascunho = montarPacotePosVisita({
    estab: { id: 'estab-a', nome: 'Cliente A' },
    visita: visita({ status: 'Rascunho', ncs: [], nc: 0 }),
    hoje: '2026-12-12',
  });
  assert.equal(rascunho.completo, false);
  assert.equal(rascunho.itens.find((i) => i.chave === 'relatorio')?.estado, 'pendente');
});
