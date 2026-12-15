import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import {
  AssistentePanel,
  type AssistentePanelProps,
} from './AssistentePanel';
import { Layout } from './Layout';
import { InicioPage } from '../pages/InicioPage';
import type { AssistenteRecebido, Estab } from '../types/domain';

// Onda §63 — smoke tests de renderização do assistente/Anexe.
// Mesmo padrão do catalogoSmoke/rncSmoke: renderToString, sem nova
// dependência. Interações (cliques, confirmar, expurgar) não são
// cobertas aqui — só a renderização dos estados principais.

const noop = () => {};
const noopAsync = async () => {};

function textoCorrido(html: string): string {
  return html.replace(/<!-- -->/g, '');
}

function estabFixture(): Estab {
  return {
    id: 'estab-a',
    nome: 'Pescados Balbinotti',
    razao: null,
    situacao: 'Ativo',
    cnpj: null,
    segmento: null,
    cidade: 'Rio dos Índios',
    responsavel: null,
    contato: null,
    endereco: null,
    arquivado: false,
    arquivadoEm: null,
    obs: null,
    criadoEm: '2026-12-01T00:00:00.000Z',
    atualizadoEm: '2026-12-01T00:00:00.000Z',
  };
}

function recebidoFixture(
  overrides: Partial<AssistenteRecebido>
): AssistenteRecebido {
  return {
    id: 'rec-1',
    estabId: 'estab-a',
    nome: 'alvara-sanitario.pdf',
    tipo: 'application/pdf',
    tamanho: 12345,
    assetId: 'recebidos/rec-1.pdf',
    status: 'a_revisar',
    classificacaoSugerida: 'alvara_sanitario',
    confianca: 0.85,
    motivo: 'confianca_baixa',
    validadeSugerida: '2027-03-15',
    pastaSugerida: '1 · Cadastro e documentos legais',
    ehAso: false,
    anexoId: null,
    criadoEm: '2026-12-11T00:00:00.000Z',
    atualizadoEm: '2026-12-11T00:00:00.000Z',
    ...overrides,
  };
}

function panelProps(
  overrides: Partial<AssistentePanelProps> = {}
): AssistentePanelProps {
  return {
    aberto: true,
    onFechar: noop,
    estabs: [estabFixture()],
    recebidos: [
      recebidoFixture({}),
      recebidoFixture({
        id: 'rec-aso',
        estabId: null,
        nome: 'aso-manipulador.pdf',
        classificacaoSugerida: 'aso_manipuladores',
        confianca: null,
        motivo: 'aso_dado_sensivel',
        validadeSugerida: null,
        pastaSugerida: '7 · Treinamentos',
        ehAso: true,
      }),
      recebidoFixture({ id: 'rec-arq', status: 'arquivado', anexoId: 'anx-1' }),
      recebidoFixture({ id: 'rec-desc', status: 'descartado' }),
    ],
    processando: false,
    onPerguntar: () => ({ titulo: 'Pergunta', resumo: 'Resumo.', itens: [] }),
    onBuscar: () => ({ titulo: 'Busca', resumo: 'Resumo.', itens: [] }),
    onAnexar: noopAsync,
    onConfirmarPlano: noopAsync,
    onDescartar: noopAsync,
    onExpurgar: noopAsync,
    onLimparDescartados: noopAsync,
    onAbrirFonte: noop,
    ...overrides,
  };
}

