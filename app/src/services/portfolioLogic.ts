// Onda §69 — Sistema de portfólio automático.
// Onda §70 — foto + contato, textos revisados e versão em inglês
// (alternância PT/EN do documento inteiro). Mesmas travas da §69:
// sem nome de cliente, sem preço, sem marca de consultoria, sem
// certificação inventada (EN fala em "HACCP principles" como
// conhecimento aplicado, nunca "HACCP certified" nem "lead auditor").
//
// Pedido da Marci (11/12/2026): "tem o meu portfólio lá que tu não fez
// nada, tá lá pra eu fazer, eu não quero isso, eu quero um sistema de
// portfólio". O portfólio se monta sozinho a partir dos dados que o
// sistema já tem; ela só revisa, oculta/reordena blocos e imprime.
//
// Regra 5 do CONTRATO (portfólio protegido), continua valendo:
// SEM nome de cliente, SEM preços, usar "relatório" (nunca "painel"),
// rotina mensal escrita "/mês". Termos proibidos do contrato nunca
// aparecem. Nenhuma certificação inventada: sem APPCC/HACCP formal e
// sem auditor líder ISO/FSSC — o texto não afirma nenhum dos dois.
//
// Este módulo é lógica pura (sem React, sem rede): recebe as fontes já
// carregadas pelo App e devolve os blocos do documento. Números são
// sempre derivados dos dados reais recebidos; bloco sem dado real some
// (não vira número inventado). Em modo demo, os agregados são marcados
// como demonstração.

import type { PortfolioItem, Preco } from '../types/domain';

// ---------------------------------------------------------------------------
// Identidade profissional (perfil público dela — fonte: CVs/certificados
// inventariados na §66, frente A; sem CPF, sem endereço residencial)
// ---------------------------------------------------------------------------

export const PERFIL_RT = {
  nome: 'Marcielly Borba Gazola',
  titulo: 'Médica Veterinária · Responsável Técnica e Assessoria em Alimentos',
  registro: 'CRMV-RS 25629',
  cidade: 'Frederico Westphalen/RS',
  promessa:
    'Sua unidade regular, com uma rotina que a equipe consegue manter — ' +
    'sem depender de improviso na véspera da fiscalização.',
  resumo:
    'Sou médica veterinária e responsável técnica em alimentos. ' +
    'Trabalho do lado de quem produz e de quem vende: traduzo a ' +
    'legislação sanitária para a rotina real da unidade, priorizo o ' +
    'que oferece risco de verdade e acompanho a correção até ela ' +
    'virar hábito da equipe. Atuo com implantação e manutenção de ' +
    'Boas Práticas de Fabricação (BPF), auditoria e assessoria ' +
    'sanitária, treinamento de equipes e preparação para a inspeção ' +
    'oficial (SIM, SIE, SIF e SISBI). Experiência em inspeção e ' +
    'segurança de alimentos desde 2024 — serviço de inspeção ' +
    'municipal, saúde pública e vigilância sanitária municipal e ' +
    'suinocultura industrial — ou seja: conheço os dois lados do ' +
    'balcão, o de quem fiscaliza e o de quem precisa se adequar. ' +
    'Uso sistema próprio de gestão da responsabilidade técnica, com ' +
    'visitas, checklists e relatórios organizados e rastreáveis.',
  formacao: [
    'Medicina Veterinária — IFFar (conclusão em 2026)',
    'Pós-graduação em Qualidade e Segurança de Alimentos de Origem Animal — em andamento',
    'MBA em Liderança e Extensão Rural na Agroindústria — em andamento',
    'Técnica em Informática — IFFar (2021)',
  ],
  idiomas: [
    { idioma: 'Inglês', nivel: 'avançado' },
    { idioma: 'Espanhol', nivel: 'intermediário' },
    { idioma: 'Italiano', nivel: 'básico' },
    { idioma: 'Francês', nivel: 'básico' },
  ],
} as const;

// Contato público aprovado por ela (§70): e-mail, WhatsApp, Instagram
// e cidade. Sem endereço residencial, sem CPF.
export const CONTATO_RT = {
  email: 'contato@example.com',
  whatsapp: '+55 55 99676-3416',
  whatsappLink: 'https://wa.me/5555996763416',
  instagram: '@exemplo',
  instagramLink: 'https://instagram.com/exemplo',
} as const;

// Fotos do documento (§70), servidas de app/public/portfolio/.
// Caminho relativo (sem barra inicial): o public/ do Vite é copiado
// para a raiz do build e o caminho relativo também resolve no preview
// do AI Studio, que pode servir o app em subcaminho — mesmo padrão de
// tolerância do logo em public/. Arquivo ausente não quebra nada: o
// componente esconde a imagem no erro de carregamento.
export const FOTOS_PORTFOLIO = {
  principal: 'portfolio/foto-principal.jpg',
  trabalho: [
    'portfolio/trabalho-1.jpg',
    'portfolio/trabalho-2.jpg',
    'portfolio/trabalho-3.jpg',
    'portfolio/trabalho-4.jpg',
  ],
} as const;

// ---------------------------------------------------------------------------
// Qualificações — inventário real da §66 (frente A): 119 certificados
// distintos, 2.229h declaradas. Agrupado por instituição; destaques são
// cursos reais do inventário, com carga conferida no certificado.
// ---------------------------------------------------------------------------

export interface GrupoQualificacao {
  instituicao: string;
  certificados: number;
}

export interface DestaqueQualificacao {
  curso: string;
  instituicao: string;
  carga: string;
}

