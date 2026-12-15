// Gerador de .docx editável (Onda 2B) — client-side, biblioteca `docx`.
// CONTRATO §1: marca "MARCIELLY BORBA GAZOLA — MÉDICA VETERINÁRIA — CRMV-RS 25629".
// CONTRATO §2: paleta Verde Floresta #1B3A2E / Verde Médio #2F5240; tipografia Georgia.
// CONTRATO §5: .docx editável, com logo, tabelas e rodapé limpo. HTML cru não é
// documento final. Sem a palavra "confidencial" em lugar nenhum.
// Termos proibidos (§1) nunca entram nos documentos gerados: o gerador só usa o
// título e o corpo recebidos e os dados do estabelecimento passado — não inventa
// CNPJ, CPF, valores ou números.

import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  ImageRun,
  LineRuleType,
  Packer,
  Paragraph,
  Run,
  SimpleField,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import { PLACEHOLDERS_RT } from '../services/dadosRt';

// ---------------------------------------------------------------------------
// Tipos estruturais locais (não importar de domain.ts — outro trabalhador
// está criando os tipos lá em paralelo).
// ---------------------------------------------------------------------------

export interface DocxModeloInput {
  titulo: string;
  corpo: string | null;
}

export interface DocxEstabInput {
  nome: string;
  razao?: string | null;
  cnpj?: string | null;
  segmento?: string | null;
  cidade?: string | null;
  endereco?: string | null;
  responsavel?: string | null;
  contato?: string | null;
}

// ---------------------------------------------------------------------------
// Constantes de identidade (CONTRATO §1 e §2)
// ---------------------------------------------------------------------------

export const MARCA_CABECALHO =
  'MARCIELLY BORBA GAZOLA — MÉDICA VETERINÁRIA — CRMV-RS 25629';
export const MARCA_SISTEMA = 'Por Trás do Alimento';
export const COR_VERDE_FLORESTA = '1B3A2E';
export const COR_VERDE_MEDIO = '2F5240';
export const FONTE_DOCUMENTO = 'Georgia';

// Página A4 em twips (1/1440 de polegada) + margens de 2,54 cm (1440 twips).
export const PAGINA_A4 = { largura: 11906, altura: 16838 };
export const MARGENS_PAGINA = { top: 1440, right: 1440, bottom: 1440, left: 1440, header: 720, footer: 720 };
/** Largura útil do texto: A4 menos as margens esquerda/direita. */
export const LARGURA_UTIL_TWIPS = PAGINA_A4.largura - MARGENS_PAGINA.left - MARGENS_PAGINA.right; // 9026

// Logo do cabeçalho: exibido por ALTURA (~30 mm ≈ 113 px a 96 dpi), nunca
// por largura — o lockup é quase quadrado (397×400) e por largura ficava
// com ~5,3 cm de altura, ocupando o cabeçalho inteiro.
export const ALTURA_LOGO_PX = 113; // ~30 mm
export const LARGURA_MAX_LOGO_PX = 400; // ~106 mm (teto p/ logos largos)

// Placeholders conhecidos dos modelos: 9 do estabelecimento
// (scripts/sql/import-bloco-2/3/4-*) + os da RT (§68/§74, fonte única
// em services/dadosRt.ts). {{cpf_rt}} fica fora de propósito (LGPD):
// continua em naoResolvidos para preenchimento manual consciente.
const PLACEHOLDERS_CONHECIDOS = [
  'nome',
  'razao',
  'cnpj',
  'segmento',
  'cidade',
  'endereco',
  'responsavel',
  'contato',
  'data',
  'responsavel_tecnico',
  'crmv',
  'cidade_rt',
  'telefone_rt',
  'email_rt',
  'empresa_consultoria',
] as const;

type PlaceholderConhecido = (typeof PLACEHOLDERS_CONHECIDOS)[number];

// ---------------------------------------------------------------------------
// Datas
// ---------------------------------------------------------------------------

