// ============================================================================
// LEITOR LOCAL DE PDF — camada 1 da leitura de documentos
// CONTRATO (v1.5) §5; PLANO-ONDA3 §4: leitura de PDF nativo 100% no
// navegador, sem envio de dado — contingência (plano B) da classificação
// por IA, e caminho de construção enquanto o portão (d) da LGPD não cai.
// Imagens/escaneados (sem texto extraível) devolvem texto vazio e o
// chamador manda o documento para "a revisar" como ilegível.
// Não lança erro: qualquer falha de leitura devolve um DocumentoLido vazio.
// ============================================================================

import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { DocumentoLido } from './classificacaoLogic';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const DOCUMENTO_VAZIO: DocumentoLido = {
  texto: '',
  paginas: 0,
  paginasComTexto: 0,
  fonte: 'local',
};

export async function lerPdfLocal(arquivo: Blob | ArrayBuffer): Promise<DocumentoLido> {
  try {
    const dados = arquivo instanceof Blob ? await arquivo.arrayBuffer() : arquivo;
    const pdf = await pdfjsLib.getDocument({ data: dados }).promise;
    const paginas = pdf.numPages;
    const textosPorPagina: string[] = [];
    let paginasComTexto = 0;
    for (let i = 1; i <= paginas; i++) {
      const pagina = await pdf.getPage(i);
      const conteudo = await pagina.getTextContent();
      const textoPagina = conteudo.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (textoPagina.length > 0) paginasComTexto++;
      textosPorPagina.push(textoPagina);
    }
    return {
      texto: textosPorPagina.join('\n'),
      paginas,
      paginasComTexto,
      fonte: 'local',
    };
  } catch {
    return { ...DOCUMENTO_VAZIO };
  }
}
