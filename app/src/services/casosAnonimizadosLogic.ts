// Onda §79 (frente B) — Biblioteca de casos anonimizados.
//
// NC/caso RESOLVIDO vira caso pesquisável (segmento, tipo, causa,
// ação, eficácia, lição) para reaproveitar o aprendizado sem expor
// cliente nem pessoa (LGPD; CONTRATO §3 regra 6 — caso técnico nunca
// registra nome de cliente).
//
// Anonimização TRAVADA, em duas camadas:
//  1. substituição: nomes conhecidos do cliente -> [cliente], nomes
//     de pessoas -> [pessoa], endereços conhecidos e padrões de
//     logradouro -> [endereço], valores R$ -> [valor], e os padrões
//     de simAnonimizacao.ts (CNPJ/CPF/e-mail) + telefone/CEP;
//  2. verificação de resíduo: depois de substituir, o texto é
//     varrido de novo com padrões MAIS LARGOS que os de substituição
//     (ex.: CPF com espaços "123 . 456 . 789 - 00", telefone só com
//     dígitos). Se sobrar qualquer padrão de CPF/CNPJ/telefone/
//     e-mail/R$ ou nome conhecido, a conversão é BLOQUEADA com o
//     motivo (tipo + campo, nunca o valor) — nada entra na
//     biblioteca "mais ou menos anonimizado".
//
// Limitação honesta (mesma de simAnonimizacao.ts): nome que o
// chamador NÃO informou em `nomesCliente`/`nomesPessoas` não é
// detectável por regex. Quem monta a biblioteca passa os nomes dos
// clientes/pessoas envolvidos; sem isso, só os padrões estruturados
// (documento/telefone/e-mail/valor/endereço) são removidos.

import {
  TIPO_DESVIO_LABEL,
  type Caso,
  type Criticidade,
  type TipoDesvio,
  type VerificacaoEficacia,
  type VisitaNc,
} from '../types/domain';
import { normalizeSearch } from '../utils/search';
import { anonimizar, detectarIdentificadores } from './simAnonimizacao';
import { expandirConsulta } from './conceitosRnc';
import { ultimaVerificacao, verificacoesDoCaso } from './similaridadeRnc';

export interface ContextoAnonimizacao {
  /** Segmento genérico do estabelecimento (ex.: 'pescado', 'mercado'). */
  segmento?: string | null;
  /** Nome fantasia, razão social e variações do cliente. */
  nomesCliente?: string[];
  /** Responsável, funcionários, fornecedores citados etc. */
  nomesPessoas?: string[];
  /** Endereços conhecidos (rua/número/cidade do cliente). */
  enderecos?: string[];
}

export type EficaciaCasoAnonimizado =
  | 'eficaz'
  | 'ineficaz'
  | 'reincidiu'
  | 'nao_verificado';

export const EFICACIA_LABEL: Record<EficaciaCasoAnonimizado, string> = {
  eficaz: 'Eficaz',
  ineficaz: 'Ineficaz',
  reincidiu: 'Reincidiu',
  nao_verificado: 'Eficácia não verificada',
};

export interface CasoAnonimizado {
  /** Id interno do caso/NC de origem (UUID, não identifica cliente). */
  id: string;
  origem: 'caso' | 'nc';
  segmento: string | null;
  tipo: TipoDesvio | null;
  tipoLabel: string;
  criticidade: Criticidade | null;
  setor: string | null;
  problema: string;
  causa: string | null;
  acao: string | null;
  eficacia: EficaciaCasoAnonimizado;
  /** Lição derivada dos próprios dados (eficácia + ação), sem inventar. */
  licao: string;
  /** Ano do registro — contexto sem data exata. */
  ano: number | null;
}

export type ResultadoConversao =
  | { ok: true; caso: CasoAnonimizado }
  | { ok: false; id: string; motivos: string[] };

// ---------------------------------------------------------------------------
// Substituição
// ---------------------------------------------------------------------------

