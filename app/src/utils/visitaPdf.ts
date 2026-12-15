import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Estab, Visita, VisitaStatus } from '../types/domain';
import { sanitizeFileName } from './format';
import {
  buildVisitaNcReportEntries,
  buildVisitaPdfHeaderDateRow,
  contarMedicoesForaDoLimite,
  contarNcs,
  formatTemperatureBR,
  formatTempReference,
  formatTempStatusLabel,
  getVisitaTempStatus,
} from './visitaRules';
import {
  formatarConformidadeChecklist,
  resumoAvaliacaoChecklist,
} from '../services/checklistSegmento';
import {
  normalizarAssinaturaVisita,
  rotuloAssinaturaVisita,
} from '../services/nc5w2hAssinaturaLogic';
import { formatDateBR } from './date';

const COLOR_VERDE: [number, number, number] = [27, 58, 46]; // #1B3A2E
const COLOR_ROSE: [number, number, number] = [176, 122, 99]; // #B07A63
const COLOR_CREME: [number, number, number] = [239, 228, 214]; // #EFE4D6
const COLOR_MARFIM: [number, number, number] = [250, 247, 241]; // #FAF7F1
const COLOR_TEXT: [number, number, number] = [26, 26, 24]; // #1A1A18
const COLOR_MUTED: [number, number, number] = [110, 94, 82]; // #6E5E52
const COLOR_VERMELHO: [number, number, number] = [143, 45, 45]; // #8F2D2D
const COLOR_VERDE_OK: [number, number, number] = [47, 82, 64]; // #2F5240

interface CachedPdfAssets {
  regularB64: string | null;
  boldB64: string | null;
  italicB64: string | null;
  logoDataUrl: string | null;
  logoAspect: number;
}

let assetsPromise: Promise<CachedPdfAssets> | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

async function fetchAsBase64(path: string): Promise<string | null> {
  try {
    const res = await fetch(path);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return arrayBufferToBase64(buf);
  } catch {
    return null;
  }
}

async function loadLogoAsset(): Promise<{ dataUrl: string | null; aspect: number }> {
  try {
    const res = await fetch('/lockup.png');
    if (!res.ok) return { dataUrl: null, aspect: 2.2 };
    const blob = await res.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read lockup.png'));
      reader.readAsDataURL(blob);
    });

    const aspect = await new Promise<number>((resolve) => {
      const img = new Image();
      img.onload = () => {
        resolve(img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 2.2);
      };
      img.onerror = () => resolve(2.2);
      img.src = dataUrl;
    });

    return { dataUrl, aspect };
  } catch {
    return { dataUrl: null, aspect: 2.2 };
  }
}

function getPdfAssets(): Promise<CachedPdfAssets> {
  if (!assetsPromise) {
    assetsPromise = Promise.all([
      fetchAsBase64('/fonts/LiberationSerif-Regular.ttf'),
      fetchAsBase64('/fonts/LiberationSerif-Bold.ttf'),
      fetchAsBase64('/fonts/LiberationSerif-Italic.ttf'),
      loadLogoAsset(),
    ]).then(([regularB64, boldB64, italicB64, logo]) => ({
      regularB64,
      boldB64,
      italicB64,
      logoDataUrl: logo.dataUrl,
      logoAspect: logo.aspect,
    }));
  }
  return assetsPromise;
}

function registerLiberationSerif(doc: jsPDF, assets: CachedPdfAssets): string {
  if (!assets.regularB64) {
    return 'times';
  }
  doc.addFileToVFS('LiberationSerif-Regular.ttf', assets.regularB64);
  doc.addFont('LiberationSerif-Regular.ttf', 'LiberationSerif', 'normal');

  if (assets.boldB64) {
    doc.addFileToVFS('LiberationSerif-Bold.ttf', assets.boldB64);
    doc.addFont('LiberationSerif-Bold.ttf', 'LiberationSerif', 'bold');
  }
  if (assets.italicB64) {
    doc.addFileToVFS('LiberationSerif-Italic.ttf', assets.italicB64);
    doc.addFont('LiberationSerif-Italic.ttf', 'LiberationSerif', 'italic');
  }

  doc.setFont('LiberationSerif', 'normal');
  return 'LiberationSerif';
}

function getLastTableY(doc: jsPDF, fallback: number): number {
  const withTable = doc as jsPDF & { lastAutoTable?: { finalY?: number } };
  return withTable.lastAutoTable?.finalY ?? fallback;
}

