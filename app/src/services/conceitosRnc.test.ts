import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONCEITOS_RNC,
  conceitosAcionados,
  expandirConsulta,
  sinonimosDoToken,
} from './conceitosRnc';

// Onda §59 — busca por conceito (§4): o vocabulário é curado pela RT
// e pode ser ajustado; estes testes travam os 22 grupos e a expansão.

test('expandirConsulta: "frio" expande para o grupo cadeia do frio', () => {
  const expandidos = expandirConsulta('frio');
  assert.equal(expandidos[0], 'frio');
  for (const termo of [
    'temperatura',
    'refrigeracao',
    'refrigerado',
    'congelamento',
    'congelado',
    'camara fria',
    'termometro',
    'termostato',
  ]) {
    assert.ok(expandidos.includes(termo), `esperava "${termo}" na expansão de "frio"`);
  }
});

test('expandirConsulta: consulta sem conceito devolve só o texto normalizado', () => {
  assert.deepEqual(expandirConsulta('abigeato'), ['abigeato']);
  assert.deepEqual(expandirConsulta(''), []);
  assert.deepEqual(expandirConsulta('   '), []);
});

test('expandirConsulta: normaliza acento e caixa antes de expandir', () => {
  const expandidos = expandirConsulta('FRIO');
  assert.equal(expandidos[0], 'frio');
  assert.ok(expandidos.includes('temperatura'));
  // "água" aciona o grupo água mesmo com acento.
  assert.ok(expandirConsulta('água').includes('cloro'));
});

test('expandirConsulta: não duplica termos quando a consulta já os contém', () => {
  const expandidos = expandirConsulta('temperatura');
  assert.equal(expandidos.filter((t) => t === 'temperatura').length, 1);
});

test('conceitosAcionados: "frio" aciona só o grupo cadeia do frio', () => {
  const grupos = conceitosAcionados('frio');
  assert.deepEqual(
    grupos.map((g) => g.conceito),
    ['cadeia do frio']
  );
});

test('conceitosAcionados: termo presente em dois grupos aciona os dois', () => {
  // "recebimento" está em temperatura de recebimento e em recebimento
  // de matéria-prima; "fornecedor" está em recebimento de matéria-prima
  // e em fornecedor. (Os nomes dos conceitos são normalizados, sem acento.)
  const gruposRecebimento = conceitosAcionados('recebimento').map((g) => g.conceito);
  assert.ok(gruposRecebimento.includes('temperatura de recebimento'));
  assert.ok(gruposRecebimento.includes('recebimento de materia-prima'));
  const gruposFornecedor = conceitosAcionados('fornecedor').map((g) => g.conceito);
  assert.ok(gruposFornecedor.includes('recebimento de materia-prima'));
  assert.ok(gruposFornecedor.includes('fornecedor'));
});

test('CONCEITOS_RNC: são 22 grupos e cada um tem ao menos 1 termo que o aciona', () => {
  assert.equal(CONCEITOS_RNC.length, 22);
  for (const grupo of CONCEITOS_RNC) {
    assert.ok(grupo.termos.length > 0, `grupo "${grupo.conceito}" sem termos`);
    const acionado = conceitosAcionados(grupo.termos[0]).some(
      (g) => g.conceito === grupo.conceito
    );
    assert.ok(acionado, `primeiro termo de "${grupo.conceito}" não aciona o grupo`);
    // Todo termo do grupo, sozinho, aciona o grupo.
    for (const termo of grupo.termos) {
      const grupos = conceitosAcionados(termo).map((g) => g.conceito);
      assert.ok(
        grupos.includes(grupo.conceito),
        `termo "${termo}" não aciona "${grupo.conceito}"`
      );
    }
  }
});

test('sinonimosDoToken: "frio" traz os termos do grupo; token sem grupo volta só ele', () => {
  const sinonimos = sinonimosDoToken('frio');
  assert.ok(sinonimos.includes('frio'));
  assert.ok(sinonimos.includes('temperatura'));
  assert.ok(sinonimos.includes('termometro'));
  assert.deepEqual(sinonimosDoToken('abigeato'), ['abigeato']);
  assert.deepEqual(sinonimosDoToken(''), []);
});