/** Formata uma data como DD/MM/AAAA (CONTRATO §4). */
export function formatarDataBR(data: Date): string {
  const dia = String(data.getDate()).padStart(2, '0');
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const ano = String(data.getFullYear());
  return `${dia}/${mes}/${ano}`;
}

function formatarDataArquivo(data: Date): string {
  const dia = String(data.getDate()).padStart(2, '0');
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const ano = String(data.getFullYear());
  return `${ano}-${mes}-${dia}`;
}

// ---------------------------------------------------------------------------
// Placeholders
// ---------------------------------------------------------------------------

/**
 * Limpa uma linha que perdeu campos por placeholders vazios: remove os
 * segmentos "só rótulo" (ex.: "Razão:") e os separadores " · " órfãos que
 * sobrariam ("Estabelecimento: X · Data:" vira "Estabelecimento: X").
 * Devolve null quando a linha fica só com rótulos (ou vazia) — a linha é
 * suprimida do documento em vez de sair pendurada.
 */
export function limparLinhaComCamposVazios(texto: string): string | null {
  const segmentos = texto
    .split('·')
    .map((segmento) => segmento.trim())
    .filter((segmento) => {
      if (segmento === '') return false;
      // Segmento "só rótulo": "Rótulo:" sem valor depois dos dois-pontos.
      if (/^[^:]{1,60}:\s*$/.test(segmento)) return false;
      return true;
    });
  if (segmentos.length === 0) return null;
  return segmentos.join(' · ');
}

/**
 * Substitui os placeholders conhecidos (estabelecimento + RT) no corpo.
 * Campos nulos/vazios do estabelecimento viram string vazia — e as linhas
 * que perdem campos são limpas: separadores " · " órfãos são suprimidos e
 * linhas que ficam só com o rótulo ("Responsável:") são removidas.
 * Placeholders DESCONHECIDOS ficam no texto como estão e são listados em
 * `naoResolvidos` — nunca se apaga conteúdo em silêncio.
 */
export function substituirPlaceholders(
  corpo: string,
  estab: DocxEstabInput,
  data: Date,
): { texto: string; naoResolvidos: string[] } {
  const valores: Record<PlaceholderConhecido, string> = {
    nome: estab.nome ?? '',
    razao: estab.razao ?? '',
    cnpj: estab.cnpj ?? '',
    segmento: estab.segmento ?? '',
    cidade: estab.cidade ?? '',
    endereco: estab.endereco ?? '',
    responsavel: estab.responsavel ?? '',
    contato: estab.contato ?? '',
    data: formatarDataBR(data),
    responsavel_tecnico: PLACEHOLDERS_RT.responsavel_tecnico,
    crmv: PLACEHOLDERS_RT.crmv,
    cidade_rt: PLACEHOLDERS_RT.cidade_rt,
    telefone_rt: PLACEHOLDERS_RT.telefone_rt,
    email_rt: PLACEHOLDERS_RT.email_rt,
    empresa_consultoria: PLACEHOLDERS_RT.empresa_consultoria,
  };

  const camposVazios = new Set(
    (Object.entries(valores) as Array<[PlaceholderConhecido, string]>)
      .filter(([, valor]) => valor === '')
      .map(([chave]) => chave),
  );

  const naoResolvidos: string[] = [];
  // §104 blindagem: chaves duplicadas de escape de geração
  // ({{{{nome}}}} no fluxograma-mãe de produção) vazavam "{{Cliente}}"
  // no documento — normaliza p/ {{chave}} antes de resolver.
  const normalizarChaves = (linha: string): string =>
    linha.replace(/\{\{\{\{\s*([A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ0-9_]*)\s*\}\}\}\}/g, '{{$1}}');
  const substituirNaLinha = (linhaBruta: string): string =>
    normalizarChaves(linhaBruta).replace(
      /\{\{\s*([A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ0-9_]*)\s*\}\}/g,
      (match, chave: string) => {
        const chaveNormalizada = chave.toLowerCase() as PlaceholderConhecido;
        if ((PLACEHOLDERS_CONHECIDOS as readonly string[]).includes(chaveNormalizada)) {
          return valores[chaveNormalizada];
        }
        if (!naoResolvidos.includes(match)) {
          naoResolvidos.push(match);
        }
        return match;
      },
    );

  const linhasLimpas: string[] = [];
  for (const linhaOriginal of corpo.split('\n')) {
    const texto = substituirNaLinha(linhaOriginal);
    // Só limpa linhas que perderam ao menos um campo conhecido — as demais
    // (subtítulos, parágrafos, rótulos de formulário) saem intactas.
    const chavesNaLinha = [
      ...linhaOriginal.matchAll(/\{\{\s*([A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ0-9_]*)\s*\}\}/g),
    ].map((m) => m[1].toLowerCase());
    if (!chavesNaLinha.some((chave) => camposVazios.has(chave as PlaceholderConhecido))) {
      linhasLimpas.push(texto);
      continue;
    }
    const limpa = limparLinhaComCamposVazios(texto);
    if (limpa !== null) linhasLimpas.push(limpa);
  }

  return { texto: linhasLimpas.join('\n'), naoResolvidos };
}

