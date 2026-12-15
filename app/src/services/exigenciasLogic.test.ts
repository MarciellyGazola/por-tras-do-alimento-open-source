import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEstabCodigo,
  canEditResposta,
  canGerarMinuta,
  canMarcarExigenciaRespondida,
  canTransitionExigencia,
  canTransitionResposta,
  descreverDistanciaPrazo,
  describePrazo,
  getPrazoStatus,
} from '../utils/exigencias';
import { mapExigenciaAppToRow, mapExigenciaRowToApp, mapRespostaAppToRow, mapRespostaRowToApp } from './mappers';
import { blobToBase64, buildSimWebappPayload, gerarMinutaViaWebapp, isAsoFileName, type SimWebappPayload } from './simWebapp';
import type { Estab, Exigencia, ExigenciaRow, RespostaRow } from '../types/domain';

const estabBalbinotti: Estab = {
  id: 'estab-balbinotti',
  nome: 'Pescados Balbinotti',
  razao: 'Balbinotti Indústria e Comércio de Pescados Ltda.',
  cnpj: '11.222.333/0001-81',
  segmento: 'Agroindústria de Pescados (SIM)',
  cidade: 'Rio dos Índios/RS',
  endereco: 'Linha São José, Km 4',
  responsavel: 'Carlos Balbinotti',
  contato: '(55) 99912-3401',
  situacao: 'Ativo',
  arquivado: false,
  arquivadoEm: null,
  obs: null,
  criadoEm: '2026-01-01T00:00:00.000Z',
  atualizadoEm: '2026-01-01T00:00:00.000Z',
};

const estabSerraAlta: Estab = {
  ...estabBalbinotti,
  id: 'estab-serra-alta',
  nome: 'Laticínios Serra Alta',
  razao: null,
  cnpj: null,
  segmento: 'Agroindústria de Laticínios',
  cidade: 'Seberi/RS',
  responsavel: null,
  contato: null,
};

const exigenciaBase: Exigencia = {
  id: 'exig-1',
  estabId: 'estab-balbinotti',
  origem: 'SIM',
  numero: 'RNC nº 001/2026',
  titulo: 'RNC nº 001/2026 — adequações estruturais',
  arquivoNome: 'RNC_001_2026.jpg',
  arquivoAssetId: 'estab-balbinotti/exig-1_RNC_001_2026.jpg',
  arquivoUrl: null,
  textoExtraido: 'Texto extraído da exigência.',
  classificacao: 'RNC',
  prazo: '2026-12-20',
  dataRecebimento: '2026-12-09',
  status: 'recebida',
  obs: null,
  criadoEm: '2026-12-09T10:00:00.000Z',
  atualizadoEm: '2026-12-09T10:00:00.000Z',
};

test('Transições de status da exigência seguem o fluxo recebida → em_analise → rascunho_pronto → respondida → encerrada', () => {
  assert.equal(canTransitionExigencia('recebida', 'em_analise'), true);
  assert.equal(canTransitionExigencia('em_analise', 'rascunho_pronto'), true);
  assert.equal(canTransitionExigencia('rascunho_pronto', 'respondida'), true);
  assert.equal(canTransitionExigencia('respondida', 'encerrada'), true);

  // Encerrar é permitido de qualquer estado não-terminal
  assert.equal(canTransitionExigencia('recebida', 'encerrada'), true);
  assert.equal(canTransitionExigencia('em_analise', 'encerrada'), true);
  assert.equal(canTransitionExigencia('rascunho_pronto', 'encerrada'), true);

  // Pulos e retornos são inválidos; encerrada é terminal
  assert.equal(canTransitionExigencia('recebida', 'rascunho_pronto'), false);
  assert.equal(canTransitionExigencia('recebida', 'respondida'), false);
  assert.equal(canTransitionExigencia('rascunho_pronto', 'em_analise'), false);
  assert.equal(canTransitionExigencia('respondida', 'rascunho_pronto'), false);
  assert.equal(canTransitionExigencia('encerrada', 'recebida'), false);
  assert.equal(canTransitionExigencia('encerrada', 'encerrada'), false);
});