export const QUALIFICACOES = {
  totalCertificados: 119,
  totalHoras: 2229,
  grupos: [
    { instituicao: 'SENAR (Senar Play)', certificados: 45 },
    { instituicao: 'Embrapa — Ambiente Virtual de Aprendizagem', certificados: 30 },
    { instituicao: 'ENAGRO — Escola Nacional de Gestão Agropecuária', certificados: 5 },
    { instituicao: 'Enap — Escola Virtual.Gov', certificados: 2 },
    { instituicao: 'Fundação Escola de Governo de SC (ENA)', certificados: 2 },
    { instituicao: 'OPAS/OMS — PANAFTOSA', certificados: 3 },
    { instituicao: 'IFFar, eventos científicos e outros', certificados: 32 },
  ] as GrupoQualificacao[],
  destaques: [
    { curso: 'Introdução à Vigilância Sanitária', instituicao: 'Enap', carga: '100h' },
    { curso: 'Introdução à Educação Sanitária em Defesa Agropecuária', instituicao: 'ENAGRO', carga: '80h' },
    { curso: 'SUASA: organização, estrutura e competências', instituicao: 'ENAGRO', carga: '40h' },
    { curso: 'Selos de Identificação Artesanal: Selo Arte e Selo Queijo Artesanal', instituicao: 'ENAGRO', carga: '15h' },
    { curso: 'Boas Práticas na Fabricação de Produtos de Carnes Embutidas', instituicao: 'SENAR', carga: '20h' },
    { curso: 'Boas Práticas de Manipulação em Serviços de Alimentação', instituicao: 'Enap', carga: '12h' },
    { curso: 'Treinamento Especializado sobre Guia de Trânsito de Subprodutos (GTS)', instituicao: 'CIDASC/ENA', carga: '20h' },
    { curso: 'Avaliação de meios de cultura ISO 11133:2015', instituicao: 'OPAS/OMS', carga: '1h30' },
    { curso: 'Método microbiológico para avaliar a resistência antimicrobiana (AMR)', instituicao: 'OPAS/OMS', carga: '2h' },
    { curso: 'Criação sustentável de peixes redondos', instituicao: 'Embrapa', carga: '80h' },
    { curso: 'Criação de suínos sem o uso coletivo de antimicrobianos', instituicao: 'Embrapa', carga: '48h' },
    { curso: 'Introdução ao QGIS', instituicao: 'Embrapa', carga: '25h' },
  ] as DestaqueQualificacao[],
} as const;

// Áreas de atuação declaradas (histórico profissional dela, sem cliente).
export const AREAS_ATUACAO = [
  'Responsabilidade técnica (RT) e assessoria em BPF',
  'Auditoria de alimentos e plano de ação corretivo',
  'Pescado e produtos de origem animal',
  'Mercado e varejo de alimentos',
  'Inspeção municipal (SIM) e adequação para SIE, SIF e SISBI',
  'Saúde pública, zoonoses e vigilância sanitária',
  'Treinamento de equipes em boas práticas',
  'Suinocultura',
] as const;

// Catálogo-base de serviços: usado quando a lista interna de serviços
// (precos) ainda não tem itens. Deriva do que o sistema já registra
// (serviços da v17 + escopo RT/auditoria dela). Sem valores, sempre.
export const SERVICOS_BASE: ServicoPortfolio[] = [
  {
    titulo: 'Diagnóstico sanitário',
    descricao: 'Visita e leitura documental; você recebe relatório com não conformidades, base legal, risco e prazo de cada correção',
    area: 'Diagnóstico',
  },
  {
    titulo: 'Responsabilidade técnica mensal',
    descricao: 'Visitas programadas, checklist por setor, relatório de evolução e controle de vencimentos, com rotina mensal (/mês)',
    area: 'Rotina mensal',
  },
  {
    titulo: 'Implantação de BPF e manual',
    descricao: 'Manual de Boas Práticas e POPs escritos para a sua operação — não modelo genérico — com registros que a equipe realmente preenche',
    area: 'Implantação',
  },
  {
    titulo: 'Treinamento da equipe',
    descricao: 'Aula presencial na linguagem da equipe, com registro de presença, certificado e material de apoio para consulta no setor',
    area: 'Treinamento',
  },
  {
    titulo: 'Revisão de rótulo',
    descricao: 'Conferência de denominação, ingredientes, alergênicos e informações obrigatórias conforme a legislação vigente, com o que corrigir item a item',
    area: 'Rotulagem',
  },
  {
    titulo: 'Auditoria e assessoria sanitária',
    descricao: 'Auditoria interna com plano de ação priorizado por risco e acompanhamento da adequação até o fechamento das pendências',
    area: 'Auditoria',
  },
  {
    titulo: 'Assessoria para registro e inspeção (SIM, SIE, SIF, SISBI)',
    descricao: 'Roteiro documental por etapa e preparação da unidade e da equipe para a avaliação do serviço de inspeção',
    area: 'Inspeção',
  },
];


// ---------------------------------------------------------------------------
// Versão em inglês (§70) — tradução profissional para vagas e
// auditorias internacionais. "RT" é explicado (Technical Responsible,
// a profissional legalmente responsável pela conformidade sanitária no
// Brasil). Conhecimento de princípios de HACCP, sem afirmar
// certificação formal nem auditoria líder ISO/FSSC. Serviços vindos
// da lista interna/itens manuais que batem com o catálogo-base são
// traduzidos; título desconhecido fica como ela escreveu.
// ---------------------------------------------------------------------------

export type IdiomaPortfolio = 'pt' | 'en';

export interface PerfilPortfolio {
  nome: string;
  titulo: string;
  registro: string;
  cidade: string;
  promessa: string;
  resumo: string;
  formacao: readonly string[];
  idiomas: readonly { idioma: string; nivel: string }[];
}

export interface QualificacoesPortfolio {
  totalCertificados: number;
  totalHoras: number;
  grupos: GrupoQualificacao[];
  destaques: DestaqueQualificacao[];
}