// ---------------------------------------------------------------------------
// Detecção de estrutura do corpo
// ---------------------------------------------------------------------------

/**
 * Linha de tabela: 3+ colunas separadas por "|" (ex.: o 5W2H).
 * §104: células VAZIAS contam como coluna — antes, a linha de
 * checklist "Item |  |  |  |" (marcar C/NC/NA) tinha 1 célula
 * não-vazia e quebrava a tabela no meio, virando parágrafo com
 * pipes no .docx e na prévia.
 */
export function ehLinhaTabela(linha: string): boolean {
  return linha.includes(' | ') && linha.split('|').length >= 3;
}

/**
 * Candidata a linha de tabela (2+ colunas). §104: tabela de 2
 * colunas ("Campo | Valor" em sequência) também vira tabela — mas
 * só em grupo de 2+ linhas consecutivas (ver estruturarCorpo), para
 * um parágrafo isolado com "|" não virar tabela de uma linha só.
 */
export function ehLinhaTabelaCandidata(linha: string): boolean {
  return linha.includes(' | ') && linha.split('|').length >= 2;
}

/** Células de uma linha de tabela, sem a célula fantasma do "|" final. */
export function celulasLinhaTabela(linha: string): string[] {
  const celulas = linha.split('|').map((celula) => limparMarkdown(celula.trim()));
  if (linha.trimEnd().endsWith('|')) celulas.pop();
  return celulas;
}

/**
 * §104: markdown leve que vazava cru para o documento ("## Título",
 * "**negrito**" — ex.: PAC simplificado). O título vira subtítulo em
 * estruturarCorpo; o negrito perde os marcadores (o texto fica).
 */
export function limparMarkdown(texto: string): string {
  return texto.replace(/\*\*([^*]+)\*\*/g, '$1');
}

/**
 * Subtítulo — regra endurecida (polimento de documentos): antes, qualquer
 * linha numerada e qualquer linha curta em MAIÚSCULAS virava subtítulo e
 * engolia linhas de conteúdo.
 *
 * Linha numerada/letra ("1. ...", "A. ...") só vira subtítulo quando é um
 * rótulo de seção: termina em ":" (ex.: "1. ACOMPANHAMENTO:"), ou tem ":"
 * com conteúdo e rótulo curto em MAIÚSCULAS (ex.: "1. OBJETIVO: ..."), ou
 * é seguida de texto corrido. Uma linha numerada seguida de outra linha
 * numerada é passo de lista/conteúdo, não subtítulo — assim "1. Misturar
 * os ingredientes." seguido de "2. Levar ao forno." não vira título.
 *
 * Título curto em MAIÚSCULAS continua valendo, mas não quando termina com
 * ponto final (frase, ex.: "CÂMARA FRIA A 5 °C.") — isso é conteúdo.
 *
 * `proximaLinha` é a próxima linha não vazia do corpo (o gerador e a
 * pré-visualização passam; sem contexto, a linha numerada sem ":" não é
 * subtítulo).
 */
