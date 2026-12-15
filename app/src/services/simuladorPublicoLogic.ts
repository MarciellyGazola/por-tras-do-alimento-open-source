// Onda §79 frente C — landing pública + simulador de estimativa.
//
// REGRA CENTRAL: este módulo é a vitrine. Ele NÃO importa nem conhece
// a precificação interna (precificacaoLogic.ts): nenhuma premissa
// interna de cálculo entra aqui, nem no número nem no texto. O que
// existe são faixas públicas genéricas de referência (abaixo),
// documentadas como premissas públicas, para a pessoa ter uma ordem
// de grandeza antes da conversa — a proposta final só nasce depois
// do diagnóstico, com a RT. Os valores das tabelas são referência
// inicial de conversa e devem ser revisados/confirmados pela RT
// antes de qualquer publicação da landing (nada aqui é publicado
// automaticamente; publicação só quando ela pedir).
//
// LGPD: o lead não é enviado para servidor nenhum por este módulo.
// Ele vira um registro local (tipo LeadPublico) que a tela guarda no
// próprio navegador e/ou transforma em mensagem que a própria pessoa
// decide enviar pelo canal de contato autorizado (WhatsApp/e-mail).
// Consentimento explícito é obrigatório para gerar o registro.

import { CONTATO_RT, PERFIL_RT } from './portfolioLogic';

// ---------------------------------------------------------------------------
// Entradas públicas do simulador
// ---------------------------------------------------------------------------

export type SegmentoPublico =
  | 'origem-animal'
  | 'mercado-varejo'
  | 'servicos-alimentacao'
  | 'agroindustria'
  | 'outro';

export type PortePublico = 'pequeno' | 'medio' | 'grande';

export type ServicoPublico =
  | 'responsabilidade-tecnica'
  | 'bpf-pops'
  | 'treinamento-equipe'
  | 'rotulagem'
  | 'auditoria-acompanhamento'
  | 'registro-inspecao';

export const SEGMENTOS_PUBLICOS: Array<{ id: SegmentoPublico; rotulo: string }> = [
  { id: 'origem-animal', rotulo: 'Produtos de origem animal (pescado, carnes, laticínios)' },
  { id: 'mercado-varejo', rotulo: 'Mercado / varejo de alimentos' },
  { id: 'servicos-alimentacao', rotulo: 'Serviço de alimentação (restaurante, padaria, cozinha)' },
  { id: 'agroindustria', rotulo: 'Agroindústria / indústria de alimentos' },
  { id: 'outro', rotulo: 'Outro estabelecimento de alimentos' },
];

export const PORTES_PUBLICOS: Array<{ id: PortePublico; rotulo: string; detalhe: string }> = [
  { id: 'pequeno', rotulo: 'Pequeno', detalhe: 'Equipe enxuta, uma unidade, operação simples' },
  { id: 'medio', rotulo: 'Médio', detalhe: 'Equipe maior ou operação com mais etapas e setores' },
  { id: 'grande', rotulo: 'Grande', detalhe: 'Operação ampla, vários setores ou mais de uma unidade' },
];

export const SERVICOS_PUBLICOS: Array<{
  id: ServicoPublico;
  rotulo: string;
  detalhe: string;
  recorrente: boolean;
}> = [
  {
    id: 'responsabilidade-tecnica',
    rotulo: 'Responsabilidade técnica mensal',
    detalhe: 'Visitas, relatório e checklist atualizado, com rotina mensal (/mês)',
    recorrente: true,
  },
  {
    id: 'bpf-pops',
    rotulo: 'Implantação de BPF e POPs',
    detalhe: 'Manual de Boas Práticas e procedimentos adaptados à unidade',
    recorrente: false,
  },
  {
    id: 'treinamento-equipe',
    rotulo: 'Treinamento da equipe',
    detalhe: 'Aula presencial com registro de presença e certificado',
    recorrente: false,
  },
  {
    id: 'rotulagem',
    rotulo: 'Revisão de rótulos',
    detalhe: 'Conferência de rótulos conforme a legislação vigente',
    recorrente: false,
  },
  {
    id: 'auditoria-acompanhamento',
    rotulo: 'Auditoria e acompanhamento',
    detalhe: 'Auditoria interna, plano de ação e acompanhamento da adequação',
    recorrente: true,
  },
  {
    id: 'registro-inspecao',
    rotulo: 'Assessoria para registro e inspeção',
    detalhe: 'Organização documental e preparação para SIM, SIE, SIF ou SISBI',
    recorrente: false,
  },
];

