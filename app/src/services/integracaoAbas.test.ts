import test from 'node:test';
import assert from 'node:assert/strict';

import type {
  Anexo,
  ChecklistItem,
  Estab,
  Financeiro,
  Visita,
} from '../types/domain';
import { reverterChecklistItemAposExcluirAnexo } from '../utils/checklist';
import {
  GLOBAL_SEARCH_MAX_RESULTS,
  searchGlobal,
} from '../utils/globalSearch';
import { collectValidadeAlerts } from '../utils/validadeAlerts';

// Integração entre abas — achados 8, 9 e 20. Todos os dados aqui são
// fictícios (nenhum cliente real).

const AGORA = '2026-12-10T12:00:00.000Z';

function estab(id: string, nome: string): Estab {
  return {
    id,
    nome,
    razao: null,
    cnpj: null,
    segmento: 'Pescado',
    cidade: 'Cidade Fictícia',
    endereco: null,
    responsavel: null,
    contato: null,
    situacao: 'Ativo',
    arquivado: false,
    arquivadoEm: null,
    obs: null,
    criadoEm: AGORA,
    atualizadoEm: AGORA,
  };
}

function anexo(
  id: string,
  estabId: string,
  nome: string,
  validade: string | null = null
): Anexo {
  return {
    id,
    estabId,
    visitaId: null,
    pasta: '1 · Cadastro e documentos legais',
    nome,
    tipo: 'application/pdf',
    tamanho: 1234,
    assetId: `asset-${id}`,
    url: null,
    validade,
    obs: null,
    enviadoEm: AGORA,
    criadoEm: AGORA,
    atualizadoEm: AGORA,
  };
}

function checklistItem(
  id: string,
  estabId: string,
  key: string,
  overrides: Partial<ChecklistItem> = {}
): ChecklistItem {
  return {
    id,
    estabId,
    key,
    status: 'falta',
    anexoId: null,
    validade: null,
    origemTem: null,
    temEm: null,
    temArquivoId: null,
    criadoEm: AGORA,
    atualizadoEm: AGORA,
    ...overrides,
  };
}

// --- Achado 9: excluir o anexo que sustenta um "Tem" reverte o item ---

test('achado 9: item "tem" sustentado pelo anexo volta para "falta" e limpa tudo', () => {
  const item = checklistItem('e1__alvara_sanitario', 'e1', 'alvara_sanitario', {
    status: 'tem',
    anexoId: 'a1',
    validade: '2027-06-01',
    origemTem: 'automatico',
    temEm: '2026-12-01T10:00:00.000Z',
    temArquivoId: 'a1',
  });
  const revertido = reverterChecklistItemAposExcluirAnexo(item, 'a1');
  assert.equal(revertido.status, 'falta');
  assert.equal(revertido.anexoId, null);
  assert.equal(revertido.validade, null);
  assert.equal(revertido.origemTem, null);
  assert.equal(revertido.temEm, null);
  assert.equal(revertido.temArquivoId, null);
  // Não muta o original.
  assert.equal(item.status, 'tem');
});

test('achado 9: item "falta" que referencia o anexo só desvincula o anexo', () => {
  const item = checklistItem('e1__alvara_sanitario', 'e1', 'alvara_sanitario', {
    status: 'falta',
    anexoId: 'a1',
    validade: '2027-06-01',
  });
  const revertido = reverterChecklistItemAposExcluirAnexo(item, 'a1');
  assert.equal(revertido.status, 'falta');
  assert.equal(revertido.anexoId, null);
  assert.equal(revertido.validade, '2027-06-01');
});

test('achado 9: item de outro anexo fica intocado', () => {
  const item = checklistItem('e1__alvara_sanitario', 'e1', 'alvara_sanitario', {
    status: 'tem',
    anexoId: 'a2',
    validade: '2027-06-01',
    origemTem: 'confirmado_rt',
    temEm: '2026-12-01T10:00:00.000Z',
    temArquivoId: 'a2',
  });
  assert.equal(
    reverterChecklistItemAposExcluirAnexo(item, 'a1'),
    item,
    'sem vínculo com o anexo excluído, devolve o mesmo item'
  );
});

// --- Achado 8: Vencimentos usa a mesma fonte de alertas de Início/Calendário ---

