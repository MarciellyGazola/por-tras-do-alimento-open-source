// ============================================================================
// FLAG DA CLASSIFICAÇÃO POR IA (Gemini) — CONTRATO (v1.5) §5 e portão (d)
// em "Status das decisões": o uso real da classificação por IA com dado
// de cliente SÓ começa depois que a cláusula de LGPD estiver assinada —
// base legal e texto revisados por profissional habilitado, dizendo que
// os dados vão para a API do Gemini (servidor fora do Brasil) e para o
// Supabase em us-east-1. Até lá, CLASSIFICACAO_IA_HABILITADA fica false
// e o caminho Gemini NUNCA é chamado com dado real (só textos
// fictícios/anonimizados em testes e calibração, que não passam por aqui).
// O caminho Gemini NUNCA recebe ASO — dado sensível de saúde de
// terceiros (DECISOES-ONDA2 §29 Q8): ASO vai direto para "a revisar".
// Não existe cliente Gemini no app ainda; o provedor real é trabalho
// futuro, depois que o portão cair.
// ============================================================================

import type { DocumentoLido, ResultadoClassificacao } from './classificacaoLogic';

export const CLASSIFICACAO_IA_HABILITADA = false;

export interface ProvedorClassificacao {
  classificar(doc: DocumentoLido, cnpjCliente: string): Promise<ResultadoClassificacao>;
}

/** Stub do provedor Gemini — lança enquanto a flag estiver desligada.
 *  O provedor real (chamada à API do Gemini com o documento anonimizado)
 *  só é implementado depois que o portão (d) cair. */
export const classificarComGemini: ProvedorClassificacao = {
  async classificar(): Promise<ResultadoClassificacao> {
    throw new Error(
      'Classificação por IA desabilitada: a cláusula de LGPD ainda não foi assinada (portão (d) do contrato).',
    );
  },
};