// ---------------------------------------------------------------------------
// Premissas públicas genéricas (documentadas de propósito)
//
// São faixas de referência para conversa inicial, em R$/mês, pensadas
// para estabelecimentos da região de atuação. Não derivam de nenhuma
// planilha interna: são números redondos de vitrine, sempre exibidos
// como faixa (nunca valor fechado) e sempre com o aviso de que a
// proposta final vem depois do diagnóstico. Revisar com a RT antes
// de publicar.
// ---------------------------------------------------------------------------

export const PREMISSAS_PUBLICAS = {
  /** Faixa mensal de referência da rotina de acompanhamento, por porte. */
  faixaBasePorPorte: {
    pequeno: { min: 700, max: 1100 },
    medio: { min: 1100, max: 1700 },
    grande: { min: 1700, max: 2600 },
  } as Record<PortePublico, { min: number; max: number }>,
  /**
   * Ajuste de referência por segmento (multiplicador da faixa base):
   * segmentos com inspeção oficial e mais exigências documentais
   * tendem a pedir acompanhamento mais intenso.
   */
  ajustePorSegmento: {
    'origem-animal': 1.2,
    agroindustria: 1.15,
    'mercado-varejo': 1.0,
    'servicos-alimentacao': 0.95,
    outro: 1.0,
  } as Record<SegmentoPublico, number>,
  /** A faixa base considera 1 visita/mês; cada visita a mais soma esta referência. */
  faixaPorVisitaExtra: { min: 250, max: 400 },
  /**
   * Serviços recorrentes somam referência mensal; serviços pontuais
   * (implantação, treinamento, rótulo, registro) NÃO entram na faixa
   * mensal — são listados como itens a orçar após o diagnóstico,
   * para não misturar investimento único com mensalidade.
   */
  faixaMensalPorServicoRecorrente: {
    'responsabilidade-tecnica': { min: 0, max: 0 }, // já é a rotina da faixa base
    'auditoria-acompanhamento': { min: 300, max: 500 },
  } as Partial<Record<ServicoPublico, { min: number; max: number }>>,
  /** Faixas sempre arredondadas para múltiplos deste valor. */
  arredondamento: 50,
  visitasMin: 1,
  visitasMax: 8,
} as const;

export const TEXTOS_SIMULADOR_PUBLICO = {
  titulo: 'Simule uma estimativa inicial',
  introducao:
    'Responda em menos de um minuto e veja uma faixa de referência mensal ' +
    'para o acompanhamento do seu estabelecimento.',
  avisoEstimativa:
    'Estimativa inicial, apenas como referência de conversa. A proposta ' +
    'final é fechada depois do diagnóstico do estabelecimento, sem compromisso.',
  avisoPontuais:
    'Itens pontuais selecionados são orçados à parte, após o diagnóstico — ' +
    'eles não entram na faixa mensal acima.',
  rotuloFaixa: 'Faixa de referência mensal',
  consentimento:
    'Autorizo a Marcielly a usar o nome e o contato informados apenas para ' +
    'retornar sobre esta solicitação de proposta.',
  privacidade:
    'Como funciona o envio: ao solicitar, seu aplicativo de e-mail abre com ' +
    'a mensagem já preenchida para a Marcielly — nada é enviado até você ' +
    'conferir e tocar em enviar (ou escolher o WhatsApp). Uma cópia da ' +
    'solicitação fica guardada só neste aparelho, por até 90 dias, para ' +
    'você reenviar se precisar; apagar os dados do navegador remove essa ' +
    'cópia. Depois de enviada, você pode pedir a exclusão dos seus dados ' +
    'pelo e-mail de contato. Nada fica publicado.',
} as const;

// ---------------------------------------------------------------------------
// Estimativa em faixa (monotônica: mais porte/visitas/serviços nunca
// diminui a faixa)
// ---------------------------------------------------------------------------

export interface EntradaSimulador {
  segmento: SegmentoPublico;
  porte: PortePublico;
  visitasMes: number;
  servicos: ServicoPublico[];
}