export const PERFIL_RT_EN: PerfilPortfolio = {
  nome: 'Marcielly Borba Gazola',
  titulo: 'Veterinarian · Technical Responsible (RT) and Food Safety Consultant',
  registro: 'CRMV-RS 25629',
  cidade: 'Frederico Westphalen, RS, Brazil',
  promessa:
    'Your facility compliant, with a routine your team can actually ' +
    'keep — no improvising on the eve of an inspection.',
  resumo:
    'Veterinarian and Technical Responsible (Responsável Técnica — RT, ' +
    'the licensed professional legally accountable for food safety ' +
    'compliance in Brazil) for food establishments. I help ' +
    'animal-origin product plants and food retail businesses operate ' +
    'within sanitary legislation, with clear diagnostics, corrective ' +
    'action plans with deadlines, and continuous follow-up. My work ' +
    'covers Good Manufacturing Practices (GMP/BPF) implementation and ' +
    'maintenance, food safety auditing and consulting, staff training, ' +
    'and preparation for official inspection (municipal, state and ' +
    'federal services — SIM, SIE, SIF and SISBI), grounded in GMP and ' +
    'HACCP principles. Experience in food inspection and food safety ' +
    'since 2024, including municipal inspection service, municipal ' +
    'public health and sanitary surveillance, and industrial swine ' +
    'production. Extensive continuing education and a proprietary ' +
    'technical-responsibility management system, with organized, ' +
    'traceable visits, checklists and reports.',
  formacao: [
    'Veterinary Medicine — IFFar (graduated 2026)',
    'Postgraduate specialization in Quality and Safety of Animal-Origin Foods — in progress',
    'MBA in Leadership and Rural Extension in Agribusiness — in progress',
    'Technical degree in Computer Science — IFFar (2021)',
  ],
  idiomas: [
    { idioma: 'English', nivel: 'advanced' },
    { idioma: 'Spanish', nivel: 'intermediate' },
    { idioma: 'Italian', nivel: 'basic' },
    { idioma: 'French', nivel: 'basic' },
    { idioma: 'Portuguese', nivel: 'native' },
  ],
};

export const AREAS_ATUACAO_EN = [
  'Technical Responsibility (RT) and GMP consulting',
  'Food safety auditing and corrective action plans',
  'Fish and animal-origin products',
  'Food retail and markets',
  'Municipal inspection (SIM) and readiness for SIE, SIF and SISBI',
  'Public health, zoonoses and sanitary surveillance',
  'Staff training in good practices',
  'Swine production',
] as const;

export const SERVICOS_BASE_EN: ServicoPortfolio[] = [
  {
    titulo: 'Sanitary diagnostic',
    descricao: 'Site visit and document review; you receive a report with non-conformities, legal basis, risk and a deadline for each correction',
    area: 'Diagnostic',
  },
  {
    titulo: 'Monthly Technical Responsibility (RT)',
    descricao: 'Scheduled visits, department checklists, progress reports and expiration-date control, on a monthly routine (/month)',
    area: 'Monthly routine',
  },
  {
    titulo: 'GMP implementation and manual',
    descricao: 'Good Manufacturing Practices manual and SOPs written for your operation — not a generic template — with records your team will actually fill in',
    area: 'Implementation',
  },
  {
    titulo: 'Staff training',
    descricao: 'On-site training in the team’s own language, with attendance record, certificate and support material for the department',
    area: 'Training',
  },
  {
    titulo: 'Label review',
    descricao: 'Check of denomination, ingredients, allergens and mandatory information against current legislation, item by item',
    area: 'Labeling',
  },
  {
    titulo: 'Food safety audit and consulting',
    descricao: 'Internal audit with a risk-prioritized action plan and follow-up until pending items are closed',
    area: 'Auditing',
  },
  {
    titulo: 'Registration and inspection consulting (SIM, SIE, SIF, SISBI)',
    descricao: 'Staged document roadmap and preparation of facility and team for the inspection service assessment',
    area: 'Inspection',
  },
];

export const QUALIFICACOES_EN: QualificacoesPortfolio = {
  totalCertificados: QUALIFICACOES.totalCertificados,
  totalHoras: QUALIFICACOES.totalHoras,
  grupos: [
    { instituicao: 'SENAR (Senar Play)', certificados: 45 },
    { instituicao: 'Embrapa — Virtual Learning Environment', certificados: 30 },
    { instituicao: 'ENAGRO — National School of Agricultural Management', certificados: 5 },
    { instituicao: 'Enap — Virtual School of Government', certificados: 2 },
    { instituicao: 'Santa Catarina School of Government Foundation (ENA)', certificados: 2 },
    { instituicao: 'PAHO/WHO — PANAFTOSA', certificados: 3 },
    { instituicao: 'IFFar, scientific events and others', certificados: 32 },
  ],
  destaques: [
    { curso: 'Introduction to Sanitary Surveillance', instituicao: 'Enap', carga: '100h' },
    { curso: 'Introduction to Sanitary Education in Agricultural Defense', instituicao: 'ENAGRO', carga: '80h' },
    { curso: 'SUASA: organization, structure and competencies', instituicao: 'ENAGRO', carga: '40h' },
    { curso: 'Artisanal Identification Seals: Selo Arte and Artisanal Cheese Seal', instituicao: 'ENAGRO', carga: '15h' },
    { curso: 'Good Practices in the Manufacturing of Processed Meat Products', instituicao: 'SENAR', carga: '20h' },
    { curso: 'Good Handling Practices in Food Services', instituicao: 'Enap', carga: '12h' },
    { curso: 'Specialized Training on the By-Product Transit Guide (GTS)', instituicao: 'CIDASC/ENA', carga: '20h' },
    { curso: 'Evaluation of culture media ISO 11133:2015', instituicao: 'PAHO/WHO', carga: '1h30' },
    { curso: 'Microbiological method to assess antimicrobial resistance (AMR)', instituicao: 'PAHO/WHO', carga: '2h' },
    { curso: 'Sustainable farming of round fish', instituicao: 'Embrapa', carga: '80h' },
    { curso: 'Swine farming without collective antimicrobial use', instituicao: 'Embrapa', carga: '48h' },
    { curso: 'Introduction to QGIS', instituicao: 'Embrapa', carga: '25h' },
  ],
};

export interface RotulosPortfolio {
  portfolio: string;
  paraQuem: string;
  comoFunciona: string;
  proximoPasso: string;
  formacao: string;
  idiomas: string;
  contato: string;
  servicos: string;
  qualificacoes: string;
  experiencia: string;
  diferenciais: string;
  destaques: string;
  demo: string;
  fotoAlt: string;
  galeriaAlt: string;
  perguntas: string;
  ondeTrava: string;
  oQueEntrego: string;
  oQueMuda: string;
  entregaDoPasso: string;
}

