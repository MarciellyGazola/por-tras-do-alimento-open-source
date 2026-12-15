import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calcularConfianca,
  checarCnpj,
  checarFinalEApto,
  checarLegibilidade,
  checarValidade,
  classificarPorConteudo,
  decidirClassificacao,
  extrairCnpjs,
  extrairDatas,
  extrairValidadeDocumento,
  type DocumentoLido,
} from './classificacaoLogic';
import { avaliarCalibracao, CASOS_CALIBRACAO, CNPJ_CLIENTE_FICTICIO } from './calibracaoClassificacao';
import { CLASSIFICACAO_IA_HABILITADA, classificarComGemini } from './classificacaoConfig';

// Onda classificação — CONTRATO §3 regra 1; DECISOES-ONDA2 §29 Q7/Q8;
// PLANO-ONDA3 §4. Limiar 0,90 (Q7): 0,90 marca, 0,85 vai para revisão.
// ASO sempre para revisão, nunca automática, nunca para IA (Q8).
// Textos e CNPJs fictícios; nenhum dado real de cliente.

const CNPJ_CLIENTE = CNPJ_CLIENTE_FICTICIO;
const HOJE = new Date(2026, 11, 10); // 10/12/2026 — data fixa p/ os testes de validade

function doc(texto: string, paginasComTexto = 1): DocumentoLido {
  return { texto, paginas: 1, paginasComTexto, fonte: 'local' };
}

const TEXTO_ALVARA_VALIDO =
  'ALVARÁ SANITÁRIO. Licença Sanitária nº 2026/1847. Vigilância Sanitária Municipal. ' +
  'CNPJ 12.345.678/0001-90. Válido até 31/12/2030.';

// ---------------------------------------------------------------------------
// extrairCnpjs
// ---------------------------------------------------------------------------

test('extrairCnpjs: formatado e sem formatação, normalizados para só dígitos', () => {
  assert.deepEqual(extrairCnpjs('CNPJ 12.345.678/0001-90 e 98765432000110'), [
    '12345678000190',
    '98765432000110',
  ]);
});

test('extrairCnpjs: sem CNPJ retorna lista vazia; repetido aparece uma vez', () => {
  assert.deepEqual(extrairCnpjs('sem cnpj aqui'), []);
  assert.deepEqual(extrairCnpjs('CNPJ 12.345.678/0001-90 e de novo 12345678000190'), [
    '12345678000190',
  ]);
});

// ---------------------------------------------------------------------------
// checarCnpj
// ---------------------------------------------------------------------------

test('checarCnpj: passa quando o CNPJ do cliente aparece (formatado ou não)', () => {
  assert.deepEqual(checarCnpj(doc('CNPJ 12.345.678/0001-90'), CNPJ_CLIENTE), {
    passou: true,
    motivo: null,
  });
  assert.deepEqual(checarCnpj(doc('cnpj 12345678000190'), CNPJ_CLIENTE), {
    passou: true,
    motivo: null,
  });
});

test('checarCnpj: falha cnpj_divergente quando há outro CNPJ mas não o do cliente', () => {
  assert.deepEqual(checarCnpj(doc('CNPJ 98.765.432/0001-10'), CNPJ_CLIENTE), {
    passou: false,
    motivo: 'cnpj_divergente',
  });
});

test('checarCnpj: falha cnpj_nao_encontrado quando nenhum CNPJ no texto', () => {
  assert.deepEqual(checarCnpj(doc('documento sem cnpj nenhum aqui dentro'), CNPJ_CLIENTE), {
    passou: false,
    motivo: 'cnpj_nao_encontrado',
  });
});

// ---------------------------------------------------------------------------
// checarLegibilidade
// ---------------------------------------------------------------------------

test('checarLegibilidade: passa com texto >= 40 caracteres e página com texto', () => {
  assert.deepEqual(checarLegibilidade(doc('x'.repeat(40), 1)), { passou: true, motivo: null });
});

test('checarLegibilidade: falha ilegivel com texto curto ou sem página com texto', () => {
  assert.deepEqual(checarLegibilidade(doc('texto curto', 1)), {
    passou: false,
    motivo: 'ilegivel',
  });
  assert.deepEqual(checarLegibilidade(doc('x'.repeat(100), 0)), {
    passou: false,
    motivo: 'ilegivel',
  });
  assert.deepEqual(
    checarLegibilidade({ texto: '', paginas: 0, paginasComTexto: 0, fonte: 'local' }),
    { passou: false, motivo: 'ilegivel' },
  );
});

// ---------------------------------------------------------------------------
// extrairDatas / checarValidade
// ---------------------------------------------------------------------------