function ensureSpace(doc: jsPDF, currentY: number, neededHeight: number): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (currentY + neededHeight > pageHeight - 24) {
    doc.addPage();
    // Conteúdo da nova página começa abaixo da faixa de cabeçalho (0–38 mm),
    // que é redesenhada em todas as páginas ao final da geração.
    return 45;
  }
  return currentY;
}

/** Faixa de cabeçalho do relatório (faixa marfim, linha rosa, logo e título).
 *  Desenhada na página 1 durante a geração e nas páginas 2+ ao final, para
 *  nenhuma página ficar sem cabeçalho. */
function desenharCabecalho(
  doc: jsPDF,
  assets: CachedPdfAssets,
  fontFamily: string,
  pageWidth: number,
  marginX: number,
): void {
  doc.setFillColor(...COLOR_MARFIM);
  doc.rect(0, 0, pageWidth, 38, 'F');
  doc.setDrawColor(...COLOR_ROSE);
  doc.setLineWidth(0.6);
  doc.line(marginX, 38, pageWidth - marginX, 38);

  if (assets.logoDataUrl) {
    const logoHeight = 20;
    const logoWidth = Math.min(54, logoHeight * assets.logoAspect);
    doc.addImage(assets.logoDataUrl, 'PNG', marginX, 9, logoWidth, logoHeight);
  }

  doc.setFont(fontFamily, 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...COLOR_VERDE);
  doc.text('RELATÓRIO DE VISITA TÉCNICA', pageWidth - marginX, 15, { align: 'right' });

  doc.setFont(fontFamily, 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLOR_MUTED);
  doc.text('Por Trás do Alimento — Consultoria de Alimentos & RT', pageWidth - marginX, 21.5, {
    align: 'right',
  });
  doc.text('Marcielly Borba Gazola · Médica Veterinária · CRMV-RS 25.629', pageWidth - marginX, 27, {
    align: 'right',
  });
  doc.text('Frederico Westphalen/RS', pageWidth - marginX, 32.5, { align: 'right' });
}

/**
 * Onda de aprimoramento geral — parte 2, #9 (GoAudits: "PDF automático ao
 * concluir"): o relatório em PDF é oferecido no momento em que a visita é
 * concluída — não só no botão "Gerar PDF" da lista de visitas. Só dispara
 * na transição para 'Concluída': editar uma visita já concluída não
 * reabre o PDF, e visita em rascunho nunca oferece. `null` = visita nova.
 */
export function deveOferecerPdfAoConcluir(
  statusAnterior: VisitaStatus | null,
  statusNovo: VisitaStatus,
): boolean {
  return statusNovo === 'Concluída' && statusAnterior !== 'Concluída';
}

/**
 * Generates the formatted Technical Visit Report PDF (Contract Section 4 & Onda 1 item 6):
 * - Official logo `lockup.png` in header
 * - Embedded Liberation Serif font
 * - Filled Responsável field
 * - Clean institutional footer ONLY (no internal review banners)
 * - Client acknowledgment box explicitly marked "Texto de ciência a revisar pela Marci antes do uso"
 */