export const ROTULOS_PORTFOLIO: Record<IdiomaPortfolio, RotulosPortfolio> = {
  pt: {
    portfolio: 'Portfólio profissional',
    paraQuem: 'Para quem é este trabalho',
    comoFunciona: 'Como funciona',
    proximoPasso: 'Próximo passo: uma conversa para entender sua unidade e indicar o caminho mais curto até a regularização.',
    formacao: 'Formação',
    idiomas: 'Idiomas',
    contato: 'Contato',
    servicos: 'Serviços',
    qualificacoes: 'Qualificações',
    experiencia: 'Experiência e áreas de atuação',
    diferenciais: 'Diferenciais',
    destaques: 'Destaques de formação',
    demo: 'Números de demonstração do sistema.',
    fotoAlt: 'Foto de Marcielly Borba Gazola',
    galeriaAlt: 'Registro de trabalho de Marcielly Borba Gazola',
    perguntas: 'Perguntas frequentes',
    ondeTrava: 'Onde costuma travar',
    oQueEntrego: 'O que eu entrego',
    oQueMuda: 'O que muda',
    entregaDoPasso: 'Entrega desta etapa',
  },
  en: {
    portfolio: 'Professional portfolio',
    paraQuem: 'Who this work is for',
    comoFunciona: 'How it works',
    proximoPasso: 'Next step: a conversation to understand your facility and point to the shortest path to compliance.',
    formacao: 'Education',
    idiomas: 'Languages',
    contato: 'Contact',
    servicos: 'Services',
    qualificacoes: 'Qualifications',
    experiencia: 'Experience and areas of practice',
    diferenciais: 'What sets my work apart',
    destaques: 'Training highlights',
    demo: 'System demonstration figures.',
    fotoAlt: 'Photo of Marcielly Borba Gazola',
    galeriaAlt: 'Marcielly Borba Gazola at work',
    perguntas: 'Frequently asked questions',
    ondeTrava: 'Where it usually gets stuck',
    oQueEntrego: 'What I deliver',
    oQueMuda: 'What changes',
    entregaDoPasso: 'Deliverable of this step',
  },
};

export const CHAVE_IDIOMA_PORTFOLIO = 'portfolio-idioma-v1';

export function normalizarIdioma(bruto: unknown): IdiomaPortfolio {
  return bruto === 'en' ? 'en' : 'pt';
}

export function lerIdiomaPortfolio(): IdiomaPortfolio {
  try {
    if (typeof localStorage === 'undefined') return 'pt';
    return normalizarIdioma(localStorage.getItem(CHAVE_IDIOMA_PORTFOLIO));
  } catch {
    return 'pt';
  }
}

export function salvarIdiomaPortfolio(idioma: IdiomaPortfolio): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(CHAVE_IDIOMA_PORTFOLIO, idioma);
  } catch {
    // Sem storage: a língua vale só na sessão.
  }
}

// ---------------------------------------------------------------------------
// Tipos do documento montado
// ---------------------------------------------------------------------------

export interface ServicoPortfolio {
  titulo: string;
  descricao: string | null;
  area: string | null;
}

export type BlocoPortfolioId =
  | 'identidade'
  | 'paraQuem'
  | 'servicos'
  | 'comoFunciona'
  | 'perguntas'
  | 'qualificacoes'
  | 'experiencia'
  | 'diferenciais';

export interface BlocoPortfolio {
  id: BlocoPortfolioId;
  titulo: string;
  tituloEn: string;
}

export const BLOCOS_PORTFOLIO: BlocoPortfolio[] = [
  { id: 'identidade', titulo: 'Identidade profissional', tituloEn: 'Professional identity' },
  { id: 'paraQuem', titulo: 'Para quem é', tituloEn: 'Who it is for' },
  { id: 'servicos', titulo: 'Serviços', tituloEn: 'Services' },
  { id: 'comoFunciona', titulo: 'Como funciona', tituloEn: 'How it works' },
  { id: 'perguntas', titulo: 'Perguntas frequentes', tituloEn: 'Frequently asked questions' },
  { id: 'qualificacoes', titulo: 'Qualificações', tituloEn: 'Qualifications' },
  { id: 'experiencia', titulo: 'Experiência e áreas de atuação', tituloEn: 'Experience and areas of practice' },
  { id: 'diferenciais', titulo: 'Diferenciais', tituloEn: 'What sets my work apart' },
];

