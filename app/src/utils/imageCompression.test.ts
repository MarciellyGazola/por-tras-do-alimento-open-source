// ============================================================================
// TESTES — prepareFileForUpload / inferMimeFromName (imageCompression.ts).
// Onda de aprimoramento geral (N3): .docx é aceito no upload (pass-through
// até 50 MB, como o PDF) para poder ser aberto no visualizador de
// documentos. A compressão de imagem usa DOM (canvas/Image) e não é
// testada aqui — só o caminho sem compressão (PDF/Word) e a rejeição.
// ============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DOCX_MIME_TYPE,
  canvasSuportaWebp,
  decidirFormatoSaida,
  dimensoesAlvo,
  inferMimeFromName,
  nomeArquivoSaida,
  prepareFileForUpload,
} from './imageCompression';

test('docx pelo MIME passa sem compressão, com os bytes intactos', async () => {
  const bytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3]);
  const arquivo = new File([bytes], 'manual.docx', { type: DOCX_MIME_TYPE });
  const preparado = await prepareFileForUpload(arquivo);
  assert.equal(preparado.file, arquivo);
  assert.equal(preparado.originalBytes, arquivo.size);
  assert.equal(preparado.finalBytes, arquivo.size);
  assert.equal(preparado.wasCompressed, false);
});

test('docx detectado pela extensão quando o tipo vem vazio', async () => {
  const arquivo = new File([new Uint8Array([0x50, 0x4b, 0x03, 0x04, 9])], 'manual.docx', { type: '' });
  const preparado = await prepareFileForUpload(arquivo);
  assert.equal(preparado.wasCompressed, false);
  assert.equal(preparado.finalBytes, arquivo.size);
});

test('pdf continua passando sem compressão', async () => {
  const arquivo = new File(['%PDF-falso'], 'alvara.pdf', { type: 'application/pdf' });
  const preparado = await prepareFileForUpload(arquivo);
  assert.equal(preparado.wasCompressed, false);
  assert.equal(preparado.finalBytes, arquivo.size);
});

test('formato não permitido é rejeitado com a mensagem nova (PDF, Word ou imagem)', async () => {
  const arquivo = new File(['texto'], 'notas.txt', { type: 'text/plain' });
  await assert.rejects(
    () => prepareFileForUpload(arquivo),
    /Formato não permitido\. Envie apenas PDF, Word \(\.docx\) ou imagem \(JPEG, PNG ou WebP\)\./,
  );
});

test('inferMimeFromName: .docx (maiúsculo ou não) vira o MIME do Word', () => {
  assert.equal(inferMimeFromName('manual.docx'), DOCX_MIME_TYPE);
  assert.equal(inferMimeFromName('MANUAL.DOCX'), DOCX_MIME_TYPE);
  assert.equal(inferMimeFromName('alvara.pdf'), 'application/pdf');
  assert.equal(inferMimeFromName('foto.png'), 'image/png');
  assert.equal(inferMimeFromName('sem-extensao'), '');
});

test('§83 exe disfarçado de pdf é rejeitado (magic bytes)', async () => {
  const arquivo = new File([new Uint8Array([0x4d, 0x5a, 0x90, 0])], 'alvara.pdf', { type: 'application/pdf' });
  await assert.rejects(() => prepareFileForUpload(arquivo), /não corresponde ao formato/);
});

// §100 onda 6 — EXIF/GPS fora (re-codificação por canvas) + WebP/fallback.
test('§100 formato: WebP quando suporta, JPEG como fallback', () => {
  assert.deepEqual(decidirFormatoSaida(true), {
    mime: 'image/webp',
    extensao: 'webp',
    qualidade: 0.82,
    fundoBranco: false,
  });
  assert.deepEqual(decidirFormatoSaida(false), {
    mime: 'image/jpeg',
    extensao: 'jpg',
    qualidade: 0.8,
    fundoBranco: true,
  });
});

test('§100 dimensões: teto 1600 no maior lado, proporção mantida, sem ampliar', () => {
  assert.deepEqual(dimensoesAlvo(3200, 1600), { largura: 1600, altura: 800, reduziu: true });
  assert.deepEqual(dimensoesAlvo(800, 2400), { largura: 533, altura: 1600, reduziu: true });
  assert.deepEqual(dimensoesAlvo(1200, 900), { largura: 1200, altura: 900, reduziu: false });
  assert.deepEqual(dimensoesAlvo(1600, 1600), { largura: 1600, altura: 1600, reduziu: false });
  assert.deepEqual(dimensoesAlvo(0, 0), { largura: 1, altura: 1, reduziu: false });
});

test('§100 suporte WebP: só confia se o canvas declarar image/webp', () => {
  const falso = (retorno: string) => () => ({
    width: 0,
    height: 0,
    toDataURL: () => retorno,
  });
  assert.equal(canvasSuportaWebp(falso('data:image/webp;base64,AAAA')), true);
  // Navegador que devolve PNG em silêncio não conta como suporte.
  assert.equal(canvasSuportaWebp(falso('data:image/png;base64,AAAA')), false);
  assert.equal(
    canvasSuportaWebp(() => {
      throw new Error('sem canvas');
    }),
    false
  );
});

test('§100 nome de saída troca a extensão pelo formato decidido', () => {
  assert.equal(nomeArquivoSaida('Foto Balcão.JPG', 'webp'), 'Foto_Balcao.webp');
  assert.equal(nomeArquivoSaida('foto.png', 'jpg'), 'foto.jpg');
  assert.equal(nomeArquivoSaida('.png', 'webp'), 'imagem.webp');
});
