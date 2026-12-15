// Navegação — §79 (menu "Mais") evoluída na onda 4 do consenso
// §96/§97 (§99): 4 entradas — Hoje / Clientes / Em Campo /
// Biblioteca — com busca global (Layout) e o resto atrás do "Mais"
// expansível. Lógica pura (sem React/ícones): o Layout só mapeia
// id -> rótulo/ícone e renderiza nesta ordem.
//
// Regra travada: NADA é apagado. Toda NavSection2B aparece EXATAMENTE
// uma vez, ou numa das 4 entradas ou num grupo do "Mais" (teste em
// navLogic.test.ts). 'vencimentos' continua na lista: o App o
// redireciona para o Calendário (link antigo/atalho), mas a rota
// segue acessível pelo menu — remover o item esconderia a seção.

import type { NavSection } from '../types/domain';

// NavSection (domain.ts) ainda não inclui as seções dos Blocos 2B/2C
// e ondas seguintes — a extensão vivia no Layout.tsx e mudou para cá
// (§79) para a lógica de navegação ser testável sem importar React.
// O Layout re-exporta o tipo, então o App não muda.
export type NavSection2B =
  | NavSection
  | 'modelos'
  | 'documentos'
  | 'casos'
  | 'arts'
  | 'pacs'
  | 'legislacao'
  | 'precificacao'
  | 'portfolio'
  | 'insumos'
  | 'produtos'
  | 'catalogo'
  | 'treinamentos'
  | 'perigos'
  | 'revisao'
  | 'operacao'
  | 'auditorias'
  | 'minha-semana'
  | 'primeira-visita'
  | 'biblioteca-casos'
  | 'comercial';

// Registro de TODAS as seções: o Record<NavSection2B, true> faz o
// tsc falhar se uma seção nova entrar no tipo e não for registrada
// aqui (e, pelo teste, posicionada no menu exatamente uma vez).
const REGISTRO_SECOES: Record<NavSection2B, true> = {
  inicio: true,
  clientes: true,
  visitas: true,
  calendario: true,
  exigencias: true,
  vencimentos: true,
  financeiro: true,
  agenda: true,
  tempo: true,
  backup: true,
  modelos: true,
  documentos: true,
  casos: true,
  arts: true,
  pacs: true,
  legislacao: true,
  precificacao: true,
  portfolio: true,
  insumos: true,
  produtos: true,
  catalogo: true,
  treinamentos: true,
  perigos: true,
  revisao: true,
  operacao: true,
  auditorias: true,
  'minha-semana': true,
  'primeira-visita': true,
  'biblioteca-casos': true,
  comercial: true,
};

export const TODAS_SECOES_NAV = Object.keys(
  REGISTRO_SECOES
) as NavSection2B[];

export type EntradaNavId = 'hoje' | 'clientes' | 'em-campo' | 'biblioteca';

export interface EntradaNav {
  id: EntradaNavId;
  titulo: string;
  /** Seção aberta ao tocar na entrada fechada (a "casa" da entrada). */
  destino: NavSection2B;
  /** Seções da entrada, na ordem de exibição (destino é a primeira). */
  itens: NavSection2B[];
}

/**
 * As 4 entradas do consenso §96 (§99): o dia (Hoje), a carteira
 * (Clientes), o trabalho na rua/no estabelecimento (Em Campo) e o
 * conhecimento reutilizável (Biblioteca). Cada seção mora numa
 * entrada só — nada duplicado, nada escondido sem caminho: entrada
 * fechada expande, e a busca global continua no topo.
 */
export const NAV_ENTRADAS: EntradaNav[] = [
  {
    id: 'hoje',
    titulo: 'Hoje',
    destino: 'inicio',
    itens: [
      'inicio',
      'minha-semana',
      'agenda',
      'calendario',
      'vencimentos',
      'exigencias',
      'revisao',
    ],
  },
  {
    id: 'clientes',
    titulo: 'Clientes',
    destino: 'clientes',
    itens: [
      'clientes',
      'primeira-visita',
      'documentos',
      'arts',
      'comercial',
      'financeiro',
    ],
  },
  {
    id: 'em-campo',
    titulo: 'Em Campo',
    destino: 'visitas',
    itens: ['visitas', 'operacao', 'auditorias', 'pacs'],
  },
  {
    id: 'biblioteca',
    titulo: 'Biblioteca',
    destino: 'legislacao',
    itens: [
      'legislacao',
      'modelos',
      'perigos',
      'catalogo',
      'produtos',
      'insumos',
      'precificacao',
      'treinamentos',
      'casos',
      'biblioteca-casos',
    ],
  },
];

export interface GrupoNavMais {
  titulo: string;
  itens: NavSection2B[];
}

/**
 * O resto, atrás do "Mais" expansível (§79, mantido): gestão e
 * sistema que não são fluxo diário nem conhecimento. Esconder,
 * nunca apagar — toda seção segue a um toque (e pela busca global).
 */
export const NAV_MAIS_GRUPOS: GrupoNavMais[] = [
  {
    titulo: 'Gestão e sistema',
    itens: ['tempo', 'portfolio', 'backup'],
  },
];

/** Todas as seções das 4 entradas, achatadas, na ordem de exibição. */
export function secoesDasEntradas(): NavSection2B[] {
  return NAV_ENTRADAS.flatMap((entrada) => entrada.itens);
}

/** Todas as seções do "Mais", achatadas, na ordem de exibição. */
export function secoesDoMais(): NavSection2B[] {
  return NAV_MAIS_GRUPOS.flatMap((grupo) => grupo.itens);
}

export function estaNasEntradas(secao: NavSection2B): boolean {
  return secoesDasEntradas().includes(secao);
}

export function estaNoMais(secao: NavSection2B): boolean {
  return secoesDoMais().includes(secao);
}

/** Entrada que contém a seção, ou null se ela mora no "Mais". */
export function entradaDaSecao(secao: NavSection2B): EntradaNav | null {
  return (
    NAV_ENTRADAS.find((entrada) => entrada.itens.includes(secao)) ?? null
  );
}

/**
 * A entrada da seção ativa deve nascer/abrir expandida (ex.: chegada
 * por busca global ou link antigo) — senão a RT não vê onde está.
 * Seção do "Mais" não abre entrada nenhuma.
 */
export function entradaDeveAbrirPara(
  secaoAtiva: NavSection2B
): EntradaNavId | null {
  return entradaDaSecao(secaoAtiva)?.id ?? null;
}

/**
 * O "Mais" deve nascer/abrir expandido quando a seção ativa está
 * dentro dele (ex.: chegada por busca global ou link antigo) — senão
 * a RT não vê onde está no menu.
 */
export function maisDeveAbrirPara(secaoAtiva: NavSection2B): boolean {
  return estaNoMais(secaoAtiva);
}
