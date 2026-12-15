import test from 'node:test';
import assert from 'node:assert/strict';

import { DEMO_PRODUTOS_PADRAO } from './demoProdutosPadrao';
import { createDemoSeedData } from './demoData';
import { mapProduto, mapProdutoPadrao, toProdutoRow } from './mappers';
import {
  filtrarProdutosPadrao,
  listarVinculosIncoerentes,
  validarVinculoProduto,
} from './produtosPadraoLogic';
import type {
  ProdutoPadrao,
  ProdutoPadraoRow,
  ProdutoRow,
} from '../types/domain';

// Onda §60 — catálogo de produtos padrão RIISPOA/RTIQ (migração 028).
// O JSON curado (catalogo-v1.json) é a fonte única de verdade e o
// gerador (scripts/catalogo-riispoa/gerar-028.py) trava os números na
// geração; estes testes travam o que chega ao app: o seed demo é o
// mesmo array gerado, o vínculo demo é exatamente 1 e o picker não
// quebra produtos sem vínculo.

test('seed demo: catálogo de produtos padrão tem 173 linhas (145 nível 1 / 28 nível 2)', () => {
  assert.equal(DEMO_PRODUTOS_PADRAO.length, 173);
  assert.equal(DEMO_PRODUTOS_PADRAO.filter((p) => p.nivel === 1).length, 145);
  assert.equal(DEMO_PRODUTOS_PADRAO.filter((p) => p.nivel === 2).length, 28);

  const porCategoria = new Map<string, number>();
  for (const p of DEMO_PRODUTOS_PADRAO) {
    porCategoria.set(p.categoria, (porCategoria.get(p.categoria) ?? 0) + 1);
  }
  assert.equal(porCategoria.get('carnes'), 50);
  assert.equal(porCategoria.get('leite'), 56);
  assert.equal(porCategoria.get('ovos'), 16);
  assert.equal(porCategoria.get('pescado'), 37);
  assert.equal(porCategoria.get('mel_apicolas'), 14);

  assert.equal(
    DEMO_PRODUTOS_PADRAO.reduce((acc, p) => acc + p.subtipos.length, 0),
    121,
    '121 subtipos no total'
  );
  assert.equal(
    DEMO_PRODUTOS_PADRAO.filter((p) => p.isentoRegistro427b).length,
    5,
    '5 isentos de registro (art. 427-B)'
  );
  assert.equal(
    DEMO_PRODUTOS_PADRAO.filter((p) => p.revisaoEmTramitacao).length,
    11,
    '11 em revisão em tramitação (onda1: +atuns/bonitos/sardinhas; onda2: +presunto cru/Parma)'
  );
  assert.equal(
    DEMO_PRODUTOS_PADRAO.filter((p) => !p.fonteOficial).length,
    0,
    '0 em espelho (onda3: linguiça e bebida láctea confirmadas na fonte oficial MAPA, seguem quarentena por revisão)'
  );
});

test('seed demo: slugs únicos, status vigente, enums válidos', () => {
  const ids = DEMO_PRODUTOS_PADRAO.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length, 'slugs duplicados no catálogo');
  for (const p of DEMO_PRODUTOS_PADRAO) {
    assert.equal(p.status, 'vigente', `${p.id} deveria nascer vigente`);
    assert.ok(
      ['rtiq', 'definicao_riispoa', 'definicao_portaria'].includes(p.fonteTipo),
      `${p.id} com fonteTipo inválido: ${p.fonteTipo}`
    );
    assert.ok(p.normaRef.trim().length > 0, `${p.id} sem norma_ref`);
    assert.ok(p.artigoRef.trim().length > 0, `${p.id} sem artigo_ref`);
    assert.match(p.fonteUrl, /^https?:\/\/\S+$/, `${p.id} sem fonte_url válida`);
    assert.match(p.verificadoEm, /^\d{4}-\d{2}-\d{2}$/, `${p.id} sem verificado_em`);
  }
  // Um conceito, uma linha: nenhum sinônimo colide com outro nome-padrão.
  const nomes = new Set(DEMO_PRODUTOS_PADRAO.map((p) => p.nomePadrao));
  for (const p of DEMO_PRODUTOS_PADRAO) {
    for (const s of p.sinonimos) {
      assert.ok(!nomes.has(s), `sinônimo ${s} de ${p.id} colide com nome-padrão`);
    }
  }
});