// §105 — inspiração estrutural (sem copiar texto) de portfólios de
// consultoria de alimentos: segmento + dor + entrega, método em
// passos e próximo passo claro. Redação própria, escopo real dela.
export interface PublicoPortfolio {
  segmento: string;
  dor: string;
  entrega: string;
  /** O que muda na prática — resultado de processo, sem promessa de
   *  aprovação por órgão oficial nem número inventado. */
  resultado: string;
}
export interface PassoPortfolio { titulo: string; descricao: string; entrega: string }
export const PUBLICOS_PORTFOLIO: PublicoPortfolio[] = [
  {
    segmento: 'Agroindústrias de produtos de origem animal e pescado',
    dor: 'A produção anda, mas a documentação fica para trás: registros preenchidos de memória, POP que não descreve o que a equipe faz e rótulo conferido só quando o problema aparece.',
    entrega: 'Responsabilidade técnica, BPF/POPs escritos para a operação real, registros simples de manter e preparação para inspeção SIM, SIE, SIF ou SISBI.',
    resultado: 'Na visita da fiscalização, documento e rotina contam a mesma história — e a equipe sabe responder pelo que faz.',
  },
  {
    segmento: 'Mercados, varejo de alimentos e padarias',
    dor: 'Açougue, frios, padaria e hortifrúti concentram o risco: temperatura sem registro, validade vencida na prateleira e higiene que depende de quem está no turno.',
    entrega: 'Checklists por setor, controle de temperatura e validade, treinamento da equipe e correção priorizada do que oferece mais risco.',
    resultado: 'O risco aparece no checklist da semana, não na autuação — e cada setor sabe o que é sua responsabilidade.',
  },
  {
    segmento: 'Quem quer registrar, ampliar mercado ou buscar selo',
    dor: 'SIM, SUSAF e Selo Arte têm exigências espalhadas em normas difíceis de traduzir para a prática; sem roteiro, o processo anda em círculos e perde prazo.',
    entrega: 'Roteiro documental por etapa, com responsáveis e prazos, revisão de rótulos e preparação da unidade até estar pronta para avaliação.',
    resultado: 'Você sabe em que etapa está, o que falta e de quem depende — sem descobrir exigência nova a cada visita ao órgão.',
  },
  {
    segmento: 'Equipes que precisam de treinamento válido',
    dor: 'Manipuladores sem formação registrada e cada turno fazendo do seu jeito: o erro se repete porque ninguém foi treinado do mesmo modo.',
    entrega: 'Treinamento em boas práticas na linguagem da equipe, com registro de presença, certificado e material de apoio para consulta no setor.',
    resultado: 'Uma prática só, registrada e comprovável — e gente nova entra sabendo como a casa trabalha.',
  },
];
export const PUBLICOS_PORTFOLIO_EN: PublicoPortfolio[] = [
  {
    segmento: 'Animal-origin and fish processing plants',
    dor: 'Production moves on but documentation lags behind: records filled in from memory, SOPs that do not describe what the team actually does, labels checked only after a problem shows up.',
    entrega: 'Technical Responsibility (RT), GMP/SOPs written for the real operation, records that are simple to keep, and readiness for municipal, state, federal or SISBI inspection.',
    resultado: 'When inspectors visit, documents and routine tell the same story — and the team can explain what it does.',
  },
  {
    segmento: 'Markets, food retail and bakeries',
    dor: 'Butcher, deli, bakery and produce departments concentrate the risk: unrecorded temperatures, expired products on shelves and hygiene that depends on who is on shift.',
    entrega: 'Department checklists, temperature and shelf-life control, staff training and risk-prioritized corrections.',
    resultado: 'Risk shows up in the weekly checklist, not in a penalty notice — and each department knows its responsibilities.',
  },
  {
    segmento: 'Businesses seeking registration, new markets or seals',
    dor: 'SIM, SUSAF and Selo Arte requirements are scattered across regulations that are hard to translate into practice; without a roadmap, the process goes in circles and misses deadlines.',
    entrega: 'A staged document roadmap with owners and deadlines, label review, and preparation of the facility until it is ready for assessment.',
    resultado: 'You know which stage you are at, what is missing and who it depends on — no new surprise requirement at each visit to the authority.',
  },
  {
    segmento: 'Teams that need valid training',
    dor: 'Food handlers without recorded training and each shift doing things its own way: the same mistake repeats because nobody was trained the same way.',
    entrega: 'Good-practices training in the team’s own language, with attendance records, certificate and support material for the department.',
    resultado: 'One practice, recorded and provable — and new hires start out knowing how the house works.',
  },
];
export const PASSOS_PORTFOLIO: PassoPortfolio[] = [
  {
    titulo: '1. Diagnóstico',
    descricao: 'Visita à unidade e leitura dos documentos, ouvindo quem opera. Separo risco imediato, exigência legal e melhoria — sem lista genérica copiada de modelo.',
    entrega: 'Relatório de diagnóstico com não conformidades, base legal e grau de risco.',
  },
  {
    titulo: '2. Plano priorizado',
    descricao: 'Cada correção ganha ordem, responsável e prazo realista para a sua operação e o seu caixa. O que pode autuar ou interditar vem primeiro.',
    entrega: 'Plano de ação priorizado, com responsáveis e prazos combinados.',
  },
  {
    titulo: '3. Implantação e treinamento',
    descricao: 'Manuais, POPs e registros ajustados à rotina real; equipe treinada no que mudou, no setor onde trabalha.',
    entrega: 'Documentos implantados, registros em uso e equipe treinada com certificado.',
  },
  {
    titulo: '4. Acompanhamento',
    descricao: 'Visitas, checklists e relatório de evolução para a rotina não afrouxar depois da implantação, com rotina mensal (/mês) quando contratada.',
    entrega: 'Relatório de evolução a cada visita e pendências sempre visíveis, com prazo.',
  },
];
export const PASSOS_PORTFOLIO_EN: PassoPortfolio[] = [
  {
    titulo: '1. Diagnostic',
    descricao: 'Site visit and document review, listening to the people who operate. I separate immediate risk, legal requirements and improvements — no generic copy-paste list.',
    entrega: 'Diagnostic report with non-conformities, legal basis and risk level.',
  },
  {
    titulo: '2. Prioritized plan',
    descricao: 'Each correction gets an order, an owner and a deadline that fits your operation and your budget. What can trigger penalties or shutdown comes first.',
    entrega: 'Prioritized action plan with agreed owners and deadlines.',
  },
  {
    titulo: '3. Implementation and training',
    descricao: 'Manuals, SOPs and records fitted to the real routine; staff trained on what changed, in the department where they work.',
    entrega: 'Documents implemented, records in use and staff trained with certificates.',
  },
  {
    titulo: '4. Follow-up',
    descricao: 'Visits, checklists and progress reports so the routine does not loosen after implementation, on a monthly routine (/month) when contracted.',
    entrega: 'Progress report at each visit, with pending items always visible and dated.',
  },
];

