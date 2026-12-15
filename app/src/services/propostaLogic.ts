// Onda §79 (frente A) — proposta comercial automática.
//
// Monta a proposta a partir de duas fontes que o sistema já tem:
// 1. portfólio (§69/§70): serviços com título/descrição/área — a
//    mesma fonte que já nasce sem premissa interna;
// 2. itens precificados JÁ CALCULADOS (precificacaoLogic): esta
//    lógica recebe só o valor final pronto de cada item. Hora,
//    margem, imposto e custo NUNCA entram aqui — nem como campo do
//    input — então não têm como vazar para o documento do cliente.
//
// Defesa em profundidade: texto livre (descrição, escopo, condições,
// observação) passa por sanitização que remove CPF e termos de
// premissa interna, mesmo se digitados por engano. Assinatura da RT
// vem de dadosRt.ts (fonte única §74), sem CPF.
//
// Lógica pura: data de emissão injetada, nenhum acesso a banco/rede.

import { DADOS_RT } from './dadosRt';
import type { ServicoPortfolio } from './portfolioLogic';
import { formatarBRL } from './precificacaoLogic';

// ---------------------------------------------------------------------------
// Tipos de entrada/saída
// ---------------------------------------------------------------------------

export type PeriodicidadeProposta = 'unico' | 'mensal';

export interface ItemPropostaInput {
  titulo: string;
  descricao?: string | null;
  /** Quantidade (padrão 1). */
  quantidade?: number;
  /** 'mensal' = valor recorrente /mês; 'unico' = valor único. */
  periodicidade?: PeriodicidadeProposta;
  /**
   * Valor final JÁ calculado (precificacaoLogic) ou definido pela RT.
   * É o único número que entra: premissa interna não é recebida.
   */
  valor: number;
}

export interface DestinatarioProposta {
  nome: string;
  empresa?: string | null;
  cidade?: string | null;
}

export interface PropostaInput {
  destinatario: DestinatarioProposta;
  /** Serviços do portfólio selecionados (sem valores). */
  servicos?: ServicoPortfolio[];
  /** Itens com valor final pronto. */
  itens: ItemPropostaInput[];
  /** Linhas de escopo; vazio = deriva dos serviços/itens. */
  escopo?: string[];
  /** Condições comerciais; vazio = condições padrão abaixo. */
  condicoes?: string[];
  observacoes?: string | null;
  /** Data de emissão YYYY-MM-DD (injetada — lógica pura). */
  dataEmissao: string;
  /** Validade da proposta em dias corridos (padrão 15, editável). */
  validadeDias?: number;
  /**
   * Empresa na assinatura (opcional, §82): nasce vazia e só aparece
   * se a RT preencher. O sistema é dela — nenhuma empresa entra por
   * padrão na proposta.
   */
  empresaAssinatura?: string | null;
}

export interface ItemProposta {
  titulo: string;
  descricao: string | null;
  quantidade: number;
  periodicidade: PeriodicidadeProposta;
  valorUnitario: number;
  subtotal: number;
  rotuloValor: string;
}

export interface PropostaMontada {
  titulo: string;
  destinatario: DestinatarioProposta;
  dataEmissao: string;
  validadeAte: string;
  validadeDias: number;
  apresentacao: string;
  servicos: ServicoPortfolio[];
  escopo: string[];
  itens: ItemProposta[];
  totalUnico: number;
  totalMensal: number;
  condicoes: string[];
  observacoes: string | null;
  assinatura: {
    nome: string;
    titulo: string;
    registro: string;
    cidade: string;
    telefone: string;
    email: string;
    instagram: string;
    empresa: string | null;
  };
  /** Versão texto puro (copiar/compartilhar), mesmo conteúdo. */
  texto: string;
}

// ---------------------------------------------------------------------------
// Sanitização — premissa interna e CPF nunca saem
// ---------------------------------------------------------------------------

const CPF_RE = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g;

/** Termos de precificação interna proibidos no artefato do cliente. */
const TERMOS_INTERNOS: RegExp[] = [
  /hora\s+t[ée]cnica/gi,
  /\bmargem\b/gi,
  /\bimpostos?\b/gi,
  /\bcustos?\b/gi,
  /\bpremissas?\b/gi,
  /\bgross[-\s]?up\b/gi,
];