test('seed demo: createDemoSeedData inclui o catálogo gerado', () => {
  const seed = createDemoSeedData();
  assert.deepEqual(seed.produtosPadrao, DEMO_PRODUTOS_PADRAO);
});

test('seed demo: exatamente 1 vínculo com o catálogo — a linguiça demo', () => {
  const seed = createDemoSeedData();
  const vinculados = seed.produtos.filter((p) => p.produtoPadraoId !== null);
  assert.equal(vinculados.length, 1, 'só a linguiça demo tem vínculo');
  assert.equal(vinculados[0].id, 'produto-demo-linguica');
  assert.equal(vinculados[0].produtoPadraoId, 'linguica');
  // O slug existe no catálogo.
  assert.ok(DEMO_PRODUTOS_PADRAO.some((p) => p.id === 'linguica'));
});

test('verificações 11/12/2026 aplicadas: gelatina de pescado nível 1, salaminho tipo Alemão', () => {
  const gelatina = DEMO_PRODUTOS_PADRAO.find((p) => p.id === 'gelatina-de-pescado');
  assert.ok(gelatina, 'gelatina-de-pescado ausente');
  assert.equal(gelatina.nivel, 1, 'gelatina de pescado promovida a nível 1 (art. 3º da Port. 384/2021)');
  assert.equal(gelatina.fonteTipo, 'rtiq');

  assert.ok(
    DEMO_PRODUTOS_PADRAO.some((p) => p.id === 'salaminho-tipo-alemao'),
    'Salaminho tipo Alemão (Anexo VII da IN 22/2000)'
  );
  assert.ok(
    !DEMO_PRODUTOS_PADRAO.some((p) => p.id === 'salame-tipo-alemao'),
    '"Salame tipo Alemão" não existe — era erro de curação'
  );
});

test('ressalvas não confirmadas ficam na observacao, nunca inventadas', () => {
  const bacon = DEMO_PRODUTOS_PADRAO.find((p) => p.id === 'bacon');
  assert.ok(bacon, 'bacon ausente do catálogo');
  assert.match(
    bacon.observacao ?? '',
    /não foi localizado/,
    'bacon: artigo de revogação do Anexo II da IN 21/2000 não localizado'
  );

  const peixeCongelado = DEMO_PRODUTOS_PADRAO.find((p) => p.id === 'peixe-congelado');
  assert.ok(peixeCongelado, 'peixe-congelado ausente do catálogo');
  assert.match(
    peixeCongelado.observacao ?? '',
    /link direto do DOU capturado/,
    'Port. 1.712/2026: link direto do DOU capturado na onda3'
  );
  assert.match(peixeCongelado.fonteUrl, /in\.gov\.br.*1\.712/);
  assert.match(
    peixeCongelado.observacao ?? '',
    /glaciamento até 12%.*art\. 7º/,
    'glaciamento ≤12% lido no texto integral oficial (art. 7º)'
  );
});

