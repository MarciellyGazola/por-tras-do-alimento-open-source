import { MAX_FILE_SIZE_BYTES } from '../types/domain';
import { sanitizeFileName } from './format';
import { magicBytesConferem } from '../services/segurancaLogic';

export const MAX_IMAGE_DIMENSION = 1600;
export const JPEG_QUALITY = 0.8;
export const WEBP_QUALITY = 0.82;

export type FormatoSaidaImagem = 'image/webp' | 'image/jpeg';

/**
 * §100 onda 6 — decisão pura do formato de saída da foto.
 * WebP quando o navegador sabe codificar (menor, mantém transparência);
 * JPEG como fallback universal. A re-codificação por canvas é o que
 * REMOVE EXIF/GPS: o arquivo novo nasce só dos pixels desenhados, sem
 * metadado do original — foto de campo não carrega localização do
 * aparelho para o anexo do cliente.
 */
export function decidirFormatoSaida(suportaWebp: boolean): {
  mime: FormatoSaidaImagem;
  extensao: 'webp' | 'jpg';
  qualidade: number;
  /** Fundo branco só no JPEG (sem alfa); WebP preserva transparência. */
  fundoBranco: boolean;
} {
  return suportaWebp
    ? { mime: 'image/webp', extensao: 'webp', qualidade: WEBP_QUALITY, fundoBranco: false }
    : { mime: 'image/jpeg', extensao: 'jpg', qualidade: JPEG_QUALITY, fundoBranco: true };
}

/** Dimensões alvo puras: teto no maior lado, proporção mantida, sem ampliar. */
export function dimensoesAlvo(
  largura: number,
  altura: number,
  maximo: number = MAX_IMAGE_DIMENSION
): { largura: number; altura: number; reduziu: boolean } {
  const w = Math.max(1, Math.round(largura) || 1);
  const h = Math.max(1, Math.round(altura) || 1);
  if (w <= maximo && h <= maximo) return { largura: w, altura: h, reduziu: false };
  const escala = maximo / Math.max(w, h);
  return {
    largura: Math.max(1, Math.round(w * escala)),
    altura: Math.max(1, Math.round(h * escala)),
    reduziu: true,
  };
}

/** Nome de saída puro: base sanitizada + extensão do formato decidido. */
export function nomeArquivoSaida(nomeOriginal: string, extensao: string): string {
  const base = sanitizeFileName(nomeOriginal.replace(/\.[^.]+$/, '')) || 'imagem';
  return `${base}.${extensao}`;
}

/**
 * O canvas deste navegador codifica WebP de verdade? Alguns devolvem PNG
 * silenciosamente — só confia se o data URL declarar image/webp.
 */
export function canvasSuportaWebp(
  criarCanvas: () => { width: number; height: number; toDataURL(tipo: string): string } = () =>
    document.createElement('canvas')
): boolean {
  try {
    const canvas = criarCanvas();
    canvas.width = 1;
    canvas.height = 1;
    return canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
}

export const DOCX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  DOCX_MIME_TYPE,
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export interface PreparedUploadFile {
  file: File;
  originalBytes: number;
  finalBytes: number;
  wasCompressed: boolean;
}

/**
 * Validates file type & 50 MB limit.
 * Compresses images in-browser (max 1600px on longest side, WebP 0.82
 * com fallback JPEG 0.8 — §100 onda 6). Toda imagem é RE-CODIFICADA
 * por canvas, mesmo pequena: é isso que remove EXIF/GPS do original.
 * Keeps PDFs and Word (.docx) untouched in original format up to 50 MB —
 * o .docx entra para poder ser aberto no visualizador de documentos; a
 * leitura automática de conteúdo continua sendo só de PDF com texto.
 */
export async function prepareFileForUpload(inputFile: File): Promise<PreparedUploadFile> {
  const mime = inputFile.type || inferMimeFromName(inputFile.name);
  // §83: conteúdo confere com o tipo? (exe renomeado .pdf não passa)
  const cabeca = new Uint8Array(await inputFile.slice(0, 16).arrayBuffer());
  if (ALLOWED_MIME_TYPES.has(mime) && !magicBytesConferem(mime, cabeca)) {
    throw new Error(
      'O conteúdo do arquivo não corresponde ao formato declarado. Envie o arquivo original (PDF, Word .docx ou imagem).'
    );
  }
  if (!ALLOWED_MIME_TYPES.has(mime)) {
    throw new Error(
      'Formato não permitido. Envie apenas PDF, Word (.docx) ou imagem (JPEG, PNG ou WebP).'
    );
  }

  if (mime === 'application/pdf' || mime === DOCX_MIME_TYPE) {
    if (inputFile.size > MAX_FILE_SIZE_BYTES) {
      throw new Error(
        `O arquivo ${mime === 'application/pdf' ? 'PDF' : 'Word'} excede o limite máximo de 50 MB.`
      );
    }
    return {
      file: inputFile,
      originalBytes: inputFile.size,
      finalBytes: inputFile.size,
      wasCompressed: false,
    };
  }

  if (inputFile.size > 25 * 1024 * 1024) {
    throw new Error('Imagem maior que 25 MB. Reduza a imagem antes de enviar.');
  }
  // Image path: resize to max 1600px, JPEG 0.8
  const compressed = await compressImageInBrowser(inputFile);
  if (compressed.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('A imagem comprimida excede o limite máximo de 50 MB.');
  }

  return {
    file: compressed,
    originalBytes: inputFile.size,
    finalBytes: compressed.size,
    wasCompressed: true,
  };
}

export function inferMimeFromName(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.docx')) return DOCX_MIME_TYPE;
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return '';
}

async function compressImageInBrowser(file: File): Promise<File> {
  const imageUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
      el.src = imageUrl;
    });

    const alvo = dimensoesAlvo(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = alvo.largura;
    canvas.height = alvo.altura;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Navegador sem suporte a compressão de imagem.');
    }

    // §100 onda 6: desenhar os pixels num canvas novo e re-codificar é
    // o que descarta EXIF/GPS/orientação do arquivo original. WebP se
    // o navegador codifica de verdade; senão JPEG (fundo branco p/ PNG
    // transparente achatar limpo).
    const formato = decidirFormatoSaida(canvasSuportaWebp());
    if (formato.fundoBranco) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, alvo.largura, alvo.altura);
    }
    ctx.drawImage(img, 0, 0, alvo.largura, alvo.altura);

    const codificar = (mime: string, qualidade: number) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, qualidade));

    let blob = await codificar(formato.mime, formato.qualidade);
    let saida = formato;
    // Fallback honesto: pediu WebP e veio outro tipo (ou nada) → JPEG.
    if (!blob || blob.type !== formato.mime) {
      if (formato.mime === 'image/jpeg') blob = null;
      else {
        saida = decidirFormatoSaida(false);
        // JPEG não tem alfa: fundo branco atrás do que já foi desenhado.
        ctx.globalCompositeOperation = 'destination-over';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, alvo.largura, alvo.altura);
        ctx.globalCompositeOperation = 'source-over';
        blob = await codificar(saida.mime, saida.qualidade);
      }
    }
    if (!blob) {
      throw new Error('Falha ao comprimir imagem.');
    }

    return new File([blob], nomeArquivoSaida(file.name, saida.extensao), {
      type: saida.mime,
      lastModified: Date.now(),
    });
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}