test('Marcar como enviada move a exigência para respondida de qualquer estado não-terminal, nunca de encerrada', () => {
  assert.equal(canMarcarExigenciaRespondida('recebida'), true);
  assert.equal(canMarcarExigenciaRespondida('em_analise'), true);
  assert.equal(canMarcarExigenciaRespondida('rascunho_pronto'), true);
  assert.equal(canMarcarExigenciaRespondida('respondida'), false);
  assert.equal(canMarcarExigenciaRespondida('encerrada'), false);
});

test('Transições de status da resposta são só rascunho → aprovado → enviado', () => {
  assert.equal(canTransitionResposta('rascunho', 'aprovado'), true);
  assert.equal(canTransitionResposta('aprovado', 'enviado'), true);

  assert.equal(canTransitionResposta('rascunho', 'enviado'), false);
  assert.equal(canTransitionResposta('aprovado', 'rascunho'), false);
  assert.equal(canTransitionResposta('enviado', 'aprovado'), false);
  assert.equal(canTransitionResposta('enviado', 'enviado'), false);

  assert.equal(canEditResposta('rascunho'), true);
  assert.equal(canEditResposta('aprovado'), false);
  assert.equal(canEditResposta('enviado'), false);
});

test('Gerar minuta só é permitido antes da resposta ao órgão', () => {
  assert.equal(canGerarMinuta('recebida'), true);
  assert.equal(canGerarMinuta('em_analise'), true);
  assert.equal(canGerarMinuta('rascunho_pronto'), true);
  assert.equal(canGerarMinuta('respondida'), false);
  assert.equal(canGerarMinuta('encerrada'), false);
});

test('Prazo da exigência: vencido, vence hoje, vencendo em até 7 dias, em dia, sem prazo', () => {
  const ref = new Date(2026, 11, 9); // 09/12/2026
  assert.equal(getPrazoStatus('2026-12-08', ref), 'vencido');
  assert.equal(getPrazoStatus('2026-12-09', ref), 'vence_hoje');
  assert.equal(getPrazoStatus('2026-12-10', ref), 'vencendo');
  assert.equal(getPrazoStatus('2026-12-16', ref), 'vencendo'); // 7 dias
  assert.equal(getPrazoStatus('2026-12-17', ref), 'em_dia'); // 8 dias
  assert.equal(getPrazoStatus(null, ref), 'sem_prazo');

  assert.equal(describePrazo('2026-12-08', ref), 'Prazo vencido há 1 dia');
  assert.equal(describePrazo('2026-12-09', ref), 'Prazo vence hoje');
  assert.equal(describePrazo('2026-12-10', ref), 'Prazo vence amanhã');
  assert.equal(describePrazo('2026-12-16', ref), 'Prazo vence em 7 dias');
  assert.equal(describePrazo(null, ref), 'Sem prazo');
});

// Auditoria de UX (#18): a lista mostra "Prazo: 15/12/2026 (em 5 dias)"
// numa só linha — a distância curta compõe a data, sem repetir o selo.
test('descreverDistanciaPrazo: distância curta do prazo para a lista de exigências', () => {
  const ref = new Date(2026, 11, 9); // 09/12/2026
  assert.equal(descreverDistanciaPrazo('2026-12-05', ref), 'vencido há 4 dias');
  assert.equal(descreverDistanciaPrazo('2026-12-08', ref), 'vencido há 1 dia');
  assert.equal(descreverDistanciaPrazo('2026-12-09', ref), 'hoje');
  assert.equal(descreverDistanciaPrazo('2026-12-10', ref), 'amanhã');
  assert.equal(descreverDistanciaPrazo('2026-12-14', ref), 'em 5 dias');
  assert.equal(descreverDistanciaPrazo(null, ref), null);
});

test('Código anonimizado do cliente nunca contém nome, razão social ou CNPJ', () => {
  const all = [estabBalbinotti, estabSerraAlta];
  const codigo = buildEstabCodigo(estabBalbinotti, all);
  // Ordem alfabética dos ativos: "Laticínios Serra Alta" < "Pescados Balbinotti"
  assert.equal(codigo, 'Cliente B — agroindústria de pescados, Rio dos Índios/RS');
  assert.equal(buildEstabCodigo(estabSerraAlta, all), 'Cliente A — agroindústria de laticínios, Seberi/RS');

  for (const c of [codigo, buildEstabCodigo(estabSerraAlta, all)]) {
    assert.ok(!c.includes('Balbinotti'));
    assert.ok(!c.includes('Serra Alta'));
    assert.ok(!c.includes('11.222.333'));
    assert.ok(!c.includes('Carlos'));
  }
});