test('mappers: mapProdutoPadrao converte a linha do Supabase', () => {
  const row: ProdutoPadraoRow = {
    id: 'linguica',
    categoria: 'carnes',
    nome_padrao: 'Linguiça',
    sinonimos: ['linguiça calabresa'],
    subtipos: [{ nome: 'Linguiça toscana', ref: 'Anexo III' }],
    norma_ref: 'IN SDA nº 4/2000',
    artigo_ref: 'art. 1º, Anexo III',
    norma_slug: 'in-sda-4-2000',
    fonte_tipo: 'rtiq',
    nivel: 1,
    status: 'vigente',
    fonte_url: 'https://example.com/in-4-2000',
    fonte_oficial: true,
    isento_registro_427b: false,
    verificado_em: '2026-12-11',
    revisao_em_tramitacao: true,
    observacao: null,
    criado_em: '2026-12-11T00:00:00.000Z',
    atualizado_em: '2026-12-11T00:00:00.000Z',
  };
  const app = mapProdutoPadrao(row);
  assert.equal(app.nomePadrao, 'Linguiça');
  assert.equal(app.normaSlug, 'in-sda-4-2000');
  assert.equal(app.nivel, 1);
  assert.deepEqual(app.subtipos, [{ nome: 'Linguiça toscana', ref: 'Anexo III' }]);

  // Valores fora do enum caem no padrão seguro, sem quebrar a leitura.
  const estranha = mapProdutoPadrao({ ...row, categoria: 'desconhecida', fonte_tipo: 'x', nivel: 9, status: '?' });
  assert.equal(estranha.categoria, 'carnes');
  assert.equal(estranha.fonteTipo, 'definicao_riispoa');
  assert.equal(estranha.nivel, 1);
  assert.equal(estranha.status, 'vigente');
});

test('mappers: produto sem vínculo mapeia produtoPadraoId null (nunca quebra)', () => {
  const base: ProdutoRow = {
    id: 'p1',
    estab_id: 'e1',
    nome: 'Queijo colonial',
    tipo_produto: null,
    descricao: null,
    rendimento: null,
    unidade_rendimento: null,
    status: 'rascunho',
    obs: null,
    custo_embalagem: 0,
    custo_mao_obra: 0,
    custo_energia: 0,
    custo_calculado: null,
    preco_sugerido: null,
    preco_confirmado: null,
    registro_sim: null,
    linguica_subtipo: null,
    linguica_tipo_especial: null,
    produto_padrao_id: null,
    criado_em: '2026-12-11T00:00:00.000Z',
    atualizado_em: '2026-12-11T00:00:00.000Z',
  };
  assert.equal(mapProduto(base).produtoPadraoId, null);
  // Linha de antes da migração 028 (coluna ausente) também vira null.
  const antiga = { ...base } as unknown as Record<string, unknown>;
  delete antiga.produto_padrao_id;
  assert.equal(mapProduto(antiga as unknown as ProdutoRow).produtoPadraoId, null);
  // Com vínculo, o slug passa intacto.
  assert.equal(mapProduto({ ...base, produto_padrao_id: 'linguica' }).produtoPadraoId, 'linguica');

  // toProdutoRow: sem vínculo grava null; com vínculo grava o slug.
  assert.equal(
    toProdutoRow({
      estabId: 'e1',
      nome: 'Queijo colonial',
      status: 'rascunho',
      descricao: null,
      rendimento: null,
      unidadeRendimento: null,
      obs: null,
    }).produto_padrao_id,
    null
  );
  assert.equal(
    toProdutoRow({
      estabId: 'e1',
      nome: 'Linguiça',
      tipoProduto: 'linguica',
      status: 'rascunho',
      descricao: null,
      rendimento: null,
      unidadeRendimento: null,
      obs: null,
      produtoPadraoId: 'linguica',
    }).produto_padrao_id,
    'linguica'
  );
});

