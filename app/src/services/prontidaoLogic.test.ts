import assert from 'node:assert/strict';
import test from 'node:test';

import {
  alertasCota,
  alternarGate,
  avaliarCota,
  estadoInicialProntidao,
  GATES_PRONTIDAO,
  normalizarEstadoProntidao,
  resumoProntidao,
  travaDemo,
} from './prontidaoLogic';

const AGORA = '2026-12-11T23:20:00.000Z';

test('gates: §96/§97 + Bloco 0 (13/12/2026), separados nos dois grupos', () => {
  assert.equal(GATES_PRONTIDAO.length, 14);
  const qualquer = GATES_PRONTIDAO.filter(
    (g) => g.grupo === 'bloqueia-qualquer-dado'
  ).map((g) => g.id);
  const segundo = GATES_PRONTIDAO.filter(
    (g) => g.grupo === 'bloqueia-segundo-cliente'
  ).map((g) => g.id);
  assert.deepEqual(qualquer, [
    'mfa',
    'senha-drive-trocada',
    'service-role-rotacionada',
    'regiao-us-east-1-formalizada',
    'migracoes-045-043-testadas',
    'contrato-operadora',
    'env-local-aistudio-removido',
    'manual-bpf-infectado-neutralizado',
    'plano-incidente-retencao',
    'log-leitura-ativo',
    'backup-externo-fora-do-provedor',
  ]);
  assert.deepEqual(segundo, [
    'backup-restore-testado',
    'antipausa-cota-monitoradas',
    'chave-backup-recuperavel',
  ]);
});

test('região: gate é formalizar us-east-1 (ANPD 19/2024), não migrar', () => {
  const gate = GATES_PRONTIDAO.find((g) => g.id === 'regiao-us-east-1-formalizada');
  assert.ok(gate);
  assert.match(gate.titulo, /us-east-1 mantida/);
  assert.match(gate.descricao, /não migrar/);
  assert.match(gate.descricao, /ANPD 19\/2024/);
  assert.doesNotMatch(gate.titulo, /sa-east-1/);
});

test('estado inicial: nada feito sem marcação manual', () => {
  const estado = estadoInicialProntidao();
  assert.ok(Object.values(estado).every((m) => !m.feito && m.marcadoEm === null));
  const resumo = resumoProntidao(estado);
  assert.equal(resumo.podeReceberPrimeiroDado, false);
  assert.equal(resumo.podeReceberSegundoCliente, false);
  assert.equal(resumo.totalFeitos, 0);
});

test('alternarGate marca com data e desmarca limpando a data; id desconhecido é no-op', () => {
  const inicial = estadoInicialProntidao();
  const marcado = alternarGate(inicial, 'mfa', AGORA);
  assert.deepEqual(marcado.mfa, { feito: true, marcadoEm: AGORA });
  assert.equal(inicial.mfa.feito, false); // imutável
  const desmarcado = alternarGate(marcado, 'mfa', AGORA);
  assert.deepEqual(desmarcado.mfa, { feito: false, marcadoEm: null });
  assert.equal(alternarGate(inicial, 'gate-inventado', AGORA), inicial);
});

test('normalizar: só aceita feito com data válida em gate conhecido', () => {
  const estado = normalizarEstadoProntidao({
    mfa: { feito: true, marcadoEm: AGORA },
    'senha-drive-trocada': { feito: true, marcadoEm: null },
    'service-role-rotacionada': { feito: true, marcadoEm: 'não é data' },
    'contrato-operadora': { feito: 'sim', marcadoEm: AGORA },
    'gate-inventado': { feito: true, marcadoEm: AGORA },
    lixo: 42,
  });
  assert.equal(estado.mfa.feito, true);
  assert.equal(estado['senha-drive-trocada'].feito, false);
  assert.equal(estado['service-role-rotacionada'].feito, false);
  assert.equal(estado['contrato-operadora'].feito, false);
  assert.equal('gate-inventado' in estado, false);
  assert.deepEqual(normalizarEstadoProntidao(null), estadoInicialProntidao());
  assert.deepEqual(normalizarEstadoProntidao('texto'), estadoInicialProntidao());
});

test('resumo: primeiro dado libera sem o grupo do segundo cliente', () => {
  let estado = estadoInicialProntidao();
  for (const gate of GATES_PRONTIDAO.filter(
    (g) => g.grupo === 'bloqueia-qualquer-dado'
  )) {
    estado = alternarGate(estado, gate.id, AGORA);
  }
  let resumo = resumoProntidao(estado);
  assert.equal(resumo.podeReceberPrimeiroDado, true);
  assert.equal(resumo.podeReceberSegundoCliente, false);
  assert.equal(resumo.grupos[1].pendentes.length, 3);

  estado = alternarGate(estado, 'backup-restore-testado', AGORA);
  estado = alternarGate(estado, 'antipausa-cota-monitoradas', AGORA);
  estado = alternarGate(estado, 'chave-backup-recuperavel', AGORA);
  resumo = resumoProntidao(estado);
  assert.equal(resumo.podeReceberSegundoCliente, true);
  assert.equal(resumo.totalFeitos, 14);
});

test('cota: níveis ok/atencao(70)/critico(85)/estourado(100), bordas inclusas', () => {
  const limites = { storageBytes: 1000, dbBytes: 1000, egressBytesMes: 1000 };
  const nivel = (uso: number) =>
    avaliarCota({ storageBytes: uso }, limites)[0].nivel;
  assert.equal(nivel(0), 'ok');
  assert.equal(nivel(699), 'ok');
  assert.equal(nivel(700), 'atencao');
  assert.equal(nivel(849), 'atencao');
  assert.equal(nivel(850), 'critico');
  assert.equal(nivel(999), 'critico');
  assert.equal(nivel(1000), 'estourado');
  assert.equal(nivel(1500), 'estourado');
  const item = avaliarCota({ storageBytes: 850 }, limites)[0];
  assert.equal(item.percentual, 85);
  assert.match(item.mensagem, /85,0%/);
  assert.match(item.mensagem, /crítico/);
});

test('cota: sem dado/inválido nunca inventa percentual', () => {
  const itens = avaliarCota({ storageBytes: null, dbBytes: -5, egressBytesMes: NaN });
  assert.ok(itens.every((i) => i.nivel === 'sem-dado' && i.percentual === null));
  assert.deepEqual(alertasCota(itens), []);
  const limiteRuim = avaliarCota(
    { storageBytes: 10 },
    { storageBytes: 0, dbBytes: 1, egressBytesMes: 1 }
  )[0];
  assert.equal(limiteRuim.nivel, 'sem-dado');
});

test('alertasCota: só ≥70%, do mais cheio para o menos', () => {
  const itens = avaliarCota(
    { storageBytes: 900, dbBytes: 100, egressBytesMes: 750 },
    { storageBytes: 1000, dbBytes: 1000, egressBytesMes: 1000 }
  );
  assert.deepEqual(
    alertasCota(itens).map((i) => i.recurso),
    ['storage', 'egress']
  );
});

test('trava demo: demo bloqueia importação real; supabase não bloqueia', () => {
  const demo = travaDemo('demo');
  assert.equal(demo.demo, true);
  assert.equal(demo.importacaoBloqueada, true);
  assert.match(demo.mensagem ?? '', /demo/i);
  const real = travaDemo('supabase');
  assert.equal(real.importacaoBloqueada, false);
  assert.equal(real.mensagem, null);
});
