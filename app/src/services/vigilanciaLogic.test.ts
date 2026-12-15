import assert from 'node:assert/strict';
import test from 'node:test';

import type { Estab, MonitorNorma, Verificacao } from '../types/domain';
import {
  classificarFonteOficial,
  estadoVigencia,
  filaAConferir,
  normasVigenciaFutura,
  rotaAdequacaoCliente,
} from './vigilanciaLogic';

const HOJE = new Date('2026-12-11T12:00:00Z');

function norma(parcial: Partial<MonitorNorma>): MonitorNorma {
  return {
    id: 'm1',
    norma: 'rdc-anvisa-999-2026',
    urlFonte: 'https://www.gov.br/anvisa/pt-br/assuntos/noticias',
    hashConteudo: null,
    verificadaEm: null,
    status: 'a conferir',
    por: null,
    ultimaTentativa: null,
    statusFonte: null,
    criadoEm: '2026-12-01T00:00:00Z',
    atualizadoEm: '2026-12-01T00:00:00Z',
    ...parcial,
  };
}

function verificacao(parcial: Partial<Verificacao>): Verificacao {
  return {
    id: 'v1',
    norma: 'rdc-anvisa-999-2026',
    resultado: 'sem_mudanca',
    detalhe: null,
    link: 'https://www.gov.br/anvisa/pt-br/assuntos/noticias',
    verificadoEm: '2026-12-11T06:00:00Z',
    por: 'job',
    criadoEm: '2026-12-11T06:00:00Z',
    atualizadoEm: '2026-12-11T06:00:00Z',
    ...parcial,
  };
}

function estab(parcial: Partial<Estab>): Estab {
  return {
    id: 'e1',
    nome: 'Cliente Demo',
    razao: null,
    cnpj: null,
    segmento: 'Pescado — reembalagem',
    cidade: 'Rio dos Índios/RS',
    endereco: null,
    responsavel: null,
    contato: null,
    situacao: 'Ativo',
    arquivado: false,
    arquivadoEm: null,
    obs: null,
    inspecaoTipo: 'SIM',
    criadoEm: '2026-01-01T00:00:00Z',
    atualizadoEm: '2026-01-01T00:00:00Z',
    ...parcial,
  };
}

test('§81 fonte oficial: só domínio oficial https prova', () => {
  assert.equal(classificarFonteOficial('https://www.in.gov.br/web/dou/-/x').oficial, true);
  assert.equal(classificarFonteOficial('https://www.planalto.gov.br/ccivil_03/leis/l1.htm').oficial, true);
  assert.equal(classificarFonteOficial('https://saude.rs.gov.br/portaria').oficial, true);
  assert.equal(classificarFonteOficial('https://prefeitura-exemplo.gov.br/lei').oficial, true);
  assert.equal(classificarFonteOficial('https://blog-exemplo.com.br/norma').oficial, false);
  assert.equal(classificarFonteOficial('http://www.gov.br/anvisa').oficial, false);
  assert.equal(classificarFonteOficial(null).oficial, false);
  assert.equal(classificarFonteOficial('não é url').oficial, false);
});

test('§81 fila a conferir: mudança > falha > sem fonte, com fonte e data', () => {
  const normas = [
    norma({ id: 'a', norma: 'norma-mudanca-1-2026' }),
    norma({ id: 'b', norma: 'norma-falha-2-2026' }),
    norma({ id: 'c', norma: 'norma-sem-fonte-3-2026', urlFonte: null }),
    norma({ id: 'd', norma: 'norma-em-dia-4-2026' }),
  ];
  const verificacoes = [
    verificacao({ id: 'v1', norma: 'norma-mudanca-1-2026', resultado: 'mudanca' }),
    verificacao({ id: 'v2', norma: 'norma-falha-2-2026', resultado: 'falha' }),
    verificacao({ id: 'v3', norma: 'norma-em-dia-4-2026', resultado: 'sem_mudanca' }),
  ];
  const fila = filaAConferir(normas, verificacoes, HOJE);
  assert.deepEqual(
    fila.map((f) => f.norma.norma),
    ['norma-mudanca-1-2026', 'norma-falha-2-2026', 'norma-sem-fonte-3-2026']
  );
  assert.ok(fila[0].fonte?.includes('gov.br'));
  assert.equal(fila[0].data, '2026-12-11T06:00:00Z');
  assert.equal(fila[2].fonte, null);
});

test('§81 vigência futura: contagem e faixas 90/30/7, sem data nunca inventa', () => {
  assert.equal(estadoVigencia(norma({}), HOJE).tipo, 'sem-data');
  const em60 = estadoVigencia(norma({ vigenciaInicio: '2027-02-09' }), HOJE);
  assert.equal(em60.tipo, 'futura');
  assert.equal(em60.diasRestantes, 60);
  assert.equal(em60.faixa, '90');
  assert.equal(estadoVigencia(norma({ vigenciaInicio: '2027-01-05' }), HOJE).faixa, '30');
  assert.equal(estadoVigencia(norma({ vigenciaInicio: '2026-12-15' }), HOJE).faixa, '7');
  assert.equal(estadoVigencia(norma({ vigenciaInicio: '2026-12-11' }), HOJE).tipo, 'ja-vigente');
  const lista = normasVigenciaFutura(
    [norma({ vigenciaInicio: '2027-02-09' }), norma({ id: 'x', norma: 'outra-1-2020' })],
    HOJE
  );
  assert.equal(lista.length, 1);
});

test('§81 rota: escopo vazio é incerto, nunca afetado afirmado', () => {
  const rota = rotaAdequacaoCliente(norma({}), estab({}), [], HOJE);
  assert.equal(rota.afetado, false);
  assert.equal(rota.incerto, true);
  assert.match(rota.avisoRascunho, /RASCUNHO/);
  assert.match(rota.avisoRascunho, /confirmar os detalhes na fonte oficial/);
});

test('§81 rota: segmento/jurisdição casam, documentos citados sinalizados', () => {
  const n = norma({
    vigenciaInicio: '2027-02-09',
    escopoSegmentos: 'pescado, mercado',
    escopoJurisdicoes: 'SIM, Rio dos Índios',
    resumoMudanca: 'Novo prazo de adequação do rótulo (resumo da RT).',
  });
  const rota = rotaAdequacaoCliente(
    n,
    estab({}),
    [
      { titulo: 'Manual BPF — cita RDC 999/2026', corpo: null },
      { titulo: 'POP higienização', corpo: 'sem citação' },
    ],
    HOJE
  );
  assert.equal(rota.afetado, true);
  assert.equal(rota.incerto, false);
  assert.deepEqual(rota.documentosAfetados, ['Manual BPF — cita RDC 999/2026']);
  assert.ok(rota.passos.some((p) => p.includes('60 dias')));
  assert.match(rota.avisoRascunho, /Fonte oficial: https:\/\/www\.gov\.br/);
});

test('§81 rota: fora do escopo não gera passos', () => {
  const n = norma({ escopoSegmentos: 'laticínios', escopoJurisdicoes: 'SIF' });
  const rota = rotaAdequacaoCliente(n, estab({}), [], HOJE);
  assert.equal(rota.afetado, false);
  assert.equal(rota.incerto, false);
  assert.deepEqual(rota.passos, []);
});
