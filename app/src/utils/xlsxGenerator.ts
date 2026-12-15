// ============================================================================
// Gerador de .xlsx (Onda 3D) — client-side, biblioteca `xlsx` (SheetJS).
// Mesmo padrão do gerador .docx (app/src/utils/docxGenerator.ts):
// `gerarXlsx` devolve o arquivo e `baixarXlsx` dispara o download no
// navegador. A ESTRUTURA das planilhas (abas e linhas) é montada em
// app/src/services/planilhaLogic.ts — este arquivo só escreve o .xlsx.
//
// §88 (11/12/2026): a dependência NÃO vem mais do npm — o `xlsx@0.18.5`
// do registry tinha 2 CVEs high sem fix (CVE-2023-30533, CVE-2024-22363)
// e o SheetJS saiu do npm. O package.json aponta para o tarball oficial
// do CDN do SheetJS (0.20.3, Apache-2.0, zero dependências), caminho
// recomendado pelo próprio fornecedor. API idêntica; export/import e o
// anti-fórmula do §83 seguem iguais (testes em xlsxGenerator.test.ts).
// ExcelJS foi avaliado e descartado: 9 dependências transitivas, API
// assíncrona e só lê .xlsx (perderia .xls/.ods/.csv do visualizador).
//
// LIMITAÇÃO CONHECIDA (verificada em 10/12/2026): a edição Community
// do SheetJS NÃO escreve estilos de célula — o `s` (negrito) aplicado
// nas linhas de cabeçalho é ignorado na escrita. O negrito é aplicado
// mesmo assim (best-effort: um escritor com suporte a estilos o honra)
// e as larguras de coluna (`!cols`) e os valores SÃO escritos e
// conferidos nos testes.
// ============================================================================

import * as XLSX from 'xlsx';

import type { Planilha } from '../services/planilhaLogic';
import { celulaCsvSegura } from '../services/segurancaLogic';

export const XLSX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Nome de aba válido no Excel: no máximo 31 caracteres, sem []:*?/\ */
function nomeAbaValido(nome: string): string {
  const limpo = nome.replace(/[[\]:*?/\\]/g, ' ').trim() || 'Planilha';
  return limpo.slice(0, 31);
}

/**
 * Monta o workbook (SheetJS) a partir da planilha: uma aba por
 * `PlanilhaAba`, com as larguras de coluna e o negrito nas linhas de
 * cabeçalho. Exportado separadamente para os testes conferirem `!cols`
 * e estilos sem precisar reler o arquivo.
 */
export function montarWorkbook(planilha: Planilha): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  for (const aba of planilha.abas) {
    // §83: string começando com =,+,-,@ não vira fórmula na planilha.
    const linhasSeguras = aba.linhas.map((linha) =>
      linha.map((celula) =>
        typeof celula === 'string' && /^[\t\r\n ]*[=+\-@]/.test(celula)
          ? celulaCsvSegura(celula)
          : celula,
      ),
    );
    const ws = XLSX.utils.aoa_to_sheet(linhasSeguras);
    if (aba.largurasColuna && aba.largurasColuna.length > 0) {
      ws['!cols'] = aba.largurasColuna.map((largura) => ({ wch: largura }));
    }
    for (const indiceCabecalho of aba.cabecalhos ?? []) {
      const linha = aba.linhas[indiceCabecalho];
      if (!linha) continue;
      for (let coluna = 0; coluna < linha.length; coluna++) {
        if (linha[coluna] === null || linha[coluna] === undefined) continue;
        const endereco = XLSX.utils.encode_cell({ r: indiceCabecalho, c: coluna });
        const celula = ws[endereco];
        if (celula) {
          celula.s = { font: { bold: true } };
        }
      }
    }
    XLSX.utils.book_append_sheet(wb, ws, nomeAbaValido(aba.nome));
  }
  return wb;
}

/**
 * Gera o arquivo .xlsx e devolve o conteúdo como ArrayBuffer
 * (client-side, sem envio de dado). O chamador cria o Blob e baixa
 * com `baixarXlsx` — ou usa o `nomeArquivo` da planilha.
 */
export function gerarXlsx(planilha: Planilha): ArrayBuffer {
  const wb = montarWorkbook(planilha);
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
}

/** Dispara o download do .xlsx no navegador (mesmo padrão do `baixarDocx`). */
export function baixarXlsx(blob: Blob, nomeArquivo: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
