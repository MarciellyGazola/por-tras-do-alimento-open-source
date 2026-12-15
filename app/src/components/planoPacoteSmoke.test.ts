import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import type { Estab, Visita } from '../types/domain';
import { PlanoAcaoPanel } from './PlanoAcaoPanel';
import { PacotePosVisitaModal } from './PacotePosVisitaModal';
import { ClientVisitasPanel } from './ClientVisitasPanel';

// Ondas 3+4 — smoke de renderização: ciclo do plano no card da NC,
// pacote pós-visita 1 clique e botão no dossiê do cliente.

const noop = () => {};
const noopAsync = async () => {};

function texto(html: string): string {
  return html.replace(/<!-- -->/g, '');
}

function estab(): Estab {
  return {
    id: 'estab-a',
    nome: 'Pescados Balbinotti',
    razao: null,
    situacao: 'Ativo',
    cnpj: null,
    segmento: 'Pescado',
    cidade: 'Rio dos Índios',
    responsavel: null,
    contato: null,
    endereco: null,
    arquivado: false,
    arquivadoEm: null,
    obs: null,
    criadoEm: '',
    atualizadoEm: '',
  };
}

function visita(): Visita {
  return {
    id: 'v-1',
    estabId: 'estab-a',
    data: '2026-12-12',
    tipo: 'Rotina',
    status: 'Concluída',
    itens: [],
    nc: 1,
    ncs: [
      {
        id: 'nc-1',
        setor: 'Armazenamento',
        descricao: 'Tela da janela com rasgo',
        acaoCorretiva: 'Trocar a tela',
        prazo: '2026-12-20',
        responsavel: 'Carlos',
        planoStatus: 'aguardando-evidencia',
      },
    ],
    temps: [],
    setores: ['Armazenamento'],
    obs: null,
    pct: 90,
    criadoEm: '',
    atualizadoEm: '',
  };
}

test('smoke onda3: painel do plano mostra status, evidência, verificado e transições', () => {
  const html = texto(
    renderToString(
      createElement(PlanoAcaoPanel, {
        nc: visita().ncs[0],
        visitaData: '2026-12-12',
        onChange: noop,
      })
    )
  );
  assert.match(html, /Plano de ação/);
  assert.match(html, /Aguardando evidência/);
  assert.match(html, /Evidência da correção/);
  assert.match(html, /Verificado por/);
  assert.match(html, /Verificada eficaz/);
  assert.match(html, /Falta: evidência da correção/);
});

test('smoke onda4: modal do pacote mostra manifesto, pendência e ações de 1 clique', () => {
  const html = texto(
    renderToString(
      createElement(PacotePosVisitaModal, {
        open: true,
        estab: estab(),
        visita: visita(),
        visitasCliente: [visita()],
        anexos: [],
        checklist: [],
        onGeneratePdf: noop,
        onOpenDossie: noop,
        onClose: noop,
      })
    )
  );
  assert.match(html, /Pacote pós-visita — Pescados Balbinotti/);
  assert.match(html, /Relatório de visita \(PDF\)/);
  assert.match(html, /Plano de ação \(status · evidência · prazo · verificado\)/);
  assert.match(html, /Pendências/);
  assert.match(html, /evidência da correção/);
  assert.match(html, /Copiar texto do cliente/);
  assert.match(html, /Baixar manifesto/);
  assert.match(html, /Abrir dossiê/);
});

test('smoke onda4: dossiê do cliente tem botão Pacote pós-visita e selo do plano', () => {
  const html = texto(
    renderToString(
      createElement(ClientVisitasPanel, {
        client: estab(),
        visitas: [visita()],
        onNewVisita: noop,
        onEditVisita: noop,
        onDeleteVisita: noopAsync,
        onGeneratePdf: noop,
        onOpenPacotePosVisita: noop,
        onOpenRnc: noop,
      })
    )
  );
  assert.match(html, /Pacote pós-visita/);
  assert.match(html, /Aguardando evidência/);
  assert.match(html, /Plano: 1 aberta\(s\) · 0 verificada\(s\)/);
});
