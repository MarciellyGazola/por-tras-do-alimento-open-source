import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_STORAGE_KEY, DemoRepository } from './repository';
import { createDemoSeedData } from './demoData';

// Onda §63 — ciclo do "Anexe" universal no DemoRepository: receber
// (status 'recebido' antes de ler) → proposta 'a_revisar' → arquivar
// como Anexo do cliente / descartar + limpar / expurgar, com o log
// sombra append-only sobrevivendo ao expurgo (espelha o ON DELETE SET
// NULL da migração 029). O DemoRepository lê/escreve o estado em
// localStorage — no Node ele não existe, então o teste instala um stub
// em memória (mesmo padrão de checklistSetor.test.ts).
//
// O caminho Supabase NÃO tem teste aqui: não há padrão de mock do
// cliente Supabase no repo (o cliente é module-level em
// supabaseClient.ts, sem injeção) — os métodos espelham
// uploadAnexo/decidirRevisao e a confirmação é verificada no Demo +
// na tela. NENHUM dado real de cliente: arquivos fictícios.

function instalarLocalStorageStub(): Map<string, string> {
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
    key: (index: number) => [...store.keys()][index] ?? null,
    get length() {
      return store.size;
    },
  } as Storage;
  return store;
}

function arquivoPdfFicticio(nome = 'laudo-potabilidade.pdf'): File {
  return new File(['%PDF-1.4 conteudo ficticio de teste'], nome, {
    type: 'application/pdf',
  });
}

beforeEach(() => {
  instalarLocalStorageStub();
});

test('seed demo: fila do Anexe e log sombra nascem vazios (loadAll + loadAssistente)', async () => {
  const repo = new DemoRepository();
  const tudo = await repo.loadAll();
  assert.deepEqual(tudo.recebidos, []);
  assert.deepEqual(tudo.acoes, []);
  const assistente = await repo.loadAssistente();
  assert.deepEqual(assistente.recebidos, []);
  assert.deepEqual(assistente.acoes, []);
});

test('estado demo antigo sem recebidos/acoes ganha [] por fallback, sem quebrar', async () => {
  const store = instalarLocalStorageStub();
  const seed = createDemoSeedData() as unknown as Record<string, unknown>;
  delete seed.recebidos;
  delete seed.acoes;
  store.set(DEMO_STORAGE_KEY, JSON.stringify(seed));

  const repo = new DemoRepository();
  const tudo = await repo.loadAll();
  assert.deepEqual(tudo.recebidos, []);
  assert.deepEqual(tudo.acoes, []);
  assert.ok(tudo.estab.length > 0, 'o resto do estado antigo se mantém');

  // A migração suave persiste os campos novos no estado salvo.
  const salvo = JSON.parse(store.get(DEMO_STORAGE_KEY) ?? '{}') as {
    recebidos?: unknown;
    acoes?: unknown;
  };
  assert.deepEqual(salvo.recebidos, []);
  assert.deepEqual(salvo.acoes, []);
});

test('receberArquivo: grava status recebido, sem cliente nem sugestão, asset em recebidos/', async () => {
  const repo = new DemoRepository();
  const recebido = await repo.receberArquivo({
    file: arquivoPdfFicticio(),
    nome: 'laudo-potabilidade.pdf',
  });
  assert.equal(recebido.status, 'recebido');
  assert.equal(recebido.estabId, null);
  assert.equal(recebido.classificacaoSugerida, null);
  assert.equal(recebido.anexoId, null);
  assert.equal(recebido.ehAso, false);
  assert.ok(recebido.assetId.startsWith('recebidos/'));
  assert.ok(recebido.assetId.includes(recebido.id));

  const { recebidos } = await repo.loadAssistente();
  assert.equal(recebidos.length, 1);
  assert.equal(recebidos[0].id, recebido.id);

  const url = await repo.getRecebidoViewUrl(recebido);
  assert.ok(url, 'arquivo recebido tem URL de visualização demo');
});

test('ciclo completo: proposta a_revisar → arquivar vira Anexo do cliente', async () => {
  const repo = new DemoRepository();
  const tudo = await repo.loadAll();
  const cliente = tudo.estab[0];

  const recebido = await repo.receberArquivo({
    file: arquivoPdfFicticio(),
    nome: 'laudo-potabilidade.pdf',
  });
  const proposto = await repo.atualizarRecebido(recebido.id, {
    estabId: cliente.id,
    status: 'a_revisar',
    classificacaoSugerida: 'laudo_potabilidade',
    confianca: 0.95,
    motivo: 'ok',
    validadeSugerida: '2027-01-31',
    pastaSugerida: '3 · Laudos e análises',
    ehAso: false,
  });
  assert.equal(proposto.status, 'a_revisar');
  assert.equal(proposto.classificacaoSugerida, 'laudo_potabilidade');

  const { recebido: arquivado, anexo } = await repo.arquivarRecebido(
    proposto,
    {
      estabId: cliente.id,
      pasta: '3 · Laudos e análises',
      validade: '2027-01-31',
    }
  );
  assert.equal(arquivado.status, 'arquivado');
  assert.equal(arquivado.anexoId, anexo.id);
  assert.equal(arquivado.assetId, anexo.assetId);
  assert.ok(anexo.assetId.startsWith(`${cliente.id}/`));
  assert.equal(anexo.estabId, cliente.id);
  assert.equal(anexo.validade, '2027-01-31');

  // Persistido: o anexo aparece no loadAll e o recebido, arquivado.
  const depois = await repo.loadAll();
  assert.ok(depois.anexos.some((a) => a.id === anexo.id));
  const salvo = depois.recebidos.find((r) => r.id === recebido.id);
  assert.equal(salvo?.status, 'arquivado');
  assert.equal(salvo?.anexoId, anexo.id);
  assert.ok(await repo.getAnexoViewUrl(anexo, cliente.nome));
});