// Palavras genéricas de razão social: substituir o token isolado
// apagaria texto técnico legítimo ("mercado", "alimentos"). O nome
// COMPLETO sempre é substituído; o token isolado, só se distintivo.
const TOKENS_GENERICOS = new Set([
  'mercado', 'supermercado', 'minimercado', 'industria', 'alimentos',
  'comercio', 'distribuidora', 'frigorifico', 'pescados', 'acougue',
  'padaria', 'restaurante', 'lanchonete', 'ltda', 'eireli', 'mei',
  'empresa', 'grupo', 'filial', 'matriz', 'central', 'casa', 'loja',
  'de', 'da', 'do', 'das', 'dos', 'e', 'em', 'para', 'com',
]);

function escaparRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Regex de um nome tolerante a acento/caixa: compara sobre o texto
 * original casando cada letra com suas variantes acentuadas comuns.
 */
function regexNome(nome: string): RegExp {
  const variantes: Record<string, string> = {
    a: '[aáàâãä]', e: '[eéèêë]', i: '[iíìîï]', o: '[oóòôõö]',
    u: '[uúùûü]', c: '[cç]', n: '[nñ]',
  };
  const corpo = normalizeSearch(nome)
    .split('')
    .map((ch) => variantes[ch] ?? escaparRegex(ch))
    .join('')
    .replace(/\s+/g, '\\s+');
  return new RegExp(`(?<![\\p{L}\\p{N}])${corpo}(?![\\p{L}\\p{N}])`, 'giu');
}

