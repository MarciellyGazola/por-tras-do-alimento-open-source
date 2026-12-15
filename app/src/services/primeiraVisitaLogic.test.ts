// §79 frente A — testes do modo primeira visita.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  achadosDosItensNc,
  montarPlanoAcao,
  montarRelatorioPrimeiraVisita,
  prazoDiasPadrao,
  roteiroPrimeiraVisita,
  segmentoDoCliente,
} from './primeiraVisitaLogic';

test('primeira visita: segmento escolhe o template do percurso', () => {
  const pescado = roteiroPrimeiraVisita('pescado-reembalagem');
  const mercado = roteiroPrimeiraVisita('mercado-varejo');
  const percursoPescado = pescado.find((e) => e.id === 'percurso');
  const percursoMercado = mercado.find((e) => e.id === 'percurso');
  assert.ok(percursoPescado && percursoMercado);
  assert.match(percursoPescado.titulo, /Pescado/);
  assert.ok(
    percursoPescado.itens.some((i) => /glaciado|filé/i.test(i.descricao))
  );
  assert.ok(
    !percursoMercado.itens.some((i) => /glaciado/i.test(i.descricao))
  );
  assert.deepEqual(
    pescado.map((e) => e.id),
    ['abertura', 'documentos', 'percurso', 'manipuladores', 'encerramento']
  );
  assert.equal(
    segmentoDoCliente({ segmento: 'Pescado', nome: 'Demo' }),
    'pescado-reembalagem'
  );
  assert.equal(segmentoDoCliente({ segmento: null, nome: 'Demo' }), 'geral');
});

test('primeira visita: plano ordenado por criticidade com prazos §59', () => {
  assert.equal(prazoDiasPadrao('critica'), 7);
  assert.equal(prazoDiasPadrao('alta'), 15);
  assert.equal(prazoDiasPadrao('media'), 30);
  assert.equal(prazoDiasPadrao('baixa'), 30);

  const plano = montarPlanoAcao(
    [
      { setor: 'B', descricao: 'Achado médio', criticidade: 'media' },
      { setor: 'A', descricao: 'Achado crítico', criticidade: 'critica' },
      { setor: 'C', descricao: 'Achado alto', criticidade: 'alta', prazoDias: 10 },
      { setor: 'D', descricao: 'Achado baixo', criticidade: 'baixa' },
    ],
    '2026-12-11'
  );
  assert.deepEqual(
    plano.map((i) => i.criticidade),
    ['critica', 'alta', 'media', 'baixa']
  );
  assert.deepEqual(plano.map((i) => i.ordem), [1, 2, 3, 4]);
  assert.equal(plano[0].prazoData, '2026-12-18'); // +7d
  assert.equal(plano[1].prazoData, '2026-12-21'); // override 10d
  assert.equal(plano[2].prazoData, '2027-01-10'); // +30d
  assert.equal(plano[0].acaoCorretiva, '[a definir com o responsável]');
});

test('primeira visita: relatório sem CPF/preço e achados dos itens NC', () => {
  const itens = [
    { id: '1', setor: 'Recebimento', descricao: 'Item conforme', situacao: 'C' as const, obs: null },
    { id: '2', setor: 'Recebimento', descricao: 'Item falho CPF 123.456.789-09', situacao: 'NC' as const, obs: 'visto no local' },
    { id: '3', setor: 'Recebimento', descricao: 'Não avaliado', situacao: 'NE' as const, obs: null },
  ];
  const achados = achadosDosItensNc(itens, 'alta');
  assert.equal(achados.length, 1);
  assert.equal(achados[0].criticidade, 'alta');

  const relatorio = montarRelatorioPrimeiraVisita({
    clienteNome: 'Cliente Demo',
    segmentoId: 'mercado-varejo',
    dataVisita: '2026-12-11',
    acompanhante: 'Responsável Demo',
    itens,
    achados,
  });
  assert.match(relatorio.texto, /RELATÓRIO DE PRIMEIRA VISITA/);
  assert.match(relatorio.texto, /2 de 3 avaliados/);
  assert.match(relatorio.texto, /Prazo: 26\/12\/2026 \(15 dias\)/);
  assert.doesNotMatch(relatorio.texto, /123\.456\.789-09/);
  assert.doesNotMatch(relatorio.texto, /R\$/);
});
