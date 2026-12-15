// Onda §62, frente A — bugs 1 e 3 + base Visita/RNC (§61d/g).
// Unidade única "NC registrada" (contarNcs), NC digitada uma vez só
// (rascunho nasce do item reprovado), checklist em lote, temperatura
// sem confirmação nunca conforme, defaults de itemId/exigeRnc.
// NOTA: este arquivo ainda NÃO está na lista do `npm test`
// (app/package.json) — o coordenador adiciona ao registrar a onda.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildVisitaNcReportEntries,
  calculateVisitaMetrics,
  contarExcecoesChecklist,
  contarMedicoesForaDoLimite,
  contarNcs,
  evaluateTemperatureConformity,
  getVisitaTempStatus,
  marcarNaoAvaliadosComo,
  removerRascunhoIntocadoDoItem,
  sincronizarNcsDoChecklist,
} from './visitaRules';
import { normalizarNc } from '../services/mappers';
import type { VisitaItem, VisitaNc, VisitaTemp } from '../types/domain';

function item(sobrescrever: Partial<VisitaItem>): VisitaItem {
  return {
    id: 'it-1',
    setor: 'Recebimento',
    descricao: 'Descrição A do item',
    situacao: 'NC',
    obs: null,
    ...sobrescrever,
  };
}

function nc(sobrescrever: Partial<VisitaNc>): VisitaNc {
  return {
    id: 'nc-1',
    setor: 'Recebimento',
    descricao: 'Descrição B digitada à mão',
    acaoCorretiva: '',
    prazo: null,
    responsavel: null,
    ...sobrescrever,
  };
}

function temp(sobrescrever: Partial<VisitaTemp>): VisitaTemp {
  return {
    id: 'tmp-1',
    local: 'Câmara fria',
    valorMedido: 9,
    operador: '<=',
    limiteRef: null,
    normaOrigem: null,
    confirmada: false,
    conforme: null,
    obs: null,
    ...sobrescrever,
  };
}

// ---------------------------------------------------------------------------
// Bug 1 (§61g): o caso 2×1×1 do teste como usuária — 1 item NC com
// descrição A + 1 NC explícita com descrição B diferente. Antes:
// cabeçalho/PDF 2, seção de NCs 1, cartão (Math.max) 1. Agora os três
// lugares usam contarNcs e concordam: 2 NCs registradas.
// ---------------------------------------------------------------------------

test('contarNcs: regressão 2×1×1 — item NC (A) + NC explícita (B) = 2 em todo lugar', () => {
  const itens = [item({})];
  const ncs = [nc({})];
  assert.equal(contarNcs({ itens, ncs }), 2);
  // Cartão da visita / visita.nc gravado (metrics) concorda.
  assert.equal(calculateVisitaMetrics(itens, ncs).nc, 2);
  // Lista do PDF (sem temperaturas) tem o mesmo tamanho.
  assert.equal(buildVisitaNcReportEntries({ itens, temps: [], ncs }).length, 2);
});

test('contarNcs: NC vinculada por itemId ao item NC conta uma vez só', () => {
  const itens = [item({})];
  const ncs = [nc({ itemId: 'it-1' })]; // descrição pode até divergir
  assert.equal(contarNcs({ itens, ncs }), 1);
  assert.equal(calculateVisitaMetrics(itens, ncs).nc, 1);
  const entries = buildVisitaNcReportEntries({ itens, temps: [], ncs });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].origem, 'boas_praticas');
});

test('contarNcs: legado sem itemId casa pela descrição normalizada idêntica', () => {
  const itens = [item({ descricao: 'Tela da janela com rasgo' })];
  const ncs = [nc({ descricao: '  tela da janela   com rasgo ' })];
  assert.equal(contarNcs({ itens, ncs }), 1);
});

test('contarNcs: só item NC sem NC explícita = 1; só NC avulsa = 1; nada = 0', () => {
  assert.equal(contarNcs({ itens: [item({})], ncs: [] }), 1);
  assert.equal(contarNcs({ itens: [item({ situacao: 'C' })], ncs: [nc({})] }), 1);
  assert.equal(contarNcs({ itens: [item({ situacao: 'NE' })], ncs: [] }), 0);
});

