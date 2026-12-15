import test from 'node:test';
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { deflateSync, inflateRawSync } from 'node:zlib';
import {
  buscarLogoDocx,
  calcularDimensoesLogo,
  ehLinhaTabela,
  ehSubtitulo,
  estruturarCorpo,
  gerarDocx,
  largurasColunasProporcionais,
  limparLinhaComCamposVazios,
  nomeArquivoDocx,
  proximaVersao,
  substituirPlaceholders,
} from '../utils/docxGenerator';
import type { DocxEstabInput } from '../utils/docxGenerator';

const ESTAB: DocxEstabInput = {
  nome: 'Pescados Balbinotti',
  razao: 'Balbinotti Pescados Ltda',
  cnpj: '12.345.678/0001-90',
  segmento: 'Beneficiamento de pescado',
  cidade: 'Rio dos Índios',
  endereco: 'Rua das Flores, 123',
  responsavel: 'Eliseu Balbinotti',
  contato: '(55) 99999-0000',
};

const DATA = new Date(2026, 11, 10); // 10/12/2026

test('substituirPlaceholders resolve os 9 placeholders conhecidos', () => {
  const corpo =
    'Estabelecimento: {{nome}} ({{razao}}), CNPJ {{cnpj}}, {{segmento}}, {{cidade}}, ' +
    '{{endereco}}. Responsável: {{responsavel}}, contato {{contato}}. Data: {{data}}.';
  const { texto, naoResolvidos } = substituirPlaceholders(corpo, ESTAB, DATA);
  assert.equal(
    texto,
    'Estabelecimento: Pescados Balbinotti (Balbinotti Pescados Ltda), CNPJ 12.345.678/0001-90, ' +
      'Beneficiamento de pescado, Rio dos Índios, Rua das Flores, 123. Responsável: Eliseu Balbinotti, ' +
      'contato (55) 99999-0000. Data: 10/12/2026.',
  );
  assert.deepEqual(naoResolvidos, []);
});

test('substituirPlaceholders transforma campo vazio ou nulo em string vazia', () => {
  const estab: DocxEstabInput = { nome: 'Mercado Razia', razao: null, cnpj: '', contato: undefined };
  const { texto, naoResolvidos } = substituirPlaceholders(
    'Cliente: {{nome}} · Razão: {{razao}} · CNPJ: {{cnpj}} · Contato: {{contato}} · {{data}}',
    estab,
    DATA,
  );
  // Campos vazios não deixam rótulo nem " · " órfão para trás.
  assert.equal(texto, 'Cliente: Mercado Razia · 10/12/2026');
  assert.deepEqual(naoResolvidos, []);
});

test('substituirPlaceholders com cliente em branco: nenhum {{...}} conhecido fica no texto', () => {
  // Onda de aprimoramento geral (N1): a prévia do modelo sem cliente
  // escolhido usa o cliente em branco — os campos somem e as linhas que
  // perdem campos são limpas, em vez de mostrar {{nome}} cru na folha.
  const corpo =
    'MANUAL DE BOAS PRÁTICAS DE FABRICAÇÃO\n' +
    'Estabelecimento: {{nome}} · Data: {{data}}\n' +
    'Responsável: {{responsavel}}\n\n' +
    '1. OBJETIVO\n';
  const { texto, naoResolvidos } = substituirPlaceholders(corpo, { nome: '' }, DATA);
  assert.equal(texto.includes('{{'), false);
  assert.equal(texto.includes('Estabelecimento:'), false);
  assert.match(texto, /Data: 10\/12\/2026/);
  assert.equal(texto.includes('Responsável:'), false);
  assert.deepEqual(naoResolvidos, []);
  assert.match(texto, /1\. OBJETIVO/);
});

test('substituirPlaceholders mantém placeholder desconhecido no texto e o lista em naoResolvidos', () => {
  const corpo = 'Cliente: {{nome}} · Valor: {{valor}} · Prazo: {{ prazo }} e {{valor}} de novo.';
  const { texto, naoResolvidos } = substituirPlaceholders(corpo, ESTAB, DATA);
  assert.equal(
    texto,
    'Cliente: Pescados Balbinotti · Valor: {{valor}} · Prazo: {{ prazo }} e {{valor}} de novo.',
  );
  // Cada placeholder desconhecido aparece uma única vez na lista, na ordem de aparição.
  assert.deepEqual(naoResolvidos, ['{{valor}}', '{{ prazo }}']);
});

