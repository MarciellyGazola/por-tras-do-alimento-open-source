// Onda §79 (frente B) — backup criptografado: round-trip, senha
// errada, adulteração e lembrete. Usa globalThis.crypto do Node
// (mesma WebCrypto do navegador). Iterações reduzidas nos testes de
// round-trip p/ velocidade, mas acima do piso aceito na leitura.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FORMATO_BACKUP_CRIPTO,
  ITERACOES_MINIMAS,
  calcularLembreteBackup,
  criptografarBackup,
  descriptografarBackup,
  ehBackupCriptografado,
  registrarBackupFeito,
} from './backupCriptoLogic';

const SENHA = 'senha-de-teste-79';
const ITER_TESTE = ITERACOES_MINIMAS;
const PAYLOAD = {
  versao: '2.0',
  estab: [{ id: 'e1', nome: 'Cliente Fictício', cnpj: '11.222.333/0001-81' }],
  contagens: { estab: 1 },
};

test('round-trip: criptografa e descriptografa o mesmo payload', async () => {
  const envelope = await criptografarBackup(PAYLOAD, SENHA, { iteracoes: ITER_TESTE });
  const parsed = JSON.parse(envelope);
  assert.equal(parsed.formato, FORMATO_BACKUP_CRIPTO);
  assert.equal(parsed.versao, 1);
  assert.equal(parsed.algoritmo, 'AES-GCM-256');
  assert.equal(parsed.kdf, 'PBKDF2-SHA-256');
  assert.ok(parsed.salt && parsed.iv && parsed.dados);
  // Nada do conteúdo vaza no envelope (nem nome, nem CNPJ, nem senha).
  assert.ok(!envelope.includes('Cliente Fictício'));
  assert.ok(!envelope.includes('11.222.333'));
  assert.ok(!envelope.includes(SENHA));
  assert.equal(ehBackupCriptografado(envelope), true);

  const restaurado = await descriptografarBackup(envelope, SENHA);
  assert.deepEqual(restaurado, PAYLOAD);
});

test('cada exportação usa salt/iv novos (ciphertext diferente)', async () => {
  const a = JSON.parse(await criptografarBackup(PAYLOAD, SENHA, { iteracoes: ITER_TESTE }));
  const b = JSON.parse(await criptografarBackup(PAYLOAD, SENHA, { iteracoes: ITER_TESTE }));
  assert.notEqual(a.salt, b.salt);
  assert.notEqual(a.iv, b.iv);
  assert.notEqual(a.dados, b.dados);
});

test('senha errada: erro claro, sem devolver conteúdo', async () => {
  const envelope = await criptografarBackup(PAYLOAD, SENHA, { iteracoes: ITER_TESTE });
  await assert.rejects(
    () => descriptografarBackup(envelope, 'senha-errada-123'),
    /senha incorreta ou arquivo adulterado/
  );
});

test('adulteração dos dados cifrados é detectada (AES-GCM)', async () => {
  const env = JSON.parse(
    await criptografarBackup(PAYLOAD, SENHA, { iteracoes: ITER_TESTE })
  );
  const dados = Buffer.from(env.dados, 'base64');
  dados[0] ^= 0xff;
  env.dados = dados.toString('base64');
  await assert.rejects(
    () => descriptografarBackup(JSON.stringify(env), SENHA),
    /senha incorreta ou arquivo adulterado/
  );
});

test('adulteração do cabeçalho (iterações) também quebra a abertura', async () => {
  const env = JSON.parse(
    await criptografarBackup(PAYLOAD, SENHA, { iteracoes: ITER_TESTE })
  );
  env.iteracoes = ITER_TESTE + 1;
  await assert.rejects(
    () => descriptografarBackup(JSON.stringify(env), SENHA),
    /senha incorreta ou arquivo adulterado/
  );
});

test('KDF fraco no arquivo é recusado antes de tentar abrir', async () => {
  const env = JSON.parse(
    await criptografarBackup(PAYLOAD, SENHA, { iteracoes: ITER_TESTE })
  );
  env.iteracoes = 1000;
  await assert.rejects(
    () => descriptografarBackup(JSON.stringify(env), SENHA),
    /cabeçalho incompleto ou adulterado/
  );
});

test('arquivo que não é backup criptografado: erro claro', async () => {
  assert.equal(ehBackupCriptografado('{"versao":"2.0"}'), false);
  assert.equal(ehBackupCriptografado('não é json'), false);
  await assert.rejects(
    () => descriptografarBackup('{"versao":"2.0"}', SENHA),
    /não é um backup criptografado/
  );
  await assert.rejects(
    () => descriptografarBackup('lixo', SENHA),
    /não é um backup criptografado/
  );
});

test('versão futura é recusada com a versão no erro', async () => {
  const env = JSON.parse(
    await criptografarBackup(PAYLOAD, SENHA, { iteracoes: ITER_TESTE })
  );
  env.versao = 99;
  await assert.rejects(
    () => descriptografarBackup(JSON.stringify(env), SENHA),
    /Versão de backup criptografado não suportada: 99/
  );
});

test('senha curta é recusada na exportação', async () => {
  await assert.rejects(
    () => criptografarBackup(PAYLOAD, 'curta', { iteracoes: ITER_TESTE }),
    /pelo menos 8 caracteres/
  );
});

test('lembrete: nunca fez backup -> lembrar já', () => {
  const l = calcularLembreteBackup({ frequenciaDias: 30, ultimoBackupEm: null }, '2026-12-11');
  assert.equal(l.estado, 'nunca');
  assert.equal(l.proximoEm, '2026-12-11');
  assert.equal(l.deveLembrar, true);
});

test('lembrete: em dia, vence hoje e vencido (com virada de mês/ano)', () => {
  const config = { frequenciaDias: 30, ultimoBackupEm: '2026-12-05' };
  const emDia = calcularLembreteBackup(config, '2026-12-11');
  assert.equal(emDia.estado, 'em_dia');
  assert.equal(emDia.proximoEm, '2027-01-04');
  assert.equal(emDia.diasRestantes, 24);
  assert.equal(emDia.deveLembrar, false);

  const hoje = calcularLembreteBackup(config, '2027-01-04');
  assert.equal(hoje.estado, 'vence_hoje');
  assert.equal(hoje.deveLembrar, true);

  const vencido = calcularLembreteBackup(config, '2027-01-10');
  assert.equal(vencido.estado, 'vencido');
  assert.equal(vencido.diasRestantes, -6);
  assert.equal(vencido.deveLembrar, true);
});

test('lembrete: registrar backup feito devolve nova config sem mutar', () => {
  const config = { frequenciaDias: 7, ultimoBackupEm: null };
  const nova = registrarBackupFeito(config, '2026-12-11');
  assert.equal(nova.ultimoBackupEm, '2026-12-11');
  assert.equal(config.ultimoBackupEm, null);
  assert.equal(calcularLembreteBackup(nova, '2026-12-11').proximoEm, '2026-12-18');
});

test('lembrete: frequência/data inválidas são recusadas', () => {
  assert.throws(
    () => calcularLembreteBackup({ frequenciaDias: 0, ultimoBackupEm: null }, '2026-12-11'),
    /1 a 365 dias/
  );
  assert.throws(
    () => calcularLembreteBackup({ frequenciaDias: 30, ultimoBackupEm: '11/12/2026' }, '2026-12-11'),
    /Data inválida/
  );
});