test('contarNcs: medição fora do limite NÃO entra na conta (unidade à parte)', () => {
  const fora = temp({
    limiteRef: 4,
    normaOrigem: 'Norma informada pela RT',
    confirmada: true,
    conforme: false,
  });
  assert.equal(contarNcs({ itens: [], ncs: [] }), 0);
  assert.equal(contarMedicoesForaDoLimite([fora]), 1);
  // A lista do PDF continua incluindo a temperatura como entrada.
  const entries = buildVisitaNcReportEntries({ itens: [], temps: [fora], ncs: [] });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].origem, 'temperatura');
});

// ---------------------------------------------------------------------------
// NC digitada uma vez só: sincronização cria o rascunho uma vez só.
// ---------------------------------------------------------------------------

test('sincronizarNcsDoChecklist: item NC gera rascunho preenchido e vinculado', () => {
  let seq = 0;
  const makeId = () => `nc-gerada-${++seq}`;
  const itens = [item({}), item({ id: 'it-2', situacao: 'C', descricao: 'Ok' })];
  const resultado = sincronizarNcsDoChecklist(itens, [], makeId);
  assert.equal(resultado.length, 1);
  assert.equal(resultado[0].descricao, 'Descrição A do item');
  assert.equal(resultado[0].setor, 'Recebimento');
  assert.equal(resultado[0].itemId, 'it-1');
  assert.equal(resultado[0].criticidade, 'media');
  assert.equal(resultado[0].exigeRnc, false);
  // NC 5W2H automática: rascunho já nasce com plano gerado (ação
  // derivada da descrição; sem contexto de visita, quando/prazo e
  // quem/responsável ficam pendência — nada inventado).
  assert.equal(
    resultado[0].acaoCorretiva,
    'Corrigir a não conformidade: Descrição A do item'
  );
  assert.equal(resultado[0].plano5w2h?.origem, 'automatico');
  assert.equal(resultado[0].plano5w2h?.como, null);
  assert.equal(resultado[0].plano5w2h?.quantoCusta, null);
  assert.equal(resultado[0].prazo, null);
  assert.equal(resultado[0].responsavel, null);
  assert.equal(resultado[0].casoId, null);
  // Depois de sincronizar, a conta continua 1 (não vira 2).
  assert.equal(contarNcs({ itens, ncs: resultado }), 1);
});

test('sincronizarNcsDoChecklist: idempotente — segunda rodada não duplica', () => {
  let seq = 0;
  const makeId = () => `nc-gerada-${++seq}`;
  const itens = [item({})];
  const primeira = sincronizarNcsDoChecklist(itens, [], makeId);
  const segunda = sincronizarNcsDoChecklist(itens, primeira, makeId);
  assert.equal(segunda.length, 1);
  assert.equal(segunda, primeira); // mesma referência: nada mudou
});

test('sincronizarNcsDoChecklist: NC legada com mesma descrição não gera rascunho', () => {
  const itens = [item({ descricao: 'Tela com rasgo' })];
  const legadas = [nc({ descricao: 'Tela com rasgo' })];
  const resultado = sincronizarNcsDoChecklist(itens, legadas, () => 'nova');
  assert.equal(resultado, legadas);
});

test('removerRascunhoIntocadoDoItem: desmarcar apaga só o rascunho intocado', () => {
  const it = item({});
  const rascunho = sincronizarNcsDoChecklist([it], [], () => 'nc-rascunho');
  assert.equal(removerRascunhoIntocadoDoItem(rascunho, it).length, 0);

  // NC já trabalhada (ação preenchida) NÃO é apagada ao desmarcar.
  const trabalhada = [{ ...rascunho[0], acaoCorretiva: 'Trocar a tela' }];
  assert.equal(removerRascunhoIntocadoDoItem(trabalhada, it).length, 1);
  // RNC formal aberta também fica.
  const formal = [{ ...rascunho[0], exigeRnc: true }];
  assert.equal(removerRascunhoIntocadoDoItem(formal, it).length, 1);
  // NC avulsa (sem itemId) nunca é removida por desmarcar item.
  assert.equal(removerRascunhoIntocadoDoItem([nc({})], it).length, 1);
});