export function ehSubtitulo(linha: string, proximaLinha?: string): boolean {
  const texto = linha.trim();
  if (texto.length === 0) return false;

  const proxima = (proximaLinha ?? '').trim();
  const proximaEhTextoCorrido =
    proxima.length > 0 &&
    !ehLinhaTabela(proxima) &&
    !/^[0-9]+[.)]\s+\S/.test(proxima) &&
    !/^[A-Za-z][.)]\s+\S/.test(proxima);

  // "1. ...", "2) ...", "A. ...", "a) ..." — numeração ou letra de item.
  if (/^[0-9]+[.)]\s+\S/.test(texto) || /^[A-Za-z][.)]\s+\S/.test(texto)) {
    // Rótulo de seção: termina em ":".
    if (texto.endsWith(':')) return true;
    // ":" com conteúdo depois só vale se o rótulo for curto e em
    // MAIÚSCULAS ("1. OBJETIVO: ..."); "1. Prazo: 15/12/2026" é
    // campo:valor, não subtítulo.
    const indiceDoisPontos = texto.indexOf(':');
    if (indiceDoisPontos > 0 && texto.slice(indiceDoisPontos + 1).trim().length > 0) {
      const rotulo = texto.slice(0, indiceDoisPontos);
      if (
        rotulo.length <= 60 &&
        /[A-ZÀ-Ú]/.test(rotulo) &&
        !/[a-zà-ú]/.test(rotulo)
      ) {
        return true;
      }
      return false;
    }
    // Sem ":" — só é subtítulo se seguida de texto corrido.
    return proximaEhTextoCorrido;
  }

  // Título curto em MAIÚSCULAS (com letras, sem minúsculas), até 60
  // caracteres — mas não uma frase terminada com ponto.
  if (
    texto.length <= 60 &&
    /[A-ZÀ-Ú]/.test(texto) &&
    !/[a-zà-ú]/.test(texto) &&
    texto.replace(/[^A-Za-zÀ-ú]/g, '').length >= 2 &&
    !/[.!?]$/.test(texto)
  ) {
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Estrutura do corpo — usada tanto pelo gerador .docx quanto pela
// pré-visualização formatada em tela, para as duas renderizarem igual.
// ---------------------------------------------------------------------------

export type BlocoCorpo =
  | { tipo: 'paragrafo'; texto: string }
  | { tipo: 'subtitulo'; texto: string }
  | { tipo: 'espaco' }
  | { tipo: 'tabela'; linhas: string[][] };

/**
 * Converte o corpo (texto puro, já com placeholders resolvidos) em blocos
 * estruturais: parágrafos, subtítulos, espaçamentos e tabelas.
 * Linhas "[ ]" (checkbox) viram texto normal.
 */
export function estruturarCorpo(corpo: string): BlocoCorpo[] {
  const blocos: BlocoCorpo[] = [];
  const linhas = corpo.split('\n');

  let i = 0;
  while (i < linhas.length) {
    const linha = linhas[i];

    // Grupo de linhas consecutivas de tabela vira uma única tabela.
    // §104: vale para 2 colunas em sequência e para linhas com
    // células vazias (checklist); linha isolada de 2 colunas é
    // parágrafo, linha isolada de 3+ colunas continua tabela.
    if (ehLinhaTabelaCandidata(linha)) {
      const grupo: string[][] = [];
      while (i < linhas.length && ehLinhaTabelaCandidata(linhas[i])) {
        grupo.push(celulasLinhaTabela(linhas[i]));
        i++;
      }
      if (grupo.length >= 2 || (grupo[0]?.length ?? 0) >= 3) {
        const colunas = Math.max(...grupo.map((l) => l.length));
        blocos.push({
          tipo: 'tabela',
          linhas: grupo.map((l) => [
            ...l,
            ...Array.from({ length: colunas - l.length }, () => ''),
          ]),
        });
        continue;
      }
      blocos.push({ tipo: 'paragrafo', texto: limparMarkdown(linha.trim()) });
      continue;
    }

    if (linha.trim() === '') {
      // Linha vazia vira espaçamento.
      blocos.push({ tipo: 'espaco' });
    } else if (/^#{1,6}\s+\S/.test(linha.trim())) {
      // §104: heading markdown ("## Bloco") vira subtítulo, sem o "#".
      blocos.push({
        tipo: 'subtitulo',
        texto: limparMarkdown(linha.trim().replace(/^#{1,6}\s+/, '')),
      });
    } else {
      // Próxima linha não vazia, para decidir se uma linha numerada é
      // subtítulo (regra endurecida de ehSubtitulo).
      let proxima = '';
      for (let j = i + 1; j < linhas.length; j++) {
        if (linhas[j].trim() !== '') {
          proxima = linhas[j];
          break;
        }
      }
      blocos.push(
        ehSubtitulo(linha, proxima)
          ? { tipo: 'subtitulo', texto: limparMarkdown(linha.trim()) }
          : { tipo: 'paragrafo', texto: limparMarkdown(linha.trim()) },
      );
    }
    i++;
  }

  return blocos;
}

// ---------------------------------------------------------------------------
// Construção do documento
// ---------------------------------------------------------------------------

function textoParagrafo(texto: string, opcoes?: { negrito?: boolean; cor?: string; tamanho?: number }) {
  return new TextRun({
    text: texto,
    font: FONTE_DOCUMENTO,
    bold: opcoes?.negrito ?? false,
    color: opcoes?.cor,
    size: opcoes?.tamanho ?? 22, // 11 pt (a lib usa meios-pontos)
  });
}

function paragrafoCorpo(texto: string): Paragraph {
  return new Paragraph({
    children: [textoParagrafo(texto)],
    // Corpo justificado, entrelinha 1.15 (276 = 1,15 × 240).
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 120, line: 276, lineRule: LineRuleType.AUTO },
  });
}

function paragrafoSubtitulo(texto: string): Paragraph {
  return new Paragraph({
    children: [textoParagrafo(texto, { negrito: true, cor: COR_VERDE_MEDIO, tamanho: 24 })],
    spacing: { before: 200, after: 120 },
  });
}

/**
 * Larguras de coluna (twips) proporcionais ao conteúdo: cada coluna pesa
 * pelo maior texto que contém (cabeçalho ou células), com mínimo de 500
 * twips (~9 mm) para não esmagar colunas curtas como "Status". A soma é
 * exatamente `totalTwips` (a largura útil da página).
 */
export function largurasColunasProporcionais(
  linhas: string[][],
  totalTwips: number = LARGURA_UTIL_TWIPS,
): number[] {
  const numColunas = linhas[0]?.length ?? 0;
  if (numColunas === 0) return [];
  const pesos = Array.from({ length: numColunas }, (_, coluna) => {
    let maior = 4;
    for (const linha of linhas) {
      maior = Math.max(maior, (linha[coluna] ?? '').trim().length);
    }
    return maior;
  });
  const somaPesos = pesos.reduce((a, b) => a + b, 0);
  const larguras = pesos.map((peso) =>
    Math.max(500, Math.floor((peso / somaPesos) * totalTwips)),
  );
  // Ajusta o arredondamento para a soma fechar exatamente no total.
  const ordem = [...larguras.keys()].sort((a, b) => larguras[b] - larguras[a]);
  let diferenca = totalTwips - larguras.reduce((a, b) => a + b, 0);
  let i = 0;
  while (diferenca !== 0 && i < totalTwips * 2 + 100) {
    const indice = ordem[i % ordem.length];
    if (diferenca > 0) {
      larguras[indice] += 1;
      diferenca -= 1;
    } else if (larguras[indice] > 500) {
      larguras[indice] -= 1;
      diferenca += 1;
    }
    i++;
  }
  return larguras;
}

function tabelaDeLinhas(linhas: string[][]): Table {
  const larguras = largurasColunasProporcionais(linhas);
  const linhasTabela = linhas.map((celulas, indiceLinha) => {
    const ehCabecalho = indiceLinha === 0;
    return new TableRow({
      tableHeader: ehCabecalho,
      // A linha não se parte entre páginas — evita linha cortada ao meio.
      cantSplit: true,
      children: celulas.map(
        (conteudo, indiceColuna) =>
          new TableCell({
            width: { size: larguras[indiceColuna] ?? 0, type: WidthType.DXA },
            children: [
              new Paragraph({
                children: [
                  textoParagrafo(conteudo, {
                    negrito: ehCabecalho,
                    cor: ehCabecalho ? 'FFFFFF' : undefined,
                    tamanho: 20, // 10 pt
                  }),
                ],
                spacing: { after: 0 },
              }),
            ],
            shading: ehCabecalho
              ? { type: ShadingType.CLEAR, fill: COR_VERDE_FLORESTA }
              : undefined,
            verticalAlign: VerticalAlign.CENTER,
          }),
      ),
    });
  });

  return new Table({
    rows: linhasTabela,
    // Layout fixo com larguras por coluna: sem ele o Word redistribui as
    // 8 colunas do 5W2H e o texto estoura ou esmaga.
    layout: TableLayoutType.FIXED,
    columnWidths: larguras,
    width: { size: LARGURA_UTIL_TWIPS, type: WidthType.DXA },
    // Margens internas de célula (twips): respiro sem alargar a tabela.
    margins: { top: 40, bottom: 40, left: 100, right: 100 },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: 'B0B0B0' },
      left: { style: BorderStyle.SINGLE, size: 4, color: 'B0B0B0' },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: 'B0B0B0' },
      right: { style: BorderStyle.SINGLE, size: 4, color: 'B0B0B0' },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'B0B0B0' },
      insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'B0B0B0' },
    },
  });
}

