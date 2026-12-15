import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, AlertTriangle } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfCanvasViewerProps {
  url: string;
  title: string;
}

export function PdfCanvasViewer({ url, title }: PdfCanvasViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1.25);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let loadedDoc: pdfjsLib.PDFDocumentProxy | null = null;

    setLoading(true);
    setError(null);
    setPageNumber(1);
    setNumPages(0);
    setPdfDoc(null);

    const task = pdfjsLib.getDocument({ url });
    task.promise
      .then((doc) => {
        if (cancelled) {
          void doc.cleanup();
          return;
        }
        loadedDoc = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? `Não foi possível renderizar o PDF: ${err.message}`
            : 'Não foi possível renderizar o PDF.'
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
      if (loadedDoc) {
        void loadedDoc.cleanup();
      }
      void task.destroy();
    };
  }, [url]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled || !canvasRef.current) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        context.setTransform(dpr, 0, 0, dpr, 0, 0);

        renderTask = page.render({
          canvasContext: context,
          viewport,
          canvas,
        });
        await renderTask.promise;
      } catch (err) {
        if (!cancelled && (err as { name?: string })?.name !== 'RenderingCancelledException') {
          setError('Não foi possível desenhar esta página do PDF.');
        }
      }
    };

    void renderPage();

    return () => {
      cancelled = true;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [pdfDoc, pageNumber, scale]);

  if (error) {
    return (
      <div className="max-w-md text-center space-y-3 p-6 rounded-lg bg-[#FAF7F1] border border-[#CDA08C]">
        <AlertTriangle className="w-7 h-7 mx-auto text-[#B07A63]" />
        <p className="text-sm font-medium text-[#1B3A2E]">{error}</p>
        <p className="text-xs text-[#6E5E52]">
          Utilize o botão “Baixar” no canto superior para abrir o arquivo diretamente.
        </p>
      </div>
    );
  }

  return (
    <div
      className="w-full h-full flex flex-col items-center"
      aria-label={`Leitor de PDF: ${title}`}
    >
      {/* Toolbar */}
      <div className="mb-3 px-3 py-1.5 rounded-md bg-[#FAF7F1] border border-[#CDA08C] flex items-center gap-3 text-xs text-[#1A1A18] shrink-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
            disabled={loading || pageNumber <= 1}
            aria-label="Página anterior"
            className="p-1 rounded hover:bg-[#EFE4D6] disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="tabular-nums px-1.5">
            {loading ? 'Carregando...' : `Página ${pageNumber} de ${numPages}`}
          </span>
          <button
            type="button"
            onClick={() => setPageNumber((p) => Math.min(numPages, p + 1))}
            disabled={loading || pageNumber >= numPages}
            aria-label="Próxima página"
            className="p-1 rounded hover:bg-[#EFE4D6] disabled:opacity-40"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <span aria-hidden="true" className="text-[#CDA08C]">
          |
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.75, Number((s - 0.25).toFixed(2))))}
            disabled={loading || scale <= 0.75}
            aria-label="Diminuir zoom"
            className="p-1 rounded hover:bg-[#EFE4D6] disabled:opacity-40"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="tabular-nums w-11 text-center">{Math.round(scale * 100)}%</span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.5, Number((s + 0.25).toFixed(2))))}
            disabled={loading || scale >= 2.5}
            aria-label="Aumentar zoom"
            className="p-1 rounded hover:bg-[#EFE4D6] disabled:opacity-40"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Rendered PDF Page Canvas */}
      <div className="flex-1 w-full overflow-auto flex justify-center items-start pb-2">
        <canvas
          ref={canvasRef}
          data-testid="pdf-canvas"
          className="rounded border border-[#CDA08C] bg-white shadow-sm"
        />
      </div>
    </div>
  );
}
