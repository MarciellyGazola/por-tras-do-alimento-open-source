// ============================================================================
// VISUALIZADOR DE DOCUMENTOS — lógica pura (sem React), onda do visualizador
// de documentos. CONTRATO (v1.5) §2 (identidade visual: Verde Floresta /
// Marfim) e §9 (Teste de 1 semana: "leitor de PDF na tela"); DECISOES-ONDA2
// §41 (polimento: documentos abrem bonitos DENTRO do sistema).
//
// O QUE ESTE ARQUIVO FAZ:
//   - `classificarArquivoVisualizavel`: decide qual viewer usar a partir
//     do nome do arquivo (extensão primeiro) e do MIME como fallback.
//   - `converterDocxParaHtml`: .docx → HTML (mammoth, só renderização,
//     sem edição) para o DocxViewer.
//   - `extrairTabelaPlanilha`: .xlsx/.xls/.csv → primeira aba como tabela
//     (cabeçalho + linhas, com limite) para o PlanilhaViewer.
//
// NENHUM dado sai daqui: tudo roda no navegador, sem envio para IA nem
// para servidor. Nenhum dado real de cliente nos testes — só fictício.
// ============================================================================

import * as mammoth from 'mammoth';
import { sanitizarHtmlDocumento } from './segurancaLogic';
import * as XLSX from 'xlsx';

export type TipoVisualizavel =
  | 'pdf'
  | 'docx'
  | 'imagem'
  | 'planilha'
  | 'texto'
  | 'sem_visualizador';

// ---------------------------------------------------------------------------
// Classificação
// ---------------------------------------------------------------------------

const EXTENSAO_POR_TIPO: Record<string, TipoVisualizavel> = {
  pdf: 'pdf',
  docx: 'docx',
  png: 'imagem',
  jpg: 'imagem',
  jpeg: 'imagem',
  webp: 'imagem',
  gif: 'imagem',
  bmp: 'imagem',
  svg: 'imagem',
  xlsx: 'planilha',
  xls: 'planilha',
  ods: 'planilha',
  csv: 'planilha',
  txt: 'texto',
  md: 'texto',
};

const MIME_POR_TIPO: Record<string, TipoVisualizavel> = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'image/png': 'imagem',
  'image/jpeg': 'imagem',
  'image/webp': 'imagem',
  'image/gif': 'imagem',
  'image/bmp': 'imagem',
  'image/svg+xml': 'imagem',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'planilha',
  'application/vnd.ms-excel': 'planilha',
  'application/vnd.oasis.opendocument.spreadsheet': 'planilha',
  'text/csv': 'planilha',
  'text/plain': 'texto',
  'text/markdown': 'texto',
};

// O .doc binário antigo NÃO tem viewer: nem a extensão nem o MIME
// (application/msword) entram nos mapas acima — cai em 'sem_visualizador'.

function extrairExtensao(nome: string): string | null {
  const limpo = nome.trim();
  const ponto = limpo.lastIndexOf('.');
  // Sem ponto, ponto no início (arquivo oculto) ou ponto no fim: sem extensão.
  if (ponto <= 0 || ponto === limpo.length - 1) return null;
  return limpo.slice(ponto + 1).toLowerCase();
}

export function classificarArquivoVisualizavel(
  nome: string,
  tipo: string | null,
): TipoVisualizavel {
  const extensao = extrairExtensao(nome);
  if (extensao) {
    return EXTENSAO_POR_TIPO[extensao] ?? 'sem_visualizador';
  }
  // Sem extensão no nome: o MIME decide (ex.: arquivo vindo do Storage
  // sem extensão). MIME desconhecido ou ausente: sem visualizador.
  const mime = (tipo ?? '').trim().toLowerCase();
  if (!mime) return 'sem_visualizador';
  return MIME_POR_TIPO[mime] ?? 'sem_visualizador';
}

// ---------------------------------------------------------------------------
// .docx → HTML (mammoth)
// ---------------------------------------------------------------------------

// Mapa de estilos explícito para títulos e tabelas; o mapa padrão do
// mammoth continua valendo para o resto (listas, negrito, itálico...).
const STYLE_MAP_DOCX: string[] = [
  "p[style-name='Title'] => h1:fresh",
  "p[style-name='Heading 1'] => h1:fresh",
  "p[style-name='Heading 2'] => h2:fresh",
  "p[style-name='Heading 3'] => h3:fresh",
  "p[style-name='Subtitle'] => h2:fresh",
];