export interface EstimativaPublica {
  faixaMensal: { min: number; max: number };
  faixaFormatada: string;
  /** Serviços pontuais escolhidos: orçados à parte após o diagnóstico. */
  itensPontuais: ServicoPublico[];
  aviso: string;
  resumo: string;
}

function arredondarFaixa(valor: number, direcao: 'baixo' | 'cima'): number {
  const passo = PREMISSAS_PUBLICAS.arredondamento;
  const fn = direcao === 'baixo' ? Math.floor : Math.ceil;
  return Math.max(passo, fn(valor / passo) * passo);
}

/** Rótulos legíveis dos serviços pontuais (orçados à parte). §108. */
export function rotulosItensPontuais(estimativa: EstimativaPublica): string[] {
  return estimativa.itensPontuais.map(
    (id) => SERVICOS_PUBLICOS.find((s) => s.id === id)?.rotulo ?? id,
  );
}

/** Teto da mensagem livre do lead (mesmo limite do campo na tela). */
export const LIMITE_MENSAGEM_LEAD = 1000;

export function formatarFaixaBRL(faixa: { min: number; max: number }): string {
  const fmt = (v: number) =>
    v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  return `${fmt(faixa.min)} a ${fmt(faixa.max)} /mês`;
}

export function estimarFaixaPublica(entrada: EntradaSimulador): EstimativaPublica {
  const visitas = Math.min(
    PREMISSAS_PUBLICAS.visitasMax,
    Math.max(PREMISSAS_PUBLICAS.visitasMin, Math.trunc(entrada.visitasMes) || 1),
  );
  const base = PREMISSAS_PUBLICAS.faixaBasePorPorte[entrada.porte];
  const ajuste = PREMISSAS_PUBLICAS.ajustePorSegmento[entrada.segmento];
  const extras = visitas - 1;
  let min = base.min * ajuste + extras * PREMISSAS_PUBLICAS.faixaPorVisitaExtra.min;
  let max = base.max * ajuste + extras * PREMISSAS_PUBLICAS.faixaPorVisitaExtra.max;

  const unicos = [...new Set(entrada.servicos)];
  const itensPontuais: ServicoPublico[] = [];
  for (const servico of unicos) {
    const faixaServico = PREMISSAS_PUBLICAS.faixaMensalPorServicoRecorrente[servico];
    if (faixaServico) {
      min += faixaServico.min;
      max += faixaServico.max;
    } else {
      itensPontuais.push(servico);
    }
  }

  const faixaMensal = {
    min: arredondarFaixa(min, 'baixo'),
    max: arredondarFaixa(max, 'cima'),
  };
  const rotuloSegmento = SEGMENTOS_PUBLICOS.find((s) => s.id === entrada.segmento)?.rotulo ?? '';
  const rotuloPorte = PORTES_PUBLICOS.find((p) => p.id === entrada.porte)?.rotulo ?? '';
  return {
    faixaMensal,
    faixaFormatada: formatarFaixaBRL(faixaMensal),
    itensPontuais,
    aviso: TEXTOS_SIMULADOR_PUBLICO.avisoEstimativa,
    resumo:
      `${rotuloSegmento} · porte ${rotuloPorte.toLowerCase()} · ` +
      `${visitas} ${visitas === 1 ? 'visita' : 'visitas'}/mês · ` +
      `faixa de referência ${formatarFaixaBRL(faixaMensal)}`,
  };
}

// ---------------------------------------------------------------------------
// Lead: validação + registro local (sem envio para servidor)
// ---------------------------------------------------------------------------

export interface EntradaLead {
  nome: string;
  contato: string;
  segmento: SegmentoPublico;
  mensagem?: string;
  consentimento: boolean;
  simulacao?: EntradaSimulador;
}

export interface LeadPublico {
  id: string;
  criadoEm: string;
  origem: 'landing-simulador';
  status: 'novo';
  nome: string;
  contato: string;
  contatoTipo: 'email' | 'telefone';
  segmento: SegmentoPublico;
  mensagem: string;
  consentimento: true;
  estimativa: EstimativaPublica | null;
}

export type ResultadoLead =
  | { ok: true; lead: LeadPublico }
  | { ok: false; erros: string[] };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Classifica o contato: e-mail válido ou telefone BR com DDD (10–13 dígitos). */
