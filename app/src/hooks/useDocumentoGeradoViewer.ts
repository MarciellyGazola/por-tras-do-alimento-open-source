// Ciclo de vida das blob: URLs do documento/planilha gerado que o
// `DocumentoGeradoViewerModal` exibe (onda do visualizador, trabalhador 3
// — modelos). Um único ponto de criação/revogação, usado por
// ModeloPreviewModal, DocumentosPage e pelos três pontos de exportação
// .xlsx (checklist, ficha do produto, temperaturas):
// - `abrirViewer` cria a blob: URL (revogando a anterior, se houver) —
//   nunca há duas URLs vivas ao mesmo tempo nem download duplicado: o
//   blob é o MESMO gerado para baixar, e o botão Baixar do modal baixa
//   a partir dessa URL;
// - `fecharViewer` revoga a URL e limpa o estado;
// - ao desmontar o componente, a URL viva (se houver) também é revogada.
import { useCallback, useEffect, useRef, useState } from 'react';

export interface DocumentoGeradoViewerState {
  blobUrl: string;
  fileName: string;
  titulo: string;
  tipo: 'docx' | 'planilha';
}

export function useDocumentoGeradoViewer() {
  const [viewer, setViewer] = useState<DocumentoGeradoViewerState | null>(null);
  const urlRef = useRef<string | null>(null);

  const abrirViewer = useCallback(
    (blob: Blob, fileName: string, titulo: string, tipo: 'docx' | 'planilha') => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      const blobUrl = URL.createObjectURL(blob);
      urlRef.current = blobUrl;
      setViewer({ blobUrl, fileName, titulo, tipo });
    },
    [],
  );

  const fecharViewer = useCallback(() => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    setViewer(null);
  }, []);

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  return { viewer, abrirViewer, fecharViewer };
}
