import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buscarCasosSimilares,
  calcularPrazoVerificacao,
  diasAtePrazo,
  prazoVerificacaoNc,
  resumoEficaciaPorCaso,
  statusEficacia,
  statusEficaciaNc,
  tokenizarTexto,
  tokensExpandidos,
  type ConsultaSimilaridade,
} from './similaridadeRnc';
import type { Caso, VerificacaoEficacia, VisitaNc } from '../types/domain';

// Onda §59 — motor de similaridade (§2) + prazos e estados derivados
// da verificação de eficácia (§3).

function caso(overrides: Partial<Caso> & { id: string }): Caso {
  return {
    problema: 'Temperatura da câmara de resfriados variou durante a expedição.',
    setor: 'Armazenamento',
    solucao: 'Recalibrar o termostato e registrar a temperatura a cada 2 h.',
    status: 'resolvido',
    tipoDesvio: 'temperatura',
    criticidade: 'media',
    produto: 'pescado resfriado',
    pacNumero: 'PAC 13',
    pacTitulo: 'Controle de temperatura',
    normaSlug: 'rdc-anvisa-275-2002',
    porques: [],
    causaRaiz: null,
    prazoVerificacao: null,
    criadoEm: '2026-12-01T00:00:00.000Z',
    atualizadoEm: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

function verificacao(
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

function nc(overrides: Partial<VisitaNc> & { id: string }): VisitaNc {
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

const CONSULTA_FRIO: ConsultaSimilaridade = {
  problema: 'Temperatura da câmara fria variou.',
  setor: 'Armazenamento',
  tipoDesvio: 'temperatura',
  pacNumero: 'PAC 13',
  produto: 'pescado resfriado',
  normaSlug: 'rdc-anvisa-275-2002',
};

// --- Tokenização / expansão ---

test('tokenizarTexto: normaliza, tira stopwords e mantém dígitos', () => {
  assert.deepEqual(tokenizarTexto('Temperatura da câmara a 8 °C'), [
    'temperatura',
    'camara',
    '8',
    'c',
  ]);
  assert.deepEqual(tokenizarTexto(''), []);
});

test('tokensExpandidos: "frio" casa com "temperatura" e "cadeia do frio"', () => {
  const tokens = tokensExpandidos('frio na câmara');
  assert.ok(tokens.has('temperatura'));
  assert.ok(tokens.has('refrigeracao'));
  assert.ok(tokens.has('camara'));
});

// --- Pesos e corte ---

test('buscarCasosSimilares: caso idêntico soma 100 (30+25+15+10+10+10)', () => {
  const [similar] = buscarCasosSimilares(CONSULTA_FRIO, [caso({ id: 'c1' })], []);
  assert.ok(similar);
  assert.equal(similar.scoreBase, 100);
  assert.equal(similar.scoreFinal, 100);
  assert.equal(similar.motivos.length, 6);
  assert.ok(
    similar.motivos.some((m) => m.campo === 'tipoDesvio' && m.pontos === 30)
  );
  assert.ok(similar.motivos.some((m) => m.campo === 'pac' && m.pontos === 15));
  assert.ok(similar.motivos.some((m) => m.campo === 'norma' && m.pontos === 10));
});

test('buscarCasosSimilares: texto parcial pontua proporcionalmente (teto 25)', () => {
  // Consulta com 3 tokens base fora de conceito; caso casa com 2.
  const consulta: ConsultaSimilaridade = {
    problema: 'Vazamento no telhado da sala.',
    tipoDesvio: 'estrutura',
  };
  const [similar] = buscarCasosSimilares(
    consulta,
    [
      caso({
        id: 'c1',
        problema: 'Vazamento no telhado do galpão.',
        tipoDesvio: 'estrutura',
        pacNumero: null,
        produto: null,
        normaSlug: null,
        setor: 'Outro setor',
      }),
    ],
    []
  );
  assert.ok(similar);
  // 2 de 3 tokens → round(25*2/3) = 17; tipoDesvio igual soma 30.
  assert.equal(similar.scoreBase, 47);
  assert.equal(similar.scoreFinal, 47);
});

test('buscarCasosSimilares: corte >= 40 — só tipoDesvio (30) não entra', () => {
  const resultado = buscarCasosSimilares(
    { problema: 'Assunto sem nenhuma palavra em comum com o caso.' },
    [caso({ id: 'c1' })],
    []
  );
  // tipoDesvio não informado na consulta → sem sinal duro e sem texto:
  // score 0, fora do corte.
  assert.equal(resultado.length, 0);

  const soTipo = buscarCasosSimilares(
    { problema: 'zzz qqq www', tipoDesvio: 'temperatura' },
    [caso({ id: 'c1' })],
    []
  );
  assert.equal(soTipo.length, 0);
});

test('buscarCasosSimilares: sem sinal duro não entra mesmo com score >= 40', () => {
  // Texto (25) + setor (10) + produto (10) = 45, mas sem tipoDesvio,
  // PAC ou norma — o motor corta tudo.
  const consulta: ConsultaSimilaridade = {
    problema: 'Vazamento no telhado da sala.',
    setor: 'Produção',
    produto: 'queijo',
  };
  const resultado = buscarCasosSimilares(
    consulta,
    [
      caso({
        id: 'c1',
        problema: 'Vazamento no telhado da sala.',
        setor: 'Produção',
        produto: 'queijo',
        tipoDesvio: null,
        pacNumero: null,
        normaSlug: null,
      }),
    ],
    []
  );
  assert.equal(resultado.length, 0);
});

test('buscarCasosSimilares: PAC igual com grafia diferente ("PAC13") ainda casa', () => {
  const [similar] = buscarCasosSimilares(
    { ...CONSULTA_FRIO, pacNumero: 'PAC13' },
    [caso({ id: 'c1' })],
    []
  );
  assert.ok(similar);
  assert.ok(similar.motivos.some((m) => m.campo === 'pac'));
});

// --- Ajuste de eficácia ---

test('buscarCasosSimilares: última eficaz e sem reincidência soma +10', () => {
  const [similar] = buscarCasosSimilares(
    CONSULTA_FRIO,
    [caso({ id: 'c1' })],
    [verificacao({ id: 'v1', casoId: 'c1', resultado: 'eficaz' })]
  );
  assert.ok(similar);
  assert.equal(similar.ajusteEficacia, 10);
  assert.equal(similar.scoreFinal, 100); // 100 + 10 com teto 100
  assert.equal(similar.temEvidenciaEficacia, true);
  assert.ok(
    similar.motivos.some((m) => m.campo === 'eficacia' && m.pontos === 10)
  );
});

test('buscarCasosSimilares: sem verificação o ajuste é 0', () => {
  const [similar] = buscarCasosSimilares(CONSULTA_FRIO, [caso({ id: 'c1' })], []);
  assert.ok(similar);
  assert.equal(similar.ajusteEficacia, 0);
  assert.equal(similar.temEvidenciaEficacia, false);
  assert.ok(!similar.motivos.some((m) => m.campo === 'eficacia'));
});

test('buscarCasosSimilares: houve reincidiu — penalidade única de -15', () => {
  const verifs = [
    verificacao({ id: 'v1', casoId: 'c1', resultado: 'eficaz', verificadoEm: '2026-12-03' }),
    verificacao({ id: 'v2', casoId: 'c1', resultado: 'reincidiu', verificadoEm: '2026-12-05' }),
    verificacao({ id: 'v3', casoId: 'c1', resultado: 'reincidiu', verificadoEm: '2026-12-06' }),
  ];
  const [similar] = buscarCasosSimilares(CONSULTA_FRIO, [caso({ id: 'c1' })], verifs);
  assert.ok(similar);
  assert.equal(similar.ajusteEficacia, -15);
  assert.equal(similar.scoreFinal, 85);
  assert.ok(
    similar.motivos.some((m) => m.campo === 'eficacia' && m.pontos === -15)
  );
  assert.ok(
    similar.motivos.some((m) => m.detalhe.includes('Reincidiu 2×'))
  );
});

test('buscarCasosSimilares: última ineficaz sem reincidência — ajuste 0', () => {
  const [similar] = buscarCasosSimilares(
    CONSULTA_FRIO,
    [caso({ id: 'c1' })],
    [verificacao({ id: 'v1', casoId: 'c1', resultado: 'ineficaz' })]
  );
  assert.ok(similar);
  assert.equal(similar.ajusteEficacia, 0);
  assert.equal(similar.temEvidenciaEficacia, false);
});

// --- Desempate ---

test('buscarCasosSimilares: desempate por mais verificações eficazes, depois atualizadoEm', () => {
  const a = caso({ id: 'a', atualizadoEm: '2026-12-01T00:00:00.000Z' });
  const b = caso({ id: 'b', atualizadoEm: '2026-12-09T00:00:00.000Z' });
  const verifs = [
    verificacao({ id: 'v1', casoId: 'a', resultado: 'eficaz', verificadoEm: '2026-12-03' }),
    verificacao({ id: 'v2', casoId: 'a', resultado: 'eficaz', verificadoEm: '2026-12-04' }),
  ];
  // A: base 100 + 10 = 100 (teto). B: base 100 + 0 = 100. Empate no
  // scoreFinal → A primeiro (2 eficazes contra 0).
  const resultado = buscarCasosSimilares(CONSULTA_FRIO, [b, a], verifs);
  assert.deepEqual(
    resultado.map((r) => r.caso.id),
    ['a', 'b']
  );

  // Sem diferença de eficazes, vence o atualizadoEm mais recente.
  const resultado2 = buscarCasosSimilares(CONSULTA_FRIO, [a, b], []);
  assert.deepEqual(
    resultado2.map((r) => r.caso.id),
    ['b', 'a']
  );
});

test('buscarCasosSimilares: respeita corte e limite customizados', () => {
  const resultado = buscarCasosSimilares(
    CONSULTA_FRIO,
    [caso({ id: 'c1' }), caso({ id: 'c2' })],
    [],
    { corte: 101 }
  );
  assert.equal(resultado.length, 0);
  const limitado = buscarCasosSimilares(
    CONSULTA_FRIO,
    [caso({ id: 'c1' }), caso({ id: 'c2' })],
    [],
    { limite: 1 }
  );
  assert.equal(limitado.length, 1);
});

// --- Prazos e estados derivados ---

test('calcularPrazoVerificacao: critica 7d, alta 15d, media 30d, baixa 30d', () => {
  assert.equal(calcularPrazoVerificacao('critica', '2026-12-01'), '2026-12-08');
  assert.equal(calcularPrazoVerificacao('alta', '2026-12-01'), '2026-12-16');
  assert.equal(calcularPrazoVerificacao('media', '2026-12-01'), '2026-12-31');
  assert.equal(calcularPrazoVerificacao('baixa', '2026-12-01'), '2026-12-31');
});

test('calcularPrazoVerificacao: sem deslocamento de fuso horário (regressão §59)', () => {
  // A base é meia-noite UTC; formatar em fuso local devolvia um dia a
  // menos em fusos negativos (ex.: 2026-12-10 + 30d virava 2027-01-08
  // em America/Sao_Paulo). O prazo tem de ser exato em qualquer fuso.
  assert.equal(calcularPrazoVerificacao('media', '2026-12-10'), '2027-01-09');
  assert.equal(calcularPrazoVerificacao('critica', '2026-12-10'), '2026-12-17');
  assert.equal(calcularPrazoVerificacao('alta', '2026-12-31'), '2027-01-15');
});

test('statusEficacia: sem verificação o prazo decide; com verificação, ela decide', () => {
  const semPrazo = caso({ id: 'c1', prazoVerificacao: null });
  assert.equal(statusEficacia(semPrazo, [], '2026-12-10'), 'sem_prazo');
  const comPrazo = caso({ id: 'c1', prazoVerificacao: '2026-12-20' });
  assert.equal(statusEficacia(comPrazo, [], '2026-12-10'), 'pendente');
  assert.equal(statusEficacia(comPrazo, [], '2026-12-20'), 'pendente');
  assert.equal(statusEficacia(comPrazo, [], '2026-12-21'), 'pendente_atrasada');
  const eficaz = verificacao({ id: 'v1', casoId: 'c1', resultado: 'eficaz' });
  assert.equal(statusEficacia(comPrazo, [eficaz], '2026-12-21'), 'eficaz');
  const ineficaz = verificacao({ id: 'v1', casoId: 'c1', resultado: 'ineficaz' });
  assert.equal(statusEficacia(comPrazo, [ineficaz], '2026-12-10'), 'ineficaz');
  const reincidiu = verificacao({ id: 'v1', casoId: 'c1', resultado: 'reincidiu' });
  assert.equal(statusEficacia(comPrazo, [reincidiu], '2026-12-10'), 'reincidiu');
});

test('resumoEficaciaPorCaso: contagens e última verificação', () => {
  const verifs = [
    verificacao({ id: 'v1', casoId: 'c1', resultado: 'eficaz', verificadoEm: '2026-12-03' }),
    verificacao({ id: 'v2', casoId: 'c1', resultado: 'reincidiu', verificadoEm: '2026-12-05' }),
    verificacao({ id: 'v3', casoId: 'outro', resultado: 'eficaz' }),
  ];
  const resumo = resumoEficaciaPorCaso(caso({ id: 'c1' }), verifs, '2026-12-10');
  assert.equal(resumo.total, 2);
  assert.equal(resumo.eficazes, 1);
  assert.equal(resumo.reincidencias, 1);
  assert.equal(resumo.ultimaVerificacao?.id, 'v2');
  assert.equal(resumo.status, 'reincidiu');
});

test('prazoVerificacaoNc: override vence; sem override deriva do prazo da ação; sem base, null', () => {
  assert.equal(
    prazoVerificacaoNc(nc({ id: 'n1', prazoVerificacao: '2027-01-15' }), '2026-12-01'),
    '2027-01-15'
  );
  // media (30d) contada do prazo da ação corretiva 2026-12-10.
  assert.equal(
    prazoVerificacaoNc(nc({ id: 'n1', criticidade: 'media' }), '2026-12-01'),
    '2027-01-09'
  );
  // critica (7d) contada da data da visita quando não há prazo de ação.
  assert.equal(
    prazoVerificacaoNc(
      nc({ id: 'n1', criticidade: 'critica', prazo: null }),
      '2026-12-01'
    ),
    '2026-12-08'
  );
  assert.equal(prazoVerificacaoNc(nc({ id: 'n1', prazo: null }), null), null);
});

test('statusEficaciaNc: sem caso vinculado é "sem_caso"; com caso usa o prazo da NC', () => {
  assert.equal(
    statusEficaciaNc(nc({ id: 'n1', casoId: null }), '2026-12-01', [], '2026-12-10'),
    'sem_caso'
  );
  const comCaso = nc({ id: 'n1', casoId: 'c1', criticidade: 'media', prazo: '2026-12-10' });
  // Prazo derivado 2027-01-09 → pendente em 2026-12-10.
  assert.equal(
    statusEficaciaNc(comCaso, '2026-12-01', [], '2026-12-10'),
    'pendente'
  );
  assert.equal(
    statusEficaciaNc(comCaso, '2026-12-01', [], '2027-01-10'),
    'pendente_atrasada'
  );
  const eficaz = verificacao({ id: 'v1', casoId: 'c1', resultado: 'eficaz' });
  assert.equal(
    statusEficaciaNc(comCaso, '2026-12-01', [eficaz], '2027-01-10'),
    'eficaz'
  );
});

test('diasAtePrazo: positivo antes, 0 no dia, negativo depois', () => {
  assert.equal(diasAtePrazo('2026-12-20', '2026-12-10'), 10);
  assert.equal(diasAtePrazo('2026-12-10', '2026-12-10'), 0);
  assert.equal(diasAtePrazo('2026-12-08', '2026-12-10'), -2);
});
