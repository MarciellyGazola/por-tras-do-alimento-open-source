import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import type { Estab, MonitorNorma } from '../types/domain';
import {
  VigilanciaPanel,
  resumoAlertaVigilancia,
  type VigilanciaLogic,
} from './VigilanciaPanel';
import { LegislacaoPage } from '../pages/LegislacaoPage';

// Onda §81 (frente B) — smoke do painel de vigilância, mesmo padrão do
// catalogoSmoke.test.ts (renderToString, sem nova dependência). A
// lógica real é da frente principal (vigilanciaLogic); aqui ela é
// injetada como fake pela prop `logic`, com normas/clientes de teste
// genéricos — nenhuma norma ou data real é presumida.

const noop = () => {};

function textoCorrido(html: string): string {
  return html.replace(/<!-- -->/g, '');
}

function normaTeste(parcial: Partial<MonitorNorma>): MonitorNorma {
  return {
    id: 'norma-teste',
    norma: 'norma-de-teste-a',
    urlFonte: 'https://exemplo.invalid/fonte',
    hashConteudo: null,
    verificadaEm: null,
    status: 'a conferir',
    por: null,
    ultimaTentativa: null,
    statusFonte: null,
    criadoEm: '2026-01-01T00:00:00.000Z',
    atualizadoEm: '2026-01-01T00:00:00.000Z',
    ...parcial,
  };
}

function estabTeste(parcial: Partial<Estab>): Estab {
  return {
    id: 'cliente-teste',
    nome: 'Cliente de Teste',
    razao: null,
    cnpj: null,
    segmento: 'segmento-teste',
    cidade: null,
    endereco: null,
    responsavel: null,
    contato: null,
    situacao: 'Ativo',
    arquivado: false,
    arquivadoEm: null,
    obs: null,
    criadoEm: '2026-01-01T00:00:00.000Z',
    atualizadoEm: '2026-01-01T00:00:00.000Z',
    ...parcial,
  };
}

const normaFutura = normaTeste({
  id: 'norma-futura',
  norma: 'norma-de-teste-futura',
  vigenciaInicio: '2027-01-20',
  escopoSegmentos: 'segmento-teste',
  resumoMudanca: 'Resumo de teste da mudança.',
});
const normaAlterada = normaTeste({ id: 'norma-alterada' });
const normaLonge = normaTeste({
  id: 'norma-longe',
  norma: 'norma-de-teste-longe',
  vigenciaInicio: '2027-06-01',
});

const logicaFake: VigilanciaLogic = {
  classificarFonteOficial: (url) =>
    url
      ? { orgao: 'Órgão de Teste', oficial: true }
      : { orgao: 'Sem fonte', oficial: false },
  filaAConferir: () => [
    {
      norma: normaAlterada,
      motivo: 'Motivo de teste: mudança detectada na fonte.',
      fonte: 'https://exemplo.invalid/fonte',
      data: '2026-12-10',
    },
  ],
  estadoVigencia: (norma) => {
    if (norma.id === 'norma-futura') {
      return {
        tipo: 'futura',
        diasRestantes: 12,
        faixa: '30',
        rotulo: 'Vigência futura de teste',
      };
    }
    if (norma.id === 'norma-longe') {
      return {
        tipo: 'futura',
        diasRestantes: 80,
        faixa: '90',
        rotulo: 'Vigência distante de teste',
      };
    }
    return { tipo: 'sem-data', diasRestantes: null, faixa: null, rotulo: 'Sem data' };
  },
  rotaAdequacaoCliente: (norma, estab) => {
    if (estab.id === 'cliente-afetado' && norma.id === 'norma-futura') {
      return {
        afetado: true,
        incerto: false,
        motivos: ['Motivo de teste do cliente afetado.'],
        passos: ['Passo de teste um.', 'Passo de teste dois.'],
        documentosAfetados: ['Documento de Teste'],
        avisoRascunho: 'Rascunho de teste: revisar antes de enviar.',
      };
    }
    if (estab.id === 'cliente-incerto' && norma.id === 'norma-alterada') {
      return {
        afetado: false,
        incerto: true,
        motivos: ['Escopo de teste não confirmado.'],
        passos: [],
        documentosAfetados: [],
        avisoRascunho: 'Rascunho incerto de teste.',
      };
    }
    return {
      afetado: false,
      incerto: false,
      motivos: [],
      passos: [],
      documentosAfetados: [],
      avisoRascunho: '',
    };
  },
};