test('Mappers snake_case <-> camelCase de exigencias e respostas preservam todos os campos', () => {
  const exigenciaRow: ExigenciaRow = {
    id: 'exig-1',
    estab_id: 'estab-balbinotti',
    origem: 'SIM',
    numero: 'RNC nº 001/2026',
    titulo: 'RNC nº 001/2026 — adequações estruturais',
    arquivo_nome: 'RNC_001_2026.jpg',
    arquivo_asset_id: 'estab-balbinotti/exig-1_RNC_001_2026.jpg',
    arquivo_url: null,
    texto_extraido: 'Texto extraído da exigência.',
    classificacao: 'RNC',
    prazo: '2026-12-20',
    data_recebimento: '2026-12-09',
    status: 'rascunho_pronto',
    obs: 'Obs',
    criado_em: '2026-12-09T10:00:00.000Z',
    atualizado_em: '2026-12-09T10:00:00.000Z',
  };

  const exigenciaApp = mapExigenciaRowToApp(exigenciaRow);
  assert.equal(exigenciaApp.status, 'rascunho_pronto');
  assert.equal(exigenciaApp.arquivoAssetId, 'estab-balbinotti/exig-1_RNC_001_2026.jpg');
  assert.equal(exigenciaApp.dataRecebimento, '2026-12-09');
  assert.deepEqual(mapExigenciaAppToRow(exigenciaApp), exigenciaRow);

  // Status/origem desconhecidos caem nos padrões seguros
  assert.equal(mapExigenciaRowToApp({ ...exigenciaRow, status: 'inexistente' }).status, 'recebida');
  assert.equal(mapExigenciaRowToApp({ ...exigenciaRow, origem: 'Outro órgão' }).origem, 'SIM');

  const respostaRow: RespostaRow = {
    id: 'resp-1',
    exigencia_id: 'exig-1',
    minuta: 'Minuta de teste.',
    normas_citadas: 'Lei 1.132/2017',
    plano_acao: 'Plano de teste.',
    status: 'aprovado',
    gerada_por: 'gemini',
    aprovado_por: 'marcielly@example.com',
    aprovado_em: '2026-12-10T09:00:00.000Z',
    enviado_em: null,
    obs: null,
    criado_em: '2026-12-09T11:00:00.000Z',
    atualizado_em: '2026-12-10T09:00:00.000Z',
  };

  const respostaApp = mapRespostaRowToApp(respostaRow);
  assert.equal(respostaApp.status, 'aprovado');
  assert.equal(respostaApp.aprovadoPor, 'marcielly@example.com');
  assert.deepEqual(mapRespostaAppToRow(respostaApp), respostaRow);
  assert.equal(mapRespostaRowToApp({ ...respostaRow, status: 'inexistente' }).status, 'rascunho');
});

test('Payload do webapp contém só os campos do doPost, sem dado identificável de cliente', () => {
  const payload = buildSimWebappPayload({
    exigencia: exigenciaBase,
    estab: estabBalbinotti,
    allEstabs: [estabBalbinotti, estabSerraAlta],
    arquivoBase64: 'BASE64TESTE',
    arquivoMime: 'image/jpeg',
    token: 'token-teste',
  });

  // Campos exatos esperados pelo doPost do Code.gs
  assert.deepEqual(Object.keys(payload).sort(), [
    'arquivoAssetId',
    'arquivoBase64',
    'arquivoMime',
    'arquivoNome',
    'contextoBase',
    'dataRecebimento',
    'estabCodigo',
    'estabId',
    'estabSetor',
    'exigenciaId',
    'mapaCodigos',
    'numero',
    'origem',
    'prazo',
    'titulo',
    'token',
  ].sort());

  // Reaproveita a exigência do upload e o arquivo no bucket
  assert.equal(payload.exigenciaId, 'exig-1');
  assert.equal(payload.arquivoAssetId, 'estab-balbinotti/exig-1_RNC_001_2026.jpg');
  assert.equal(payload.arquivoNome, 'RNC_001_2026.jpg');

  // LGPD: nenhum nome, razão social, CNPJ, endereço ou responsável no payload
  const serialized = JSON.stringify(payload);
  assert.ok(!serialized.includes('Balbinotti'));
  assert.ok(!serialized.includes('11.222.333'));
  assert.ok(!serialized.includes('Linha São José'));
  assert.ok(!serialized.includes('Carlos'));
  assert.ok(!serialized.includes('99912-3401'));

  // Só o código anonimizado + chave interna
  assert.equal(payload.estabCodigo, 'Cliente B — agroindústria de pescados, Rio dos Índios/RS');
  assert.deepEqual(payload.mapaCodigos, []);

  // Base de conhecimento ainda não é enviada (o script usa o texto padrão)
  assert.equal(payload.contextoBase, '');

  // Nenhuma chave de identificador existe no payload — nem como campo
  for (const chaveProibida of ['nome', 'razao', 'cnpj', 'endereco', 'responsavel', 'contato']) {
    assert.ok(
      !(chaveProibida in payload),
      `payload não pode ter a chave '${chaveProibida}'`
    );
  }
  // O setor é categoria genérica, sem identificador
  assert.equal(payload.estabSetor, 'Agroindústria de Pescados (SIM)');
});