test('filtro do catálogo: busca sem acento, por sinônimo e por norma', () => {
  const todos = filtrarProdutosPadrao(DEMO_PRODUTOS_PADRAO, {
    busca: '',
    categoria: 'todas',
    nivel: 'todos',
    status: 'todos',
  });
  assert.equal(todos.length, 173);

  // Sem acento: 'linguica' acha 'Linguiça' e 'Linguiça colonial'.
  const linguicas = filtrarProdutosPadrao(DEMO_PRODUTOS_PADRAO, {
    busca: 'linguica',
    categoria: 'todas',
    nivel: 'todos',
    status: 'todos',
  });
  assert.ok(linguicas.some((p) => p.id === 'linguica'));
  assert.ok(linguicas.some((p) => p.id === 'linguica-colonial'));

  // Por sinônimo: 'carne seca' acha o charque.
  const charque = filtrarProdutosPadrao(DEMO_PRODUTOS_PADRAO, {
    busca: 'carne seca',
    categoria: 'todas',
    nivel: 'todos',
    status: 'todos',
  });
  assert.deepEqual(
    charque.map((p) => p.id),
    ['charque']
  );

  // Por norma: '1.712' acha os 4 produtos da Port. 1.712/2026.
  const port1712 = filtrarProdutosPadrao(DEMO_PRODUTOS_PADRAO, {
    busca: '1.712',
    categoria: 'todas',
    nivel: 'todos',
    status: 'todos',
  });
  assert.equal(port1712.length, 4);

  // Filtros: só mel nível 2, só ovos.
  const melNivel2 = filtrarProdutosPadrao(DEMO_PRODUTOS_PADRAO, {
    busca: '',
    categoria: 'mel_apicolas',
    nivel: 2,
    status: 'todos',
  });
  assert.equal(melNivel2.length, 6);
  const ovos = filtrarProdutosPadrao(DEMO_PRODUTOS_PADRAO, {
    busca: '',
    categoria: 'ovos',
    nivel: 'todos',
    status: 'todos',
  });
  assert.equal(ovos.length, 16);
});

// Onda §62 (bug 2 do §61) — validação do vínculo produto ×
// produto-padrão. Fixtures mínimas, sem depender do seed inteiro.
function padraoFixture(overrides: Partial<ProdutoPadrao> = {}): ProdutoPadrao {
  return {
    id: 'linguica',
    categoria: 'carnes',
    nomePadrao: 'Linguiça',
    sinonimos: [],
    subtipos: [{ nome: 'Linguiça toscana', ref: 'Anexo III' }],
    normaRef: 'IN SDA nº 4/2000',
    artigoRef: 'art. 1º, Anexo III',
    normaSlug: 'in-sda-4-2000',
    fonteTipo: 'rtiq',
    nivel: 1,
    status: 'vigente',
    fonteUrl: 'https://example.com/in-4-2000',
    fonteOficial: true,
    isentoRegistro427b: false,
    verificadoEm: '2026-12-11',
    revisaoEmTramitacao: false,
    observacao: null,
    criadoEm: '2026-12-11T00:00:00.000Z',
    atualizadoEm: '2026-12-11T00:00:00.000Z',
    ...overrides,
  };
}

const MEL = padraoFixture({
  id: 'mel',
  categoria: 'mel_apicolas',
  nomePadrao: 'Mel',
  subtipos: [],
  normaRef: 'IN MAPA nº 11/2000',
  artigoRef: 'art. 1º',
  normaSlug: 'in-mapa-11-2000',
});

test('vínculo: Mel (mel_apicolas) em produto tipo linguiça é bloqueio', () => {
  const resultado = validarVinculoProduto(
    { nome: 'Linguiça colonial', tipoProduto: 'linguica', produtoPadraoId: 'mel' },
    MEL
  );
  assert.equal(resultado.nivel, 'bloqueio');
  assert.ok(
    resultado.mensagens.some((m) => m.includes('Categoria incompatível')),
    'mensagem de categoria incompatível'
  );
});

test('vínculo: linguiça + padrão de carnes com nome compatível é ok', () => {
  const resultado = validarVinculoProduto(
    { nome: 'Linguiça toscana da casa', tipoProduto: 'linguica', produtoPadraoId: 'linguica' },
    padraoFixture()
  );
  assert.deepEqual(resultado, { nivel: 'ok', mensagens: [] });

  // Sem acento e por subtipo também correspondem.
  const semAcento = validarVinculoProduto(
    { nome: 'LINGUICA TOSCANA', tipoProduto: 'linguica', produtoPadraoId: 'linguica' },
    padraoFixture()
  );
  assert.equal(semAcento.nivel, 'ok');
});

