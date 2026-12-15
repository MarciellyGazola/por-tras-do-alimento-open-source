// Testes do visualizador de documentos (onda do visualizador de
// documentos): classificação de arquivos, conversão .docx → HTML
// (mammoth) e extração de planilha (xlsx). NENHUM dado real de cliente —
// só dados fictícios (documento e planilha de exemplo inventados aqui).

import test from 'node:test';
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
} from 'docx';
import * as XLSX from 'xlsx';
import {
  classificarArquivoVisualizavel,
  converterDocxParaHtml,
  extrairTabelaPlanilha,
  type TipoVisualizavel,
} from './visualizadorDocumento';

// ---------------------------------------------------------------------------
// classificarArquivoVisualizavel
// ---------------------------------------------------------------------------

const CASOS_CLASSIFICACAO: Array<{
  nome: string;
  tipo: string | null;
  esperado: TipoVisualizavel;
  descricao: string;
}> = [
  { nome: 'relatorio.pdf', tipo: 'application/pdf', esperado: 'pdf', descricao: 'pdf por extensão' },
  { nome: 'RELATORIO.PDF', tipo: null, esperado: 'pdf', descricao: 'pdf com extensão em maiúsculas' },
  { nome: 'modelo.docx', tipo: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', esperado: 'docx', descricao: 'docx por extensão' },
  { nome: 'foto.png', tipo: 'image/png', esperado: 'imagem', descricao: 'png' },
  { nome: 'foto.jpg', tipo: 'image/jpeg', esperado: 'imagem', descricao: 'jpg' },
  { nome: 'foto.jpeg', tipo: 'image/jpeg', esperado: 'imagem', descricao: 'jpeg' },
  { nome: 'foto.webp', tipo: 'image/webp', esperado: 'imagem', descricao: 'webp' },
  { nome: 'foto.gif', tipo: 'image/gif', esperado: 'imagem', descricao: 'gif' },
  { nome: 'foto.bmp', tipo: 'image/bmp', esperado: 'imagem', descricao: 'bmp' },
  { nome: 'foto.svg', tipo: 'image/svg+xml', esperado: 'imagem', descricao: 'svg' },
  { nome: 'custos.xlsx', tipo: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', esperado: 'planilha', descricao: 'xlsx' },
  { nome: 'custos.xls', tipo: 'application/vnd.ms-excel', esperado: 'planilha', descricao: 'xls' },
  { nome: 'custos.ods', tipo: 'application/vnd.oasis.opendocument.spreadsheet', esperado: 'planilha', descricao: 'ods' },
  { nome: 'dados.csv', tipo: 'text/csv', esperado: 'planilha', descricao: 'csv' },
  { nome: 'notas.txt', tipo: 'text/plain', esperado: 'texto', descricao: 'txt' },
  { nome: 'notas.md', tipo: 'text/markdown', esperado: 'texto', descricao: 'md (texto puro, sem renderizar markdown)' },
  { nome: 'antigo.doc', tipo: 'application/msword', esperado: 'sem_visualizador', descricao: '.doc binário antigo não tem viewer' },
  { nome: 'antigo.doc', tipo: null, esperado: 'sem_visualizador', descricao: '.doc sem MIME também não tem viewer' },
  { nome: 'arquivo.zip', tipo: 'application/zip', esperado: 'sem_visualizador', descricao: 'extensão desconhecida' },
  { nome: 'sem-extensao', tipo: 'application/pdf', esperado: 'pdf', descricao: 'sem extensão: MIME pdf decide' },
  { nome: 'sem-extensao', tipo: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', esperado: 'docx', descricao: 'sem extensão: MIME docx decide' },
  { nome: 'sem-extensao', tipo: 'image/png', esperado: 'imagem', descricao: 'sem extensão: MIME imagem decide' },
  { nome: 'sem-extensao', tipo: 'text/csv', esperado: 'planilha', descricao: 'sem extensão: MIME csv decide' },
  { nome: 'sem-extensao', tipo: 'application/vnd.oasis.opendocument.spreadsheet', esperado: 'planilha', descricao: 'sem extensão: MIME ods decide' },
  { nome: 'sem-extensao', tipo: 'image/svg+xml', esperado: 'imagem', descricao: 'sem extensão: MIME svg decide' },
  { nome: 'sem-extensao', tipo: 'text/markdown', esperado: 'texto', descricao: 'sem extensão: MIME markdown decide' },
  { nome: 'sem-extensao', tipo: 'text/plain', esperado: 'texto', descricao: 'sem extensão: MIME texto decide' },
  { nome: 'sem-extensao', tipo: 'application/msword', esperado: 'sem_visualizador', descricao: 'sem extensão: MIME .doc não tem viewer' },
  { nome: 'sem-extensao', tipo: null, esperado: 'sem_visualizador', descricao: 'sem extensão e sem MIME' },
  { nome: 'sem-extensao', tipo: 'application/octet-stream', esperado: 'sem_visualizador', descricao: 'sem extensão e MIME genérico' },
  { nome: 'relatorio.pdf.bak', tipo: 'application/pdf', esperado: 'sem_visualizador', descricao: 'só a última extensão vale' },
];

for (const caso of CASOS_CLASSIFICACAO) {
  test(`classificarArquivoVisualizavel: ${caso.descricao}`, () => {
    assert.equal(classificarArquivoVisualizavel(caso.nome, caso.tipo), caso.esperado);
  });
}

// ---------------------------------------------------------------------------
// converterDocxParaHtml — .docx fictício gerado em teste com a lib `docx`
// ---------------------------------------------------------------------------

async function gerarDocxExemplo(): Promise<ArrayBuffer> {
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: 'Relatório de Visita Técnica',
            heading: HeadingLevel.HEADING_1,
          }),
          new Paragraph({
            children: [
              new TextRun(
                'Visita realizada na unidade de beneficiamento de pescado para verificação das boas práticas de fabricação.',
              ),
            ],
          }),
          new Paragraph({
            text: 'Itens verificados',
            heading: HeadingLevel.HEADING_2,
          }),
          new Paragraph({ text: 'Higiene das mãos', bullet: { level: 0 } }),
          new Paragraph({ text: 'Controle de temperatura', bullet: { level: 0 } }),
          new Table({
            rows: [
              new TableRow({
                tableHeader: true,
                children: [
                  new TableCell({ children: [new Paragraph('Item')] }),
                  new TableCell({ children: [new Paragraph('Situação')] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph('Câmara fria')] }),
                  new TableCell({ children: [new Paragraph('Conforme')] }),
                ],
              }),
            ],
          }),
        ],
      },
    ],
  });
  const buffer = await Packer.toBuffer(doc);
  return buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength,
  ) as ArrayBuffer;
}