test('blobToBase64 converte bytes sem prefixo data:', async () => {
  const base64 = await blobToBase64(new Blob(['ola']));
  assert.equal(base64, Buffer.from('ola').toString('base64'));
});

test('buildSimWebappPayload só monta payload antes da resposta ao órgão', () => {
  const base = {
    estab: estabBalbinotti,
    allEstabs: [estabBalbinotti, estabSerraAlta],
    arquivoBase64: 'BASE64TESTE',
    arquivoMime: 'image/jpeg',
    token: 'token-teste',
  };
  // Estados permitidos (fluxo-sim.md §6.1)
  for (const status of ['recebida', 'em_analise', 'rascunho_pronto'] as const) {
    assert.doesNotThrow(() =>
      buildSimWebappPayload({ ...base, exigencia: { ...exigenciaBase, status } })
    );
  }
  // Depois da resposta ou encerrada, a guarda do payload barra — mesmo
  // que o botão tenha sido acionado por outro caminho (o App.tsx não tem
  // essa guarda; o limite do envio externo é a segunda barreira).
  for (const status of ['respondida', 'encerrada'] as const) {
    assert.throws(
      () => buildSimWebappPayload({ ...base, exigencia: { ...exigenciaBase, status } }),
      /só pode ser gerada antes da resposta ao órgão/
    );
  }
});

test('isAsoFileName detecta ASO como palavra isolada, sem barrar "CASO"', () => {
  // Barrados: ASO isolado por início/fim ou separador
  for (const nome of [
    'ASO_Equipe_Manipuladores_2026.pdf',
    'aso-joao-silva.pdf',
    'Relatorio ASO.pdf',
    'Laudo-ASO.jpg',
    'ASO.pdf',
  ]) {
    assert.equal(isAsoFileName(nome), true, nome);
  }
  // Permitidos: "aso" dentro de outra palavra, ou ausente
  for (const nome of [
    'RNC_001_2026.jpg',
    'Oficio_014_2026.pdf',
    'CASO_Clinico.pdf',
    'Relatorio_Caso_Tecnico.pdf',
    'Frasco_Amostra.jpg',
    null,
    '',
  ]) {
    assert.equal(isAsoFileName(nome), false, String(nome));
  }
});

test('buildSimWebappPayload barra arquivo com cara de ASO antes de sair do app', () => {
  assert.throws(
    () =>
      buildSimWebappPayload({
        exigencia: { ...exigenciaBase, arquivoNome: 'ASO_Equipe_Manipuladores_2026.pdf' },
        estab: estabBalbinotti,
        allEstabs: [estabBalbinotti, estabSerraAlta],
        arquivoBase64: 'BASE64TESTE',
        arquivoMime: 'application/pdf',
        token: 'token-teste',
      }),
    /ASO.*nunca passam pelo fluxo de minuta/
  );
  // O mesmo documento com nome de exigência passa
  assert.doesNotThrow(() =>
    buildSimWebappPayload({
      exigencia: exigenciaBase,
      estab: estabBalbinotti,
      allEstabs: [estabBalbinotti, estabSerraAlta],
      arquivoBase64: 'BASE64TESTE',
      arquivoMime: 'image/jpeg',
      token: 'token-teste',
    })
  );
});

