import { Download, FileText, X } from 'lucide-react';
import { PdfCanvasViewer } from './PdfCanvasViewer';

interface VisitaPdfModalProps {
  open: boolean;
  title: string;
  subtitle: string;
  pdfUrl: string | null;
  fileName: string;
  generating: boolean;
  error: string | null;
  onClose: () => void;
}

export function VisitaPdfModal({
  open,
  title,
  subtitle,
  pdfUrl,
  fileName,
  generating,
  error,
  onClose,
}: VisitaPdfModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="visita-pdf-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#1A1A18]/65"
    >
      <div className="w-full max-w-5xl h-[92vh] rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E8D5CC] bg-[#FAF7F1] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-5 h-5 text-[#1B3A2E] shrink-0" />
            <div className="min-w-0">
              <h2
                id="visita-pdf-title"
                className="text-xl font-semibold text-[#1B3A2E] truncate"
              >
                {title}
              </h2>
              <p className="text-xs text-[#8C7B6E] truncate">{subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {pdfUrl && (
              <a
                href={pdfUrl}
                download={fileName}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar PDF</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar pré-visualização do relatório PDF"
              className="p-2 rounded text-[#8C7B6E] hover:text-[#1A1A18] hover:bg-[#EFE4D6]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 bg-[#EFE4D6]/40 overflow-hidden flex flex-col">
          {generating ? (
            <div className="flex-1 flex items-center justify-center p-8 text-sm text-[#6E5E52]">
              Gerando relatório PDF diagramado (Liberation Serif)...
            </div>
          ) : error ? (
            <div className="flex-1 flex items-center justify-center p-8">
              <div className="max-w-md p-4 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]">
                {error}
              </div>
            </div>
          ) : pdfUrl ? (
            <div className="flex-1 min-h-0 p-4 flex">
              <PdfCanvasViewer url={pdfUrl} title={fileName} />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