export async function generateVisitaPdfBlobUrl(
  visita: Visita,
  estab: Estab
): Promise<{ url: string; fileName: string }> {
  const assets = await getPdfAssets();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const fontFamily = registerLiberationSerif(doc, assets);

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;

  // ---- Header Band (página 1; páginas 2+ recebem a mesma faixa ao final) ----
  desenharCabecalho(doc, assets, fontFamily, pageWidth, marginX);

  let y = 45;

  // ---- Client & Visit Summary Box ----
  const responsavelText = estab.responsavel?.trim() || 'Não informado no cadastro';
  const enderecoCompleto =
    [estab.endereco, estab.cidade].filter(Boolean).join(' · ') || 'Não informado';
  // Recalculado dos itens, com N/A fora do denominador e o
  // denominador explícito — o pct gravado pode ser legado e o antigo
  // "x de y avaliados" incluía N/A ao lado do %.
  const conformidadeText = formatarConformidadeChecklist(
    resumoAvaliacaoChecklist(visita.itens)
  );
  const ncEntries = buildVisitaNcReportEntries(visita);
  // Onda §62: unidade única "NC registrada" (contarNcs); medições de
  // temperatura fora do limite são outra unidade, exibidas à parte —
  // a lista da seção 3 continua incluindo as temperaturas.
  const ncsRegistradas = contarNcs(visita);
  const medicoesForaDoLimite = contarMedicoesForaDoLimite(visita.temps);

  doc.setFillColor(...COLOR_VERDE);
  doc.rect(marginX, y, contentWidth, 7.5, 'F');
  doc.setFont(fontFamily, 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(250, 247, 241);
  doc.text('IDENTIFICAÇÃO DO ESTABELECIMENTO E DA VISITA', marginX + 3, y + 5.1);
  y += 7.5;

  autoTable(doc, {
    startY: y,
    margin: { top: 45, left: marginX, right: marginX },
    theme: 'grid',
    styles: {
      font: fontFamily,
      fontSize: 9.2,
      cellPadding: 2.6,
      textColor: COLOR_TEXT,
      lineColor: [216, 198, 184],
      lineWidth: 0.2,
    },
    body: [
      ['Estabelecimento', `${estab.nome}${estab.razao ? ` (${estab.razao})` : ''}`],
      ['CNPJ', estab.cnpj || 'Não informado'],
      ['Segmento', estab.segmento || 'Não informado'],
      ['Endereço / Cidade', enderecoCompleto],
      ['Responsável pelo estabelecimento', responsavelText],
      ['Contato', estab.contato || 'Não informado'],
      buildVisitaPdfHeaderDateRow(visita),
      [
        'Setores avaliados',
        visita.setores.length > 0 ? visita.setores.join(', ') : 'Não especificado',
      ],
      [
        'Resumo técnico',
        `Conformidade: ${conformidadeText}  ·  Não conformidades registradas: ${ncsRegistradas}` +
          (medicoesForaDoLimite > 0
            ? `  ·  Medições fora do limite: ${medicoesForaDoLimite}`
            : ''),
      ],
    ],
    columnStyles: {
      0: { cellWidth: 58, fontStyle: 'bold', fillColor: COLOR_MARFIM, textColor: COLOR_VERDE },
      1: { cellWidth: contentWidth - 58 },
    },
  });

  y = getLastTableY(doc, y) + 7;

  // ---- Section 1: BPF / Technical Verification Items ----
  if (visita.itens.length > 0) {
    y = ensureSpace(doc, y, 26);
    doc.setFont(fontFamily, 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...COLOR_VERDE);
    doc.text('1. Itens verificados em Boas Práticas', marginX, y);
    y += 3;

    autoTable(doc, {
      startY: y,
      margin: { top: 45, left: marginX, right: marginX },
      theme: 'grid',
      styles: {
        font: fontFamily,
        fontSize: 8.6,
        cellPadding: 2.3,
        textColor: COLOR_TEXT,
        lineColor: [216, 198, 184],
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: COLOR_CREME,
        textColor: COLOR_VERDE,
        fontStyle: 'bold',
      },
      head: [['Setor', 'Item avaliado', 'Situação', 'Observação']],
      body: visita.itens.map((item) => [
        item.setor,
        item.descricao,
        item.situacao === 'C'
          ? 'Conforme'
          : item.situacao === 'NC'
            ? 'Não conforme'
            : item.situacao === 'NE'
              ? 'Não avaliado'
              : 'N.A.',
        item.obs || '—',
      ]),
      columnStyles: {
        0: { cellWidth: 34 },
        1: { cellWidth: 74 },
        2: { cellWidth: 24, halign: 'center' },
        3: { cellWidth: contentWidth - 132 },
      },
      didParseCell(hookData) {
        if (hookData.section === 'body' && hookData.column.index === 2) {
          const val = String(hookData.cell.raw ?? '');
          if (val === 'Não conforme') {
            hookData.cell.styles.textColor = COLOR_VERMELHO;
            hookData.cell.styles.fontStyle = 'bold';
          } else if (val === 'Conforme') {
            hookData.cell.styles.textColor = COLOR_VERDE_OK;
            hookData.cell.styles.fontStyle = 'bold';
          }
        }
      },
    });

    y = getLastTableY(doc, y) + 7;
  }

  // ---- Section 2: Temperature Measurements (Single Value vs Local Reference Limit) ----
  if (visita.temps.length > 0) {
    y = ensureSpace(doc, y, 26);
    doc.setFont(fontFamily, 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...COLOR_VERDE);
    doc.text('2. Medições de temperatura', marginX, y);
    y += 3;

    autoTable(doc, {
      startY: y,
      margin: { top: 45, left: marginX, right: marginX },
      theme: 'grid',
      styles: {
        font: fontFamily,
        fontSize: 8.6,
        cellPadding: 2.3,
        textColor: COLOR_TEXT,
        lineColor: [216, 198, 184],
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: COLOR_CREME,
        textColor: COLOR_VERDE,
        fontStyle: 'bold',
      },
      head: [['Ponto / Equipamento', 'Medido', 'Limite de ref.', 'Norma de origem', 'Situação']],
      body: visita.temps.map((t) => {
        const status = getVisitaTempStatus(t);
        return [
          t.obs ? `${t.local}\n(${t.obs})` : t.local,
          formatTemperatureBR(t.valorMedido),
          formatTempReference(t.operador, t.limiteRef),
          t.normaOrigem?.trim() || 'Não informada',
          formatTempStatusLabel(status),
        ];
      }),
      columnStyles: {
        0: { cellWidth: 46 },
        1: { cellWidth: 21, halign: 'right', fontStyle: 'bold' },
        2: { cellWidth: 25, halign: 'center' },
        3: { cellWidth: contentWidth - 116 },
        4: { cellWidth: 24, halign: 'center' },
      },
      didParseCell(hookData) {
        if (hookData.section === 'body' && hookData.column.index === 4) {
          const val = String(hookData.cell.raw ?? '');
          hookData.cell.styles.fontStyle = 'bold';
          if (val === 'Conforme') {
            hookData.cell.styles.textColor = COLOR_VERDE_OK;
          } else if (val === 'Não conforme') {
            hookData.cell.styles.textColor = COLOR_VERMELHO;
          } else {
            hookData.cell.styles.textColor = COLOR_ROSE;
          }
        }
      },
    });

    y = getLastTableY(doc, y) + 7;
  }

  // ---- Section 3: Non-Conformities and Action Plan ----
  y = ensureSpace(doc, y, 24);
  doc.setFont(fontFamily, 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...COLOR_VERDE);
  doc.text('3. Não conformidades e plano de ação', marginX, y);
  y += 3;

  if (ncEntries.length === 0) {
    y += 4;
    doc.setFont(fontFamily, 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLOR_VERDE_OK);
    doc.text('Nenhuma não conformidade registrada durante esta visita técnica.', marginX, y);
    y += 7;
  } else {
    autoTable(doc, {
      startY: y,
      margin: { top: 45, left: marginX, right: marginX },
      theme: 'grid',
      styles: {
        font: fontFamily,
        fontSize: 8.6,
        cellPadding: 2.3,
        textColor: COLOR_TEXT,
        lineColor: [216, 198, 184],
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: COLOR_CREME,
        textColor: COLOR_VERDE,
        fontStyle: 'bold',
      },
      head: [['Setor', 'Item / Não conformidade', 'Observação', 'Plano de ação']],
      body: ncEntries.map((entry) => [
        entry.setor,
        entry.item,
        entry.observacao,
        entry.planoAcao ||
          'Ação corretiva: ____________________\nPrazo: ____/____/______\nResp.: ______________',
      ]),
      columnStyles: {
        0: { cellWidth: 32 },
        1: { cellWidth: 56 },
        2: { cellWidth: 40 },
        3: { cellWidth: contentWidth - 128 },
      },
    });
    y = getLastTableY(doc, y) + 7;
  }

  // ---- Section 4: General Technical Observations ----
  if (visita.obs?.trim()) {
    y = ensureSpace(doc, y, 24);
    doc.setFont(fontFamily, 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...COLOR_VERDE);
    doc.text('4. Observações e recomendações técnicas', marginX, y);
    y += 5;

    doc.setFont(fontFamily, 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLOR_TEXT);
    const wrappedObs = doc.splitTextToSize(visita.obs.trim(), contentWidth);
    // Linha a linha, com checagem de página — observações longas não podem
    // invadir o rodapé (antes o bloco inteiro era desenhado de uma vez).
    const alturaLinhaObs = 4.6;
    for (const linhaObs of wrappedObs) {
      if (y + alturaLinhaObs > pageHeight - 24) {
        doc.addPage();
        y = 45;
      }
      doc.text(linhaObs, marginX, y);
      y += alturaLinhaObs;
    }
    y += 6;
  }

  // ---- Section 5: Client Acknowledgment (explicitly marked for Marci's review before use) ----
  // Assinatura/recusa/ausência registrada entra como fato no bloco:
  // recusa/ausência NÃO sai com linha de assinatura do cliente como
  // se tivesse assinado — quem assina à direita é a testemunha.
  const assinatura = normalizarAssinaturaVisita(visita.assinatura);
  const cienciaTitulo =
    assinatura?.situacao === 'recusada'
      ? 'Ciência do estabelecimento — assinatura recusada (registro da RT)'
      : assinatura?.situacao === 'ausente'
        ? 'Ciência do estabelecimento — responsável ausente (registro da RT)'
        : 'Ciência do estabelecimento — Texto a revisar pela Marci antes do uso';
  const cienciaTexto =
    assinatura &&
    (assinatura.situacao === 'recusada' || assinatura.situacao === 'ausente')
      ? `${rotuloAssinaturaVisita(assinatura)}. Registro feito pela responsável técnica no ato da visita; as verificações, medições e prazos descritos neste relatório permanecem os registrados.`
      : 'Declaro estar ciente das verificações realizadas, das medições registradas e das orientações descritas neste relatório de visita técnica, comprometendo-me a acompanhar o cumprimento das adequações nos prazos acordados. (Texto de ciência a revisar pela Marci antes do uso.)' +
        (assinatura?.situacao === 'assinada'
          ? ` ${rotuloAssinaturaVisita(assinatura)}.`
          : '');
  doc.setFont(fontFamily, 'italic');
  doc.setFontSize(8.7);
  const cienciaLines = doc.splitTextToSize(cienciaTexto, contentWidth - 8);
  const cienciaBoxHeight = Math.max(24, 12 + cienciaLines.length * 4.4);

  y = ensureSpace(doc, y, cienciaBoxHeight + 30);
  doc.setFillColor(...COLOR_MARFIM);
  doc.setDrawColor(...COLOR_ROSE);
  doc.setLineWidth(0.35);
  doc.roundedRect(marginX, y, contentWidth, cienciaBoxHeight, 1.5, 1.5, 'FD');

  doc.setFont(fontFamily, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLOR_VERDE);
  doc.text(cienciaTitulo, marginX + 4, y + 6);

  doc.setFont(fontFamily, 'italic');
  doc.setFontSize(8.7);
  doc.setTextColor(...COLOR_TEXT);
  doc.text(cienciaLines, marginX + 4, y + 11.5);

  y += cienciaBoxHeight + 14;

  // ---- Signature Lines ----
  const sigWidth = (contentWidth - 16) / 2;
  const rightSigX = marginX + sigWidth + 16;

  doc.setDrawColor(...COLOR_MUTED);
  doc.setLineWidth(0.3);
  doc.line(marginX, y, marginX + sigWidth, y);
  doc.line(rightSigX, y, rightSigX + sigWidth, y);

  // Linha da direita conforme o registro: quem assinou; na recusa/
  // ausência, a testemunha (nunca o recusante como se assinasse);
  // sem registro, o responsável do cadastro (comportamento anterior).
  const direitaNome =
    assinatura?.situacao === 'assinada'
      ? (assinatura.nome ?? responsavelText)
      : assinatura
        ? (assinatura.testemunha ?? 'Testemunha')
        : responsavelText;
  const direitaSub =
    assinatura?.situacao === 'assinada'
      ? `${assinatura.cargo ? `${assinatura.cargo} · ` : ''}Responsável — ${estab.nome} · assinado em ${formatDateBR(assinatura.em)}`
      : assinatura
        ? `Testemunha do registro de ${assinatura.situacao === 'recusada' ? 'recusa' : 'ausência'} em ${formatDateBR(assinatura.em)}`
        : `Responsável — ${estab.nome}`;

  doc.setFont(fontFamily, 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLOR_VERDE);
  doc.text('Marcielly Borba Gazola', marginX + sigWidth / 2, y + 4.8, { align: 'center' });
  doc.text(direitaNome, rightSigX + sigWidth / 2, y + 4.8, { align: 'center' });

  doc.setFont(fontFamily, 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...COLOR_MUTED);
  doc.text(
    'Médica Veterinária · CRMV-RS 25.629',
    marginX + sigWidth / 2,
    y + 9.2,
    { align: 'center' }
  );
  const direitaSubLines = doc.splitTextToSize(direitaSub, sigWidth);
  doc.text(direitaSubLines, rightSigX + sigWidth / 2, y + 9.2, {
    align: 'center',
  });

  // ---- Clean Institutional Footer on Every Page (NO internal review text) ----
  // ---- Header Band on pages 2+ (same band as page 1) ----
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    if (p > 1) {
      desenharCabecalho(doc, assets, fontFamily, pageWidth, marginX);
    }
    doc.setDrawColor(220, 204, 192);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageHeight - 14, pageWidth - marginX, pageHeight - 14);

    doc.setFont(fontFamily, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_MUTED);
    doc.text(
      'Por Trás do Alimento · Marcielly Borba Gazola · CRMV-RS 25.629 · Frederico Westphalen/RS',
      marginX,
      pageHeight - 9
    );
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - marginX, pageHeight - 9, {
      align: 'right',
    });
  }

  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const safeClient = sanitizeFileName(estab.nome).slice(0, 40) || 'cliente';
  const fileName = `Relatorio_Visita_${safeClient}_${visita.data}.pdf`;

  return { url, fileName };
}