test('vigilância: fila, contagem regressiva e rota com rascunho copiável', () => {
  const html = textoCorrido(
    renderToString(
      createElement(VigilanciaPanel, {
        normas: [normaFutura, normaAlterada],
        verificacoes: [],
        estabs: [
          estabTeste({ id: 'cliente-afetado', nome: 'Cliente Afetado de Teste' }),
          estabTeste({ id: 'cliente-incerto', nome: 'Cliente Incerto de Teste' }),
          estabTeste({ id: 'cliente-fora', nome: 'Cliente Fora de Teste' }),
        ],
        documentosPorCliente: {
          'cliente-afetado': [{ titulo: 'Documento de Teste', corpo: 'corpo' }],
        },
        agora: new Date('2027-01-08T12:00:00'),
        logic: logicaFake,
      })
    )
  );

  // Fila a conferir: motivo + fonte + data + selo de fonte oficial.
  assert.ok(html.includes('Fila a conferir'));
  assert.ok(html.includes('Motivo de teste: mudança detectada na fonte.'));
  assert.ok(html.includes('Fonte: https://exemplo.invalid/fonte'));
  assert.ok(html.includes('Data: 10/12/2026'));
  assert.ok(html.includes('Fonte oficial: Órgão de Teste'));

  // Vigência futura: faixa 30, contagem e data vindas dos dados.
  assert.ok(html.includes('Vigências futuras'));
  assert.ok(html.includes('Faixa de 30 dias'));
  assert.ok(html.includes('faltam 12 dias'));
  assert.ok(html.includes('vigência a partir de 20/01/2027'));
  assert.ok(html.includes('Resumo de teste da mudança.'));

  // Rota: afetado e incerto aparecem; quem não é afetado, não.
  assert.ok(html.includes('Rota de adequação por cliente'));
  assert.ok(html.includes('Cliente Afetado de Teste'));
  assert.ok(html.includes('Afetado'));
  assert.ok(html.includes('Cliente Incerto de Teste'));
  assert.ok(html.includes('Incerto — confirmar'));
  assert.ok(!html.includes('Cliente Fora de Teste'));
  assert.ok(html.includes('Passo de teste um.'));
  assert.ok(html.includes('Documentos afetados:'));
  assert.ok(html.includes('Documento de Teste'));

  // Aviso é rascunho copiável, com revisão antes e sem envio automático.
  assert.ok(html.includes('Rascunho de aviso ao cliente.'));
  assert.ok(html.includes('Revise o texto antes de enviar'));
  assert.ok(html.includes('nada é enviado automaticamente'));
  assert.ok(html.includes('Rascunho de teste: revisar antes de enviar.'));
  assert.ok(html.includes('Copiar rascunho'));
});

test('vigilância: estados vazios honestos, sem inventar norma/data', () => {
  const logicaVazia: VigilanciaLogic = {
    ...logicaFake,
    filaAConferir: () => [],
    estadoVigencia: () => ({
      tipo: 'sem-data',
      diasRestantes: null,
      faixa: null,
      rotulo: 'Sem data de vigência',
    }),
  };
  const html = textoCorrido(
    renderToString(
      createElement(VigilanciaPanel, {
        normas: [normaAlterada],
        verificacoes: [],
        logic: logicaVazia,
      })
    )
  );
  assert.ok(html.includes('Nenhuma norma na fila a conferir.'));
  assert.ok(html.includes('Nenhuma norma com vigência futura cadastrada.'));
  assert.ok(
    html.includes('Nenhuma norma futura ou alterada para montar rota de adequação.')
  );
});

test('vigilância: sem clientes, a rota declara que não pode ser montada', () => {
  const html = textoCorrido(
    renderToString(
      createElement(VigilanciaPanel, {
        normas: [normaFutura],
        verificacoes: [],
        logic: logicaFake,
      })
    )
  );
  assert.ok(html.includes('Sem clientes carregados nesta tela'));
});

test('resumoAlertaVigilancia: fila e futuras ≤30d; distante fica fora', () => {
  const resumo = resumoAlertaVigilancia(
    [normaFutura, normaAlterada, normaLonge],
    [],
    new Date('2027-01-08T12:00:00'),
    logicaFake
  );
  assert.ok(resumo);
  assert.equal(resumo.fila, 1);
  assert.equal(resumo.futuras30.length, 1);
  assert.equal(resumo.futuras30[0]?.norma.id, 'norma-futura');
  assert.equal(resumo.futuras30[0]?.diasRestantes, 12);
});

test('legislação: painel de vigilância aparece na página', () => {
  const html = textoCorrido(
    renderToString(
      createElement(LegislacaoPage, {
        normas: [],
        verificacoes: [],
        loading: false,
        onRetryLoad: noop,
        onNewNorma: noop,
        onRegistrarVerificacao: noop,
        onDecidirStatus: noop,
      })
    )
  );
  assert.ok(html.includes('Vigilância'));
  assert.ok(html.includes('nada é enviado automaticamente'));
});
