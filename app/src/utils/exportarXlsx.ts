// Onda 3D — cola entre a montagem da planilha (planilhaLogic.ts) e o
// gerador .xlsx (utils/xlsxGenerator.ts). PLANO-ONDA3 §3.4;
// DECISOES-ONDA2 §29 (Q10).
//
// A API real do gerador divergiu do combinado na tarefa: `gerarXlsx`
// devolve ArrayBuffer (não Blob) — o Blob é montado aqui, sem reescrever
// o arquivo do outro trabalhador. Lança Error amigável em caso de falha
// para a tela exibir sem travar.
import { baixarXlsx, gerarXlsx, XLSX_MIME_TYPE } from './xlsxGenerator';
import type { Planilha } from '../services/planilhaLogic';

export function exportarPlanilhaXlsx(planilha: Planilha): void {
  try {
    const { blob, nomeArquivo } = gerarBlobPlanilhaXlsx(planilha);
    baixarXlsx(blob, nomeArquivo);
  } catch {
    throw new Error('Não foi possível gerar o arquivo .xlsx. Tente novamente.');
  }
}

/**
 * Onda do visualizador (trabalhador 3 — modelos): gera o .xlsx e devolve
 * o Blob + nome do arquivo SEM baixar — o chamador abre o
 * `DocumentoGeradoViewerModal` (tipo 'planilha') com esse blob e o botão
 * Baixar do modal baixa o mesmo arquivo. O download continua sendo o
 * `exportarPlanilhaXlsx` acima, que usa este mesmo helper: gerar e
 * baixar passam pelo mesmo caminho, sem duplicar a montagem da planilha.
 */
export function gerarBlobPlanilhaXlsx(planilha: Planilha): {
  blob: Blob;
  nomeArquivo: string;
} {
  try {
    const buffer = gerarXlsx(planilha);
    return {
      blob: new Blob([buffer], { type: XLSX_MIME_TYPE }),
      nomeArquivo: planilha.nomeArquivo,
    };
  } catch {
    throw new Error('Não foi possível gerar o arquivo .xlsx. Tente novamente.');
  }
}