test('AssistentePanel aberto: Anexe, chips, busca e fila com plano editável', () => {
  const html = textoCorrido(
    renderToString(createElement(AssistentePanel, panelProps()))
  );
  assert.ok(html.includes('Assistente'));
  assert.ok(html.includes('Tirar foto'));
  assert.ok(html.includes('Escolher arquivo'));
  assert.ok(html.includes('accept="image/*"'));
  assert.ok(html.includes('capture="environment"'));
  assert.ok(
    html.includes('accept=".pdf,.docx,image/jpeg,image/png,image/webp"')
  );
  assert.ok(html.includes('Nada é gravado sem você confirmar'));
  assert.ok(html.includes('O que vence em 30 dias?'));
  assert.ok(html.includes('NCs abertas'));
  assert.ok(html.includes('Pendências do cliente…'));
  assert.ok(html.includes('Buscar nos registros'));
  // Fila: só recebido/a_revisar ocupam; arquivado/descartado viram contagem.
  assert.ok(html.includes('Aguardando sua revisão'));
  assert.ok(html.includes('alvara-sanitario.pdf'));
  assert.ok(html.includes('A revisar'));
  assert.ok(html.includes('Alvará Sanitário (Vigilância Sanitária)'));
  assert.ok(html.includes('confiança de 85%'));
  assert.ok(html.includes('15/03/2027'));
  assert.ok(html.includes('Confirmar e arquivar'));
  assert.ok(html.includes('Descartar'));
  assert.ok(html.includes('Não marcar no checklist'));
  assert.ok(html.includes('1 arquivado · 1 descartado'));
  assert.ok(html.includes('Limpar arquivos descartados (1)'));
});

test('AssistentePanel: ASO mostra selo de dado sensível e Expurgar em destaque', () => {
  const html = textoCorrido(
    renderToString(createElement(AssistentePanel, panelProps()))
  );
  assert.ok(html.includes('aso-manipulador.pdf'));
  assert.ok(html.includes('Dado sensível (ASO)'));
  assert.ok(html.includes('dado de saúde'));
  assert.ok(html.includes('Expurgar'));
  // Sem cliente escolhido, confirmar fica desabilitado com explicação.
  assert.ok(html.includes('Escolha o cliente para poder arquivar.'));
});

test('AssistentePanel fechado não renderiza nada; processando mostra Recebendo', () => {
  const fechado = renderToString(
    createElement(AssistentePanel, panelProps({ aberto: false }))
  );
  assert.equal(fechado, '');

  const processando = textoCorrido(
    renderToString(
      createElement(AssistentePanel, panelProps({ processando: true }))
    )
  );
  assert.ok(processando.includes('Recebendo…'));
});

test('InicioPage: sem onOpenAssistente não mostra o cartão; com a prop, mostra no topo', () => {
  const base = {
    estabs: [estabFixture()],
    anexos: [],
    checklist: [],
    visitas: [],
    exigencias: [],
    loading: false,
    onNewClient: noop,
    onNewVisita: noop,
    onOpenClient: noop,
    onOpenAnexo: noop,
    onOpenExigencia: noop,
    onNavigate: noop,
  };
  const semProp = textoCorrido(renderToString(createElement(InicioPage, base)));
  assert.ok(!semProp.includes('Anexe foto ou documento'));
  assert.ok(!semProp.includes('Perguntar ao assistente'));

  const comProp = textoCorrido(
    renderToString(
      createElement(InicioPage, { ...base, onOpenAssistente: noop })
    )
  );
  assert.ok(comProp.includes('Anexe'));
  assert.ok(
    comProp.includes(
      'Foto ou documento — eu proponho onde arquivar, você confirma.'
    )
  );
  assert.ok(comProp.includes('Anexe foto ou documento'));
  assert.ok(comProp.includes('Perguntar ao assistente'));
  assert.ok(
    comProp.indexOf('Anexe foto ou documento') <
      comProp.indexOf('Alertas de validade'),
    'cartão Anexe vem antes dos alertas'
  );
});

test('Layout: botão Assistente só aparece com onOpenAssistente', () => {
  const base = {
    activeSection: 'inicio' as const,
    onNavigate: noop,
    mode: 'demo' as const,
    userEmail: null,
    urgentAlertsCount: 0,
    onSignOut: noop,
    children: createElement('p', null, 'Conteúdo'),
  };
  const semProp = textoCorrido(renderToString(createElement(Layout, base)));
  assert.ok(!semProp.includes('Abrir assistente'));

  const comProp = textoCorrido(
    renderToString(createElement(Layout, { ...base, onOpenAssistente: noop }))
  );
  assert.ok(comProp.includes('Abrir assistente'));
  assert.ok(comProp.includes('Assistente'));
});