test('ehLinhaTabela detecta linhas com 3+ colunas separadas por " | " e rejeita parágrafos', () => {
  // Cabeçalho do 5W2H (8 colunas) e linha de registro de temperatura.
  assert.equal(
    ehLinhaTabela('O que (ação) | Por que | Onde | Quem | Quando (prazo) | Como | Quanto (custo) | Status'),
    true,
  );
  assert.equal(ehLinhaTabela('DATA | HORA | EQUIPAMENTO | TEMPERATURA (°C) | LIMITE | CONFORME? | AÇÃO TOMADA | RESPONSÁVEL'), true);
  assert.equal(ehLinhaTabela('____ | ____ | Câmara fria | ____ | até 5 °C | [ ] | ____ | ____'), true);

  // Parágrafos normais não são tabela.
  assert.equal(ehLinhaTabela('Estabelecimento: Pescados Balbinotti · Data: 10/12/2026'), false);
  assert.equal(ehLinhaTabela('1. NÃO CONFORMIDADE (o que aconteceu):'), false);
  assert.equal(ehLinhaTabela('Acompanhamento: revisar em [data] e registrar o resultado obtido.'), false);
  // Duas colunas não bastam.
  assert.equal(ehLinhaTabela('Responsável | Eliseu Balbinotti'), false);
  // Linha vazia não é tabela.
  assert.equal(ehLinhaTabela(''), false);
});

test('ehSubtitulo detecta numeração e títulos curtos em maiúsculas', () => {
  assert.equal(ehSubtitulo('1. NÃO CONFORMIDADE (o que aconteceu):'), true);
  assert.equal(ehSubtitulo('2. ONDE E QUANDO FOI DETECTADA:'), true);
  // Letra de item sem ":" só é subtítulo quando seguida de texto corrido.
  assert.equal(ehSubtitulo('A. Itens verificados', 'Verificar a limpeza das superfícies.'), true);
  assert.equal(ehSubtitulo('A. Itens verificados'), false);
  assert.equal(ehSubtitulo('REGISTRO DE AÇÃO CORRETIVA'), true);
  assert.equal(ehSubtitulo('ATA DE ANÁLISE CRÍTICA'), true);

  assert.equal(ehSubtitulo('Estabelecimento: Pescados Balbinotti'), false);
  assert.equal(ehSubtitulo('Acompanhamento: revisar em [data] e registrar o resultado obtido.'), false);
  assert.equal(ehSubtitulo(''), false);
});

test('ehSubtitulo endurecido não engole linhas de conteúdo', () => {
  // Passo numerado seguido de outro passo numerado é conteúdo, não título.
  assert.equal(
    ehSubtitulo('1. Misturar os ingredientes até homogeneizar.', '2. Levar ao forno por 30 minutos.'),
    false,
  );
  // Linha numerada sem ":" e sem texto seguinte não é subtítulo.
  assert.equal(ehSubtitulo('1. OBJETIVO'), false);
  // ... mas seguida de texto corrido, é.
  assert.equal(ehSubtitulo('1. OBJETIVO', 'Este manual descreve as boas práticas.'), true);
  // "1. Prazo: 15/12/2026" é campo:valor, não subtítulo.
  assert.equal(ehSubtitulo('1. Prazo: 15/12/2026'), false);
  // Rótulo em MAIÚSCULAS com ":" + conteúdo é subtítulo.
  assert.equal(ehSubtitulo('1. OBJETIVO: descrever o propósito do manual'), true);
  // Frase em maiúsculas terminada com ponto é conteúdo, não título.
  assert.equal(ehSubtitulo('CÂMARA FRIA A 5 °C.'), false);
  assert.equal(ehSubtitulo('TEMPERATURA MÁXIMA REGISTRADA: 5 °C.'), false);
});