export function sanitizarTextoProposta(texto: string): string {
  let limpo = texto.replace(CPF_RE, '[removido]');
  for (const termo of TERMOS_INTERNOS) {
    limpo = limpo.replace(termo, '[removido]');
  }
  return limpo.replace(/\s{2,}/g, ' ').trim();
}

// ---------------------------------------------------------------------------
// Datas e valores
// ---------------------------------------------------------------------------

export function somarDiasISO(dataISO: string, dias: number): string {
  const base = Date.parse(`${dataISO}T00:00:00Z`);
  if (Number.isNaN(base)) return dataISO;
  return new Date(base + dias * 86_400_000).toISOString().slice(0, 10);
}

function fmtData(iso: string): string {
  const [ano, mes, dia] = iso.split('-');
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : iso;
}

function arredondar2(valor: number): number {
  return Math.round(valor * 100) / 100;
}

// ---------------------------------------------------------------------------
// Validação e montagem
// ---------------------------------------------------------------------------

export function validarPropostaInput(input: PropostaInput): string | null {
  if (!input.destinatario.nome.trim()) {
    return 'Informe o nome do destinatário da proposta.';
  }
  if (CPF_RE.test(input.destinatario.nome)) {
    CPF_RE.lastIndex = 0;
    return 'CPF não entra na proposta (LGPD) — use nome/empresa.';
  }
  CPF_RE.lastIndex = 0;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.dataEmissao)) {
    return 'Informe a data de emissão (AAAA-MM-DD).';
  }
  if (input.itens.length === 0) {
    return 'Selecione ao menos um item com valor para a proposta.';
  }
  for (const item of input.itens) {
    if (!item.titulo.trim()) return 'Todo item da proposta precisa de título.';
    // §104: valor R$ 0 não gera proposta — item sem valor definido
    // (campo vazio vira 0 na tela) saía como "R$ 0,00" para o cliente.
    if (!Number.isFinite(item.valor) || item.valor <= 0) {
      return `Informe um valor maior que zero no item "${item.titulo}" — proposta não sai com R$ 0.`;
    }
    if (
      item.quantidade !== undefined &&
      (!Number.isFinite(item.quantidade) || item.quantidade <= 0)
    ) {
      return `Quantidade inválida no item "${item.titulo}".`;
    }
  }
  if (
    input.validadeDias !== undefined &&
    (!Number.isFinite(input.validadeDias) || input.validadeDias <= 0)
  ) {
    return 'A validade da proposta deve ser de ao menos 1 dia.';
  }
  return null;
}

/**
 * Condições padrão — texto comercial neutro, sem premissa interna.
 * São condições de gestão da RT (editáveis na montagem), não norma.
 */
export function condicoesPadraoProposta(validadeAteISO: string): string[] {
  return [
    `Esta proposta é válida até ${fmtData(validadeAteISO)}. Após essa data, os valores podem ser revistos.`,
    'O início do trabalho é combinado após o aceite desta proposta, com agenda definida em conjunto.',
    'Os valores apresentados são os valores finais dos serviços descritos no escopo.',
    'Serviços fora do escopo descrito serão combinados à parte, antes da execução.',
  ];
}

