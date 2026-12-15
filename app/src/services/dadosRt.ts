// Onda §74 (achado A1) — dados da RT em fonte única.
//
// Antes, nome/CRMV/cidade/telefone da RT estavam hardcoded soltos
// (Layout, ReciboModal, portfólio, cabeçalho do .docx) e os modelos
// §68 usavam placeholders {{responsavel_tecnico}}, {{crmv}},
// {{cidade_rt}} e {{telefone_rt}} que o
// gerador de documentos NÃO conhecia — todo contrato/proposta/
// relatório gerado saía com o placeholder cru.
//
// Este módulo é a fonte única desses dados públicos/profissionais
// (os mesmos já exibidos no portfólio §70, com autorização dela).
// CPF NÃO entra aqui de propósito (LGPD): o placeholder {{cpf_rt}}
// continua não resolvido e sinalizado para preenchimento manual
// consciente, documento a documento.

export const DADOS_RT = {
  nome: 'Marcielly Borba Gazola',
  crmv: 'CRMV-RS 25629',
  cidade: 'Frederico Westphalen/RS',
  telefone: '+55 55 99676-3416',
  email: 'contato@example.com',
  instagram: '@exemplo',
} as const;

/** Valores dos placeholders da RT conhecidos pelo gerador. */
export const PLACEHOLDERS_RT: Record<string, string> = {
  responsavel_tecnico: DADOS_RT.nome,
  crmv: DADOS_RT.crmv,
  cidade_rt: DADOS_RT.cidade,
  telefone_rt: DADOS_RT.telefone,
  email_rt: DADOS_RT.email,
  // §82: o sistema é dela, sem empresa por padrão — o placeholder
  // resolve vazio; empresa só entra se ela preencher no documento.
  empresa_consultoria: '',
};