test('extrairDatas: encontra DD/MM/AAAA e AAAA-MM-DD com o trecho ao redor', () => {
  const datas = extrairDatas('Emitido em 10/01/2026. Válido até 2030-12-31.');
  assert.equal(datas.length, 2);
  assert.equal(datas[0].data, '10/01/2026');
  assert.match(datas[0].contexto, /Emitido em/);
  assert.equal(datas[1].data, '2030-12-31');
  assert.match(datas[1].contexto, /Válido até/);
});

test('checarValidade: sem validade no item passa direto', () => {
  assert.deepEqual(checarValidade(doc('qualquer texto sem data'), false, HOJE), {
    passou: true,
    motivo: null,
  });
});

test('checarValidade: data de validade futura passa; vencida falha vencido', () => {
  assert.deepEqual(checarValidade(doc('Válido até 31/12/2030.'), true, HOJE), {
    passou: true,
    motivo: null,
  });
  assert.deepEqual(checarValidade(doc('Válido até 01/01/2020.'), true, HOJE), {
    passou: false,
    motivo: 'vencido',
  });
  // Data no dia de hoje não está vencida.
  assert.deepEqual(checarValidade(doc('Válido até 10/12/2026.'), true, HOJE), {
    passou: true,
    motivo: null,
  });
});

test('checarValidade: só data de emissão (sem contexto de validade) falha validade_nao_encontrada', () => {
  assert.deepEqual(checarValidade(doc('Emitido em 10/01/2026. Sem outra data.'), true, HOJE), {
    passou: false,
    motivo: 'validade_nao_encontrada',
  });
  assert.deepEqual(checarValidade(doc('texto sem nenhuma data aqui'), true, HOJE), {
    passou: false,
    motivo: 'validade_nao_encontrada',
  });
});

test('checarValidade: aceita AAAA-MM-DD e contexto de vigência/vencimento', () => {
  assert.deepEqual(checarValidade(doc('Vigência até 2030-12-31.'), true, HOJE), {
    passou: true,
    motivo: null,
  });
  assert.deepEqual(checarValidade(doc('Data de vencimento: 01/01/2020.'), true, HOJE), {
    passou: false,
    motivo: 'vencido',
  });
});

// ---------------------------------------------------------------------------
// checarFinalEApto
// ---------------------------------------------------------------------------

test('checarFinalEApto: passa em documento final e apto', () => {
  assert.deepEqual(
    checarFinalEApto(doc('ALVARÁ SANITÁRIO. Licença concedida. Válido até 31/12/2030.')),
    { passou: true, motivo: null },
  );
});

test('checarFinalEApto: falha com cada família de marcador não-final', () => {
  const casos: Array<[string, string]> = [
    ['protocolo de pedido', 'protocolo'],
    ['requerimento de alvará', 'requerimento'],
    ['solicitação de licença', 'solicitacao'],
    ['guia de pagamento anexa', 'guia de pagamento'],
    ['boleto bancário', 'boleto'],
    ['proposta técnica', 'proposta'],
    ['orçamento de serviços', 'orcamento'],
    ['cotação de preços', 'cotacao'],
    ['minuta do contrato', 'minuta'],
    ['rascunho do documento', 'rascunho'],
    ['laudo reprovado', 'reprovado'],
    ['pedido indeferido', 'indeferido'],
    ['documento não aprovado', 'nao aprovado'],
    ['amostra não conforme', 'nao conforme'],
  ];
  for (const [texto, motivo] of casos) {
    assert.deepEqual(checarFinalEApto(doc(`Documento. ${texto}.`)), {
      passou: false,
      motivo,
    });
  }
});

// ---------------------------------------------------------------------------
// calcularConfianca / classificarPorConteudo
// ---------------------------------------------------------------------------

test('calcularConfianca: tabela objetiva por evidências', () => {
  assert.equal(calcularConfianca(2, 0), 0.95);
  assert.equal(calcularConfianca(3, 2), 0.95);
  assert.equal(calcularConfianca(1, 1), 0.92);
  assert.equal(calcularConfianca(1, 0), 0.9);
  assert.equal(calcularConfianca(0, 3), 0.85);
  assert.equal(calcularConfianca(0, 2), 0.7);
  assert.equal(calcularConfianca(0, 1), 0.7);
  assert.equal(calcularConfianca(0, 0), null);
});

test('classificarPorConteudo: 2+ marcadores fortes dão 0.95', () => {
  const r = classificarPorConteudo(TEXTO_ALVARA_VALIDO);
  assert.equal(r?.chave, 'alvara_sanitario');
  assert.equal(r?.confianca, 0.95);
});