test('achado 8: collectValidadeAlerts une anexos e checklist (base da VencimentosPage)', () => {
  const estabs = [estab('e1', 'Cliente Fictício Alfa')];
  const anexos = [anexo('a1', 'e1', 'Alvará Fictício', '2026-12-20')];
  const checklist = [
    checklistItem('e1__appci_bombeiros', 'e1', 'appci_bombeiros', {
      status: 'tem',
      anexoId: 'a9',
      validade: '2026-12-25',
    }),
  ];
  const alertas = collectValidadeAlerts(
    estabs,
    anexos,
    checklist,
    new Date('2026-12-10T12:00:00.000Z')
  );
  assert.equal(alertas.length, 2);
  assert.equal(alertas[0].origem, 'anexo');
  assert.equal(alertas[1].origem, 'checklist');
  assert.equal(alertas[1].estabId, 'e1');
  assert.equal(alertas[1].status, 'vencendo');
});

// --- Achado 20: busca global (CONTRATO §4) ---

function dadosBusca() {
  const estabs = [estab('e1', 'Cliente Fictício Alfa'), estab('e2', 'Padaria Beta')];
  const anexos = [anexo('a1', 'e1', 'Alvará Sanitário', '2027-06-01')];
  const visitas: Visita[] = [
    {
      id: 'v1',
      estabId: 'e2',
      data: '2026-12-05',
      tipo: 'Visita técnica',
      status: 'Concluída',
      itens: [],
      nc: 0,
      ncs: [],
      temps: [],
      setores: [],
      obs: 'vistoria de câmara fria',
      pct: 100,
      criadoEm: AGORA,
      atualizadoEm: AGORA,
    },
  ];
  const checklist = [
    checklistItem('e1__alvara_sanitario', 'e1', 'alvara_sanitario', {
      status: 'tem',
      validade: '2027-06-01',
    }),
  ];
  const financeiro: Financeiro[] = [
    {
      id: 'f1',
      estabId: 'e1',
      tipo: 'receber',
      descricao: 'Mensalidade consultoria dezembro',
      valor: 1000,
      vencimento: '2026-12-20',
      pago: false,
      pagoEm: null,
      numero: null,
      formaPagamento: null,
      cpfCnpjPagador: null,
      criadoEm: AGORA,
      atualizadoEm: AGORA,
    },
  ];
  return { estabs, anexos, visitas, checklist, financeiro };
}

test('achado 20: busca sem acento encontra cliente, anexo, visita, checklist e financeiro', () => {
  const dados = dadosBusca();

  const porCliente = searchGlobal('alfa', dados);
  assert.ok(porCliente.some((r) => r.tipo === 'cliente' && r.estabId === 'e1'));

  // Sem acento: "alvara" casa com "Alvará" (anexo e checklist).
  const porAlvara = searchGlobal('alvara', dados);
  assert.ok(porAlvara.some((r) => r.tipo === 'anexo'));
  assert.ok(porAlvara.some((r) => r.tipo === 'checklist'));

  const porVisita = searchGlobal('camara fria', dados);
  assert.ok(porVisita.some((r) => r.tipo === 'visita' && r.estabId === 'e2'));

  const porFinanceiro = searchGlobal('mensalidade', dados);
  assert.ok(porFinanceiro.some((r) => r.tipo === 'financeiro'));

  // O resultado do anexo carrega o anexo (o App abre o visualizador).
  const anexoResult = porAlvara.find((r) => r.tipo === 'anexo');
  assert.equal(anexoResult?.anexo?.id, 'a1');
});

test('achado 20: query curta ou sem resultado devolve vazio; total é limitado', () => {
  const dados = dadosBusca();
  assert.deepEqual(searchGlobal('', dados), []);
  assert.deepEqual(searchGlobal('a', dados), []);
  assert.deepEqual(searchGlobal('zzz-inexistente', dados), []);

  const muitos = {
    ...dados,
    estabs: Array.from({ length: 30 }, (_, i) => estab(`e${i}`, `Cliente Fictício ${i}`)),
  };
  const resultados = searchGlobal('ficticio', muitos);
  assert.ok(resultados.length <= GLOBAL_SEARCH_MAX_RESULTS);
  assert.equal(resultados.length, GLOBAL_SEARCH_MAX_RESULTS);
});
