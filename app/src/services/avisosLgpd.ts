// Onda §78 (frente B) — avisos LGPD de exportação.
//
// Regra de dado pessoal dentro do próprio sistema: backup e listas
// exportáveis carregam dado pessoal/de cliente real. AI Studio/LLM só
// recebe dado demo — nunca a base real, nunca o backup.

export const AVISO_LGPD_BACKUP =
  'LGPD — este backup contém dados pessoais e de clientes reais (nomes, documentos, financeiro, registros). Guarde em local seguro, com acesso restrito, e nunca suba o arquivo para AI Studio, LLM ou qualquer ferramenta de IA: essas ferramentas só recebem dados demo, nunca a base real. Compartilhe só com quem precisa, pelo canal mais seguro disponível.';

export const AVISO_LGPD_TREINAMENTO =
  'LGPD — lista de presença e certificados contêm nomes de pessoas reais. Guarde/imprima com acesso restrito e nunca suba para AI Studio, LLM ou ferramenta de IA (só dados demo vão para IA, nunca a base real).';
