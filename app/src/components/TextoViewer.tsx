// Visualizador de arquivos .txt dentro do sistema (onda do visualizador
// de documentos). Busca o texto (URL assinada do Supabase ou blob: URL) e
// exibe com tipografia de documento — serif, justificado, quebra de linha
// preservada, nunca monospace cru. Mesmo padrão de estados do
// PdfCanvasViewer: carregando → conteúdo → erro amigável com dica de usar
// o Baixar.

import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';

interface TextoViewerProps {
  url: string;
  title: string;
}

export function TextoViewer({ url, title }: TextoViewerProps) {
  const [texto, setTexto] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let ativo = true;

    setLoading(true);
    setError(null);
    setTexto(null);

    fetch(url, { signal: controller.signal })
      .then((resposta) => {
        if (!resposta.ok) {
          throw new Error(`Falha ao baixar o texto (HTTP ${resposta.status}).`);
        }
        return resposta.text();
      })
      .then((conteudo) => {
        if (!ativo) return;
        setTexto(conteudo);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!ativo) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(
          err instanceof Error ? err.message : 'Não foi possível abrir este texto.',
        );
        setLoading(false);
      });

    return () => {
      ativo = false;
      controller.abort();
    };
  }, [url]);

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center p-6">
        <p className="text-sm text-[#8C7B6E]">Carregando texto…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-md mx-auto text-center space-y-3 p-6 rounded-lg bg-[#FAF7F1] border border-[#CDA08C]">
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
      className="w-full h-full overflow-y-auto bg-[#FFFDF9] border border-[#E8D5CC] rounded-md px-5 py-4"
      aria-label={`Texto: ${title}`}
    >
      <p
        className="text-sm leading-relaxed text-[#1A1A18] text-justify whitespace-pre-wrap"
        style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
      >
        {texto ?? ''}
      </p>
    </div>
  );
}