/**
 * Converte o corpo (texto puro, já com placeholders resolvidos) em blocos do
 * documento: parágrafos, subtítulos, espaçamentos e tabelas.
 * Linhas "[ ]" (checkbox) viram texto normal.
 */
export function corpoParaBlocos(corpo: string): Array<Paragraph | Table> {
  return estruturarCorpo(corpo).map((bloco) => {
    switch (bloco.tipo) {
      case 'tabela':
        return tabelaDeLinhas(bloco.linhas);
      case 'subtitulo':
        return paragrafoSubtitulo(bloco.texto);
      case 'espaco':
        return new Paragraph({ children: [], spacing: { after: 120 } });
      case 'paragrafo':
      default:
        return paragrafoCorpo(bloco.texto);
    }
  });
}

/**
 * Lê largura e altura de um PNG a partir do cabeçalho IHDR (bytes 16–23,
 * big-endian). Retorna null quando não for um PNG válido — nesse caso o
 * logo é ignorado e o documento sai só com a marca em texto.
 */
export function dimensoesPng(buffer: ArrayBuffer): { width: number; height: number } | null {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 24) return null;
  // Assinatura PNG: 89 50 4E 47 0D 0A 1A 0A.
  if (
    bytes[0] !== 0x89 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x4e ||
    bytes[3] !== 0x47 ||
    bytes[4] !== 0x0d ||
    bytes[5] !== 0x0a ||
    bytes[6] !== 0x1a ||
    bytes[7] !== 0x0a
  ) {
    return null;
  }
  const view = new DataView(buffer);
  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);
  if (!width || !height) return null;
  return { width, height };
}