test('classificarPorConteudo: 1 forte sem outra palavra-chave dá 0.90', () => {
  // 'appci' é forte e palavra-chave ao mesmo tempo — não conta duas vezes.
  const r = classificarPorConteudo('Certificado APPCI nº 12345. Emitido em 10/01/2026.');
  assert.equal(r?.chave, 'appci_bombeiros');
  assert.equal(r?.confianca, 0.9);
});

test('classificarPorConteudo: 1 forte + 1 palavra-chave dá 0.92', () => {
  const r = classificarPorConteudo(
    'Contrato de prestação de serviços de consultoria. Prestação mensal.',
  );
  assert.equal(r?.chave, 'contrato_consultoria');
  assert.equal(r?.confianca, 0.92);
});

test('classificarPorConteudo: só palavras-chave dão 0.85 (3+) ou 0.70 (1–2)', () => {
  const tres = classificarPorConteudo(
    'Planilha de registro. Temperatura da câmara fria. Termômetro verificado.',
  );
  assert.equal(tres?.chave, 'planilhas_temperatura');
  assert.equal(tres?.confianca, 0.85);
  const uma = classificarPorConteudo('Setor sanitario, sem mais detalhes no documento.');
  assert.equal(uma?.chave, 'alvara_sanitario');
  assert.equal(uma?.confianca, 0.7);
});

test('classificarPorConteudo: sem evidência retorna null; palavra isolada não casa por substring', () => {
  assert.equal(classificarPorConteudo('Recibo de materiais de escritório.'), null);
  // 'caso' não pode casar com o marcador forte 'aso'; 'classificação' não casa com 'sif'.
  assert.equal(classificarPorConteudo('Neste caso, a classificação segue em anexo.'), null);
});

test('classificarPorConteudo: usa o conteúdo, não o nome do arquivo', () => {
  // O nome do arquivo não entra na função — só o texto.
  const r = classificarPorConteudo(
    'Laudo de potabilidade da água. Análise da água dentro do padrão.',
  );
  assert.equal(r?.chave, 'laudo_potabilidade_agua');
});

// ---------------------------------------------------------------------------
// decidirClassificacao
// ---------------------------------------------------------------------------

test('decidirClassificacao: limiar 0.90 — 0.90 marca, 0.85 vai para revisão', () => {
  const marca = decidirClassificacao({
    doc: doc(
      'Certificado APPCI nº 12345. CNPJ 12.345.678/0001-90. Válido até 31/12/2030.',
    ),
    cnpjCliente: CNPJ_CLIENTE,
    hoje: HOJE,
  });
  assert.equal(marca.decisao, 'marcarTem');
  assert.equal(marca.chaveSugerida, 'appci_bombeiros');
  assert.equal(marca.confianca, 0.9);
  assert.equal(marca.motivo, 'ok');
  assert.ok(marca.checagens.cnpj.passou);
  assert.ok(marca.checagens.legibilidade.passou);
  assert.ok(marca.checagens.validade.passou);
  assert.ok(marca.checagens.finalEApto.passou);

  const revisao = decidirClassificacao({
    doc: doc(
      'Planilha de registro. Temperatura da câmara fria anotada pela equipe. ' +
        'Termômetro verificado. CNPJ 12.345.678/0001-90.',
    ),
    cnpjCliente: CNPJ_CLIENTE,
    hoje: HOJE,
  });
  assert.equal(revisao.decisao, 'aRevisar');
  assert.equal(revisao.chaveSugerida, 'planilhas_temperatura');
  assert.equal(revisao.confianca, 0.85);
  assert.equal(revisao.motivo, 'confianca_baixa');
});

test('decidirClassificacao: alvará válido marca automático com trecho', () => {
  const r = decidirClassificacao({
    doc: doc(TEXTO_ALVARA_VALIDO),
    cnpjCliente: CNPJ_CLIENTE,
    hoje: HOJE,
  });
  assert.equal(r.decisao, 'marcarTem');
  assert.equal(r.chaveSugerida, 'alvara_sanitario');
  assert.equal(r.confianca, 0.95);
  assert.ok(r.trecho && r.trecho.length > 0 && r.trecho.length <= 300);
  assert.match(r.trecho, /ALVARÁ SANITÁRIO/);
});

test('decidirClassificacao: ASO sempre vai para revisão, mesmo com tudo passando', () => {
  const r = decidirClassificacao({
    doc: doc(
      'ATESTADO DE SAÚDE OCUPACIONAL — ASO. Exame admissional. Apto para a função. ' +
        'CNPJ 12.345.678/0001-90. Válido até 31/12/2030.',
    ),
    cnpjCliente: CNPJ_CLIENTE,
    hoje: HOJE,
  });
  assert.equal(r.decisao, 'aRevisar');
  assert.equal(r.chaveSugerida, 'aso_manipuladores');
  assert.equal(r.motivo, 'aso_dado_sensivel');
});

