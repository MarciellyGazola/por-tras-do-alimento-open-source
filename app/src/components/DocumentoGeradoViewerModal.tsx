// Modal genérico reutilizável — ÚNICO ponto que exibe um documento ou
// planilha gerado (.docx / .xlsx) dentro do sistema (onda do visualizador,
// trabalhador 3 — modelos). Não duplicar este modal em dois lugares:
// ModeloPreviewModal, DocumentosPage e os três pontos de exportação .xlsx
// (checklist, ficha do produto, temperaturas) abrem este mesmo modal.
//
// A renderização em si é do trabalhador 1 (`DocxViewer` /
// `PlanilhaViewer`, branch `onda-visualizador-documentos`): ambos recebem
// a blob: URL e fazem o fetch internamente. Este modal só enquadra o
// viewer no padrão visual do `VisitaPdfModal` (Verde Floresta #1B3A2E /
// Marfim #FAF7F1) e oferece Baixar (o MESMO blob, sem gerar de novo) e
// Fechar. A blob: URL pertence a quem abriu o modal — é criada ao abrir
// e revogada ao fechar (ver `useDocumentoGeradoViewer`); o modal nunca
// revoga nem baixa o arquivo sozinho.
import { useEffect } from 'react';
import { Download, FileText, X } from 'lucide-react';
import { DocxViewer } from './DocxViewer';
import { PlanilhaViewer } from './PlanilhaViewer';

interface DocumentoGeradoViewerModalProps {
  open: boolean;
  titulo: string;
  blobUrl: string | null;
  fileName: string;
  tipo: 'docx' | 'planilha';
  onClose: () => void;
}

export function DocumentoGeradoViewerModal({
  open,
  titulo,
  blobUrl,
  fileName,
  tipo,
  onClose,
}: DocumentoGeradoViewerModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="documento-gerado-viewer-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#1A1A18]/65"
    >
      <div className="w-full max-w-5xl h-[92vh] rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E8D5CC] bg-[#FAF7F1] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-5 h-5 text-[#1B3A2E] shrink-0" />
            <div className="min-w-0">
              <h2
                id="documento-gerado-viewer-title"
                className="text-xl font-semibold text-[#1B3A2E] truncate"
              >
                {titulo}
              </h2>
              <p className="text-xs text-[#8C7B6E] truncate">{fileName}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {blobUrl && (
              <a
                href={blobUrl}
                download={fileName}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar visualização do documento gerado"
              className="p-2 rounded text-[#8C7B6E] hover:text-[#1A1A18] hover:bg-[#EFE4D6]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 bg-[#EFE4D6]/40 overflow-hidden flex flex-col">
          {blobUrl ? (
            tipo === 'docx' ? (
              <DocxViewer url={blobUrl} title={fileName} />
            ) : (
              <PlanilhaViewer url={blobUrl} title={fileName} />
            )
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-sm text-[#6E5E52]">
              Documento não disponível.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
