import assert from 'node:assert/strict';
import test from 'node:test';

import {
  avaliarAntipausa,
  avaliarIncidente,
  avaliarRetencao,
  avaliarSaudeBackup,
  gerarResumoIncidente,
  MATRIZ_RETENCAO,
  projetarCota,
  sanitizarTextoIncidente,
} from './operacaoSegurancaLogic';

const HOJE = '2026-12-13';

test('backup: sem registro nunca é ok; próxima ação é gerar cópia externa', () => {
  const saude = avaliarSaudeBackup(
    { ultimoBackupExternoEm: null, ultimoRestoreTestadoEm: null, copiasExternas: 0 },
    HOJE
  );
  assert.equal(saude.backup.nivel, 'nunca');
  assert.equal(saude.restore.nivel, 'nunca');
  assert.equal(saude.podeDescartarCopiaAntiga, false);
  assert.match(saude.proximaAcao ?? '', /fora do provedor/);
});

test('backup: vencido/atencao/ok pelas idades; data futura é sem-dado', () => {
  const vencido = avaliarSaudeBackup(
    { ultimoBackupExternoEm: '2026-11-01', ultimoRestoreTestadoEm: '2026-12-01', copiasExternas: 2 },
    HOJE
  );
  assert.equal(vencido.backup.nivel, 'vencido');
  assert.equal(vencido.restore.nivel, 'ok');
  const futuro = avaliarSaudeBackup(
    { ultimoBackupExternoEm: '2027-01-01', ultimoRestoreTestadoEm: null, copiasExternas: 2 },
    HOJE
  );
  assert.equal(futuro.backup.nivel, 'sem-dado');
  const emDia = avaliarSaudeBackup(
    { ultimoBackupExternoEm: '2026-12-10', ultimoRestoreTestadoEm: '2026-12-01', copiasExternas: 2 },
    HOJE
  );
  assert.equal(emDia.proximaAcao, null);
  assert.equal(emDia.podeDescartarCopiaAntiga, true);
});

test('backup: descartar cópia antiga exige restore recente E sobrar cópia', () => {
  const umaCopia = avaliarSaudeBackup(
    { ultimoBackupExternoEm: '2026-12-10', ultimoRestoreTestadoEm: '2026-12-01', copiasExternas: 1 },
    HOJE
  );
  assert.equal(umaCopia.podeDescartarCopiaAntiga, false);
  assert.match(umaCopia.proximaAcao ?? '', /segunda cópia/);
  const restoreVelho = avaliarSaudeBackup(
    { ultimoBackupExternoEm: '2026-12-10', ultimoRestoreTestadoEm: '2026-01-01', copiasExternas: 3 },
    HOJE
  );
  assert.equal(restoreVelho.podeDescartarCopiaAntiga, false);
  assert.match(restoreVelho.proximaAcao ?? '', /restore/);
});

test('antipausa: sem dado não presume; limiar configurável', () => {
  assert.equal(avaliarAntipausa(null, HOJE).nivel, 'sem-dado');
  assert.equal(avaliarAntipausa('2026-12-12', HOJE).nivel, 'ok');
  assert.equal(avaliarAntipausa('2026-12-08', HOJE).nivel, 'atencao');
  assert.equal(avaliarAntipausa('2026-12-01', HOJE).nivel, 'vencido');
  assert.equal(avaliarAntipausa('2026-12-01', HOJE, 30).nivel, 'ok');
  assert.match(avaliarAntipausa('2026-12-01', HOJE).mensagem, /painel/);
});

test('projeção de cota: linear, sem ritmo não inventa, já estourado = 0', () => {
  const proj = projetarCota(500, 1000, 10);
  assert.equal(proj.diasAte70, 20);
  assert.equal(proj.diasAte85, 35);
  assert.equal(proj.diasAte100, 50);
  assert.equal(projetarCota(500, 1000, null).diasAte100, null);
  assert.equal(projetarCota(null, 1000, 10).diasAte100, null);
  assert.equal(projetarCota(1500, 1000, 10).diasAte100, 0);
});

test('retenção: eliminação nunca automática; prazo a definir mantém', () => {
  for (const item of MATRIZ_RETENCAO) {
    const avaliacao = avaliarRetencao(item.tipo, {
      relacaoAtiva: false,
      finalidadeEncerrada: true,
      prazoDefinidoDias: null,
      idadeDias: 9999,
    });
    assert.equal(avaliacao.eliminacaoAutomatica, false, item.tipo);
  }
  assert.equal(avaliarRetencao('exigencia-sim').acao, 'permanente');
  const aso = avaliarRetencao('aso', { finalidadeEncerrada: true });
  assert.equal(aso.acao, 'revisar-eliminacao');
  assert.equal(aso.prioridade, 'alta');
  const financeiroSemPrazo = avaliarRetencao('financeiro', { idadeDias: 9999 });
  assert.equal(financeiroSemPrazo.acao, 'manter');
  assert.match(financeiroSemPrazo.motivo, /a definir/);
  const financeiroComPrazo = avaliarRetencao('financeiro', {
    prazoDefinidoDias: 1825,
    idadeDias: 2000,
  });
  assert.equal(financeiroComPrazo.acao, 'revisar-eliminacao');
  assert.equal(
    avaliarRetencao('cadastro-cliente', { relacaoAtiva: false }).acao,
    'arquivar'
  );
});

test('incidente: próximo passo na ordem, alertas de ordem, id desconhecido ignorado', () => {
  const inicio = avaliarIncidente([]);
  assert.equal(inicio.proximoPasso?.id, 'conter');
  assert.equal(inicio.completo, false);
  const foraDeOrdem = avaliarIncidente(['comunicar-anpd-titulares', 'lixo']);
  assert.equal(foraDeOrdem.feitos, 1);
  assert.ok(foraDeOrdem.alertas.some((a) => /antes de avaliar/.test(a)));
  assert.ok(foraDeOrdem.alertas.some((a) => /sem contenção/.test(a)));
  const completo = avaliarIncidente([
    'conter',
    'avisar-cliente',
    'preservar-evidencia',
    'avaliar',
    'comunicar-anpd-titulares',
    'corrigir-registrar',
  ]);
  assert.equal(completo.completo, true);
  assert.deepEqual(completo.alertas, []);
});

test('resumo de incidente: segredo colado por engano é removido', () => {
  const jwt = `eyJ${'a'.repeat(12)}.${'b'.repeat(12)}.${'c'.repeat(12)}`;
  const limpo = sanitizarTextoIncidente(
    `token=${jwt} senha: abc123 https://user:segredo@exemplo.com/x`
  );
  assert.ok(!limpo.includes(jwt));
  assert.ok(!limpo.includes('abc123'));
  assert.ok(!limpo.includes(':segredo@'));
  const resumo = gerarResumoIncidente({
    detectadoEm: '2026-12-13T20:00:00-03:00',
    descricao: `acesso estranho, chave=xyz987`,
    passosFeitos: ['conter'],
  });
  assert.ok(!resumo.includes('xyz987'));
  assert.match(resumo, /Próximo passo: Avisar o cliente/);
});
