import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { RncDetailPage } from '../pages/RncDetailPage';
import { CausaRaizModal } from './CausaRaizModal';
import { PerigosPage } from '../pages/PerigosPage';
import { LicoesClienteSection, LicoesResumoCard } from './LicoesAprendidas';
import type { Caso, Estab, MonitorNorma, Pac, Visita, VisitaNc } from '../types/domain';

// Onda §59 — smoke tests de renderização dos componentes novos.
// O repo não tem infra de teste React (@testing-library); estes testes
// usam renderToString do react-dom/server (já dependência do projeto)
// para travar os estados principais sem nova dependência. Interações
// (cliques, salvar) não são cobertas aqui — só a renderização.

const noop = () => {};
const noopAsync = async () => {};

/** renderToString do React 19 insere `<!-- -->` entre expressões JSX;
 *  remover para poder afirmar sobre o texto corrido. */
function textoCorrido(html: string): string {
  return html.replace(/<!-- -->/g, '');
}

function visitaFixture(): Visita {
  return {
    id: 'v1',
    estabId: 'estab-a',
    data: '2026-12-01',
    tipo: 'rotina',
    status: 'Concluída',
    itens: [],
    nc: 1,
    ncs: [
      {
        id: 'n1',
        setor: 'Armazenamento',
        descricao: 'Temperatura da câmara acima do limite.',
        acaoCorretiva: 'Recalibrar o termostato.',
        prazo: '2026-12-10',
        responsavel: null,
        casoId: 'c1',
        criticidade: 'media',
        causaRaiz: null,
        porques: [],
        evidenciaCausaRaiz: null,
        prazoVerificacao: null,
        origemAcao: null,
        causaRaizParcial: false,
      },
    ],
    temps: [],
    setores: ['Armazenamento'],
    obs: null,
    pct: 100,
    criadoEm: '2026-12-01T00:00:00.000Z',
    atualizadoEm: '2026-12-01T00:00:00.000Z',
  };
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

function casoFixture(): Caso {
  return {
    id: 'c1',
    problema: 'Temperatura da câmara variou.',
    setor: 'Armazenamento',
    solucao: 'Recalibrar o termostato.',
    status: 'em_andamento',
    tipoDesvio: 'temperatura',
    criticidade: 'media',
    produto: 'pescado resfriado',
    pacNumero: 'PAC 13',
    pacTitulo: 'Controle de temperatura',
    normaSlug: 'rdc-anvisa-275-2002',
    porques: ['O sensor falhou.'],
    causaRaiz: 'Sensor descalibrado.',
    prazoVerificacao: '2026-12-31',
    criadoEm: '2026-12-01T00:00:00.000Z',
    atualizadoEm: '2026-12-01T00:00:00.000Z',
  };
}

test('RncDetailPage: renderiza descrição, chips, ação corretiva e casos semelhantes', () => {
  const visita = visitaFixture();
  const nc = visita.ncs[0] as VisitaNc;
  const html = renderToString(
    createElement(RncDetailPage, {
      visita,
      nc,
      estab: estabFixture(),
      casos: [casoFixture()],
      verificacoesEficacia: [],
      pacs: [] as Pac[],
      normas: [] as MonitorNorma[],
      ncAbertasCliente: 1,
      pacsDesatualizadosCliente: 0,
      verificadoPor: 'RT (modo demonstração)',
      onBack: noop,
      onUpdateNc: noopAsync,
      onRegistrarVerificacao: noopAsync,
      onUpdateCaso: noopAsync,
      onRegistrarCasoTecnico: noop,
      onEditCaso: noop,
      onNavigatePacs: noop,
      onNavigateLegislacao: noop,
      onNavigatePerigos: noop,
    })
  );
  assert.ok(html.includes('Temperatura da câmara acima do limite.'));
  assert.ok(html.includes('Pescados Balbinotti'));
  assert.ok(html.includes('Recalibrar o termostato.'));
  assert.ok(html.includes('Casos semelhantes'));
  assert.ok(html.includes('Sugestão — confira antes de aplicar'));
  // NC já vinculada: o botão vira "Editar caso técnico vinculado".
  assert.ok(html.includes('Editar caso técnico vinculado'));
  assert.ok(html.includes('Verificação de eficácia'));
});

test('RncDetailPage: sem caso vinculado mostra "Registrar como caso técnico" e sem semelhantes', () => {
  const visita = visitaFixture();
  const nc = { ...(visita.ncs[0] as VisitaNc), casoId: null };
  const html = renderToString(
    createElement(RncDetailPage, {
      visita,
      nc,
      estab: estabFixture(),
      casos: [],
      verificacoesEficacia: [],
      pacs: [] as Pac[],
      normas: [] as MonitorNorma[],
      ncAbertasCliente: 1,
      pacsDesatualizadosCliente: 0,
      verificadoPor: null,
      onBack: noop,
      onUpdateNc: noopAsync,
      onRegistrarVerificacao: noopAsync,
      onUpdateCaso: noopAsync,
      onRegistrarCasoTecnico: noop,
      onEditCaso: noop,
      onNavigatePacs: noop,
      onNavigateLegislacao: noop,
      onNavigatePerigos: noop,
    })
  );
  assert.ok(html.includes('Registrar como caso técnico'));
  assert.ok(
    html.includes('Esta NC ainda não está vinculada a um caso técnico')
  );
});

test('CausaRaizModal: fechado não renderiza; aberto mostra o passo do método', () => {
  const fechado = renderToString(
    createElement(CausaRaizModal, {
      open: false,
      problema: 'Temperatura da câmara variou.',
      onSave: noopAsync,
      onClose: noop,
    })
  );
  assert.equal(fechado, '');

  const aberto = renderToString(
    createElement(CausaRaizModal, {
      open: true,
      problema: 'Temperatura da câmara variou.',
      onSave: noopAsync,
      onClose: noop,
    })
  );
  assert.ok(aberto.includes('5 porquês'));
  assert.ok(aberto.includes('Causa-efeito (4M simplificado)'));
  assert.ok(aberto.includes('Temperatura da câmara variou.'));
});

test('PerigosPage: renderiza título, orientação de leitura e estado vazio honesto', () => {
  const html = renderToString(
    createElement(PerigosPage, {
      perigos: [],
      loading: false,
      tableMissing: false,
      loadError: null,
      onRetryLoad: noop,
      onNewPerigo: noop,
      onEditPerigo: noop,
    })
  );
  assert.ok(html.includes('Perigos'));
  assert.ok(html.includes('Como ler:'));
  assert.ok(html.includes('Nenhum perigo registrado ainda.'));
  assert.ok(html.includes('sem limite legal estabelecido'));
});

test('PerigosPage: ficha mostra limite legal e "A conferir pela RT" quando vazio', () => {
  const html = renderToString(
    createElement(PerigosPage, {
      perigos: [
        {
          id: 'p1',
          nome: 'Salmonella spp.',
          categoria: 'biologico',
          ondeAparece: 'pescado, câmaras frias',
          setores: ['Recepção', 'Armazenamento'],
          limitesLegais: [],
          parametrosLaudo: [],
          controles: 'Cadeia do frio e higienização.',
          referenciasCientificas: [
            {
              autores: 'Autor, A.',
              ano: 2024,
              titulo: 'Estudo de referência',
              fonte: 'Food Control',
              url: 'https://pubmed.ncbi.nlm.nih.gov/12345678/',
              achadoResumo: 'Achado resumido.',
            },
          ],
          fontesOficiais: [
            {
              titulo: 'RDC ANVISA 724/2022',
              orgao: 'ANVISA',
              ano: 2022,
              url: 'https://www.gov.br/anvisa',
              uso: 'Base oficial.',
            },
          ],
          areas: ['pescado'],
          produtosPadraoIds: ['peixe-congelado'],
          pacTemas: ['Controle de temperaturas'],
          observacao: 'Sem limite verificado nesta fixture.',
          criadoEm: '2026-12-01T00:00:00.000Z',
          atualizadoEm: '2026-12-01T00:00:00.000Z',
        },
      ],
      loading: false,
      tableMissing: false,
      loadError: null,
      onRetryLoad: noop,
      onNewPerigo: noop,
      onEditPerigo: noop,
    })
  );
  assert.ok(html.includes('Salmonella spp.'));
  assert.ok(html.includes('Sem limite legal estabelecido'));
  assert.ok(html.includes('A conferir pela RT'));
  assert.ok(html.includes('Cadeia do frio e higienização.'));
  assert.ok(html.includes('Referências científicas'));
  assert.ok(html.includes('Estudo de referência'));
  assert.ok(html.includes('https://pubmed.ncbi.nlm.nih.gov/12345678/'));
  assert.ok(html.includes('Pescado'));
  assert.ok(html.includes('Controle de temperaturas'));
});

test('LicoesResumoCard: sem dados mostra texto honesto, nunca zeros fingindo análise', () => {
  const html = textoCorrido(
    renderToString(
      createElement(LicoesResumoCard, { casos: [], verificacoes: [], hoje: '2026-12-10' })
    )
  );
  assert.ok(html.includes('Lições aprendidas — últimos 90 dias'));
  assert.ok(html.includes('Sem verificações registradas no período'));
  assert.ok(html.includes('Calculado de 0 verificações'));
});

test('LicoesResumoCard: com dados mostra top de desvios e base declarada', () => {
  const html = textoCorrido(
    renderToString(
      createElement(LicoesResumoCard, {
        casos: [casoFixture()],
        hoje: '2026-12-10',
        verificacoes: [
          {
            id: 'v1',
            casoId: 'c1',
            verificadoEm: '2026-12-05',
            resultado: 'eficaz',
            obs: null,
            por: 'RT (modo demonstração)',
            criadoEm: '2026-12-05T00:00:00.000Z',
            atualizadoEm: '2026-12-05T00:00:00.000Z',
          },
        ],
      })
    )
  );
  assert.ok(html.includes('Temperatura'));
  assert.ok(html.includes('Calculado de 1 verificação'));
  assert.ok(html.includes('Ações que funcionaram:'));
});

test('LicoesClienteSection: declara NCs sem casoId fora da conta', () => {
  const visita = visitaFixture();
  // Uma NC com caso e uma sem caso: a segunda fica fora e é declarada.
  visita.ncs = [
    visita.ncs[0] as VisitaNc,
    {
      ...(visita.ncs[0] as VisitaNc),
      id: 'n2',
      descricao: 'Ralo sem tela de proteção.',
      casoId: null,
    },
  ];
  visita.nc = 2;
  const html = renderToString(
    createElement(LicoesClienteSection, {
      clientNome: 'Pescados Balbinotti',
      casos: [casoFixture()],
      verificacoes: [
        {
          id: 'v1',
          casoId: 'c1',
          verificadoEm: '2026-12-05',
          resultado: 'eficaz',
          obs: null,
          por: 'RT (modo demonstração)',
          criadoEm: '2026-12-05T00:00:00.000Z',
          atualizadoEm: '2026-12-05T00:00:00.000Z',
        },
      ],
      visitas: [visita],
      estabId: 'estab-a',
      hoje: '2026-12-10',
    })
  );
  assert.ok(html.includes('Lições deste cliente'));
  assert.ok(html.includes('Ações que funcionaram'));
  assert.ok(html.includes('Reincidências'));
  assert.ok(html.includes('1 NC fora da conta por não ter caso técnico vinculado'));
});
