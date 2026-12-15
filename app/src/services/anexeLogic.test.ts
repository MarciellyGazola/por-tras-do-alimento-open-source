import test from 'node:test';
import assert from 'node:assert/strict';
import type {
  AssistenteAcao,
  AssistenteAcaoRow,
  AssistenteRecebido,
  AssistenteRecebidoRow,
  Estab,
} from '../types/domain';
import {
  identificarClientePorCnpj,
  montarAcaoSombra,
  montarPlanoAnexe,
  rotuloMotivoAnexe,
  selecionarDescartadosParaLimpeza,
} from './anexeLogic';
import {
  mapAssistenteAcaoAppToRow,
  mapAssistenteAcaoRowToApp,
  mapAssistenteRecebidoAppToRow,
  mapAssistenteRecebidoRowToApp,
} from './mappers';

// Onda §63, frente A: "Anexe" universal — plano proposto (nada grava
// sozinho), log sombra só metadados, limpeza de descartados e mappers.
// Só dados fictícios (CNPJs inventados, sem validade real).

function estab(id: string, nome: string, cnpj: string | null): Estab {
  return {
    id,
    nome,
    razao: null,
    cnpj,
    segmento: null,
    cidade: null,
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

const CLIENTE = estab('cli-1', 'Frigorífico Fictício', '11.111.111/0001-11');
const OUTRO = estab('cli-2', 'Laticínio Exemplo', '22.222.222/0001-22');

test('(§63) plano marcarTem vira proposta aguardando a RT — não marca nada sozinho', () => {
  const plano = montarPlanoAnexe({
    resultado: {
      tipo: 'marcarTem',
      chave: 'alvara_sanitario',
      confianca: 0.95,
      validade: '2027-06-30',
    },
    estabIdentificado: CLIENTE,
  });

  assert.equal(plano.statusDestino, 'a_revisar');
  assert.equal(plano.estabIdSugerido, 'cli-1');
  assert.equal(plano.checklistKeySugerida, 'alvara_sanitario');
  assert.equal(plano.validadeSugerida, '2027-06-30');
  assert.equal(plano.confianca, 0.95);
  assert.equal(plano.motivo, 'ok');
  assert.equal(plano.ehAso, false);
  assert.ok(plano.pastaSugerida, 'pasta padrão do item sugerido');
  assert.deepEqual(
    plano.acoes.map((a) => a.tipo),
    ['arquivar', 'marcar_checklist']
  );
  const marcar = plano.acoes[1];
  assert.equal(marcar.tipo, 'marcar_checklist');
  if (marcar.tipo === 'marcar_checklist') {
    assert.equal(marcar.checklistKey, 'alvara_sanitario');
  }
});

test('(§63) plano ASO: ehAso e NENHUMA ação de marcar checklist (só arquivar, RT decide)', () => {
  const porMotivo = montarPlanoAnexe({
    resultado: {
      tipo: 'aRevisar',
      classificacaoSugerida: 'aso_manipuladores',
      confianca: 0.9,
      trechoLido: 'trecho fictício que não pode vazar',
      motivo: 'aso_dado_sensivel',
      fonteLeitura: 'local',
    },
    estabIdentificado: CLIENTE,
  });
  assert.equal(porMotivo.ehAso, true);
  assert.equal(porMotivo.statusDestino, 'a_revisar');
  assert.deepEqual(
    porMotivo.acoes.map((a) => a.tipo),
    ['arquivar']
  );
  assert.ok(!JSON.stringify(porMotivo).includes('trecho fictício'));

  // Mesmo se algo improvável devolvesse marcarTem de ASO, o plano não
  // sugere marcar: a trava é pela chave também.
  const porChave = montarPlanoAnexe({
    resultado: {
      tipo: 'marcarTem',
      chave: 'aso_manipuladores',
      confianca: 0.99,
      validade: '2027-01-01',
    },
    estabIdentificado: CLIENTE,
  });
  assert.equal(porChave.ehAso, true);
  assert.deepEqual(
    porChave.acoes.map((a) => a.tipo),
    ['arquivar']
  );
});

test('(§63) plano foto: sem sugestão de item/pasta/validade, motivo legível', () => {
  const plano = montarPlanoAnexe({
    resultado: {
      tipo: 'aRevisar',
      classificacaoSugerida: null,
      confianca: null,
      trechoLido: null,
      motivo: 'imagem_sem_leitura_local',
      fonteLeitura: 'local',
    },
    estabIdentificado: null,
    estabContexto: OUTRO,
  });
  assert.equal(plano.checklistKeySugerida, null);
  assert.equal(plano.pastaSugerida, null);
  assert.equal(plano.validadeSugerida, null);
  assert.equal(plano.confianca, null);
  assert.equal(plano.ehAso, false);
  // Sem CNPJ identificado, vale o cliente de contexto.
  assert.equal(plano.estabIdSugerido, 'cli-2');
  assert.deepEqual(
    plano.acoes.map((a) => a.tipo),
    ['arquivar']
  );
  assert.match(rotuloMotivoAnexe(plano.motivo), /Foto ou imagem/);
});

test('(§63) plano aRevisar com sugestão: sugere arquivar + marcar, aguardando confirmação', () => {
  const plano = montarPlanoAnexe({
    resultado: {
      tipo: 'aRevisar',
      classificacaoSugerida: 'controle_pragas',
      confianca: 0.7,
      trechoLido: null,
      motivo: 'confianca_baixa',
      fonteLeitura: 'local',
    },
    estabIdentificado: null,
  });
  assert.equal(plano.statusDestino, 'a_revisar');
  assert.equal(plano.estabIdSugerido, null);
  assert.equal(plano.checklistKeySugerida, 'controle_pragas');
  assert.deepEqual(
    plano.acoes.map((a) => a.tipo),
    ['arquivar', 'marcar_checklist']
  );
});

test('(§63) identificar cliente por CNPJ: match, sem match e ambíguo → null', () => {
  const texto = 'Documento do estabelecimento CNPJ 11.111.111/0001-11, válido.';
  assert.equal(identificarClientePorCnpj(texto, [CLIENTE, OUTRO])?.id, 'cli-1');
  // Só dígitos também casa.
  assert.equal(
    identificarClientePorCnpj('cnpj 22222222000122', [CLIENTE, OUTRO])?.id,
    'cli-2'
  );
  // Sem CNPJ no texto / CNPJ de terceiro: null.
  assert.equal(identificarClientePorCnpj('sem cnpj aqui', [CLIENTE]), null);
  assert.equal(
    identificarClientePorCnpj('CNPJ 33.333.333/0001-33', [CLIENTE, OUTRO]),
    null
  );
  // Ambíguo: mesmo CNPJ em dois clientes → null (RT decide).
  const duplicado = estab('cli-3', 'Filial Fictícia', '11111111000111');
  assert.equal(identificarClientePorCnpj(texto, [CLIENTE, duplicado]), null);
  // Ambíguo: documento citando dois clientes → null.
  assert.equal(
    identificarClientePorCnpj(
      '11.111.111/0001-11 e 22.222.222/0001-22',
      [CLIENTE, OUTRO]
    ),
    null
  );
});

test('(§63) log sombra: só metadados — nenhuma chave/valor de trecho ou CNPJ', () => {
  const acao = montarAcaoSombra({
    recebidoId: 'rec-1',
    estabId: 'cli-1',
    tipoAcao: 'plano_proposto',
    tipoDocumento: 'alvara_sanitario',
    camposChecados: ['cnpj', 'legibilidade', 'validade', 'final'],
    score: 0.95,
    decisao: 'proposto',
    agora: new Date('2026-12-11T12:00:00.000Z'),
  });
  assert.deepEqual(Object.keys(acao).sort(), [
    'camposChecados',
    'criadoEm',
    'decisao',
    'estabId',
    'recebidoId',
    'score',
    'tipoAcao',
    'tipoDocumento',
  ]);
  const serializado = JSON.stringify(acao);
  assert.ok(!serializado.includes('11.111.111'));
  assert.ok(!serializado.includes('11111111000111'));
  assert.equal(acao.criadoEm, '2026-12-11T12:00:00.000Z');
  assert.deepEqual(acao.camposChecados, ['cnpj', 'legibilidade', 'validade', 'final']);
});

function recebido(
  id: string,
  status: AssistenteRecebido['status'],
  atualizadoEm: string,
  assetId = `recebidos/${id}.pdf`
): AssistenteRecebido {
  return {
    id,
    estabId: 'cli-1',
    nome: `${id}.pdf`,
    tipo: 'application/pdf',
    tamanho: 1000,
    assetId,
    status,
    classificacaoSugerida: null,
    confianca: null,
    motivo: null,
    validadeSugerida: null,
    pastaSugerida: null,
    ehAso: false,
    anexoId: null,
    criadoEm: '2026-12-01T00:00:00.000Z',
    atualizadoEm,
  };
}

test('(§63) limpeza: descartado há ≥7 dias entra; recente, sem arquivo e outros status não; forçar pega todos com arquivo', () => {
  const hoje = new Date('2026-12-11T12:00:00.000Z');
  const recebidos = [
    recebido('rec-antigo', 'descartado', '2026-12-04T12:00:00.000Z'), // exatamente 7 dias
    recebido('rec-recente', 'descartado', '2026-12-10T12:00:00.000Z'), // 1 dia
    recebido('rec-sem-arquivo', 'descartado', '2026-11-01T12:00:00.000Z', ''),
    recebido('rec-revisar', 'a_revisar', '2026-11-01T12:00:00.000Z'),
    recebido('rec-arquivado', 'arquivado', '2026-11-01T12:00:00.000Z'),
  ];
  assert.deepEqual(selecionarDescartadosParaLimpeza(recebidos, hoje), ['rec-antigo']);
  assert.deepEqual(
    selecionarDescartadosParaLimpeza(recebidos, hoje, { forcarTodos: true }),
    ['rec-antigo', 'rec-recente']
  );
  assert.deepEqual(
    selecionarDescartadosParaLimpeza(recebidos, hoje, { diasRetencao: 0 }),
    ['rec-antigo', 'rec-recente']
  );
});

test('(§63) rótulos de motivo: conhecidos legíveis; marcador não-final vira frase honesta', () => {
  assert.match(rotuloMotivoAnexe('aso_dado_sensivel'), /ASO/);
  assert.match(rotuloMotivoAnexe('cnpj_divergente'), /CNPJ/);
  assert.match(rotuloMotivoAnexe('protocolo'), /não ser a versão final/);
  assert.equal(rotuloMotivoAnexe(''), 'Aguardando revisão');
});

test('(§63) mappers recebido: round-trip e default seguro fora do enum', () => {
  const row: AssistenteRecebidoRow = {
    id: 'rec-1',
    estab_id: 'cli-1',
    nome: 'alvara.pdf',
    tipo: 'application/pdf',
    tamanho: 12345,
    asset_id: 'recebidos/rec-1.pdf',
    status: 'a_revisar',
    classificacao_sugerida: 'alvara_sanitario',
    confianca: 0.95,
    motivo: 'ok',
    validade_sugerida: '2027-06-30',
    pasta_sugerida: '1 · Documentos',
    eh_aso: false,
    anexo_id: null,
    criado_em: '2026-12-11T12:00:00.000Z',
    atualizado_em: '2026-12-11T12:00:00.000Z',
  };
  const app = mapAssistenteRecebidoRowToApp(row);
  assert.equal(app.estabId, 'cli-1');
  assert.equal(app.validadeSugerida, '2027-06-30');
  assert.deepEqual(mapAssistenteRecebidoAppToRow(app), row);

  const estranho = mapAssistenteRecebidoRowToApp({
    ...row,
    status: 'status_inventado' as AssistenteRecebidoRow['status'],
    confianca: 'não-número' as unknown as number,
    eh_aso: 'sim' as unknown as boolean,
  });
  // Default seguro: aguarda a RT, nunca some como arquivado/descartado.
  assert.equal(estranho.status, 'a_revisar');
  assert.equal(estranho.confianca, null);
  assert.equal(estranho.ehAso, false);
});

test('(§63) mappers ação sombra: round-trip e default seguro fora do enum', () => {
  const row: AssistenteAcaoRow = {
    id: 'acao-1',
    recebido_id: 'rec-1',
    estab_id: 'cli-1',
    tipo_acao: 'plano_confirmado',
    tipo_documento: 'alvara_sanitario',
    campos_checados: ['cnpj', 'validade'],
    score: 0.95,
    decisao: 'confirmado_rt',
    criado_em: '2026-12-11T12:00:00.000Z',
  };
  const app: AssistenteAcao = mapAssistenteAcaoRowToApp(row);
  assert.equal(app.tipoAcao, 'plano_confirmado');
  assert.deepEqual(mapAssistenteAcaoAppToRow(app), row);

  const estranho = mapAssistenteAcaoRowToApp({
    ...row,
    tipo_acao: 'apagou_tudo' as AssistenteAcaoRow['tipo_acao'],
    campos_checados: 'cnpj' as unknown as string[],
    recebido_id: null,
  });
  assert.equal(estranho.tipoAcao, 'classificacao_proposta');
  assert.deepEqual(estranho.camposChecados, []);
  assert.equal(estranho.recebidoId, null);
});
