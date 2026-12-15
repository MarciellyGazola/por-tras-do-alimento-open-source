// Visualizador de planilhas (.xlsx/.xls/.csv) dentro do sistema (onda do
// visualizador de documentos). Busca o arquivo (URL assinada do Supabase
// ou blob: URL), lê a primeira aba com a lib `xlsx` (já dependência do
// projeto) e exibe como tabela com rolagem e cabeçalho fixo. Mesmo padrão
// de estados do PdfCanvasViewer: carregando → conteúdo → erro amigável
// com dica de usar o Baixar.

import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  extrairTabelaPlanilha,
  type TabelaPlanilha,
} from '../services/visualizadorDocumento';

interface PlanilhaViewerProps {
  url: string;
  title: string;
}

export function PlanilhaViewer({ url, title }: PlanilhaViewerProps) {
  const [tabela, setTabela] = useState<TabelaPlanilha | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let ativo = true;

    setLoading(true);
    setError(null);
    setTabela(null);

    fetch(url, { signal: controller.signal })
      .then((resposta) => {
        if (!resposta.ok) {
          throw new Error(`Falha ao baixar a planilha (HTTP ${resposta.status}).`);
        }
        return resposta.arrayBuffer();
      })
      .then((buffer) => {
        if (!ativo) return;
        setTabela(extrairTabelaPlanilha(buffer, title));
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!ativo) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(
          err instanceof Error ? err.message : 'Não foi possível abrir esta planilha.',
        );
        setLoading(false);
      });

    return () => {
      ativo = false;
      controller.abort();
    };
  }, [url, title]);

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center p-6">
        <p className="text-sm text-[#8C7B6E]">Carregando planilha…</p>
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

  if (!tabela || (tabela.cabecalho.length === 0 && tabela.linhas.length === 0)) {
    return (
      <div className="w-full h-full flex items-center justify-center p-6">
        <p className="text-sm text-[#8C7B6E]">Planilha sem dados para exibir.</p>
      </div>
    );
  }

  return (
    <div
      className="w-full h-full flex flex-col bg-[#FFFDF9] border border-[#E8D5CC] rounded-md overflow-hidden"
      aria-label={`Planilha: ${title}`}
    >
      <div className="shrink-0 px-4 py-2 border-b border-[#E8D5CC] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6E5E52]">
        <span>
          Aba: <strong className="text-[#1B3A2E]">{tabela.nomeAba}</strong>
        </span>
        <span>
          {tabela.totalLinhas} {tabela.totalLinhas === 1 ? 'linha' : 'linhas'}
          {tabela.truncado ? ` — mostrando ${tabela.linhas.length}` : ''}
        </span>
        {tabela.truncado && (
          <span className="text-[#B07A63] font-medium">
            Exibição limitada a 200 linhas e 50 colunas — baixe o arquivo para ver tudo.
          </span>
        )}
      </div>
      <div className="flex-1 overflow-auto">
        <table className="w-full border-collapse text-xs leading-relaxed">
          <thead className="sticky top-0 z-10">
            <tr>
              {tabela.cabecalho.map((celula, i) => (
                <th
                  key={i}
                  className="border border-[#B0B0B0] bg-[#1B3A2E] text-white font-bold px-2 py-1.5 text-left whitespace-nowrap"
                >
                  {celula}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tabela.linhas.map((linha, i) => (
              <tr key={i} className={i % 2 === 1 ? 'bg-[#F3EEE5]' : ''}>
                {linha.map((celula, j) => (
                  <td
                    key={j}
                    className="border border-[#D8CFC4] px-2 py-1.5 text-[#1A1A18] whitespace-nowrap"
                  >
                    {celula}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