// --- gerarMinutaViaWebapp: erros viram mensagem amigável, sem travar o fluxo ---

function stubFetch(
  body: unknown,
  opts?: { throws?: Error; invalidJson?: boolean }
): typeof fetch {
  return (async () => {
    if (opts?.throws) throw opts.throws;
    return {
      json: async () => {
        if (opts?.invalidJson) throw new SyntaxError('Unexpected token < in JSON');
        return body;
      },
    };
  }) as unknown as typeof fetch;
}

function payloadTeste(): SimWebappPayload {
  return buildSimWebappPayload({
    exigencia: exigenciaBase,
    estab: estabBalbinotti,
    allEstabs: [estabBalbinotti, estabSerraAlta],
    arquivoBase64: 'BASE64TESTE',
    arquivoMime: 'image/jpeg',
    token: 'token-teste',
  });
}

test('gerarMinutaViaWebapp: falha de rede vira mensagem amigável', async () => {
  await assert.rejects(
    () =>
      gerarMinutaViaWebapp(payloadTeste(), {
        fetchImpl: stubFetch(null, { throws: new Error('Failed to fetch') }),
        url: 'https://webapp-teste/exec',
      }),
    /Não foi possível alcançar o módulo SIM: Failed to fetch/
  );
});

test('gerarMinutaViaWebapp: resposta inválida (JSON quebrado, nulo ou texto) vira mensagem amigável', async () => {
  const url = 'https://webapp-teste/exec';
  await assert.rejects(
    () =>
      gerarMinutaViaWebapp(payloadTeste(), {
        fetchImpl: stubFetch(null, { invalidJson: true }),
        url,
      }),
    /resposta inválida/
  );
  // Corpo nulo: antes estourava TypeError cru ("Cannot read properties of null")
  await assert.rejects(
    () => gerarMinutaViaWebapp(payloadTeste(), { fetchImpl: stubFetch(null), url }),
    /resposta inválida/
  );
  // Corpo texto ou número: objeto sem `ok` booleano também é inválido
  await assert.rejects(
    () => gerarMinutaViaWebapp(payloadTeste(), { fetchImpl: stubFetch('ok'), url }),
    /resposta inválida/
  );
  await assert.rejects(
    () => gerarMinutaViaWebapp(payloadTeste(), { fetchImpl: stubFetch(200), url }),
    /resposta inválida/
  );
});

test('gerarMinutaViaWebapp: { ok: false } usa a mensagem do webapp ou o padrão amigável', async () => {
  const url = 'https://webapp-teste/exec';
  await assert.rejects(
    () =>
      gerarMinutaViaWebapp(payloadTeste(), {
        fetchImpl: stubFetch({ ok: false, erro: 'Token inválido.' }),
        url,
      }),
    /Token inválido\./
  );
  await assert.rejects(
    () =>
      gerarMinutaViaWebapp(payloadTeste(), {
        fetchImpl: stubFetch({ ok: false }),
        url,
      }),
    /não conseguiu gerar a minuta/
  );
  // `erro` não-string não pode estourar TypeError
  await assert.rejects(
    () =>
      gerarMinutaViaWebapp(payloadTeste(), {
        fetchImpl: stubFetch({ ok: false, erro: 403 }),
        url,
      }),
    /não conseguiu gerar a minuta/
  );
});

test('gerarMinutaViaWebapp: { ok: true } retorna o resultado para o fluxo seguir', async () => {
  const result = await gerarMinutaViaWebapp(payloadTeste(), {
    fetchImpl: stubFetch({
      ok: true,
      exigenciaId: 'exig-1',
      respostaId: 'resp-1',
      status: 'rascunho_pronto',
    }),
    url: 'https://webapp-teste/exec',
  });
  assert.equal(result.ok, true);
  assert.equal(result.respostaId, 'resp-1');
  assert.equal(result.status, 'rascunho_pronto');
});

test('gerarMinutaViaWebapp sem configuração lança o erro de módulo não configurado', async () => {
  // Sem overrides e sem VITE_SIM_WEBAPP_URL/VITE_SIM_TOKEN no ambiente de
  // teste: o erro é o de configuração — e o fluxo manual segue disponível.
  await assert.rejects(() => gerarMinutaViaWebapp(payloadTeste()), /ainda não configurado/);
});
