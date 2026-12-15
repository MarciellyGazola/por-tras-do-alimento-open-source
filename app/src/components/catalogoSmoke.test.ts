import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { CatalogoProdutosPadraoPage } from '../pages/CatalogoProdutosPadraoPage';
import { ProdutoDetailPage } from '../pages/ProdutoDetailPage';
import { DEMO_PRODUTOS_PADRAO } from '../services/demoProdutosPadrao';
import { createDemoSeedData } from '../services/demoData';

// Onda §60 — smoke tests de renderização do catálogo e do "baseado em".
// Mesmo padrão do rncSmoke.test.ts: renderToString, sem nova dependência.
// Interações (cliques, salvar) não são cobertas aqui — só a renderização.

const noop = () => {};

/** renderToString do React 19 insere `<!-- -->` entre expressões JSX;
 *  remover para poder afirmar sobre o texto corrido. */
function textoCorrido(html: string): string {
  return html.replace(/<!-- -->/g, '');
}

test('catálogo: renderiza 173 produtos com contagem e selo "só definição"', () => {
  const html = textoCorrido(
    renderToString(
      createElement(CatalogoProdutosPadraoPage, {
        produtosPadrao: DEMO_PRODUTOS_PADRAO,
        loading: false,
        tableMissing: false,
        loadError: null,
        onRetryLoad: noop,
      })
    )
  );
  assert.ok(html.includes('Catálogo de produtos padrão'));
  assert.ok(html.includes('173 produtos padrão'));
  assert.ok(html.includes('145 nível 1'));
  assert.ok(html.includes('28 nível 2'));
  assert.ok(html.includes('Linguiça'));
  assert.ok(html.includes('só definição'), 'nível 2 tem selo "só definição"');
  assert.ok(html.includes('revisão em tramitação'));
  assert.ok(html.includes('isento de registro (art. 427-B)'));
});

test('catálogo: tabela ausente mostra a migração 028', () => {
  const html = textoCorrido(
    renderToString(
      createElement(CatalogoProdutosPadraoPage, {
        produtosPadrao: [],
        loading: false,
        tableMissing: true,
        loadError: null,
        onRetryLoad: noop,
      })
    )
  );
  assert.ok(html.includes('028_catalogo_produtos_padrao.sql'));
});

test('ficha do produto: linguiça demo mostra "baseado em: Linguiça"', () => {
  const seed = createDemoSeedData();
  const linguica = seed.produtos.find((p) => p.id === 'produto-demo-linguica');
  assert.ok(linguica, 'produto-demo-linguica ausente do seed demo');
  const html = textoCorrido(
    renderToString(
      createElement(ProdutoDetailPage, {
        produto: linguica,
        estab: seed.estab[0] ?? null,
        insumos: seed.insumos,
        itens: seed.produtoInsumos.filter((i) => i.produtoId === linguica.id),
        produtosPadrao: DEMO_PRODUTOS_PADRAO,
        loading: false,
        onRetryLoad: noop,
        onBack: noop,
        onEditProduto: noop,
        onNewItem: noop,
        onEditItem: noop,
      })
    )
  );
  assert.ok(
    html.includes('baseado em: Linguiça — IN SDA nº 4/2000'),
    'ficha da linguiça mostra o vínculo com o produto-padrão'
  );
});