test('converterDocxParaHtml converte título, parágrafo, lista e tabela', async () => {
  const html = await converterDocxParaHtml(await gerarDocxExemplo());
  assert.match(html, /<h1[^>]*>Relatório de Visita Técnica<\/h1>/);
  assert.match(html, /Visita realizada na unidade de beneficiamento de pescado/);
  assert.match(html, /<h2[^>]*>Itens verificados<\/h2>/);
  assert.match(html, /<ul>/);
  assert.match(html, /Higiene das mãos/);
  assert.match(html, /Controle de temperatura/);
  assert.match(html, /<table>/);
  assert.match(html, /Câmara fria/);
  assert.match(html, /Conforme/);
});

test('converterDocxParaHtml lança erro amigável em pt-BR para buffer inválido', async () => {
  await assert.rejects(
    () => converterDocxParaHtml(new TextEncoder().encode('isto não é um docx').buffer as ArrayBuffer),
    (erro: unknown) => {
      assert.ok(erro instanceof Error);
      assert.match(erro.message, /Não foi possível abrir este documento Word/);
      // O detalhe técnico cru do mammoth nunca vaza na mensagem.
      assert.doesNotMatch(erro.message, /mammoth|zip|End of central directory/i);
      return true;
    },
  );
});

// ---------------------------------------------------------------------------
// extrairTabelaPlanilha — planilha fictícia gerada em teste com a lib `xlsx`
// ---------------------------------------------------------------------------

function gerarPlanilhaExemplo(linhas: unknown[][], nomeAba = 'Custos'): ArrayBuffer {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(linhas);
  XLSX.utils.book_append_sheet(wb, ws, nomeAba);
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
}

test('extrairTabelaPlanilha lê cabeçalho, linhas e nome da aba', () => {
  const buffer = gerarPlanilhaExemplo([
    ['Produto', 'Quantidade', 'Preço'],
    ['Farinha de trigo', 10, 8.5],
    ['Açúcar cristal', 5, 4.2],
    ['Ovos', '', 12],
  ]);
  const tabela = extrairTabelaPlanilha(buffer, 'custos.xlsx');
  assert.equal(tabela.nomeAba, 'Custos');
  assert.deepEqual(tabela.cabecalho, ['Produto', 'Quantidade', 'Preço']);
  assert.equal(tabela.totalLinhas, 3);
  assert.equal(tabela.truncado, false);
  assert.deepEqual(tabela.linhas[0], ['Farinha de trigo', '10', '8.5']);
  // Célula vazia vira ''.
  assert.deepEqual(tabela.linhas[2], ['Ovos', '', '12']);
});

test('extrairTabelaPlanilha trunca em 200 linhas e sinaliza', () => {
  const linhas: unknown[][] = [['Item', 'Valor']];
  for (let i = 1; i <= 250; i++) linhas.push([`Item ${i}`, i]);
  const tabela = extrairTabelaPlanilha(gerarPlanilhaExemplo(linhas), 'grande.xlsx');
  assert.equal(tabela.totalLinhas, 250);
  assert.equal(tabela.linhas.length, 200);
  assert.equal(tabela.truncado, true);
  assert.equal(tabela.linhas[199][0], 'Item 200');
});

test('extrairTabelaPlanilha trunca em 50 colunas e sinaliza', () => {
  const cabecalho = Array.from({ length: 60 }, (_, i) => `Coluna ${i + 1}`);
  const linha = Array.from({ length: 60 }, (_, i) => `v${i + 1}`);
  const tabela = extrairTabelaPlanilha(gerarPlanilhaExemplo([cabecalho, linha]), 'larga.xlsx');
  assert.equal(tabela.cabecalho.length, 50);
  assert.equal(tabela.linhas[0].length, 50);
  assert.equal(tabela.truncado, true);
});

test('extrairTabelaPlanilha devolve tabela vazia para planilha sem dados', () => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([]), 'Vazia');
  const buffer = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  const tabela = extrairTabelaPlanilha(buffer, 'vazia.xlsx');
  assert.deepEqual(tabela.cabecalho, []);
  assert.deepEqual(tabela.linhas, []);
  assert.equal(tabela.totalLinhas, 0);
  assert.equal(tabela.truncado, false);
  assert.equal(tabela.nomeAba, 'Vazia');
});

test('extrairTabelaPlanilha lança erro amigável em pt-BR para buffer inválido', () => {
  assert.throws(
    () =>
      extrairTabelaPlanilha(
        new TextEncoder().encode('isto não é uma planilha').buffer as ArrayBuffer,
        'ruim.xlsx',
      ),
    (erro: unknown) => {
      assert.ok(erro instanceof Error);
      assert.match(erro.message, /Não foi possível abrir esta planilha/);
      return true;
    },
  );
});