export async function converterDocxParaHtml(buffer: ArrayBuffer): Promise<string> {
  if (buffer.byteLength > 50 * 1024 * 1024) {
    throw new Error('Documento maior que 50 MB — use o botão “Baixar”.');
  }
  try {
    // O mammoth tem duas entradas diferentes conforme o ambiente: o build
    // de navegador (usado pelo Vite no app) só aceita `arrayBuffer`, e o
    // build de Node (usado pelos testes com tsx) só aceita `buffer`.
    const entrada =
      typeof window !== 'undefined'
        ? { arrayBuffer: buffer }
        : { buffer: Buffer.from(buffer) };
    const resultado = await mammoth.convertToHtml(entrada, { styleMap: STYLE_MAP_DOCX });
    // §83: .docx de terceiro pode trazer link/script — sanitiza sempre.
    return sanitizarHtmlDocumento(resultado.value);
  } catch {
    // Mensagem amigável em pt-BR; o detalhe técnico do mammoth nunca vaza
    // para a tela (nem para o log do chamador).
    throw new Error(
      'Não foi possível abrir este documento Word. Ele pode estar corrompido ou em um formato que o visualizador não reconhece — use o botão “Baixar” para abri-lo no seu computador.',
    );
  }
}

// ---------------------------------------------------------------------------
// Planilha → tabela (xlsx)
// ---------------------------------------------------------------------------

export interface TabelaPlanilha {
  cabecalho: string[];
  linhas: string[][];
  totalLinhas: number;
  truncado: boolean;
  nomeAba: string;
}

const MAX_LINHAS = 200;
const MAX_COLUNAS = 50;

export function extrairTabelaPlanilha(buffer: ArrayBuffer, nome: string): TabelaPlanilha {
  if (buffer.byteLength > 25 * 1024 * 1024) {
    throw new Error('Planilha maior que 25 MB — use o botão “Baixar”.');
  }
  // O `XLSX.read` é permissivo demais: texto qualquer vira um workbook
  // com uma aba "Sheet1" inventada. Para .xlsx/.xls, conferir a
  // assinatura do formato antes — .xlsx é ZIP (PK), .xls é OLE2 —
  // senão um arquivo corrompido apareceria como planilha com lixo.
  // .csv é texto puro e não precisa dessa checagem.
  const extensao = nome.trim().split('.').pop()?.toLowerCase() ?? '';
  const bytes = new Uint8Array(buffer);
  const erroFormato = new Error(
    'Não foi possível abrir esta planilha. Ela pode estar corrompida ou em um formato que o visualizador não reconhece — use o botão “Baixar” para abri-la no seu computador.',
  );
  if (extensao === 'xlsx' && !(bytes[0] === 0x50 && bytes[1] === 0x4b)) {
    throw erroFormato;
  }
  if (
    extensao === 'xls' &&
    !(bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0)
  ) {
    throw erroFormato;
  }

  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: 'array' });
  } catch {
    throw new Error(
      'Não foi possível abrir esta planilha. Ela pode estar corrompida ou em um formato que o visualizador não reconhece — use o botão “Baixar” para abri-la no seu computador.',
    );
  }

  const nomeAba = workbook.SheetNames[0] ?? nome;
  const aba = workbook.Sheets[nomeAba];
  if (!aba) {
    // O `XLSX.read` não lança erro para arquivo inválido — devolve um
    // workbook sem abas. Sem nenhuma aba, não há planilha para exibir.
    throw new Error(
      'Não foi possível abrir esta planilha. Ela pode estar corrompida ou em um formato que o visualizador não reconhece — use o botão “Baixar” para abri-la no seu computador.',
    );
  }

  // header: 1 → matriz de linhas; defval: '' → célula vazia vira '';
  // raw: false → valores já formatados como texto (datas e números como
  // aparecem na planilha).
  const matriz: unknown[][] = XLSX.utils.sheet_to_json<unknown[]>(aba, {
    header: 1,
    defval: '',
    raw: false,
  });

  if (matriz.length === 0) {
    return { cabecalho: [], linhas: [], totalLinhas: 0, truncado: false, nomeAba };
  }

  const totalColunas = Math.max(0, ...matriz.map((linha) => linha.length));
  const colunas = Math.min(totalColunas, MAX_COLUNAS);
  const truncadoPorColuna = totalColunas > MAX_COLUNAS;

  const normalizar = (linha: unknown[]): string[] => {
    const cels: string[] = [];
    for (let i = 0; i < colunas; i++) {
      const valor = linha[i];
      cels.push(valor === null || valor === undefined ? '' : String(valor));
    }
    return cels;
  };

  const cabecalho = normalizar(matriz[0]);
  const dados = matriz.slice(1);
  const totalLinhas = dados.length;
  const linhas = dados.slice(0, MAX_LINHAS).map(normalizar);
  const truncado = truncadoPorColuna || totalLinhas > MAX_LINHAS;

  return { cabecalho, linhas, totalLinhas, truncado, nomeAba };
}