export function montarProposta(input: PropostaInput): PropostaMontada {
  const s = sanitizarTextoProposta;
  const validadeDias = Math.max(1, Math.round(input.validadeDias ?? 15));
  const validadeAte = somarDiasISO(input.dataEmissao, validadeDias);

  const servicos = (input.servicos ?? [])
    .filter((servico) => servico.titulo.trim())
    .map((servico) => ({
      titulo: s(servico.titulo),
      descricao: servico.descricao ? s(servico.descricao) : null,
      area: servico.area ? s(servico.area) : null,
    }));

  const itens: ItemProposta[] = input.itens.map((item) => {
    const quantidade = item.quantidade ?? 1;
    const periodicidade = item.periodicidade ?? 'unico';
    const subtotal = arredondar2(quantidade * item.valor);
    return {
      titulo: s(item.titulo),
      descricao: item.descricao ? s(item.descricao) : null,
      quantidade,
      periodicidade,
      valorUnitario: arredondar2(item.valor),
      subtotal,
      rotuloValor:
        periodicidade === 'mensal'
          ? `${formatarBRL(subtotal)}/mês`
          : formatarBRL(subtotal),
    };
  });

  const totalUnico = arredondar2(
    itens
      .filter((i) => i.periodicidade === 'unico')
      .reduce((acc, i) => acc + i.subtotal, 0)
  );
  const totalMensal = arredondar2(
    itens
      .filter((i) => i.periodicidade === 'mensal')
      .reduce((acc, i) => acc + i.subtotal, 0)
  );

  const escopoInformado = (input.escopo ?? []).map(s).filter(Boolean);
  const escopo =
    escopoInformado.length > 0
      ? escopoInformado
      : itens.map((i) =>
          i.descricao ? `${i.titulo} — ${i.descricao}` : i.titulo
        );

  const condicoesInformadas = (input.condicoes ?? []).map(s).filter(Boolean);
  const condicoes =
    condicoesInformadas.length > 0
      ? condicoesInformadas
      : condicoesPadraoProposta(validadeAte);

  const destinatario: DestinatarioProposta = {
    nome: s(input.destinatario.nome),
    empresa: input.destinatario.empresa
      ? s(input.destinatario.empresa)
      : null,
    cidade: input.destinatario.cidade ? s(input.destinatario.cidade) : null,
  };

  const apresentacao =
    `Prezado(a) ${destinatario.nome}, apresento a proposta de ` +
    'assessoria e responsabilidade técnica em alimentos para o seu ' +
    'estabelecimento, com escopo, valores e condições descritos a seguir.';

  const assinatura = {
    nome: DADOS_RT.nome,
    titulo: 'Médica Veterinária',
    registro: DADOS_RT.crmv,
    cidade: DADOS_RT.cidade,
    telefone: DADOS_RT.telefone,
    email: DADOS_RT.email,
    instagram: DADOS_RT.instagram,
    empresa: input.empresaAssinatura?.trim()
      ? s(input.empresaAssinatura)
      : null,
  };

  const linhas: string[] = [
    'PROPOSTA COMERCIAL',
    `Para: ${destinatario.nome}${destinatario.empresa ? ` — ${destinatario.empresa}` : ''}${destinatario.cidade ? ` (${destinatario.cidade})` : ''}`,
    `Data: ${fmtData(input.dataEmissao)} · Válida até ${fmtData(validadeAte)}`,
    '',
    apresentacao,
  ];
  if (servicos.length > 0) {
    linhas.push('', 'SERVIÇOS');
    for (const servico of servicos) {
      linhas.push(
        `- ${servico.titulo}${servico.descricao ? `: ${servico.descricao}` : ''}`
      );
    }
  }
  linhas.push('', 'ESCOPO');
  escopo.forEach((linha) => linhas.push(`- ${linha}`));
  linhas.push('', 'INVESTIMENTO');
  for (const item of itens) {
    const qtd = item.quantidade !== 1 ? ` (${item.quantidade} × ${formatarBRL(item.valorUnitario)})` : '';
    linhas.push(`- ${item.titulo}${qtd}: ${item.rotuloValor}`);
  }
  if (totalUnico > 0) linhas.push(`Total único: ${formatarBRL(totalUnico)}`);
  if (totalMensal > 0) {
    linhas.push(`Total mensal: ${formatarBRL(totalMensal)}/mês`);
  }
  linhas.push('', 'CONDIÇÕES');
  condicoes.forEach((linha) => linhas.push(`- ${linha}`));
  const observacoes = input.observacoes ? s(input.observacoes) : null;
  if (observacoes) linhas.push('', 'OBSERVAÇÕES', observacoes);
  linhas.push(
    '',
    'ACEITE',
    `Aceito esta proposta, válida até ${fmtData(validadeAte)}, nos valores e no escopo descritos acima.`,
    'Nome: ________________________________________',
    'Assinatura: ________________________________________  Data: ____/____/________',
    '',
    'Atenciosamente,',
    assinatura.nome,
    assinatura.titulo,
    assinatura.registro,
    ...(assinatura.empresa ? [assinatura.empresa] : []),
    `${assinatura.cidade} · ${assinatura.telefone} · ${assinatura.email} · ${assinatura.instagram}`
  );

  return {
    titulo: 'Proposta comercial',
    destinatario,
    dataEmissao: input.dataEmissao,
    validadeAte,
    validadeDias,
    apresentacao,
    servicos,
    escopo,
    itens,
    totalUnico,
    totalMensal,
    condicoes,
    observacoes,
    assinatura,
    texto: linhas.join('\n'),
  };
}
