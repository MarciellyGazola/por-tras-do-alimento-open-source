import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MINUTA_EXEMPLO_RNC001,
  contextoMinutaRnc001,
  validarMinutaAnonimizada,
} from './simMinutaLogic';
import { RNC001_ANONIMIZADA } from './simRnc001Anonimizada';

// ---------------------------------------------------------------------------
// Nenhum dado real de cliente neste arquivo: a minuta exemplo é fictícia,
// escrita a partir da fixture anonimizada (só "Cliente A"). O nome
// "Empresa Fictícia de Teste Ltda." é um stand-in inventado só para
// provar que o detector de vazamento de nome funciona.
// ---------------------------------------------------------------------------

const NOME_FICTICIO_STAND_IN = 'Empresa Fictícia de Teste Ltda.';

test('minuta exemplo da RNC 001/2026 passa na validação', () => {
  const resultado = validarMinutaAnonimizada(
    MINUTA_EXEMPLO_RNC001,
    contextoMinutaRnc001(),
  );
  assert.deepEqual(resultado.erros, []);
  assert.equal(resultado.ok, true);
});

test('minuta exemplo: o que ela NÃO sabe — a justificativa da transição', () => {
  // A justificativa real (transição para Unidade de Beneficiamento, planta
  // As Built) é CONTEXTO DA RT e não vem do documento: a minuta exemplo
  // NÃO a afirma como fato — ela só aparece como ponto a conferir.
  assert.equal(MINUTA_EXEMPLO_RNC001.includes('Beneficiamento'), false);
  assert.equal(MINUTA_EXEMPLO_RNC001.includes('As Built'), false);
  assert.equal(
    MINUTA_EXEMPLO_RNC001.includes('contexto do estabelecimento a confirmar pela RT'),
    true,
  );
  // E a fixture registra essa justificativa separada, como contexto da RT.
  assert.equal(
    RNC001_ANONIMIZADA.respostaRealAnonimizada.justificativaProrrogacao.origem,
    'contexto-da-rt',
  );
  assert.equal(
    RNC001_ANONIMIZADA.respostaRealAnonimizada.justificativaProrrogacao.descricao.includes(
      'Unidade de Beneficiamento',
    ),
    true,
  );
});

test('validação (a): CNPJ/CPF/e-mail vazando reprovam a minuta', () => {
  const comCnpj = MINUTA_EXEMPLO_RNC001.replace(
    'Cliente A — pescado',
    'Cliente A — pescado, CNPJ 12.345.678/0001-95',
  );
  const r1 = validarMinutaAnonimizada(comCnpj, contextoMinutaRnc001());
  assert.equal(r1.ok, false);
  assert.match(r1.erros.join('\n'), /\(a\) Identificador vazando na minuta: CNPJ/);

  const comEmail = `${MINUTA_EXEMPLO_RNC001}\nContato: a@teste.com.`;
  const r2 = validarMinutaAnonimizada(comEmail, contextoMinutaRnc001());
  assert.equal(r2.ok, false);
  assert.match(r2.erros.join('\n'), /\(a\) Identificador vazando na minuta: e-mail/);

  const comNome = MINUTA_EXEMPLO_RNC001.replace(
    'Cliente A — pescado',
    `Cliente A — pescado (${NOME_FICTICIO_STAND_IN})`,
  );
  const r3 = validarMinutaAnonimizada(comNome, {
    ...contextoMinutaRnc001(),
    nomesReais: [NOME_FICTICIO_STAND_IN],
  });
  assert.equal(r3.ok, false);
  assert.match(r3.erros.join('\n'), /\(a\) Nome real vazando/);
});