/**
 * Dimensões de exibição do logo no cabeçalho (px, a 96 dpi): por ALTURA
 * (~30 mm), nunca por largura — o lockup é quase quadrado e por largura
 * ficava com ~5,3 cm de altura. Logos muito largos são limitados também
 * pela largura máxima, encolhendo proporcionalmente.
 */
export function calcularDimensoesLogo(
  larguraOriginal: number,
  alturaOriginal: number,
): { width: number; height: number } {
  if (!larguraOriginal || !alturaOriginal) return { width: 0, height: 0 };
  let height = ALTURA_LOGO_PX;
  let width = Math.max(
    1,
    Math.round((ALTURA_LOGO_PX * larguraOriginal) / alturaOriginal),
  );
  if (width > LARGURA_MAX_LOGO_PX) {
    const fator = LARGURA_MAX_LOGO_PX / width;
    width = LARGURA_MAX_LOGO_PX;
    height = Math.max(1, Math.round(height * fator));
  }
  return { width, height };
}

/**
 * Monta o documento .docx completo e devolve um Blob (client-side).
 * Cabeçalho com a marca e o nome do sistema; título em Verde Floresta;
 * rodapé limpo "Por Trás do Alimento · DD/MM/AAAA · Página N".
 * Página A4 com margens de 2,54 cm (antes saía Letter sem margens).
 *
 * `logo` (opcional): ArrayBuffer de um PNG da marca (lockup). Quando
 * presente e válido, a imagem é inserida no cabeçalho, acima da marca em
 * texto — o texto continua lá como identificação/fallback. Quando ausente
 * ou inválido, o documento é gerado exatamente como antes (só texto).
 *
 * DECISÃO (Onda 2B, §25 de DECISOES-ONDA2.md): o `lockup.png` atual tem
 * ~1 MB (760×766 px) — embuti-lo em cada .docx deixaria todo documento
 * com ~1 MB. Por isso os .docx usam a versão reduzida
 * `logo-lockup-small.png` (~400 px, < 100 KB), buscada por
 * `buscarLogoDocx()` nos pontos de download; se o fetch falhar, o
 * documento sai só com a marca em texto, sem erro para a usuária.
 */
