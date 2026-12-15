// Navegação §79 + onda 4 do consenso §96/§97 (§99): 4 entradas
// Hoje/Clientes/Em Campo/Biblioteca + "Mais" com o resto, nada apagado.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NAV_ENTRADAS,
  NAV_MAIS_GRUPOS,
  TODAS_SECOES_NAV,
  entradaDaSecao,
  entradaDeveAbrirPara,
  estaNasEntradas,
  estaNoMais,
  maisDeveAbrirPara,
  secoesDasEntradas,
  secoesDoMais,
} from './navLogic';

test('são exatamente 4 entradas: Hoje, Clientes, Em Campo, Biblioteca', () => {
  assert.deepEqual(
    NAV_ENTRADAS.map((e) => e.titulo),
    ['Hoje', 'Clientes', 'Em Campo', 'Biblioteca'],
  );
  assert.deepEqual(
    NAV_ENTRADAS.map((e) => e.id),
    ['hoje', 'clientes', 'em-campo', 'biblioteca'],
  );
});

test('destino de cada entrada é a primeira seção dela (a casa da entrada)', () => {
  for (const entrada of NAV_ENTRADAS) {
    assert.equal(entrada.itens[0], entrada.destino, entrada.id);
    assert.ok(entrada.itens.length > 0, entrada.id);
  }
  assert.deepEqual(
    NAV_ENTRADAS.map((e) => e.destino),
    ['inicio', 'clientes', 'visitas', 'legislacao'],
  );
});

test('toda NavSection2B aparece exatamente uma vez (entradas + mais)', () => {
  const noMenu = [...secoesDasEntradas(), ...secoesDoMais()];
  assert.equal(noMenu.length, TODAS_SECOES_NAV.length);
  assert.equal(new Set(noMenu).size, noMenu.length, 'sem duplicata');
  assert.deepEqual([...noMenu].sort(), [...TODAS_SECOES_NAV].sort());
});

test('entradas e mais são disjuntos; cada seção sabe onde mora', () => {
  for (const secao of secoesDasEntradas()) {
    assert.equal(estaNasEntradas(secao), true);
    assert.equal(estaNoMais(secao), false, secao);
    assert.ok(entradaDaSecao(secao), secao);
  }
  for (const secao of secoesDoMais()) {
    assert.equal(estaNoMais(secao), true);
    assert.equal(estaNasEntradas(secao), false, secao);
    assert.equal(entradaDaSecao(secao), null, secao);
  }
});

test('o resto continua no Mais (tempo, portfólio, backup) — nada apagado', () => {
  assert.deepEqual(secoesDoMais(), ['tempo', 'portfolio', 'backup']);
  const titulos = NAV_MAIS_GRUPOS.map((g) => g.titulo);
  assert.equal(new Set(titulos).size, titulos.length);
  for (const grupo of NAV_MAIS_GRUPOS) {
    assert.ok(grupo.itens.length > 0, grupo.titulo);
  }
});

test('vencimentos continua acessível em Hoje (App redireciona p/ Calendário)', () => {
  assert.equal(entradaDaSecao('vencimentos')?.id, 'hoje');
});

test('entrada da seção ativa abre sozinha; seção do Mais abre o Mais', () => {
  assert.equal(entradaDeveAbrirPara('inicio'), 'hoje');
  assert.equal(entradaDeveAbrirPara('documentos'), 'clientes');
  assert.equal(entradaDeveAbrirPara('auditorias'), 'em-campo');
  assert.equal(entradaDeveAbrirPara('perigos'), 'biblioteca');
  assert.equal(entradaDeveAbrirPara('backup'), null);
  assert.equal(maisDeveAbrirPara('backup'), true);
  assert.equal(maisDeveAbrirPara('tempo'), true);
  assert.equal(maisDeveAbrirPara('inicio'), false);
  assert.equal(maisDeveAbrirPara('financeiro'), false);
});
