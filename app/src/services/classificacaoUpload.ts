// ============================================================================
// CLASSIFICAÇÃO NO UPLOAD — caminho único de decisão para classificar um
// arquivo enviado (upload ou botão manual "Classificar conteúdo").
// CONTRATO (v1.5) §3 regra 1; DECISOES-ONDA2 §33 (classificação sob
// demanda, já fechada); PLANO-ONDA3 §4. A decisão em si vive em
// decidirClassificacao (classificacaoLogic.ts) — aqui só se orquestra:
// PDF → leitura local → decisão; não-PDF e falha de leitura → fila
// "A revisar" com o motivo correspondente. NENHUM dado real de cliente
// em testes — só textos fictícios de calibracaoClassificacao.ts.
//
// Caminho Gemini DESLIGADO (portão (d) do contrato — só vira true após
// a cláusula LGPD assinada; ver classificacaoConfig.ts): não existe
// chamada a Gemini aqui; a fonte é sempre 'local'. Ponto de extensão:
// quando o portão cair, o provedor Gemini entra como alternativa de
// leitura para o que o leitor local não lê (imagens/escaneados), nunca
// recebendo ASO (DECISOES-ONDA2 §29 Q8).
// ============================================================================

import {
  decidirClassificacao,
  extrairValidadeDocumento,
  type DocumentoLido,
} from './classificacaoLogic';
import type { FonteLeitura } from '../types/domain';

export interface EntradaClassificacaoUpload {
  arquivo: Blob;
  /** MIME do arquivo (pode ser null quando desconhecido — ex.: anexo
   *  antigo sem tipo gravado); a extensão do nome é o outro critério. */
  tipo: string | null;
  nome: string;
  cnpjCliente: string;
  /** Data de referência para a checagem de validade; padrão = hoje. */
  hoje?: Date;
}

export type ResultadoClassificacaoUpload =
  | {
      tipo: 'marcarTem';
      chave: string;
      confianca: number;
      /** Validade extraída do texto (AAAA-MM-DD) ou null quando o
       *  documento não traz data em contexto de validade. */
      validade: string | null;
    }
  | {
      tipo: 'aRevisar';
      classificacaoSugerida: string | null;
      confianca: number | null;
      trechoLido: string | null;
      motivo: string;
      fonteLeitura: FonteLeitura;
    };

/** Leitor de documento injetável: o padrão é o leitor local de PDF
 *  (lerPdfLocal, que nunca lança); nos testes usa-se um leitor falso
 *  que devolve um DocumentoLido a partir de texto. */
export type LeitorDocumento = (arquivo: Blob) => Promise<DocumentoLido>;

/** Leitor padrão (lerPdfLocal) carregado sob demanda: o import estático
 *  de leitorDocumento puxaria o worker do pdfjs-dist via `?url` (idioma
 *  do Vite), que o tsx/Node não resolve — e este módulo precisa ser
 *  importável nos testes. No navegador o import dinâmico resolve
 *  normalmente e o módulo fica em cache nas chamadas seguintes. */
async function lerPdfLocalPadrao(arquivo: Blob): Promise<DocumentoLido> {
  const { lerPdfLocal } = await import('./leitorDocumento');
  return lerPdfLocal(arquivo);
}

function ehPdf(tipo: string | null, nome: string): boolean {
  return tipo === 'application/pdf' || nome.toLowerCase().endsWith('.pdf');
}

function ehDocx(tipo: string | null, nome: string): boolean {
  return (
    tipo ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    nome.toLowerCase().endsWith('.docx')
  );
}

function paraRevisao(
  motivo: string,
  classificacaoSugerida: string | null = null,
  confianca: number | null = null,
  trechoLido: string | null = null,
  fonteLeitura: FonteLeitura = 'local',
): ResultadoClassificacaoUpload {
  return {
    tipo: 'aRevisar',
    classificacaoSugerida,
    confianca,
    trechoLido,
    motivo,
    fonteLeitura,
  };
}

export async function classificarArquivoEnviado(
  input: EntradaClassificacaoUpload,
  lerDocumento: LeitorDocumento = lerPdfLocalPadrao,
): Promise<ResultadoClassificacaoUpload> {
  // Não-PDF (imagem, Word etc.): o leitor local só lê PDF com texto —
  // vai direto para a fila, sem chamar o leitor. O .docx tem motivo
  // próprio, para a RT saber que não é imagem e que o arquivo pode ser
  // aberto no visualizador.
  if (!ehPdf(input.tipo, input.nome)) {
    if (ehDocx(input.tipo, input.nome)) {
      return paraRevisao('documento_word_sem_leitura_local');
    }
    return paraRevisao('imagem_sem_leitura_local');
  }

  let doc: DocumentoLido;
  try {
    doc = await lerDocumento(input.arquivo);
  } catch {
    // lerPdfLocal nunca lança, mas um leitor injetado pode: ilegível.
    return paraRevisao('ilegivel');
  }

  const resultado = decidirClassificacao({
    doc,
    cnpjCliente: input.cnpjCliente,
    hoje: input.hoje,
  });

  if (resultado.decisao === 'marcarTem' && resultado.chaveSugerida) {
    return {
      tipo: 'marcarTem',
      chave: resultado.chaveSugerida,
      // 'marcarTem' só ocorre com confiança >= 0,90 (nunca null);
      // o fallback é defensivo, para satisfazer o tipo.
      confianca: resultado.confianca ?? 0.9,
      validade: extrairValidadeDocumento(doc.texto),
    };
  }

  // 'aRevisar' e 'semItem' geram entrada na fila: 'semItem' chega aqui
  // com sugestão null e motivo 'sem_item_correspondente' (decidir
  // Classificacao já devolve assim), para a RT ver e decidir.
  return paraRevisao(
    resultado.motivo,
    resultado.chaveSugerida,
    resultado.confianca,
    resultado.trecho,
    doc.fonte,
  );
}