// ---------------------------------------------------------------------------
// Checklist em lote: só NE é tocado.
// ---------------------------------------------------------------------------

test('marcarNaoAvaliadosComo: lote só toca NE; C/NC/NA ficam como estão', () => {
  const itens = [
    item({ id: 'a', situacao: 'NE' }),
    item({ id: 'b', situacao: 'C' }),
    item({ id: 'c', situacao: 'NC' }),
    item({ id: 'd', situacao: 'NA' }),
    item({ id: 'e', situacao: 'NE' }),
  ];
  const conforme = marcarNaoAvaliadosComo(itens, 'C');
  assert.deepEqual(
    conforme.map((i) => i.situacao),
    ['C', 'C', 'NC', 'NA', 'C']
  );
  const na = marcarNaoAvaliadosComo(itens, 'NA');
  assert.deepEqual(
    na.map((i) => i.situacao),
    ['NA', 'C', 'NC', 'NA', 'NA']
  );
  // Sem NE: mesma referência (nada a fazer).
  const semNe = [item({ situacao: 'C' })];
  assert.equal(marcarNaoAvaliadosComo(semNe, 'C'), semNe);
});

test('contarExcecoesChecklist: exceções (NC) e não avaliados', () => {
  const itens = [
    item({ id: 'a', situacao: 'NC' }),
    item({ id: 'b', situacao: 'NC' }),
    item({ id: 'c', situacao: 'NE' }),
    item({ id: 'd', situacao: 'C' }),
  ];
  assert.deepEqual(contarExcecoesChecklist(itens), {
    excecoes: 2,
    naoAvaliados: 1,
  });
});

// ---------------------------------------------------------------------------
// Temperaturas: limite/norma não confirmados NUNCA geram "Conforme".
// ---------------------------------------------------------------------------

test('temperatura sem confirmação nunca é conforme (evaluate + status)', () => {
  // Sem limite, sem norma, sem confirmação — mesmo com valor "bom".
  assert.equal(evaluateTemperatureConformity(2, null, '<=', null, false), null);
  // Limite e norma preenchidos, mas confirmada=false.
  assert.equal(
    evaluateTemperatureConformity(2, 4, '<=', 'Norma informada pela RT', false),
    null
  );
  // Confirmada, mas norma marcada "a conferir".
  assert.equal(
    evaluateTemperatureConformity(2, 4, '<=', 'A conferir pela Marci', true),
    null
  );
  // Confirmada, mas sem limite numérico.
  assert.equal(
    evaluateTemperatureConformity(2, null, '<=', 'Norma informada pela RT', true),
    null
  );
  // Status gravado: confirmada=false força "a_conferir" mesmo se um
  // conforme=true legado estiver gravado.
  assert.equal(
    getVisitaTempStatus(
      temp({ limiteRef: 4, normaOrigem: 'Norma X', confirmada: false, conforme: true })
    ),
    'a_conferir'
  );
  assert.equal(getVisitaTempStatus(temp({ conforme: null })), 'a_conferir');
  // Só com limite + norma + confirmação a conformidade é julgada.
  assert.equal(
    evaluateTemperatureConformity(2, 4, '<=', 'Norma informada pela RT', true),
    true
  );
  assert.equal(
    evaluateTemperatureConformity(9, 4, '<=', 'Norma informada pela RT', true),
    false
  );
});

// ---------------------------------------------------------------------------
// Defaults da leitura (JSONB legado sem os campos novos).
// ---------------------------------------------------------------------------

test('normalizarNc: exigeRnc default false e itemId default null', () => {
  const legada = normalizarNc(nc({}));
  assert.equal(legada.exigeRnc, false);
  assert.equal(legada.itemId, null);

  const formal = normalizarNc(nc({ itemId: 'it-9', exigeRnc: true }));
  assert.equal(formal.exigeRnc, true);
  assert.equal(formal.itemId, 'it-9');

  // Valores sujos não viram vínculo nem RNC formal.
  const suja = normalizarNc(
    nc({ itemId: '   ', exigeRnc: 'sim' as unknown as boolean })
  );
  assert.equal(suja.itemId, null);
  assert.equal(suja.exigeRnc, false);
});