test('arquivarRecebido sem cliente ou sem arquivo lança e não arquiva nada', async () => {
  const repo = new DemoRepository();
  const recebido = await repo.receberArquivo({
    file: arquivoPdfFicticio(),
    nome: 'laudo-potabilidade.pdf',
  });
  await assert.rejects(
    repo.arquivarRecebido(recebido, {
      estabId: '',
      pasta: '9 · Outros',
      validade: null,
    }),
    /Escolha o cliente/
  );
  await assert.rejects(
    repo.arquivarRecebido(
      { ...recebido, assetId: '' },
      { estabId: 'estab-qualquer', pasta: '9 · Outros', validade: null }
    ),
    /já foi removido/
  );
  const { recebidos } = await repo.loadAssistente();
  assert.equal(recebidos[0].status, 'recebido');
  assert.equal(recebidos[0].anexoId, null);
});

test('descartar mantém o arquivo; limparDescartados remove o asset e mantém o registro', async () => {
  const repo = new DemoRepository();
  const recebido = await repo.receberArquivo({
    file: arquivoPdfFicticio('foto-errada.pdf'),
    nome: 'foto-errada.pdf',
  });
  const descartado = await repo.descartarRecebido(recebido.id);
  assert.equal(descartado.status, 'descartado');
  assert.ok(descartado.assetId, 'arquivo fica até a limpeza');
  assert.ok(await repo.getRecebidoViewUrl(descartado));

  const limpos = await repo.limparDescartados([recebido.id]);
  assert.equal(limpos.length, 1);
  assert.equal(limpos[0].assetId, '');
  assert.equal(limpos[0].status, 'descartado');
  assert.equal(await repo.getRecebidoViewUrl(limpos[0]), null);

  // O registro descartado permanece na fila histórica.
  const { recebidos } = await repo.loadAssistente();
  assert.equal(recebidos.length, 1);
  assert.equal(recebidos[0].status, 'descartado');

  // Limpar de novo (sem arquivo) não devolve nada nem quebra.
  assert.deepEqual(await repo.limparDescartados([recebido.id]), []);
  assert.deepEqual(await repo.limparDescartados([]), []);
});

test('expurgar apaga arquivo e registro; o log sombra permanece sem vínculo', async () => {
  const repo = new DemoRepository();
  const recebido = await repo.receberArquivo({
    file: arquivoPdfFicticio('aso-funcionario.pdf'),
    nome: 'aso-funcionario.pdf',
  });
  await repo.atualizarRecebido(recebido.id, {
    status: 'a_revisar',
    motivo: 'aso_dado_sensivel',
    ehAso: true,
  });
  await repo.registrarAcaoSombra({
    recebidoId: recebido.id,
    estabId: null,
    tipoAcao: 'plano_proposto',
    tipoDocumento: 'aso_manipuladores',
    camposChecados: ['legibilidade'],
    score: null,
    decisao: 'a_revisar',
    criadoEm: new Date().toISOString(),
  });

  await repo.expurgarRecebido(recebido.id);

  const { recebidos, acoes } = await repo.loadAssistente();
  assert.equal(recebidos.length, 0, 'registro expurgado some');
  assert.equal(acoes.length, 1, 'log sombra permanece');
  assert.equal(acoes[0].recebidoId, null, 'vínculo anulado (SET NULL)');
  assert.equal(acoes[0].tipoAcao, 'plano_proposto');

  await assert.rejects(repo.expurgarRecebido(recebido.id), /não encontrado/);
});

test('registrarAcaoSombra persiste só metadados e loadAssistente devolve o log', async () => {
  const repo = new DemoRepository();
  const acao = await repo.registrarAcaoSombra({
    recebidoId: null,
    estabId: null,
    tipoAcao: 'classificacao_proposta',
    tipoDocumento: 'laudo_potabilidade',
    camposChecados: ['legibilidade', 'cnpj', 'validade', 'final'],
    score: 0.95,
    decisao: 'proposto',
    criadoEm: new Date().toISOString(),
  });
  assert.ok(acao.id);
  const { acoes } = await repo.loadAssistente();
  assert.equal(acoes.length, 1);
  assert.deepEqual(acoes[0].camposChecados, [
    'legibilidade',
    'cnpj',
    'validade',
    'final',
  ]);
  assert.equal(acoes[0].score, 0.95);
});

test('atualizarRecebido de id inexistente lança erro claro', async () => {
  const repo = new DemoRepository();
  await assert.rejects(
    repo.atualizarRecebido('recebido-que-nao-existe', { status: 'a_revisar' }),
    /não encontrado/
  );
});