test('validação (b): item resolvido misturado com pedido de prazo reprova', () => {
  // Item "c" com pedido de prorrogação dentro de "Ações Imediatas".
  const misturada = MINUTA_EXEMPLO_RNC001.replace(
    'Evidência: foto do cartaz afixado (a anexar).',
    'Evidência: foto do cartaz afixado (a anexar). Solicita-se prorrogação de 30 dias para o item "c".',
  );
  const r = validarMinutaAnonimizada(misturada, contextoMinutaRnc001());
  assert.equal(r.ok, false);
  assert.match(r.erros.join('\n'), /\(b\) "Ações Imediatas" pede prorrogação/);

  // Seção "Plano de Adequação" sem o item "b" (nem na descrição do item
  // nem na frase final que resume os itens com prazo).
  const semB = MINUTA_EXEMPLO_RNC001.replace('Item "b" — porta de expedição com pontos oxidados: ', '')
    .replace('dos itens "a" e "b"', 'do item "a"')
    .replace('| "b" | Corrigir a porta de expedição (pontos oxidados) | Estabelecimento | 60 dias (a confirmar pela RT) | Foto/registro da manutenção |\n', '');
  const r2 = validarMinutaAnonimizada(semB, contextoMinutaRnc001());
  assert.equal(r2.ok, false);
  assert.match(r2.erros.join('\n'), /\(b\) Item com pedido de prazo "b"/);
});

test('validação (c): artigo inventado reprova; norma fora do contexto reprova', () => {
  const comArtigo = MINUTA_EXEMPLO_RNC001.replace(
    'Decreto Municipal nº 028/2024.',
    'Decreto Municipal nº 028/2024, art. 5º.',
  );
  const r1 = validarMinutaAnonimizada(comArtigo, contextoMinutaRnc001());
  assert.equal(r1.ok, false);
  assert.match(r1.erros.join('\n'), /\(c\) Artigo inventado/);

  const comNormaExtra = MINUTA_EXEMPLO_RNC001.replace(
    'Decreto Municipal nº 028/2024.',
    'Decreto Municipal nº 028/2024 e RDC ANVISA 216/2004.',
  );
  const r2 = validarMinutaAnonimizada(comNormaExtra, contextoMinutaRnc001());
  assert.equal(r2.ok, false);
  assert.match(r2.erros.join('\n'), /\(c\) Norma fora do contexto/);

  const comLegislacaoVaga = `${MINUTA_EXEMPLO_RNC001}\nConforme legislação vigente, tudo certo.`;
  const r3 = validarMinutaAnonimizada(comLegislacaoVaga, contextoMinutaRnc001());
  assert.equal(r3.ok, false);
  assert.match(r3.erros.join('\n'), /\(c\) "Conforme legislação vigente"/);
});

test('validação (d): sem o marcador "a confirmar pela RT" reprova', () => {
  const semMarcador = MINUTA_EXEMPLO_RNC001.replaceAll('a confirmar pela RT', 'a confirmar');
  const r = validarMinutaAnonimizada(semMarcador, contextoMinutaRnc001());
  assert.equal(r.ok, false);
  assert.match(r.erros.join('\n'), /\(d\) Falta o marcador/);
});

test('validação (e): código de cliente diferente reprova', () => {
  const outroCliente = MINUTA_EXEMPLO_RNC001.replaceAll(
    'Cliente A — pescado, Rio dos Índios/RS',
    'Cliente B — pescado, Rio dos Índios/RS',
  ).replaceAll('Responsável Técnica – Cliente A', 'Responsável Técnica – Cliente B');
  const r = validarMinutaAnonimizada(outroCliente, contextoMinutaRnc001());
  assert.equal(r.ok, false);
  assert.match(r.erros.join('\n'), /\(e\)/);
});

test('validação: minuta sem as seções obrigatórias reprova com o motivo certo', () => {
  const r = validarMinutaAnonimizada('Resposta curta sem seções.', contextoMinutaRnc001());
  assert.equal(r.ok, false);
  assert.match(r.erros.join('\n'), /\(b\) Falta a seção "1\. Ações Imediatas/);
  assert.match(r.erros.join('\n'), /\(d\) Falta a seção "PONTOS A CONFERIR/);
});