export async function gerarDocx(input: {
  titulo: string;
  corpo: string;
  estab: DocxEstabInput;
  data?: Date;
  logo?: ArrayBuffer;
  /** §99 — linhas de marcação de emissão (selo de rascunho quando
   *  houver, jurisdição + base de competência, normas citadas com
   *  fonte/data, hash SHA-256 + versão do conhecimento), montadas por
   *  services/emissaoLogic.ts. Impressas logo após o título. Sem elas,
   *  o documento sai exatamente como antes. */
  marcacaoEmissao?: string[];
}): Promise<Blob> {
  const data = input.data ?? new Date();
  const { texto } = substituirPlaceholders(input.corpo, input.estab, data);

  const cabecalhoFilhos: Paragraph[] = [];
  const dimensoesLogo = input.logo ? dimensoesPng(input.logo) : null;
  if (input.logo && dimensoesLogo) {
    // Logo por ALTURA (~30 mm), não por largura — ver calcularDimensoesLogo.
    const { width: larguraExibicao, height: alturaExibicao } = calcularDimensoesLogo(
      dimensoesLogo.width,
      dimensoesLogo.height,
    );
    cabecalhoFilhos.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new ImageRun({
            type: 'png',
            data: input.logo,
            transformation: { width: larguraExibicao, height: alturaExibicao },
          }),
        ],
        spacing: { after: 80 },
      }),
    );
  }

  const cabecalho = new Header({
    children: [
      ...cabecalhoFilhos,
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [textoParagrafo(MARCA_CABECALHO, { negrito: true, tamanho: 20 })],
        spacing: { after: 40 },
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [textoParagrafo(MARCA_SISTEMA, { cor: COR_VERDE_MEDIO, tamanho: 20 })],
        spacing: { after: 200 },
      }),
    ],
  });

  const rodape = new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          textoParagrafo(`${MARCA_SISTEMA} · ${formatarDataBR(data)} · Página `, {
            cor: '8C7B6E',
            tamanho: 18, // 9 pt
          }),
          // Campo de numeração de página COM valor em cache (auditoria
          // de UX, F18): SimpleField("PAGE", "1") gera <w:fldSimple>
          // com <w:t>1</w:t> — leitores que não atualizam campos mostram
          // "1" em vez de nada. O Word atualiza o número na abertura.
          new SimpleField('PAGE', '1'),
        ],
      }),
    ],
  });

  const titulo = new Paragraph({
    children: [
      textoParagrafo(input.titulo, {
        negrito: true,
        cor: COR_VERDE_FLORESTA,
        tamanho: 32, // 16 pt
      }),
    ],
    spacing: { before: 240, after: 240 },
  });

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: { font: FONTE_DOCUMENTO, size: 22 },
          paragraph: { spacing: { after: 120 } },
        },
      },
    },
    sections: [
      {
        headers: { default: cabecalho },
        footers: { default: rodape },
        // A4 (11906 × 16838 twips) com margens de 2,54 cm — antes a seção
        // não fixava página nem margens e o documento saía em Letter.
        properties: {
          page: {
            size: { width: PAGINA_A4.largura, height: PAGINA_A4.altura },
            margin: {
              top: MARGENS_PAGINA.top,
              right: MARGENS_PAGINA.right,
              bottom: MARGENS_PAGINA.bottom,
              left: MARGENS_PAGINA.left,
              header: MARGENS_PAGINA.header,
              footer: MARGENS_PAGINA.footer,
            },
          },
        },
        children: [
          titulo,
          // §99: marcação de emissão após o título — o selo de
          // rascunho (primeira linha, quando presente) em destaque
          // terracota/negrito; o restante em nota pequena.
          ...(input.marcacaoEmissao ?? []).map(
            (linha, indice) =>
              new Paragraph({
                children: [
                  textoParagrafo(
                    linha,
                    indice === 0 &&
                      linha.startsWith('Rascunho — em conferência')
                      ? { negrito: true, cor: 'B07A63', tamanho: 22 }
                      : { cor: '6E5E52', tamanho: 18 },
                  ),
                ],
                spacing: { after: 60 },
              }),
          ),
          ...corpoParaBlocos(texto),
        ],
      },
    ],
  });

  return Packer.toBlob(doc);
}

