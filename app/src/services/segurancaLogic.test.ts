import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  celulaCsvSegura,
  detectarTipoPorMagicBytes,
  magicBytesConferem,
  mensagemErroLogin,
  registrarFalhaLogin,
  sanitizarHtmlDocumento,
  segundosRestantesBloqueio,
  urlSegura,
} from './segurancaLogic';

test('§83 XSS: script/evento/javascript somem, documento fica', () => {
  const html = sanitizarHtmlDocumento(
    '<h1>Título</h1><script>alert(1)</script><p onclick="x()">Texto <strong>ok</strong></p>' +
      '<a href="javascript:alert(1)">clique</a><a href="https://exemplo.gov.br">fonte</a>' +
      '<img src=x onerror=alert(1)><iframe src="https://evil"></iframe>',
  );
  assert.ok(!html.includes('<script'));
  assert.ok(!html.includes('onclick'));
  assert.ok(!html.includes('javascript:'));
  assert.ok(!html.includes('onerror'));
  assert.ok(!html.includes('<iframe'));
  assert.ok(html.includes('<h1>Título</h1>'));
  assert.ok(html.includes('href="https://exemplo.gov.br"'));
  assert.ok(html.includes('rel="noopener noreferrer"'));
});

test('§83 XSS: svg/math/style com conteúdo removidos', () => {
  const html = sanitizarHtmlDocumento('<svg><a xlink:href="javascript:x"><text>y</text></a></svg><style>body{}</style><p>fica</p>');
  assert.equal(html, '<p>fica</p>');
});

test('§83 urlSegura bloqueia esquemas perigosos', () => {
  assert.equal(urlSegura('javascript:alert(1)'), null);
  assert.equal(urlSegura('  java\tscript:alert(1)'), null);
  assert.equal(urlSegura('data:text/html;base64,PHNjcmlwdD4='), null);
  assert.equal(urlSegura('vbscript:x'), null);
  assert.equal(urlSegura('https://www.gov.br/x'), 'https://www.gov.br/x');
  assert.equal(urlSegura('mailto:a@b.com'), 'mailto:a@b.com');
  assert.equal(urlSegura('#simulador'), '#simulador');
});

test('§83 CSV injection neutralizada', () => {
  assert.equal(celulaCsvSegura('=2+5'), "'=2+5");
  assert.equal(celulaCsvSegura('+cmd'), "'+cmd");
  assert.equal(celulaCsvSegura('@SUM(A1)'), "'@SUM(A1)");
  assert.equal(celulaCsvSegura('-2+3'), "'-2+3");
  assert.equal(celulaCsvSegura('normal;com'), '"normal;com"');
  assert.equal(celulaCsvSegura('texto'), 'texto');
});

test('§83 magic bytes detectam disfarce', () => {
  assert.equal(detectarTipoPorMagicBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])), 'pdf');
  assert.equal(detectarTipoPorMagicBytes(new Uint8Array([0x4d, 0x5a, 0x90])), null); // exe MZ
  assert.ok(magicBytesConferem('application/pdf', new Uint8Array([0x25, 0x50, 0x44, 0x46])));
  assert.ok(!magicBytesConferem('application/pdf', new Uint8Array([0x50, 0x4b, 0x03, 0x04])));
});

test('§83 login trava após 5 falhas, espera cresce', () => {
  let estado = { falhas: 0, bloqueadoAte: 0 };
  const agora = 1_000_000;
  for (let i = 0; i < 4; i++) estado = registrarFalhaLogin(estado, agora);
  assert.equal(segundosRestantesBloqueio(estado, agora), 0);
  estado = registrarFalhaLogin(estado, agora);
  assert.equal(segundosRestantesBloqueio(estado, agora), 30);
  estado = registrarFalhaLogin(estado, agora);
  assert.equal(segundosRestantesBloqueio(estado, agora), 60);
});

test('§83 erro de login não vaza detalhe interno', () => {
  assert.equal(mensagemErroLogin('Invalid login credentials'), 'E-mail ou senha incorretos.');
  assert.ok(!mensagemErroLogin('pq: password authentication failed for user x').includes('pq:'));
});