function substituirNomes(
  texto: string,
  nomes: string[],
  rotulo: string
): string {
  let out = texto;
  // Nome completo primeiro (mais longo primeiro), depois tokens
  // distintivos isolados — "Balbinotti" sozinho também identifica.
  const ordenados = [...nomes]
    .map((n) => n.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  for (const nome of ordenados) {
    out = out.replace(regexNome(nome), rotulo);
  }
  for (const nome of ordenados) {
    for (const token of normalizeSearch(nome).split(/[^a-z0-9]+/)) {
      if (token.length < 4 || TOKENS_GENERICOS.has(token)) continue;
      out = out.replace(regexNome(token), rotulo);
    }
  }
  return out;
}

const REGEX_VALOR_RS =
  /R\$\s*\d{1,3}(?:\.\d{3})*(?:,\d{2})?|\b\d{1,3}(?:\.\d{3})*,\d{2}\s*(?:reais|BRL)\b|\b\d+(?:[.,]\d+)?\s*(?:mil\s+)?reais\b/gi;
const REGEX_TELEFONE =
  /(?:\+55[\s.-]?)?(?:\(\d{2}\)[\s.-]?|\b\d{2}[\s.-])?9\d{4}[\s.-]\d{4}\b|(?:\+55[\s.-]?)?\(\d{2}\)[\s.-]?\d{4}[\s.-]\d{4}\b/g;
const REGEX_CEP = /\b\d{5}-\d{3}\b/g;
const REGEX_LOGRADOURO =
  /\b(?:rua|avenida|av\.|rodovia|estrada|travessa|alameda|praça|praca|beco|via)\s+[^,;\n]+(?:,\s*(?:n[ºo.]?\s*)?\d+[a-z]?)?/gi;

/** Anonimiza um texto livre (camada 1). Exportada p/ teste e reuso. */
export function anonimizarTextoCaso(
  texto: string | null | undefined,
  contexto: ContextoAnonimizacao = {}
): string {
  let out = texto ?? '';
  if (!out) return '';
  for (const endereco of contexto.enderecos ?? []) {
    if (endereco.trim()) out = out.replace(regexNome(endereco), '[endereço]');
  }
  out = substituirNomes(out, contexto.nomesCliente ?? [], '[cliente]');
  out = substituirNomes(out, contexto.nomesPessoas ?? [], '[pessoa]');
  out = out.replace(REGEX_LOGRADOURO, '[endereço]');
  out = out.replace(REGEX_CEP, '[endereço]');
  out = out.replace(REGEX_VALOR_RS, '[valor]');
  out = out.replace(REGEX_TELEFONE, '[telefone]');
  // CNPJ/CPF (formatado e sem formatação validado) e e-mail.
  out = anonimizar(out);
  return out.replace(/[ \t]{2,}/g, ' ').trim();
}

// ---------------------------------------------------------------------------
// Verificação de resíduo (camada 2 — padrões mais largos que os de cima)
// ---------------------------------------------------------------------------

export type TipoResiduo =
  | 'CPF'
  | 'CNPJ'
  | 'telefone'
  | 'e-mail'
  | 'valor'
  | 'nome conhecido';

const PADROES_RESIDUO: Array<{ tipo: TipoResiduo; regex: RegExp }> = [
  // CPF/CNPJ com separadores variados ou espaços entre os grupos.
  { tipo: 'CNPJ', regex: /\d{2}[\s./-]+\d{3}[\s./-]+\d{3}[\s./-]+\d{4}[\s./-]+\d{2}/ },
  { tipo: 'CPF', regex: /\d{3}[\s./-]+\d{3}[\s./-]+\d{3}[\s./-]+\d{2}/ },
  // Telefone: formatado, com DDD, ou 10-11 dígitos seguidos começando
  // com DDD válido + 9 (celular) — número longo qualquer não bloqueia.
  {
    tipo: 'telefone',
    regex:
      /(?:\+55[\s.-]?)?(?:\(\d{2}\)[\s.-]?)?9\d{4}[\s.-]\d{4}\b|(?<!\d)(?:[1-9]\d)9\d{8}(?!\d)/,
  },
  { tipo: 'e-mail', regex: /[A-Za-z0-9._%+-]+\s*@\s*[A-Za-z0-9.-]+\.[A-Za-z]{2,}/ },
  { tipo: 'valor', regex: /R\$\s*\d/ },
];

/**
 * Tipos de identificador que AINDA aparecem no texto (sem devolver o
 * valor — o relatório de bloqueio não pode vazar o dado). Lista
 * vazia = texto limpo para a biblioteca.
 */
export function detectarResiduos(
  texto: string,
  contexto: ContextoAnonimizacao = {}
): TipoResiduo[] {
  const achados = new Set<TipoResiduo>();
  for (const { tipo, regex } of PADROES_RESIDUO) {
    if (regex.test(texto)) achados.add(tipo);
  }
  // CNPJ/CPF sem formatação com dígito verificador válido.
  for (const id of detectarIdentificadores(texto)) {
    achados.add(id.tipo === 'e-mail' ? 'e-mail' : id.tipo);
  }
  const normalizado = normalizeSearch(texto);
  const nomes = [
    ...(contexto.nomesCliente ?? []),
    ...(contexto.nomesPessoas ?? []),
    ...(contexto.enderecos ?? []),
  ];
  for (const nome of nomes) {
    const n = normalizeSearch(nome);
    if (n && normalizado.includes(n)) achados.add('nome conhecido');
  }
  return [...achados];
}

// ---------------------------------------------------------------------------
// Conversão caso/NC resolvido -> biblioteca
// ---------------------------------------------------------------------------

function licaoDe(
  eficacia: EficaciaCasoAnonimizado,
  acao: string | null
): string {
  if (!acao) {
    return eficacia === 'nao_verificado'
      ? 'Sem ação registrada e sem verificação de eficácia — tratar como hipótese, não como solução comprovada.'
      : `Eficácia registrada como ${EFICACIA_LABEL[eficacia].toLowerCase()}, mas sem ação descrita no registro.`;
  }
  switch (eficacia) {
    case 'eficaz':
      return `Funcionou: ${acao}`;
    case 'ineficaz':
      return `Não resolveu — revisar antes de repetir: ${acao}`;
    case 'reincidiu':
      return `Reincidiu depois desta ação — exige causa raiz mais profunda: ${acao}`;
    case 'nao_verificado':
      return `Ação aplicada, eficácia ainda não verificada: ${acao}`;
  }
}

interface CamposBrutos {
  id: string;
  origem: 'caso' | 'nc';
  tipo: TipoDesvio | null;
  criticidade: Criticidade | null;
  setor: string | null;
  problema: string;
  causa: string | null;
  acao: string | null;
  eficacia: EficaciaCasoAnonimizado;
  ano: number | null;
}

function montar(
  brutos: CamposBrutos,
  contexto: ContextoAnonimizacao
): ResultadoConversao {
  const campos: Record<string, string | null> = {
    segmento: contexto.segmento ?? null,
    setor: brutos.setor,
    problema: brutos.problema,
    causa: brutos.causa,
    acao: brutos.acao,
  };
  const limpos: Record<string, string | null> = {};
  const motivos: string[] = [];
  for (const [campo, valor] of Object.entries(campos)) {
    if (valor == null || !valor.trim()) {
      limpos[campo] = null;
      continue;
    }
    const limpo = anonimizarTextoCaso(valor, contexto);
    const residuos = detectarResiduos(limpo, contexto);
    for (const tipo of residuos) {
      motivos.push(
        `campo "${campo}" ainda contém padrão de ${tipo} após anonimizar`
      );
    }
    limpos[campo] = limpo || null;
  }
  if (!limpos.problema) motivos.push('problema vazio após anonimizar');
  if (motivos.length > 0) return { ok: false, id: brutos.id, motivos };
  return {
    ok: true,
    caso: {
      id: brutos.id,
      origem: brutos.origem,
      segmento: limpos.segmento,
      tipo: brutos.tipo,
      tipoLabel: brutos.tipo ? TIPO_DESVIO_LABEL[brutos.tipo] : 'Sem classificação',
      criticidade: brutos.criticidade,
      setor: limpos.setor,
      problema: limpos.problema as string,
      causa: limpos.causa,
      acao: limpos.acao,
      eficacia: brutos.eficacia,
      licao: licaoDe(brutos.eficacia, limpos.acao),
      ano: brutos.ano,
    },
  };
}

function anoDe(dataIso: string | null | undefined): number | null {
  const ano = Number((dataIso ?? '').slice(0, 4));
  return Number.isInteger(ano) && ano >= 2000 && ano <= 2100 ? ano : null;
}

/**
 * Caso técnico resolvido -> biblioteca. Caso aberto/em andamento é
 * bloqueado: biblioteca é de aprendizado fechado, não de pendência.
 * A eficácia vem da verificação mais recente do caso.
 */
export function converterCasoParaBiblioteca(
  caso: Caso,
  verificacoes: VerificacaoEficacia[] = [],
  contexto: ContextoAnonimizacao = {}
): ResultadoConversao {
  if (caso.status !== 'resolvido') {
    return {
      ok: false,
      id: caso.id,
      motivos: [`caso não resolvido (status: ${caso.status})`],
    };
  }
  const ultima = ultimaVerificacao(verificacoesDoCaso(caso.id, verificacoes));
  return montar(
    {
      id: caso.id,
      origem: 'caso',
      tipo: caso.tipoDesvio ?? null,
      criticidade: caso.criticidade ?? null,
      setor: caso.setor,
      problema: caso.problema,
      causa: caso.causaRaiz ?? null,
      acao: caso.solucao,
      eficacia: ultima ? ultima.resultado : 'nao_verificado',
      ano: anoDe(caso.criadoEm),
    },
    contexto
  );
}

/**
 * NC de visita -> biblioteca. NC não tem status próprio (fechamento
 * é derivado — ver VisitaNc em domain.ts), então o chamador declara
 * `resolvida` e a eficácia conhecida; sem isso, bloqueia.
 */
export function converterNcParaBiblioteca(
  nc: VisitaNc,
  opcoes: {
    resolvida: boolean;
    eficacia?: EficaciaCasoAnonimizado;
    tipo?: TipoDesvio | null;
    dataVisita?: string | null;
  },
  contexto: ContextoAnonimizacao = {}
): ResultadoConversao {
  if (!opcoes.resolvida) {
    return { ok: false, id: nc.id, motivos: ['NC não resolvida'] };
  }
  return montar(
    {
      id: nc.id,
      origem: 'nc',
      tipo: opcoes.tipo ?? null,
      criticidade: nc.criticidade ?? null,
      setor: nc.setor,
      problema: nc.descricao,
      causa: nc.causaRaiz ?? null,
      acao: nc.acaoCorretiva || null,
      eficacia: opcoes.eficacia ?? 'nao_verificado',
      ano: anoDe(opcoes.dataVisita),
    },
    contexto
  );
}

export interface BibliotecaCasos {
  casos: CasoAnonimizado[];
  /** Resolvidos que NÃO entraram (resíduo de identificador etc.). */
  bloqueados: Array<{ id: string; motivos: string[] }>;
  /** Não resolvidos, fora da biblioteca por definição. */
  naoResolvidos: number;
}

/**
 * Monta a biblioteca a partir dos casos carregados. `contextoPorCaso`
 * traz segmento/nomes por id de caso (o Caso, por regra, não guarda
 * cliente — quem conhece o vínculo é o chamador).
 */
export function montarBibliotecaCasos(
  casos: Caso[],
  verificacoes: VerificacaoEficacia[] = [],
  contextoPorCaso: Record<string, ContextoAnonimizacao> = {}
): BibliotecaCasos {
  const biblioteca: BibliotecaCasos = { casos: [], bloqueados: [], naoResolvidos: 0 };
  for (const caso of casos) {
    if (caso.status !== 'resolvido') {
      biblioteca.naoResolvidos += 1;
      continue;
    }
    const resultado = converterCasoParaBiblioteca(
      caso,
      verificacoes,
      contextoPorCaso[caso.id] ?? {}
    );
    if (resultado.ok) biblioteca.casos.push(resultado.caso);
    else biblioteca.bloqueados.push({ id: resultado.id, motivos: resultado.motivos });
  }
  biblioteca.casos.sort((a, b) => (b.ano ?? 0) - (a.ano ?? 0));
  return biblioteca;
}

// ---------------------------------------------------------------------------
// Busca na biblioteca (texto com expansão por conceito, segmento, tipo)
// ---------------------------------------------------------------------------

export interface FiltroBiblioteca {
  texto?: string;
  segmento?: string | null;
  tipo?: TipoDesvio | null;
  eficacia?: EficaciaCasoAnonimizado | null;
}

export function buscarCasosAnonimizados(
  casos: CasoAnonimizado[],
  filtro: FiltroBiblioteca = {}
): CasoAnonimizado[] {
  const termos = filtro.texto?.trim() ? expandirConsulta(filtro.texto) : [];
  const segmento = filtro.segmento ? normalizeSearch(filtro.segmento) : null;
  return casos.filter((caso) => {
    if (segmento && normalizeSearch(caso.segmento) !== segmento) return false;
    if (filtro.tipo && caso.tipo !== filtro.tipo) return false;
    if (filtro.eficacia && caso.eficacia !== filtro.eficacia) return false;
    if (termos.length === 0) return true;
    const campos = [
      caso.problema, caso.causa, caso.acao, caso.licao, caso.setor,
      caso.segmento, caso.tipoLabel,
    ]
      .filter(Boolean)
      .map((c) => normalizeSearch(c as string));
    return termos.some((termo) =>
      campos.some((campo) => campo.includes(normalizeSearch(termo)))
    );
  });
}

/** Segmentos presentes na biblioteca (p/ o filtro), ordenados. */
export function listarSegmentos(casos: CasoAnonimizado[]): string[] {
  return [...new Set(casos.map((c) => c.segmento).filter(Boolean) as string[])].sort(
    (a, b) => a.localeCompare(b, 'pt-BR')
  );
}

/** Tipos de desvio presentes na biblioteca (p/ o filtro). */
export function listarTipos(casos: CasoAnonimizado[]): TipoDesvio[] {
  return [...new Set(casos.map((c) => c.tipo).filter(Boolean) as TipoDesvio[])];
}
