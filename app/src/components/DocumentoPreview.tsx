// Pré-visualização formatada de um documento (Onda polimento-documentos).
//
// Antes, ModeloPreviewModal e DocumentosPage mostravam o corpo em <pre>
// sem font-family — o preflight do Tailwind v4 jogava tudo em monospace e
// a dona via o "documento em escrita tudo torta".
//
// Este componente renderiza o MESMO texto que vai para o .docx, com a
// MESMA detecção de estrutura do gerador (`estruturarCorpo` em
// docxGenerator.ts): títulos em Verde Floresta/Georgia, subtítulos em
// verde médio, parágrafos justificados e tabelas reais (cabeçalho verde,
// linhas com borda). O texto recebido já deve vir com os placeholders
// resolvidos — placeholders desconhecidos aparecem como estão, igual ao
// .docx, e o aviso próprio de cada tela continua listando-os.

import {
  estruturarCorpo,
  MARCA_CABECALHO,
  MARCA_SISTEMA,
} from '../utils/docxGenerator';

interface DocumentoPreviewProps {
  titulo: string;
  texto: string;
  /** §99 — linhas de marcação de emissão (selo/jurisdição/normas/
   *  hash), as MESMAS que vão impressas no .docx gerado
   *  (services/emissaoLogic.ts). Sem elas, a prévia é a de antes. */
  marcacaoEmissao?: string[];
}

export function DocumentoPreview({
  titulo,
  texto,
  marcacaoEmissao,
}: DocumentoPreviewProps) {
  const blocos = estruturarCorpo(texto);
  const hoje = new Date().toLocaleDateString('pt-BR');

  // Auditoria de UX (F16): a prévia é uma folha A4 — fundo cinza, folha
  // branca com o cabeçalho e o rodapé reais do .docx.
  // §104 paridade prévia × .docx: a prévia mostra o MESMO cabeçalho
  // (marca + sistema, das constantes do gerador — antes o CRMV saía
  // "25.629" só aqui e faltava a linha do sistema), o título do
  // documento (16 pt verde no .docx; antes a prévia não tinha título)
  // e a marcação de emissão logo após o título, na mesma ordem.
  return (
    <div className="bg-[#E8D5CC]/60 rounded-md p-3 sm:p-5 max-h-[60vh] overflow-y-auto">
      <div
        className="bg-white shadow-md mx-auto max-w-[210mm] min-h-[280px] px-6 sm:px-10 py-8 flex flex-col"
        style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
      >
        <header className="pb-3 border-b-2 border-[#1B3A2E] text-center">
          <p className="text-xs font-bold tracking-wide text-[#1B3A2E]">
            {MARCA_CABECALHO}
          </p>
          <p className="text-xs text-[#2F5240]">{MARCA_SISTEMA}</p>
        </header>

        <div className="flex-1 py-5">
          <h3 className="text-xl font-bold text-[#1B3A2E] mb-4">{titulo}</h3>
          {marcacaoEmissao && marcacaoEmissao.length > 0 && (
            <div className="mb-4 space-y-1">
              {marcacaoEmissao.map((linha, indice) =>
                indice === 0 &&
                linha.startsWith('Rascunho — em conferência') ? (
                  <p
                    key={indice}
                    className="text-sm font-bold text-[#B07A63]"
                  >
                    {linha}
                  </p>
                ) : (
                  <p key={indice} className="text-[11px] text-[#6E5E52]">
                    {linha}
                  </p>
                ),
              )}
            </div>
          )}
          {blocos.length === 0 && (
            <p className="text-sm text-[#8C7B6E]">Documento sem corpo.</p>
          )}
      {blocos.map((bloco, indice) => {
        switch (bloco.tipo) {
          case 'espaco':
            return <div key={indice} aria-hidden="true" className="h-3" />;
          case 'subtitulo':
            return (
              <h4
                key={indice}
                className="mt-4 mb-1 text-sm font-bold text-[#2F5240] leading-snug"
              >
                {bloco.texto}
              </h4>
            );
          case 'tabela':
            return (
              <div key={indice} className="my-3 overflow-x-auto">
                <table className="w-full border-collapse text-xs leading-relaxed">
                  <tbody>
                    {bloco.linhas.map((linha, indiceLinha) => (
                      <tr key={indiceLinha}>
                        {linha.map((celula, indiceCelula) => {
                          const ehCabecalho = indiceLinha === 0;
                          const Cell = ehCabecalho ? 'th' : 'td';
                          return (
                            <Cell
                              key={indiceCelula}
                              className={`border border-[#B0B0B0] px-2 py-1.5 align-middle text-left ${
                                ehCabecalho
                                  ? 'bg-[#1B3A2E] text-white font-bold'
                                  : 'text-[#1A1A18]'
                              }`}
                            >
                              {celula}
                            </Cell>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case 'paragrafo':
          default:
            return (
              <p
                key={indice}
                className="text-sm leading-relaxed text-[#1A1A18] text-justify mb-2"
              >
                {bloco.texto}
              </p>
            );
        }
      })}
        </div>

        <footer className="pt-3 border-t border-[#E8D5CC] text-center">
          <p className="text-[11px] text-[#8C7B6E]">
            {MARCA_SISTEMA} · {hoje} · Página 1
          </p>
        </footer>
      </div>
    </div>
  );
}