// §107 — perguntas frequentes: responde a objeção sem prometer o que
// não depende dela (aprovação é decisão do serviço oficial; proposta
// final só depois do diagnóstico). Sem cliente, sem preço, sem prazo
// de resposta inventado.
export interface PerguntaPortfolio { pergunta: string; resposta: string }
export const PERGUNTAS_PORTFOLIO: PerguntaPortfolio[] = [
  {
    pergunta: 'Minha unidade ainda não está regular. Posso chamar mesmo assim?',
    resposta: 'Pode — é justamente para isso que serve o diagnóstico. Ele separa o que é risco imediato, o que é exigência legal e o que é melhoria, e o plano corrige nessa ordem, com prazos combinados.',
  },
  {
    pergunta: 'Você garante a aprovação na inspeção ou no selo?',
    resposta: 'Não prometo aprovação, porque a decisão é do serviço oficial. O que eu entrego é a unidade preparada: documentação organizada, rotina implantada e equipe treinada para responder pela operação na avaliação.',
  },
  {
    pergunta: 'A simulação já é a proposta final?',
    resposta: 'Não. A simulação mostra uma faixa de referência para você ter ordem de grandeza antes da conversa. A proposta final é fechada depois do diagnóstico, com escopo, visitas e entregas definidos para a sua unidade.',
  },
  {
    pergunta: 'Quem assina como responsável técnica?',
    resposta: 'Eu, médica veterinária com registro no CRMV-RS, quando a responsabilidade técnica é contratada e formalizada conforme a exigência do serviço competente. Você fala direto com quem responde tecnicamente, sem intermediário.',
  },
  {
    pergunta: 'O treinamento da equipe gera certificado?',
    resposta: 'Sim: aula presencial, registro de presença e certificado para cada participante, além de material de apoio para consulta no setor.',
  },
  {
    pergunta: 'Onde você atende?',
    resposta: 'Minha base é Frederico Westphalen/RS e atendo a região. A distância até a unidade é combinada de forma transparente na proposta, antes de qualquer compromisso.',
  },
];
export const PERGUNTAS_PORTFOLIO_EN: PerguntaPortfolio[] = [
  {
    pergunta: 'My facility is not compliant yet. Can I still get in touch?',
    resposta: 'Yes — that is exactly what the diagnostic is for. It separates immediate risk, legal requirements and improvements, and the plan fixes them in that order, with agreed deadlines.',
  },
  {
    pergunta: 'Do you guarantee inspection or seal approval?',
    resposta: 'I do not promise approval, because the decision belongs to the official service. What I deliver is a prepared facility: organized documentation, an implemented routine and a team trained to explain the operation during assessment.',
  },
  {
    pergunta: 'Is the simulation already the final proposal?',
    resposta: 'No. The simulation shows a reference range so you have an order of magnitude before we talk. The final proposal is set after the diagnostic, with scope, visits and deliverables defined for your facility.',
  },
  {
    pergunta: 'Who signs as Technical Responsible?',
    resposta: 'I do — a veterinarian registered with CRMV-RS — when Technical Responsibility is contracted and formalized as required by the competent service. You talk directly to the person technically accountable, with no middleman.',
  },
  {
    pergunta: 'Does staff training come with a certificate?',
    resposta: 'Yes: on-site session, attendance record and a certificate for each participant, plus support material for the department.',
  },
  {
    pergunta: 'Where do you work?',
    resposta: 'I am based in Frederico Westphalen, RS, Brazil, and serve the surrounding region. Travel is included in the proposal transparently, agreed before any commitment.',
  },
];

// §107 — prova sem cliente: só fatos verificáveis dela (registro,
// trajetória desde 2024, inventário de formação). Números derivados
// de QUALIFICACOES; nenhum depoimento ou resultado inventado.
export interface ProvaPortfolio { valor: string; rotulo: string }
export function montarProvas(idioma: IdiomaPortfolio = 'pt'): ProvaPortfolio[] {
  const en = idioma === 'en';
  const locale = en ? 'en-US' : 'pt-BR';
  return [
    {
      valor: en ? 'Since 2024' : 'Desde 2024',
      rotulo: en
        ? 'in food inspection and food safety — municipal inspection, public health and industry'
        : 'em inspeção e segurança de alimentos — inspeção municipal, saúde pública e indústria',
    },
    {
      valor: `${QUALIFICACOES.totalCertificados}`,
      rotulo: en ? 'continuing-education certificates' : 'certificados de formação complementar',
    },
    {
      valor: `${QUALIFICACOES.totalHoras.toLocaleString(locale)}h`,
      rotulo: en ? 'of declared training' : 'de formação declarada',
    },
    {
      valor: 'CRMV-RS 25629',
      rotulo: en
        ? 'veterinary registration — you talk to who signs as RT'
        : 'registro profissional — você fala com quem assina como RT',
    },
  ];
}

export interface FontesPortfolio {
  /** Lista interna de serviços/preços — só nome, pacote e entrega são
   *  lidos; nenhum valor sai daqui (regra 5 do contrato). */
  precos: Pick<Preco, 'nome' | 'pacote' | 'entrega'>[];
  /** Itens manuais do portfólio (exceção editável pela RT). */
  itensManuais: PortfolioItem[];
  /** Segmentos dos estabelecimentos atendidos — só o segmento, nunca o
   *  nome. O App passa apenas os segmentos, já anonimizados. */
  segmentos: (string | null)[];
  totalVisitas: number;
  totalTreinamentosModulos: number;
  totalTreinamentosLicoes: number;
  totalPerigos: number;
  totalPerigosComLimite: number;
  totalNormasMonitoradas: number;
  totalProdutosPadrao: number;
  /** Modo demonstração: agregados são fictícios e marcados como tal. */
  demo: boolean;
}

export interface ExperienciaPortfolio {
  areas: string[];
  /** Segmentos atendidos, agregados e sem nome de cliente. */
  segmentosAtendidos: { segmento: string; estabelecimentos: number }[];
  totalEstabelecimentos: number;
  totalVisitas: number;
  demo: boolean;
}

export interface DiferenciaisPortfolio {
  itens: string[];
  demo: boolean;
}

export interface PortfolioMontado {
  idioma: IdiomaPortfolio;
  perfil: PerfilPortfolio;
  contato: typeof CONTATO_RT;
  fotos: typeof FOTOS_PORTFOLIO;
  rotulos: RotulosPortfolio;
  servicos: ServicoPortfolio[];
  publicos: PublicoPortfolio[];
  passos: PassoPortfolio[];
  provas: ProvaPortfolio[];
  perguntas: PerguntaPortfolio[];
  qualificacoes: QualificacoesPortfolio;
  experiencia: ExperienciaPortfolio;
  diferenciais: DiferenciaisPortfolio;
  demo: boolean;
}