test('decidirClassificacao: sem item correspondente', () => {
  // Sem o token "CNPJ" no texto: "cnpj" é palavra-chave de
  // contrato_social_cnpj e classificaria o recibo com 0,70.
  const r = decidirClassificacao({
    doc: doc(
      'RECIBO DE PAGAMENTO. Recebemos da empresa a importância de R$ 350,00 ' +
        'referente a materiais de escritório adquiridos em 05/12/2026.',
    ),
    cnpjCliente: CNPJ_CLIENTE,
    hoje: HOJE,
  });
  assert.equal(r.decisao, 'semItem');
  assert.equal(r.chaveSugerida, null);
  assert.equal(r.confianca, null);
  assert.equal(r.motivo, 'sem_item_correspondente');
});

test('decidirClassificacao: primeira checagem que falha manda o motivo (ordem legibilidade, cnpj, validade, final)', () => {
  // Ilegível tem prioridade sobre todo o resto.
  const ilegivel = decidirClassificacao({
    doc: { texto: '', paginas: 0, paginasComTexto: 0, fonte: 'local' },
    cnpjCliente: CNPJ_CLIENTE,
    hoje: HOJE,
  });
  assert.equal(ilegivel.decisao, 'aRevisar');
  assert.equal(ilegivel.motivo, 'ilegivel');

  // CNPJ divergente tem prioridade sobre validade vencida.
  const cnpj = decidirClassificacao({
    doc: doc(
      'ALVARÁ SANITÁRIO. CNPJ 98.765.432/0001-10. Válido até 01/01/2020.',
    ),
    cnpjCliente: CNPJ_CLIENTE,
    hoje: HOJE,
  });
  assert.equal(cnpj.decisao, 'aRevisar');
  assert.equal(cnpj.motivo, 'cnpj_divergente');

  // Vencido tem prioridade sobre documento não-final.
  const vencido = decidirClassificacao({
    doc: doc(
      'PROTOCOLO. Alvará Sanitário. CNPJ 12.345.678/0001-90. Válido até 01/01/2020.',
    ),
    cnpjCliente: CNPJ_CLIENTE,
    hoje: HOJE,
  });
  assert.equal(vencido.decisao, 'aRevisar');
  assert.equal(vencido.motivo, 'vencido');

  // Só o final/apto falhando.
  const protocolo = decidirClassificacao({
    doc: doc(
      'PROTOCOLO. Alvará Sanitário. CNPJ 12.345.678/0001-90. Válido até 31/12/2030.',
    ),
    cnpjCliente: CNPJ_CLIENTE,
    hoje: HOJE,
  });
  assert.equal(protocolo.decisao, 'aRevisar');
  assert.equal(protocolo.motivo, 'protocolo');
});

// ---------------------------------------------------------------------------
// Flag Gemini + calibração
// ---------------------------------------------------------------------------

test('classificacaoConfig: flag de IA desligada e stub do Gemini lança', async () => {
  assert.equal(CLASSIFICACAO_IA_HABILITADA, false);
  await assert.rejects(
    () => classificarComGemini.classificar(doc(TEXTO_ALVARA_VALIDO), CNPJ_CLIENTE),
    /Classificação por IA desabilitada/,
  );
});

test('extrairValidadeDocumento: maior data em contexto de validade, em AAAA-MM-DD', () => {
  assert.equal(
    extrairValidadeDocumento('Alvará Sanitário. Válido até 12/03/2030. CNPJ 12.345.678/0001-90.'),
    '2030-03-12',
  );
  assert.equal(
    extrairValidadeDocumento('Validade: 2028-05-20. Emitido em 10/01/2026.'),
    '2028-05-20',
  );
  // Só data de emissão, sem contexto de validade: nada a extrair.
  assert.equal(extrairValidadeDocumento('Emitido em 10/01/2026. Documento conferido.'), null);
  assert.equal(extrairValidadeDocumento('Texto sem nenhuma data.'), null);
});

test('calibracao: 100% dos casos gabaritados passam, sem falso positivo', () => {
  assert.ok(CASOS_CALIBRACAO.length >= 15);
  const resultado = avaliarCalibracao();
  assert.equal(resultado.total, CASOS_CALIBRACAO.length);
  assert.equal(resultado.falsosPositivos, 0);
  assert.deepEqual(
    resultado.detalhes.filter((d) => !d.acertou),
    [],
  );
  assert.equal(resultado.acertos, resultado.total);
});