test('vínculo: padrão revogado é bloqueio', () => {
  const resultado = validarVinculoProduto(
    { nome: 'Linguiça', tipoProduto: 'linguica', produtoPadraoId: 'linguica' },
    padraoFixture({ status: 'revogada' })
  );
  assert.equal(resultado.nivel, 'bloqueio');
  assert.ok(
    resultado.mensagens.some((m) => m.includes('padrão revogado não pode ser vinculado'))
  );
});

test('vínculo: id fora do catálogo é bloqueio', () => {
  const resultado = validarVinculoProduto(
    { nome: 'Queijo colonial', tipoProduto: null, produtoPadraoId: 'nao-existe' },
    null
  );
  assert.equal(resultado.nivel, 'bloqueio');
  assert.ok(resultado.mensagens.some((m) => m.includes('não está no catálogo')));
});

test('vínculo: nome divergente é aviso (salva, mas mostra)', () => {
  const resultado = validarVinculoProduto(
    { nome: 'Salame artesanal', tipoProduto: null, produtoPadraoId: 'linguica' },
    padraoFixture()
  );
  assert.equal(resultado.nivel, 'aviso');
  assert.ok(resultado.mensagens.some((m) => m.includes('não corresponde')));
});

test('vínculo: nível 2 (só definição) e fonte não oficial são avisos', () => {
  const nivel2 = validarVinculoProduto(
    { nome: 'Mel', tipoProduto: null, produtoPadraoId: 'mel' },
    { ...MEL, nivel: 2 }
  );
  assert.equal(nivel2.nivel, 'aviso');
  assert.ok(
    nivel2.mensagens.some((m) => m.includes('só definição, sem RTIQ de parâmetros'))
  );

  const espelho = validarVinculoProduto(
    { nome: 'Mel', tipoProduto: null, produtoPadraoId: 'mel' },
    { ...MEL, fonteOficial: false }
  );
  assert.equal(espelho.nivel, 'aviso');
  assert.ok(
    espelho.mensagens.some((m) => m.includes('conferir na fonte oficial'))
  );
});

test('vínculo: sem vínculo é ok, sem mensagens', () => {
  assert.deepEqual(
    validarVinculoProduto(
      { nome: 'Linguiça colonial', tipoProduto: 'linguica', produtoPadraoId: null },
      null
    ),
    { nivel: 'ok', mensagens: [] }
  );
});

test('listarVinculosIncoerentes: filtra bloqueio/aviso e ignora sem vínculo e ok', () => {
  const catalogo = [padraoFixture(), MEL, padraoFixture({ id: 'queijo', categoria: 'leite', nomePadrao: 'Queijo', subtipos: [], nivel: 2 })];
  const produtos = [
    { nome: 'Linguiça colonial', tipoProduto: 'linguica' as const, produtoPadraoId: 'mel' },
    { nome: 'Linguiça toscana', tipoProduto: 'linguica' as const, produtoPadraoId: 'linguica' },
    { nome: 'Produto da casa', tipoProduto: null, produtoPadraoId: null },
    { nome: 'Queijo colonial', tipoProduto: null, produtoPadraoId: 'queijo' },
    { nome: 'Órfão', tipoProduto: null, produtoPadraoId: 'sumiu' },
  ];
  const incoerentes = listarVinculosIncoerentes(produtos, catalogo);
  assert.deepEqual(
    incoerentes.map((i) => [i.produto.nome, i.validacao.nivel]),
    [
      ['Linguiça colonial', 'bloqueio'],
      ['Queijo colonial', 'aviso'],
      ['Órfão', 'bloqueio'],
    ]
  );
});
