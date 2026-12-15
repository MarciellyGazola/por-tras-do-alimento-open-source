// Visualizador de .docx dentro do sistema (onda do visualizador de
// documentos). Busca o arquivo (URL assinada do Supabase ou blob: URL),
// converte para HTML com mammoth (só renderização, sem edição) e exibe
// com a identidade visual do sistema (Verde Floresta #1B3A2E, Marfim
// #FAF7F1, Georgia). Mesmo padrão de estados do PdfCanvasViewer:
// carregando → conteúdo → erro amigável com dica de usar o Baixar.

import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { converterDocxParaHtml } from '../services/visualizadorDocumento';

interface DocxViewerProps {
  url: string;
  title: string;
}

const ESTILOS_DOCX = `
.docx-conteudo { font-family: Georgia, 'Times New Roman', serif; color: #1A1A18; font-size: 0.9rem; line-height: 1.7; }
.docx-conteudo h1 { font-size: 1.35rem; font-weight: 700; color: #1B3A2E; margin: 0.25rem 0 0.9rem; line-height: 1.3; }
.docx-conteudo h2 { font-size: 1.1rem; font-weight: 700; color: #2F5240; margin: 1.1rem 0 0.5rem; line-height: 1.35; }
.docx-conteudo h3 { font-size: 0.95rem; font-weight: 700; color: #2F5240; margin: 0.9rem 0 0.4rem; }
.docx-conteudo p { margin: 0 0 0.6rem; text-align: justify; }
.docx-conteudo ul, .docx-conteudo ol { margin: 0 0 0.6rem 1.4rem; padding: 0; }
.docx-conteudo li { margin-bottom: 0.25rem; text-align: justify; }
.docx-conteudo table { width: 100%; border-collapse: collapse; margin: 0.8rem 0; font-size: 0.8rem; line-height: 1.5; }
.docx-conteudo th, .docx-conteudo td { border: 1px solid #B0B0B0; padding: 0.4rem 0.5rem; text-align: left; vertical-align: top; }
.docx-conteudo th { background: #1B3A2E; color: #FFFFFF; font-weight: 700; }
.docx-conteudo tr:nth-child(even) td { background: #F3EEE5; }
.docx-conteudo img { max-width: 100%; height: auto; }
.docx-conteudo a { color: #2F5240; text-decoration: underline; }
`;

export function DocxViewer({ url, title }: DocxViewerProps) {
  const [html, setHtml] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let ativo = true;

    setLoading(true);
    setError(null);
    setHtml(null);

    fetch(url, { signal: controller.signal })
      .then((resposta) => {
        if (!resposta.ok) {
          throw new Error(`Falha ao baixar o documento (HTTP ${resposta.status}).`);
        }
        return resposta.arrayBuffer();
      })
      .then((buffer) => converterDocxParaHtml(buffer))
      .then((htmlConvertido) => {
        if (!ativo) return;
        setHtml(htmlConvertido);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!ativo) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(
          err instanceof Error
            ? err.message
            : 'Não foi possível abrir este documento Word.',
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
        <p className="text-sm text-[#8C7B6E]">Carregando documento…</p>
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
      aria-label={`Documento Word: ${title}`}
    >
      <style>{ESTILOS_DOCX}</style>
      <div className="docx-conteudo" dangerouslySetInnerHTML={{ __html: html ?? '' }} />
    </div>
  );
}