// ---------------------------------------------------------------------------
// Nome de arquivo e versões
// ---------------------------------------------------------------------------

/** Slug: minúsculo, sem acento; espaços e caracteres inválidos viram hífen,
 *  sem hífens duplicados nem nas bordas. */
export function slugificar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/** `AAAA-MM-DD_titulo-do-documento_nome-do-cliente.docx` */
export function nomeArquivoDocx(titulo: string, nomeEstab: string, data?: Date): string {
  const dataArquivo = formatarDataArquivo(data ?? new Date());
  const tituloSlug = slugificar(titulo) || 'documento';
  const estabSlug = slugificar(nomeEstab) || 'cliente';
  return `${dataArquivo}_${tituloSlug}_${estabSlug}.docx`;
}

/** Próxima versão: max+1, ou 1 se não houver versões. */
export function proximaVersao(versoes: number[]): number {
  if (versoes.length === 0) return 1;
  return Math.max(...versoes) + 1;
}

// ---------------------------------------------------------------------------
// Download no navegador
// ---------------------------------------------------------------------------

/** Caminho (public/) da versão reduzida do lockup da marca. */
export const CAMINHO_LOGO_DOCX = '/logo-lockup-small.png';

/**
 * Busca a versão reduzida do lockup para embutir no .docx.
 * Nunca lança: qualquer falha (rede, 404, resposta inválida) devolve
 * `undefined` e o documento é gerado só com a marca em texto, como antes.
 */
export async function buscarLogoDocx(): Promise<ArrayBuffer | undefined> {
  try {
    const resposta = await fetch(CAMINHO_LOGO_DOCX);
    if (!resposta.ok) return undefined;
    return await resposta.arrayBuffer();
  } catch {
    return undefined;
  }
}

export function baixarDocx(blob: Blob, nomeArquivo: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