test('nomeArquivoDocx remove acentos, troca espaços por hífen e usa a data em AAAA-MM-DD', () => {
  assert.equal(
    nomeArquivoDocx('Plano de ação 5W2H', 'Pescados Balbinotti', DATA),
    '2026-12-10_plano-de-acao-5w2h_pescados-balbinotti.docx',
  );
  assert.equal(
    nomeArquivoDocx('Ata de análise crítica da direção', 'Mercado Razia', DATA),
    '2026-12-10_ata-de-analise-critica-da-direcao_mercado-razia.docx',
  );
  // Caracteres inválidos e hífens duplicados/nas bordas são normalizados.
  assert.equal(
    nomeArquivoDocx('  Relatório: visita técnica!  ', 'Cliente (filial) / Sul', DATA),
    '2026-12-10_relatorio-visita-tecnica_cliente-filial-sul.docx',
  );
  // Sem data informada, usa a data de hoje.
  const hoje = new Date();
  const esperado = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(
    hoje.getDate(),
  ).padStart(2, '0')}_documento_cliente.docx`;
  assert.equal(nomeArquivoDocx('', '', hoje), esperado);
});

test('proximaVersao avança a maior versão e começa em 1 quando não há versões', () => {
  assert.equal(proximaVersao([1, 2]), 3);
  assert.equal(proximaVersao([]), 1);
  assert.equal(proximaVersao([1]), 2);
  assert.equal(proximaVersao([3, 1, 2]), 4);
});

test('gerarDocx produz um Blob não vazio no formato .docx (zip, começa com PK)', async () => {
  const corpo =
    'PLANO DE AÇÃO · 5W2H\n' +
    'Estabelecimento: {{nome}} · Data: {{data}}\n' +
    'Responsável: {{responsavel}}\n' +
    '\n' +
    'O que (ação) | Por que | Onde | Quem | Quando (prazo) | Como | Quanto (custo) | Status\n' +
    '[ação 1] | motivo | setor | Eliseu | 15/12/2026 | como | R$ 0 | [ ]\n' +
    '\n' +
    '1. ACOMPANHAMENTO:\n' +
    'Revisar em [data] e registrar o resultado obtido.';
  const blob = await gerarDocx({ titulo: 'Plano de ação 5W2H', corpo, estab: ESTAB, data: DATA });
  assert.ok(blob instanceof Blob);
  assert.ok(blob.size > 0);

  const bytes = new Uint8Array(await blob.arrayBuffer());
  // Assinatura de arquivo zip (.docx é um zip): "PK".
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
  // O documento deve conter o conteúdo resolvido (o zip guarda o XML sem compressão
  // de texto garantida, então conferimos apenas o tamanho mínimo do pacote).
  assert.ok(blob.size > 1000);
});

// PNG mínimo válido (1×1 px, transparente) para o teste do logo no .docx.
const PNG_1X1_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';

function arrayBufferDeBase64(base64: string): ArrayBuffer {
  const buf = Buffer.from(base64, 'base64');
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

test('gerarDocx com logo (PNG) produz Blob não vazio; logo inválido não quebra a geração', async () => {
  const logo = arrayBufferDeBase64(PNG_1X1_BASE64);
  const blob = await gerarDocx({
    titulo: 'Teste com logo',
    corpo: 'Corpo {{nome}}.',
    estab: ESTAB,
    data: DATA,
    logo,
  });
  assert.ok(blob instanceof Blob);
  assert.ok(blob.size > 0);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
  // O logo embutido aumenta o pacote em relação ao mesmo documento sem logo.
  const semLogo = await gerarDocx({
    titulo: 'Teste com logo',
    corpo: 'Corpo {{nome}}.',
    estab: ESTAB,
    data: DATA,
  });
  assert.ok(blob.size > semLogo.size);

  // Logo inválido (não-PNG): a geração continua, só com a marca em texto.
  const invalido = new Uint8Array([1, 2, 3, 4, 5]).buffer;
  const blobFallback = await gerarDocx({
    titulo: 'Teste com logo',
    corpo: 'Corpo.',
    estab: ESTAB,
    data: DATA,
    logo: invalido,
  });
  assert.ok(blobFallback.size > 0);
});

test('buscarLogoDocx devolve o ArrayBuffer do logo; fetch falho ou 404 devolve undefined sem lançar', async () => {
  const originalFetch = globalThis.fetch;
  try {
    const bytesLogo = new Uint8Array([137, 80, 78, 71]);
    globalThis.fetch = (async () =>
      new Response(bytesLogo, { status: 200 })) as typeof fetch;
    const ok = await buscarLogoDocx();
    assert.ok(ok instanceof ArrayBuffer);
    assert.equal(new Uint8Array(ok)[0], 137);

    globalThis.fetch = (async () =>
      new Response('não encontrado', { status: 404 })) as typeof fetch;
    assert.equal(await buscarLogoDocx(), undefined);

    globalThis.fetch = (async () => {
      throw new Error('rede indisponível');
    }) as typeof fetch;
    assert.equal(await buscarLogoDocx(), undefined);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('substituirPlaceholders suprime o " · " órfão e linhas que ficam só com o rótulo', () => {
  // Linha que perde o campo no meio da lista: o separador some junto.
  const { texto } = substituirPlaceholders(
    'Estabelecimento: {{nome}} · Data: {{data}}',
    { nome: '' },
    DATA,
  );
  assert.equal(texto, 'Data: 10/12/2026');

  // Linha que fica só com o rótulo é removida; as demais saem intactas.
  const { texto: texto2 } = substituirPlaceholders(
    'Estabelecimento: {{nome}}\nResponsável: {{responsavel}}\nTexto mantido.',
    { nome: 'Mercado Razia' },
    DATA,
  );
  assert.equal(texto2, 'Estabelecimento: Mercado Razia\nTexto mantido.');

  // Linhas sem campo vazio não são tocadas — nem subtítulo nem rótulo.
  const { texto: texto3 } = substituirPlaceholders(
    '1. ACOMPANHAMENTO:\nRevisar em {{data}}.',
    ESTAB,
    DATA,
  );
  assert.equal(texto3, '1. ACOMPANHAMENTO:\nRevisar em 10/12/2026.');
});

test('limparLinhaComCamposVazios remove segmentos só-rótulo e devolve null quando não sobra nada', () => {
  assert.equal(
    limparLinhaComCamposVazios('Cliente: Mercado Razia · Razão:  · CNPJ:  · 10/12/2026'),
    'Cliente: Mercado Razia · 10/12/2026',
  );
  assert.equal(limparLinhaComCamposVazios('Responsável: '), null);
  assert.equal(limparLinhaComCamposVazios('Estabelecimento: Pescados Balbinotti'), 'Estabelecimento: Pescados Balbinotti');
});

// ---------------------------------------------------------------------------
// Polimento de documentos — inspeção do .docx gerado (descompacta o XML)
// ---------------------------------------------------------------------------

/** Lê os XMLs de um .docx (zip) para um mapa nome → conteúdo. */
async function lerXmlDocx(blob: Blob): Promise<Map<string, string>> {
  const buf = Buffer.from(await blob.arrayBuffer());
  const arquivos = new Map<string, string>();
  let offset = 0;
  while (offset < buf.length - 4) {
    // Assinatura de entrada de arquivo local ("PK\x03\x04").
    if (buf.readUInt32LE(offset) !== 0x04034b50) break;
    const metodo = buf.readUInt16LE(offset + 8);
    const tamanhoComp = buf.readUInt32LE(offset + 18);
    const tamanhoNome = buf.readUInt16LE(offset + 26);
    const tamanhoExtra = buf.readUInt16LE(offset + 28);
    const nome = buf.toString('utf8', offset + 30, offset + 30 + tamanhoNome);
    const inicioDados = offset + 30 + tamanhoNome + tamanhoExtra;
    const dadosComp = buf.subarray(inicioDados, inicioDados + tamanhoComp);
    const dados = metodo === 8 ? inflateRawSync(dadosComp) : dadosComp;
    arquivos.set(nome, dados.toString('utf8'));
    offset = inicioDados + tamanhoComp;
  }
  return arquivos;
}

const TABELA_CRC32: number[] = (() => {
  const tabela: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    tabela.push(c >>> 0);
  }
  return tabela;
})();

function crc32(dados: Buffer): number {
  let c = 0xffffffff;
  for (const byte of dados) c = TABELA_CRC32[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunkPng(tipo: string, dados: Buffer): Buffer {
  const cabecalho = Buffer.alloc(8);
  cabecalho.writeUInt32BE(dados.length, 0);
  cabecalho.write(tipo, 4, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(tipo, 'ascii'), dados])), 0);
  return Buffer.concat([cabecalho, dados, crc]);
}

/** PNG mínimo válido com as dimensões pedidas (pixels pretos; só o IHDR
 *  importa para o dimensionamento do logo no .docx). */
function pngMinimo(largura: number, altura: number): ArrayBuffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(largura, 0);
  ihdr.writeUInt32BE(altura, 4);
  ihdr[8] = 8; // profundidade de bits
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const linhas = Buffer.alloc(altura * (1 + largura * 3));
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunkPng('IHDR', ihdr),
    chunkPng('IDAT', deflateSync(linhas)),
    chunkPng('IEND', Buffer.alloc(0)),
  ]);
  return png.buffer.slice(png.byteOffset, png.byteOffset + png.byteLength);
}

const CORPO_POLIMENTO =
  'PLANO DE AÇÃO\n' +
  'Estabelecimento: {{nome}} · Data: {{data}}\n' +
  'Corpo justificado de teste com texto corrido para verificar a justificação do parágrafo no documento gerado.\n' +
  '\n' +
  'O que (ação) | Por que | Onde | Quem | Quando (prazo) | Como | Quanto (custo) | Status\n' +
  'Comprar termômetro | controle de temperatura | câmara fria | Fulano | 20/12/2026 | compra direta | R$ 150 | [ ]\n' +
  '\n' +
  '1. ACOMPANHAMENTO:\n' +
  'Revisar em 30 dias.';

test('gerarDocx usa página A4 com margens de 2,54 cm (não Letter sem margens)', async () => {
  const blob = await gerarDocx({ titulo: 'Teste A4', corpo: 'Corpo.', estab: ESTAB, data: DATA });
  const xml = await lerXmlDocx(blob);
  const documento = xml.get('word/document.xml') ?? '';
  assert.match(documento, /<w:pgSz[^>]*w:w="11906"[^>]*w:h="16838"/);
  assert.match(documento, /<w:pgMar[^>]*w:top="1440"/);
  assert.match(documento, /<w:pgMar[^>]*w:right="1440"/);
  assert.match(documento, /<w:pgMar[^>]*w:bottom="1440"/);
  assert.match(documento, /<w:pgMar[^>]*w:left="1440"/);
  assert.match(documento, /<w:pgMar[^>]*w:header="720"/);
  assert.match(documento, /<w:pgMar[^>]*w:footer="720"/);
});

test('gerarDocx usa layout fixo nas tabelas, com larguras proporcionais que somam a largura útil', async () => {
  const blob = await gerarDocx({ titulo: 'Plano de teste', corpo: CORPO_POLIMENTO, estab: ESTAB, data: DATA });
  const xml = await lerXmlDocx(blob);
  const documento = xml.get('word/document.xml') ?? '';
  assert.match(documento, /<w:tblLayout w:type="fixed"\/>/);

  const grid = documento.match(/<w:tblGrid>(.*?)<\/w:tblGrid>/);
  assert.ok(grid, 'tblGrid presente');
  const larguras = [...grid[1].matchAll(/<w:gridCol w:w="(\d+)"\/>/g)].map((m) => Number(m[1]));
  assert.equal(larguras.length, 8, '5W2H tem 8 colunas');
  assert.equal(
    larguras.reduce((a, b) => a + b, 0),
    9026,
    'soma das colunas = largura útil A4 (11906 − 2×1440)',
  );
  // Proporcional ao conteúdo: "O que (ação)" é mais larga que "Status".
  assert.ok(larguras[0] > larguras[7]);
  assert.ok(larguras.every((largura) => largura >= 500), 'nenhuma coluna esmagada');
});

test('gerarDocx não parte linhas de tabela entre páginas e dá respiro interno às células', async () => {
  const blob = await gerarDocx({ titulo: 'Plano de teste', corpo: CORPO_POLIMENTO, estab: ESTAB, data: DATA });
  const xml = await lerXmlDocx(blob);
  const documento = xml.get('word/document.xml') ?? '';
  // Uma cantSplit por linha da tabela (cabeçalho + 1 linha de dados).
  assert.equal((documento.match(/<w:cantSplit\/>/g) ?? []).length, 2);
  assert.match(
    documento,
    /<w:tblCellMar><w:top w:type="dxa" w:w="40"\/><w:left w:type="dxa" w:w="100"\/><w:bottom w:type="dxa" w:w="40"\/><w:right w:type="dxa" w:w="100"\/><\/w:tblCellMar>/,
  );
});

test('gerarDocx justifica o corpo com entrelinha 1,15 e dá respiro antes do título', async () => {
  const blob = await gerarDocx({ titulo: 'Plano de teste', corpo: CORPO_POLIMENTO, estab: ESTAB, data: DATA });
  const xml = await lerXmlDocx(blob);
  const documento = xml.get('word/document.xml') ?? '';
  // 3 parágrafos de corpo justificados (cabeçalho, corpo, acompanhamento).
  assert.equal((documento.match(/<w:jc w:val="both"\/>/g) ?? []).length, 3);
  assert.equal((documento.match(/w:line="276"/g) ?? []).length, 3);
  // Título com respiro antes (before 240) e depois (after 240).
  assert.match(documento, /<w:spacing(?=[^>]*w:before="240")(?=[^>]*w:after="240")[^>]*\/>/);
});

test('gerarDocx inclui numeração de página no rodapé', async () => {
  const blob = await gerarDocx({ titulo: 'Teste rodapé', corpo: 'Corpo.', estab: ESTAB, data: DATA });
  const xml = await lerXmlDocx(blob);
  const rodapes = [...xml.entries()].filter(([nome]) => nome.startsWith('word/footer'));
  assert.ok(rodapes.length >= 1, 'há ao menos um rodapé');
  assert.ok(
    rodapes.some(
      ([, conteudo]) =>
        /<w:fldSimple[^>]*w:instr="PAGE"/.test(conteudo) &&
        /<w:t[^>]*>1<\/w:t>/.test(conteudo)
    ),
    'rodapé contém o campo PAGE com valor em cache ("1")',
  );
});

test('calcularDimensoesLogo exibe por altura (~30 mm) e limita logos largos', () => {
  // Lockup quase quadrado (397×400): altura 113 px (~30 mm), largura proporcional.
  assert.deepEqual(calcularDimensoesLogo(397, 400), { width: 112, height: 113 });
  // Logo largo (800×100): a largura é limitada a 400 px e a altura encolhe junto.
  assert.deepEqual(calcularDimensoesLogo(800, 100), { width: 400, height: 50 });
  // Logo alto e estreito (100×800): altura 113 px, largura proporcional.
  assert.deepEqual(calcularDimensoesLogo(100, 800), { width: 14, height: 113 });
  // Dimensões inválidas não quebram.
  assert.deepEqual(calcularDimensoesLogo(0, 0), { width: 0, height: 0 });
});

test('gerarDocx com logo quase quadrado limita a altura a ~30 mm no cabeçalho', async () => {
  const blob = await gerarDocx({
    titulo: 'Com logo',
    corpo: 'Corpo.',
    estab: ESTAB,
    data: DATA,
    logo: pngMinimo(397, 400),
  });
  const xml = await lerXmlDocx(blob);
  const cabecalho = xml.get('word/header1.xml') ?? '';
  const extent = cabecalho.match(/<wp:extent cx="(\d+)" cy="(\d+)"\/>/);
  assert.ok(extent, 'logo embutido no cabeçalho');
  const alturaEmu = Number(extent[2]);
  // 1 mm = 36000 EMU; ~30 mm = 1.080.000 EMU (antes: ~53 mm).
  assert.ok(alturaEmu <= 32 * 36000, `altura do logo ${alturaEmu} EMU <= 32 mm`);
  assert.ok(alturaEmu >= 28 * 36000, `altura do logo ${alturaEmu} EMU >= 28 mm`);
});

test('largurasColunasProporcionais soma o total e respeita o mínimo por coluna', () => {
  const linhas = [
    ['O que (ação)', 'Por que', 'Onde', 'Quem', 'Quando (prazo)', 'Como', 'Quanto (custo)', 'Status'],
    ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
  ];
  const larguras = largurasColunasProporcionais(linhas);
  assert.equal(larguras.length, 8);
  assert.equal(larguras.reduce((a, b) => a + b, 0), 9026);
  assert.ok(larguras.every((largura) => largura >= 500));
  assert.ok(larguras[0] > larguras[7]);
});

test('estruturarCorpo classifica passos numerados como parágrafo e títulos com texto seguinte como subtítulo', () => {
  const blocos = estruturarCorpo(
    '1. Misturar os ingredientes.\n' +
      '2. Levar ao forno.\n' +
      '\n' +
      '1. OBJETIVO\n' +
      'Este manual descreve o processo.\n' +
      '\n' +
      'A | B | C\n' +
      '1 | 2 | 3',
  );
  assert.deepEqual(
    blocos.map((bloco) => bloco.tipo),
    ['paragrafo', 'paragrafo', 'espaco', 'subtitulo', 'paragrafo', 'espaco', 'tabela'],
  );
  const tabela = blocos[6];
  assert.equal(tabela.tipo, 'tabela');
  if (tabela.tipo === 'tabela') {
    assert.deepEqual(tabela.linhas, [
      ['A', 'B', 'C'],
      ['1', '2', '3'],
    ]);
  }
});

test('gerarDocx imprime a marcação de emissão §99 após o título (selo/jurisdição/hash)', async () => {
  const blob = await gerarDocx({
    titulo: 'Manual de BPF',
    corpo: 'Corpo do manual.',
    estab: ESTAB,
    data: DATA,
    marcacaoEmissao: [
      'Rascunho — em conferência normativa',
      'Jurisdição: SIM — inspeção municipal, comércio só municipal. Base de competência: Lei nº 7.889/1989, art. 4º (competência por âmbito de comércio).',
      'Registro de emissão: SHA-256 abc123 · versão do conhecimento vc-1234567890ab · emitido em 10/12/2026.',
    ],
  });
  const xml = await lerXmlDocx(blob);
  const documento = xml.get('word/document.xml') ?? '';
  assert.match(documento, /Rascunho — em conferência normativa/);
  assert.match(documento, /Jurisdição: SIM/);
  assert.match(documento, /7\.889\/1989, art\. 4º/);
  assert.match(documento, /Registro de emissão: SHA-256 abc123/);
  // A marcação vem antes do corpo.
  assert.ok(
    documento.indexOf('Rascunho') < documento.indexOf('Corpo do manual'),
  );
});

// --- §104 frente A: paridade prévia × .docx (tabela/markdown/print) ---------

test('§104 estruturarCorpo: checklist com células vazias não quebra a tabela', () => {
  const blocos = estruturarCorpo(
    'Item verificado | C | NC | NA | Observação\n' +
      'A. Pessoal e higiene |  |  |  |\n' +
      'Uniforme completo |  |  |  |',
  );
  assert.equal(blocos.length, 1);
  assert.equal(blocos[0].tipo, 'tabela');
  if (blocos[0].tipo === 'tabela') {
    assert.equal(blocos[0].linhas.length, 3);
    assert.deepEqual(blocos[0].linhas[1], ['A. Pessoal e higiene', '', '', '', '']);
  }
  assert.equal(ehLinhaTabela('A. Pessoal e higiene |  |  |  |'), true);
});

test('§104 estruturarCorpo: tabela de 2 colunas em sequência; linha isolada é parágrafo', () => {
  const blocos = estruturarCorpo(
    'Campo | Valor\nResponsável | Eliseu\n\nTexto com | pipe isolado aqui.',
  );
  assert.deepEqual(
    blocos.map((b) => b.tipo),
    ['tabela', 'espaco', 'paragrafo'],
  );
  if (blocos[0].tipo === 'tabela') {
    assert.deepEqual(blocos[0].linhas, [
      ['Campo', 'Valor'],
      ['Responsável', 'Eliseu'],
    ]);
  }
});

test('§104 estruturarCorpo: heading markdown vira subtítulo e **negrito** perde marcadores', () => {
  const blocos = estruturarCorpo(
    '## Higienização\nO **procedimento** vale para **todas** as áreas.',
  );
  assert.deepEqual(blocos, [
    { tipo: 'subtitulo', texto: 'Higienização' },
    { tipo: 'paragrafo', texto: 'O procedimento vale para todas as áreas.' },
  ]);
});

test('§104 print: CSS sem visibility (páginas em branco) e com :has display none', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
  const print = css.slice(css.indexOf('@media print'));
  assert.doesNotMatch(print, /visibility:\s*hidden/);
  assert.match(print, /:has\(#proposta-comercial\)/);
  assert.match(print, /display:\s*none !important/);
});

test('§104 blindagem: {{{{nome}}}} (chaves duplicadas) resolve sem vazar chaves', () => {
  const { texto, naoResolvidos } = substituirPlaceholders(
    'FLUXOGRAMA DE PRODUÇÃO — {{{{nome}}}}\nCliente: {{nome}}',
    ESTAB, DATA,
  );
  assert.equal(texto, 'FLUXOGRAMA DE PRODUÇÃO — Pescados Balbinotti\nCliente: Pescados Balbinotti');
  assert.deepEqual(naoResolvidos, []);
});