export function classificarContato(bruto: string): 'email' | 'telefone' | null {
  const contato = bruto.trim();
  if (EMAIL_RE.test(contato)) return 'email';
  const digitos = contato.replace(/\D/g, '');
  // 10–11 dígitos (DDD + número) ou com código do país (12–13, começando 55)
  if (digitos.length >= 10 && digitos.length <= 11) return 'telefone';
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith('55')) return 'telefone';
  return null;
}

export function validarLead(entrada: EntradaLead): string[] {
  const erros: string[] = [];
  if (entrada.nome.trim().length < 2) erros.push('Informe seu nome.');
  if (!classificarContato(entrada.contato)) {
    erros.push('Informe um e-mail válido ou um telefone com DDD.');
  }
  if (!SEGMENTOS_PUBLICOS.some((s) => s.id === entrada.segmento)) {
    erros.push('Escolha o segmento do estabelecimento.');
  }
  if ((entrada.mensagem ?? '').trim().length > LIMITE_MENSAGEM_LEAD) {
    erros.push(`Mensagem muito longa (máximo de ${LIMITE_MENSAGEM_LEAD} caracteres).`);
  }
  if (!entrada.consentimento) {
    erros.push('É preciso autorizar o retorno para registrar a solicitação.');
  }
  return erros;
}

/**
 * Monta o registro local do lead. Função pura: quem chama decide onde
 * guardar (navegador da pessoa) — nada sai para servidor daqui.
 */
export function criarLeadLocal(
  entrada: EntradaLead,
  agoraISO: string,
  id: string,
): ResultadoLead {
  const erros = validarLead(entrada);
  if (erros.length > 0) return { ok: false, erros };
  const contatoTipo = classificarContato(entrada.contato)!;
  return {
    ok: true,
    lead: {
      id,
      criadoEm: agoraISO,
      origem: 'landing-simulador',
      status: 'novo',
      nome: entrada.nome.trim(),
      contato: entrada.contato.trim(),
      contatoTipo,
      segmento: entrada.segmento,
      mensagem: (entrada.mensagem ?? '').trim(),
      consentimento: true,
      estimativa: entrada.simulacao ? estimarFaixaPublica(entrada.simulacao) : null,
    },
  };
}

/**
 * Mensagem pronta para a própria pessoa enviar pelo canal autorizado.
 * O envio é dela, no aparelho dela — a landing não dispara nada.
 */
export function montarMensagemLead(lead: LeadPublico): string {
  const linhas = [
    `Olá, ${PERFIL_RT.nome.split(' ')[0]}! Sou ${lead.nome} e quero solicitar uma proposta.`,
    '',
    `Nome: ${lead.nome}`,
    `Contato para retorno: ${lead.contato}`,
    `Segmento: ${SEGMENTOS_PUBLICOS.find((s) => s.id === lead.segmento)?.rotulo ?? lead.segmento}.`,
  ];
  if (lead.estimativa) {
    linhas.push(`Simulação feita no portfólio: ${lead.estimativa.resumo}.`);
    if (lead.estimativa.itensPontuais.length > 0) {
      const rotulos = rotulosItensPontuais(lead.estimativa).join(', ');
      linhas.push(`Serviços pontuais de interesse: ${rotulos}.`);
    }
  }
  if (lead.mensagem) linhas.push('', `Mensagem: ${lead.mensagem}`);
  linhas.push('', 'Pode me enviar a proposta e os próximos passos? Obrigado(a)!');
  return linhas.join('\n');
}

export function linkWhatsAppLead(lead: LeadPublico): string {
  return `${CONTATO_RT.whatsappLink}?text=${encodeURIComponent(montarMensagemLead(lead))}`;
}

export function linkEmailLead(lead: LeadPublico): string {
  const assunto = encodeURIComponent(`Solicitação de proposta — ${lead.nome} (simulação do portfólio)`);
  return `mailto:${CONTATO_RT.email}?subject=${assunto}&body=${encodeURIComponent(montarMensagemLead(lead))}`;
}

/** Chave do registro local no navegador da pessoa (sem servidor). */
export const CHAVE_LEADS_LOCAL = 'landing-leads-v1';
