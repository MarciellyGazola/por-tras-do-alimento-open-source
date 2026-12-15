import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CATEGORIAS_AMOSTRAGEM,
  avaliarEstudoAppcc,
  avaliarPlanoAmostragem,
  categoriaAmostragem,
  decidirPccPpro,
  documentoEstudoAppcc,
  documentoPlanoAmostragem,
  parseEtapasAppcc,
} from './appccLogic';

test('§89 árvore de decisão PCC/PPRO', () => {
  const base = { medidasControle: true, etapaElimina: false, podeExceder: true, etapaPosteriorElimina: false };
  assert.equal(decidirPccPpro({ ...base, etapaElimina: true }).decisao, 'PCC');
  assert.equal(decidirPccPpro(base).decisao, 'PCC');
  assert.equal(decidirPccPpro({ ...base, etapaPosteriorElimina: true }).decisao, 'PPRO');
  assert.equal(decidirPccPpro({ ...base, podeExceder: false }).decisao, 'PPRO');
  assert.equal(decidirPccPpro({ ...base, medidasControle: false }).decisao, 'revisar-processo');
  assert.equal(decidirPccPpro({ ...base, medidasControle: false, podeExceder: false }).decisao, 'controle-geral');
});

test('§89 estudo APPCC: completude e quarentena de limite sem fonte', () => {
  const dados = {
    equipe: 'RT + produção', descricaoProduto: 'Linguiça frescal', usoPretendido: 'Cozinhar antes',
    fluxogramaModelo: 'fluxograma-carnes-embutidos', verificacaoPlano: 'Revisão anual',
    registrosPlano: 'F01 arquivado 12 meses',
    etapasTexto:
      'Cocção | Salmonella | PCC | 72°C no centro | [fonte] | termômetro a cada lote, produção | recozinhar/segregar | calibração mensal | F01\n' +
      'Recebimento | temperatura alta | PPRO | | | conferir F04 | | | F04',
  };
  const av = avaliarEstudoAppcc(dados);
  assert.equal(av.pct, 100);
  assert.equal(av.pccs, 1);
  assert.equal(av.ppros, 1);
  assert.equal(av.problemas.length, 0);
  const semFonte = avaliarEstudoAppcc({
    ...dados,
    etapasTexto: 'Cocção | Salmonella | PCC | 72°C | | termômetro | recozinhar | calibração | F01',
  });
  assert.ok(semFonte.problemas.some((p) => p.includes('quarentena')));
  const doc = documentoEstudoAppcc('Linguiça', dados);
  assert.ok(doc.includes('ESTUDO APPCC'));
  assert.ok(!doc.includes('Quali AC'));
  assert.equal(parseEtapasAppcc(dados.etapasTexto).length, 2);
});

test('§89 amostragem IN 161: recorte e valores-chave', () => {
  assert.ok(CATEGORIAS_AMOSTRAGEM.length >= 20);
  const suina = categoriaAmostragem('6c')!.parametros.find((p) => p.parametro.includes('suína') && p.parametro.includes('Salmonella'))!;
  assert.equal(suina.c, 1); // IN 313/2024
  const cozido = categoriaAmostragem('6f')!.parametros[0];
  assert.equal(cozido.n, 10);
  const listeria = categoriaAmostragem('anexo2')!.parametros[0];
  assert.deepEqual([listeria.n, listeria.c, listeria.m], [5, 0, '10²']);
  const pescado = categoriaAmostragem('7a')!;
  assert.ok(pescado.nota!.includes('Tilápia'));
});

test('§89 avaliador n/c/m/M', () => {
  const ecoli = categoriaAmostragem('21a')!.parametros.find((p) => p.parametro.startsWith('Escherichia'))!;
  assert.equal(avaliarPlanoAmostragem(ecoli, [5, 5, 5, 5, 5]).resultado, 'aceitavel');
  assert.equal(avaliarPlanoAmostragem(ecoli, [15, 15, 5, 5, 5]).resultado, 'aceitavel-intermediarias');
  assert.equal(avaliarPlanoAmostragem(ecoli, [15, 15, 15, 5, 5]).resultado, 'inaceitavel');
  assert.equal(avaliarPlanoAmostragem(ecoli, [25, 5, 5, 5, 5]).resultado, 'inaceitavel');
  assert.equal(avaliarPlanoAmostragem(ecoli, [5, 5]).resultado, 'indicativo');
  const salmSuina = categoriaAmostragem('6a')!.parametros[1];
  assert.equal(avaliarPlanoAmostragem(salmSuina, ['presenca', 'ausencia', 'ausencia', 'ausencia', 'ausencia']).resultado, 'aceitavel-intermediarias');
  assert.equal(avaliarPlanoAmostragem(salmSuina, ['presenca', 'presenca', 'ausencia', 'ausencia', 'ausencia']).resultado, 'inaceitavel');
});

test('§89 documento do plano cita fonte e quarentena', () => {
  const doc = documentoPlanoAmostragem('Filé de tilápia', { produtoNome: 'Filé congelado', categoriaId: '7a' });
  assert.ok(doc.includes('IN ANVISA nº 161/2022'));
  assert.ok(doc.includes('in.gov.br'));
  assert.ok(doc.includes('Quarentena'));
  assert.ok(!doc.includes('Quali AC'));
});