function normalizarTitulo(titulo: string): string {
  return titulo
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Serviços do portfólio: itens manuais visíveis (o que ela aprovou)
 * primeiro, depois a lista interna de serviços (precos, sem valores),
 * sem duplicar título. Se as duas fontes estiverem vazias, entra o
 * catálogo-base — o portfólio nunca nasce vazio esperando preenchimento.
 */
export function montarServicos(
  precos: FontesPortfolio['precos'],
  itensManuais: PortfolioItem[],
  base: ServicoPortfolio[] = SERVICOS_BASE
): ServicoPortfolio[] {
  const vistos = new Set<string>();
  const servicos: ServicoPortfolio[] = [];

  const adicionar = (s: ServicoPortfolio) => {
    const chave = normalizarTitulo(s.titulo);
    if (!chave || vistos.has(chave)) return;
    vistos.add(chave);
    servicos.push(s);
  };

  [...itensManuais]
    .filter((i) => i.visivel)
    .sort((a, b) => a.ordem - b.ordem)
    .forEach((i) =>
      adicionar({ titulo: i.titulo, descricao: i.descricao, area: i.area })
    );

  precos.forEach((p) => {
    if (!p.nome?.trim()) return;
    adicionar({
      titulo: p.nome.trim(),
      descricao: p.entrega?.trim() ? p.entrega.trim() : null,
      area: p.pacote?.trim() ? p.pacote.trim() : null,
    });
  });

  if (servicos.length === 0) {
    base.forEach(adicionar);
  }

  return servicos;
}


/** Na versão EN, serviço da lista interna/manual cujo título bate com
 *  o catálogo-base sai traduzido (título, descrição e área); título
 *  que ela escreveu e não está no catálogo fica como está. */
export function traduzirServicosConhecidos(
  servicos: ServicoPortfolio[]
): ServicoPortfolio[] {
  return servicos.map((servico) => {
    const indice = SERVICOS_BASE.findIndex(
      (base) => normalizarTitulo(base.titulo) === normalizarTitulo(servico.titulo)
    );
    return indice >= 0 ? SERVICOS_BASE_EN[indice] : servico;
  });
}

/** Segmentos agregados e anonimizados — contagem por segmento, sem nome. */
export function agregarSegmentos(
  segmentos: (string | null)[]
): { segmento: string; estabelecimentos: number }[] {
  const contagem = new Map<string, number>();
  for (const bruto of segmentos) {
    const segmento = bruto?.trim();
    if (!segmento) continue;
    contagem.set(segmento, (contagem.get(segmento) ?? 0) + 1);
  }
  return [...contagem.entries()]
    .map(([segmento, estabelecimentos]) => ({ segmento, estabelecimentos }))
    .sort(
      (a, b) =>
        b.estabelecimentos - a.estabelecimentos ||
        a.segmento.localeCompare(b.segmento, 'pt-BR')
    );
}

export function montarPortfolio(
  fontes: FontesPortfolio,
  idioma: IdiomaPortfolio = 'pt'
): PortfolioMontado {
  const segmentosAtendidos = agregarSegmentos(fontes.segmentos);
  const en = idioma === 'en';

  const diferenciais: string[] = [
    en
      ? 'Proprietary Technical Responsibility (RT) management system, with visits, checklists, reports and expiration-date control'
      : 'Sistema próprio de gestão da responsabilidade técnica, com visitas, checklists, relatórios e controle de vencimentos',
  ];
  if (fontes.totalPerigos > 0) {
    diferenciais.push(
      en
        ? fontes.totalPerigosComLimite > 0
          ? `Food hazard library with ${fontes.totalPerigos} fact sheets, ${fontes.totalPerigosComLimite} with legal limits verified in official sources`
          : `Food hazard library with ${fontes.totalPerigos} fact sheets`
        : fontes.totalPerigosComLimite > 0
          ? `Biblioteca de perigos alimentares com ${fontes.totalPerigos} fichas, ${fontes.totalPerigosComLimite} com limite legal verificado em fonte oficial`
          : `Biblioteca de perigos alimentares com ${fontes.totalPerigos} fichas`
    );
  }
  if (fontes.totalNormasMonitoradas > 0) {
    diferenciais.push(
      en
        ? `Continuous legislative monitoring: ${fontes.totalNormasMonitoradas} regulations tracked in official sources`
        : `Monitoramento legislativo contínuo: ${fontes.totalNormasMonitoradas} normas acompanhadas em fonte oficial`
    );
  }
  if (fontes.totalProdutosPadrao > 0) {
    diferenciais.push(
      en
        ? `Catalog of ${fontes.totalProdutosPadrao} standard animal-origin products (RIISPOA/RTIQs) for denomination and labeling checks`
        : `Catálogo de ${fontes.totalProdutosPadrao} produtos padrão de origem animal (RIISPOA/RTIQs) para conferência de denominação e rotulagem`
    );
  }
  if (fontes.totalTreinamentosModulos > 0) {
    diferenciais.push(
      en
        ? fontes.totalTreinamentosLicoes > 0
          ? `Proprietary staff-training material: ${fontes.totalTreinamentosModulos} modules, ${fontes.totalTreinamentosLicoes} lessons`
          : `Proprietary staff-training material: ${fontes.totalTreinamentosModulos} modules`
        : fontes.totalTreinamentosLicoes > 0
          ? `Material próprio de treinamento de equipes: ${fontes.totalTreinamentosModulos} módulos, ${fontes.totalTreinamentosLicoes} lições`
          : `Material próprio de treinamento de equipes: ${fontes.totalTreinamentosModulos} módulos`
    );
  }

  const servicos = montarServicos(
    fontes.precos,
    fontes.itensManuais,
    en ? SERVICOS_BASE_EN : SERVICOS_BASE
  );

  return {
    idioma,
    perfil: en ? PERFIL_RT_EN : PERFIL_RT,
    contato: CONTATO_RT,
    fotos: FOTOS_PORTFOLIO,
    rotulos: ROTULOS_PORTFOLIO[idioma],
    servicos: en ? traduzirServicosConhecidos(servicos) : servicos,
    publicos: en ? PUBLICOS_PORTFOLIO_EN : PUBLICOS_PORTFOLIO,
    passos: en ? PASSOS_PORTFOLIO_EN : PASSOS_PORTFOLIO,
    provas: montarProvas(idioma),
    perguntas: en ? PERGUNTAS_PORTFOLIO_EN : PERGUNTAS_PORTFOLIO,
    qualificacoes: en ? QUALIFICACOES_EN : QUALIFICACOES,
    experiencia: {
      areas: en ? [...AREAS_ATUACAO_EN] : [...AREAS_ATUACAO],
      segmentosAtendidos,
      totalEstabelecimentos: segmentosAtendidos.reduce(
        (soma, s) => soma + s.estabelecimentos,
        0
      ),
      totalVisitas: fontes.totalVisitas,
      demo: fontes.demo,
    },
    diferenciais: { itens: diferenciais, demo: fontes.demo },
    demo: fontes.demo,
  };
}

// ---------------------------------------------------------------------------
// Controle dela: ordem e visibilidade dos blocos. Padrão = tudo visível,
// na ordem declarada. Preferência guardada no navegador (custo zero, sem
// tabela nova); bloco novo em onda futura entra visível no fim.
// ---------------------------------------------------------------------------

export interface PreferenciaBloco {
  id: BlocoPortfolioId;
  visivel: boolean;
}

export const CHAVE_PREFERENCIAS_PORTFOLIO = 'portfolio-blocos-v1';

export function preferenciasPadrao(): PreferenciaBloco[] {
  return BLOCOS_PORTFOLIO.map((b) => ({ id: b.id, visivel: true }));
}

/** Lê a preferência salva tolerando lixo/versão antiga: ids desconhecidos
 *  somem, blocos que faltam entram visíveis no fim. */
export function normalizarPreferencias(bruto: unknown): PreferenciaBloco[] {
  const validos = new Set(BLOCOS_PORTFOLIO.map((b) => b.id));
  const resultado: PreferenciaBloco[] = [];
  if (Array.isArray(bruto)) {
    for (const item of bruto) {
      if (
        item &&
        typeof item === 'object' &&
        validos.has((item as PreferenciaBloco).id) &&
        !resultado.some((r) => r.id === (item as PreferenciaBloco).id)
      ) {
        resultado.push({
          id: (item as PreferenciaBloco).id,
          visivel: (item as PreferenciaBloco).visivel !== false,
        });
      }
    }
  }
  for (const bloco of BLOCOS_PORTFOLIO) {
    if (!resultado.some((r) => r.id === bloco.id)) {
      resultado.push({ id: bloco.id, visivel: true });
    }
  }
  return resultado;
}

export function lerPreferenciasPortfolio(): PreferenciaBloco[] {
  try {
    if (typeof localStorage === 'undefined') return preferenciasPadrao();
    const bruto = localStorage.getItem(CHAVE_PREFERENCIAS_PORTFOLIO);
    if (!bruto) return preferenciasPadrao();
    return normalizarPreferencias(JSON.parse(bruto));
  } catch {
    return preferenciasPadrao();
  }
}

export function salvarPreferenciasPortfolio(prefs: PreferenciaBloco[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(CHAVE_PREFERENCIAS_PORTFOLIO, JSON.stringify(prefs));
  } catch {
    // Sem storage (modo privado etc.): a preferência vale só na sessão.
  }
}

export function moverBloco(
  prefs: PreferenciaBloco[],
  id: BlocoPortfolioId,
  direcao: 'subir' | 'descer'
): PreferenciaBloco[] {
  const indice = prefs.findIndex((p) => p.id === id);
  const destino = direcao === 'subir' ? indice - 1 : indice + 1;
  if (indice < 0 || destino < 0 || destino >= prefs.length) return prefs;
  const copia = [...prefs];
  [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
  return copia;
}

export function alternarBloco(
  prefs: PreferenciaBloco[],
  id: BlocoPortfolioId
): PreferenciaBloco[] {
  return prefs.map((p) => (p.id === id ? { ...p, visivel: !p.visivel } : p));
}

/** Texto corrido do documento (para conferência/teste de vazamento). */
export function portfolioComoTexto(montado: PortfolioMontado): string {
  const partes: string[] = [
    montado.perfil.nome,
    montado.perfil.titulo,
    montado.perfil.registro,
    montado.perfil.cidade,
    montado.perfil.promessa,
    montado.perfil.resumo,
    montado.contato.email,
    montado.contato.whatsapp,
    montado.contato.instagram,
    ...montado.perfil.formacao,
    ...montado.perfil.idiomas.map((i) => `${i.idioma}: ${i.nivel}`),
    ...montado.servicos.flatMap((s) => [s.titulo, s.descricao ?? '', s.area ?? '']),
    ...montado.provas.flatMap((p) => [p.valor, p.rotulo]),
    ...montado.publicos.flatMap((p) => [p.segmento, p.dor, p.entrega, p.resultado]),
    ...montado.passos.flatMap((p) => [p.titulo, p.descricao, p.entrega]),
    ...montado.perguntas.flatMap((p) => [p.pergunta, p.resposta]),
    montado.rotulos.proximoPasso,
    `${montado.qualificacoes.totalCertificados} certificados, ${montado.qualificacoes.totalHoras} horas`,
    ...montado.qualificacoes.grupos.map(
      (g) => `${g.instituicao}: ${g.certificados}`
    ),
    ...montado.qualificacoes.destaques.map(
      (d) => `${d.curso} (${d.instituicao}, ${d.carga})`
    ),
    ...montado.experiencia.areas,
    ...montado.experiencia.segmentosAtendidos.map(
      (s) => `${s.segmento}: ${s.estabelecimentos}`
    ),
    ...montado.diferenciais.itens,
  ];
  return partes.join('\n');
}
