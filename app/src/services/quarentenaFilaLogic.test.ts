// §100 onda 8 — fórmula da fila de quarentena (consenso §96/§97).
import test from 'node:test';
import assert from 'node:assert/strict';

import type { Estab, MonitorNorma, ProdutoPadrao } from '../types/domain';
import {
  categoriasCarteiraAtiva,
  ehFonteMae,
  filaQuarentenaCatalogo,
  prioridadeNormaQuarentena,
  prioridadeQuarentena,
} from './quarentenaFilaLogic';

function estab(parcial: Partial<Estab>): Estab {
  return {
    id: 'e1',
    nome: 'Cliente',
    razao: null,
    cnpj: null,
    segmento: null,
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

function produto(parcial: Partial<ProdutoPadrao>): ProdutoPadrao {
  return {
    id: 'p1',
    categoria: 'carnes',
    nomePadrao: 'Produto',
    sinonimos: [],
    subtipos: [],
    normaRef: 'Portaria SDA nº 1/2020',
    artigoRef: 'art. 1º',
    normaSlug: 'portaria-sda-1-2020',
    fonteTipo: 'rtiq',
    nivel: 1,
    status: 'vigente',
    fonteUrl: 'https://www.in.gov.br/exemplo',
    fonteOficial: false, // espelho → quarentena
    isentoRegistro427b: false,
    verificadoEm: '2026-12-11',
    revisaoEmTramitacao: false,
    observacao: null,
    criadoEm: '2026-01-01T00:00:00.000Z',
    atualizadoEm: '2026-01-01T00:00:00.000Z',
    ...parcial,
  };
}

test('fórmula: (carteira×3)+(fonte-mãe×2)+(fonte identificada×1), 0..6', () => {
  assert.equal(prioridadeQuarentena({ carteira: true, fonteMae: true, fonteIdentificada: true }).pontos, 6);
  assert.equal(prioridadeQuarentena({ carteira: true, fonteMae: false, fonteIdentificada: false }).pontos, 3);
  assert.equal(prioridadeQuarentena({ carteira: false, fonteMae: true, fonteIdentificada: true }).pontos, 3);
  assert.equal(prioridadeQuarentena({ carteira: false, fonteMae: false, fonteIdentificada: true }).pontos, 1);
  const zero = prioridadeQuarentena({ carteira: false, fonteMae: false, fonteIdentificada: false });
  assert.equal(zero.pontos, 0);
  assert.equal(zero.rotulo, 'sem termo de prioridade');
  assert.match(
    prioridadeQuarentena({ carteira: true, fonteMae: false, fonteIdentificada: true }).rotulo,
    /carteira ativa ×3 \+ fonte identificada ×1/
  );
});

test('carteira ativa: pescado ativo entra; arquivado/encerrado não conta', () => {
  const cats = categoriasCarteiraAtiva([
    estab({ segmento: 'Agroindústria de Pescados (SIM)' }),
    estab({ id: 'e2', segmento: 'Laticínios', arquivado: true }),
    estab({ id: 'e3', segmento: 'Embutidos', situacao: 'Encerrado' }),
    estab({ id: 'e4', segmento: 'Panificação', situacao: 'Em diagnóstico' }),
  ]);
  assert.ok(cats.has('pescado'));
  assert.ok(!cats.has('leite'));
  assert.ok(!cats.has('carnes'));
});

test('fonte-mãe: lei/decreto/RIISPOA sim; portaria específica não', () => {
  assert.equal(ehFonteMae('Decreto nº 9.013/2017 (RIISPOA)'), true);
  assert.equal(ehFonteMae('lei-7889-1989'), true);
  assert.equal(ehFonteMae('Portaria SDA nº 1.712/2026'), false);
  assert.equal(ehFonteMae(null), false);
});

test('fila do catálogo: pescado da carteira ativa primeiro; confirmada fora', () => {
  const carteira = [estab({ segmento: 'Agroindústria de Pescados (SIM)' })];
  const fila = filaQuarentenaCatalogo(
    [
      produto({ id: 'carne', categoria: 'carnes', nomePadrao: 'A carne' }),
      produto({ id: 'peixe', categoria: 'pescado', nomePadrao: 'Z peixe' }),
      produto({
        id: 'confirmada',
        categoria: 'pescado',
        nomePadrao: 'Confirmada',
        fonteOficial: true,
      }),
      produto({
        id: 'mae',
        categoria: 'leite',
        nomePadrao: 'M leite',
        normaRef: 'Decreto nº 9.013/2017',
        normaSlug: 'decreto-9013-2017-riispoa',
      }),
    ],
    carteira
  );
  // peixe: carteira 3 + fonte 1 = 4; mae: fonte-mãe 2 + fonte 1 = 3; carne: 1.
  assert.deepEqual(fila.map((f) => f.item.id), ['peixe', 'mae', 'carne']);
  assert.deepEqual(fila.map((f) => f.prioridade.pontos), [4, 3, 1]);
});

test('norma do monitor: sem escopo não presume carteira; fonte conta', () => {
  const norma: MonitorNorma = {
    id: 'n1',
    norma: 'portaria-sda-1712-2026-pescado',
    urlFonte: 'https://www.in.gov.br/exemplo',
    hashConteudo: null,
    verificadaEm: null,
    status: 'a conferir',
    por: null,
    ultimaTentativa: null,
    statusFonte: null,
    escopoSegmentos: null,
    criadoEm: '2026-01-01T00:00:00.000Z',
    atualizadoEm: '2026-01-01T00:00:00.000Z',
  };
  const carteira = [estab({ segmento: 'Agroindústria de Pescados (SIM)' })];
  const p = prioridadeNormaQuarentena(norma, carteira);
  // slug menciona pescado (termo da carteira) + fonte identificada.
  assert.equal(p.carteira, true);
  assert.equal(p.pontos, 4);
  const semCarteira = prioridadeNormaQuarentena(
    { ...norma, norma: 'portaria-generica', urlFonte: null },
    carteira
  );
  assert.deepEqual(
    [semCarteira.carteira, semCarteira.fonteIdentificada, semCarteira.pontos],
    [false, false, 0]
  );
  const mae = prioridadeNormaQuarentena(
    { ...norma, norma: 'lei-7889-1989', escopoSegmentos: null },
    []
  );
  assert.equal(mae.fonteMae, true);
  assert.equal(mae.carteira, false);
});
