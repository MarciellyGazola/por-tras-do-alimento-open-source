// NC 5W2H automática + assinatura/recusa da visita (13/12/2026).
//
// 5W2H: ao nascer a NC (item do checklist marcado NC, NC avulsa,
// achado de auditoria confirmado) o plano estruturado é gerado
// sozinho a partir do que a RT já registrou — descrição, setor,
// ação corretiva, prazo, responsável, criticidade e causa raiz.
// Regras honestas (nada inventado):
// - `como` (método) e `quantoCusta` (custo) NUNCA são gerados:
//   nascem null como pendência explícita ("a definir" / "a estimar").
// - `quem` só entra se houver responsável registrado; sem nome, é
//   pendência — nenhum nome é presumido.
// - `quando` sem prazo registrado é SUGESTÃO pela régua de
//   criticidade já usada no sistema (§59: crítica 7d, alta 15d,
//   média/baixa 30d a partir da visita), marcada origem 'automatico'
//   para a RT revisar/ajustar no card antes de salvar.
// - Campo já preenchido (manual ou automático) nunca é sobrescrito:
//   gerar de novo só completa o que falta.
// - `oQue`/`quando`/`quem` espelham `acaoCorretiva`/`prazo`/
//   `responsavel` da NC (fonte única; edição de um lado reflete no
//   outro via `atualizarCampo5w2h`/`sincronizarEspelhos5w2h`).
// Vive no JSONB `visitas.ncs` — sem migração SQL.
//
// Assinatura/recusa: registro de ciência do estabelecimento
// (assinada / recusada / responsável ausente). Recusa exige quem
// recusou + motivo; ausência exige motivo; testemunha é recomendada
// (aviso, não bloqueio). Sem registro (null) nunca vira "assinada".
// Persistência na coluna JSONB `visitas.assinatura` (migração 059
// guardada, não aplicada nesta onda): sem a coluna, registrar
// assinatura falha com erro claro — registro de ciência nunca é
// descartado em silêncio.
//
// Funções puras: hoje injetado, nenhum acesso a banco/rede.

import {
  VISITA_ASSINATURA_SITUACOES,
  type NcPlano5w2h,
  type VisitaAssinatura,
  type VisitaNc,
} from '../types/domain';
import { formatDateBR, parseDateBRToISO, toISODateLocal } from '../utils/date';
import { calcularPrazoVerificacao } from './similaridadeRnc';

export const MIGRACAO_059_MSG =
  'A coluna "assinatura" ainda não existe em "visitas" no Supabase. ' +
  'Aplique a migração guardada supabase/migrations/059_visita_assinatura.sql ' +
  '(snapshot → teste → verificar → produção) para registrar ' +
  'assinatura/recusa da visita; o registro não foi salvo para não se perder.';

// ---------------------------------------------------------------------------
// 5W2H — geração automática
// ---------------------------------------------------------------------------

export interface Contexto5w2h {
  /** Data da visita (YYYY-MM-DD): base do `quando` sugerido. */
  visitaData?: string | null;
  /** Nome do estabelecimento: entra no `onde` quando informado. */
  estabNome?: string | null;
  /** Hoje (YYYY-MM-DD) p/ carimbar `geradoEm`; padrão: hoje local. */
  hoje?: string;
}

function textoOuNull(valor: unknown): string | null {
  return typeof valor === 'string' && valor.trim() ? valor.trim() : null;
}

function dataOuNull(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  return parseDateBRToISO(valor.trim()).iso;
}

/** Saneia um plano 5W2H vindo do JSONB/importação (lixo vira null). */
export function normalizarPlano5w2h(raw: unknown): NcPlano5w2h | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;
  const quanto =
    typeof rec.quantoCusta === 'number' &&
    Number.isFinite(rec.quantoCusta) &&
    rec.quantoCusta >= 0
      ? rec.quantoCusta
      : null;
  return {
    oQue: textoOuNull(rec.oQue),
    porQue: textoOuNull(rec.porQue),
    onde: textoOuNull(rec.onde),
    quando: dataOuNull(rec.quando),
    quem: textoOuNull(rec.quem),
    como: textoOuNull(rec.como),
    quantoCusta: quanto,
    origem:
      rec.origem === 'automatico' || rec.origem === 'manual'
        ? rec.origem
        : null,
    geradoEm: dataOuNull(rec.geradoEm),
  };
}

/**
 * Gera o rascunho 5W2H da NC a partir do já registrado. Não lê nem
 * altera um plano existente — quem mescla é `aplicar5w2hAutomatico`.
 */
export function gerarPlano5w2hAutomatico(
  nc: Pick<
    VisitaNc,
    'descricao' | 'setor' | 'acaoCorretiva' | 'prazo' | 'responsavel' | 'criticidade' | 'causaRaiz'
  >,
  contexto: Contexto5w2h = {}
): NcPlano5w2h {
  const descricao = nc.descricao?.trim() || 'não conformidade registrada';
  const setor = nc.setor?.trim() || 'Geral';
  const estabNome = contexto.estabNome?.trim() || null;
  const visitaData = dataOuNull(contexto.visitaData);
  return {
    oQue:
      textoOuNull(nc.acaoCorretiva) ??
      `Corrigir a não conformidade: ${descricao}`,
    porQue: textoOuNull(nc.causaRaiz)
      ? `Causa raiz identificada: ${textoOuNull(nc.causaRaiz)}`
      : `Encerrar a não conformidade registrada em ${setor} e evitar reincidência.`,
    onde: estabNome ? `${setor} — ${estabNome}` : setor,
    // Prazo registrado manda; sem prazo, sugestão pela criticidade
    // (§59) contada da visita. Sem data-base, fica pendência.
    quando:
      dataOuNull(nc.prazo) ??
      (visitaData
        ? calcularPrazoVerificacao(nc.criticidade ?? 'media', visitaData)
        : null),
    quem: textoOuNull(nc.responsavel),
    // Método e custo são decisão/estimativa da RT — nunca gerados.
    como: null,
    quantoCusta: null,
    origem: 'automatico',
    geradoEm: contexto.hoje ?? toISODateLocal(new Date()),
  };
}

/**
 * Aplica o 5W2H automático à NC: completa só os campos vazios do
 * plano (manual nunca é sobrescrito) e sincroniza os espelhos —
 * ação/prazo/responsável vazios da NC recebem o gerado, para o
 * ciclo do plano de ação (pendências/prazo cobrado) enxergar o
 * mesmo plano. Não muta a NC original.
 */
export function aplicar5w2hAutomatico(
  nc: VisitaNc,
  contexto: Contexto5w2h = {}
): VisitaNc {
  const gerado = gerarPlano5w2hAutomatico(nc, contexto);
  const atual = normalizarPlano5w2h(nc.plano5w2h);
  const plano: NcPlano5w2h = {
    oQue: atual?.oQue ?? gerado.oQue,
    porQue: atual?.porQue ?? gerado.porQue,
    onde: atual?.onde ?? gerado.onde,
    quando: atual?.quando ?? gerado.quando,
    quem: atual?.quem ?? gerado.quem,
    como: atual?.como ?? null,
    quantoCusta: atual?.quantoCusta ?? null,
    origem: atual?.origem ?? 'automatico',
    geradoEm: atual?.geradoEm ?? gerado.geradoEm,
  };
  return {
    ...nc,
    plano5w2h: plano,
    acaoCorretiva: nc.acaoCorretiva?.trim() ? nc.acaoCorretiva : (plano.oQue ?? ''),
    prazo: nc.prazo ?? plano.quando,
    responsavel: textoOuNull(nc.responsavel) ?? plano.quem,
  };
}

/**
 * Edição manual de campo(s) do 5W2H no card: marca origem 'manual'
 * e reflete os espelhos na NC (oQue→ação, quando→prazo, quem→resp.).
 */
export function atualizarCampo5w2h(
  nc: VisitaNc,
  patch: Partial<NcPlano5w2h>
): VisitaNc {
  const atual = normalizarPlano5w2h(nc.plano5w2h) ?? {
    oQue: null,
    porQue: null,
    onde: null,
    quando: null,
    quem: null,
    como: null,
    quantoCusta: null,
    origem: null,
    geradoEm: null,
  };
  const plano: NcPlano5w2h = { ...atual, ...patch, origem: 'manual' };
  return {
    ...nc,
    plano5w2h: plano,
    acaoCorretiva: plano.oQue ?? '',
    prazo: plano.quando,
    responsavel: plano.quem,
  };
}

/**
 * Espelho inverso: ação/prazo/responsável editados no card da NC
 * refletem no 5W2H existente (origem vira 'manual'). Sem plano,
 * devolve a NC como está.
 */
export function sincronizarEspelhos5w2h(nc: VisitaNc): VisitaNc {
  const atual = normalizarPlano5w2h(nc.plano5w2h);
  if (!atual) return nc;
  return {
    ...nc,
    plano5w2h: {
      ...atual,
      oQue: textoOuNull(nc.acaoCorretiva),
      quando: dataOuNull(nc.prazo),
      quem: textoOuNull(nc.responsavel),
      origem: 'manual',
    },
  };
}

/** O que falta no 5W2H, na ordem das perguntas. Sem plano = tudo falta. */
export function pendencias5w2h(plano: NcPlano5w2h | null | undefined): string[] {
  const p = normalizarPlano5w2h(plano);
  if (!p) return ['plano 5W2H (gerar automático)'];
  const pendencias: string[] = [];
  if (!p.oQue) pendencias.push('o quê');
  if (!p.porQue) pendencias.push('por quê');
  if (!p.onde) pendencias.push('onde');
  if (!p.quando) pendencias.push('quando');
  if (!p.quem) pendencias.push('quem');
  if (!p.como) pendencias.push('como');
  if (p.quantoCusta === null) pendencias.push('quanto custa (a estimar)');
  return pendencias;
}

export function plano5w2hCompleto(plano: NcPlano5w2h | null | undefined): boolean {
  return pendencias5w2h(plano).length === 0;
}

const BRL_FORMATTER = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function formatarValorBRL(valor: number): string {
  return BRL_FORMATTER.format(valor);
}

/**
 * Lê valor em R$ digitado ("250", "250,00", "1.234,56", "R$ 1.234,56",
 * "250.00"). Negativo, texto ou vazio → null (a estimar, nunca 0
 * presumido). "1.234" (milhar sem centavos) vale 1234.
 */
export function parseValorBRL(texto: string | null | undefined): number | null {
  if (typeof texto !== 'string') return null;
  const limpo = texto.trim().replace(/^R\$\s*/i, '').replace(/\s/g, '');
  if (!limpo || !/^[\d.,]+$/.test(limpo)) return null;
  let normalizado: string;
  if (limpo.includes(',')) {
    // Vírgula decimal: pontos são separador de milhar.
    normalizado = limpo.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) {
    normalizado = limpo.replace(/\./g, '');
  } else {
    normalizado = limpo;
  }
  if (!/^\d+(\.\d{1,2})?$/.test(normalizado)) return null;
  const valor = Number(normalizado);
  return Number.isFinite(valor) && valor >= 0 ? valor : null;
}

/** Linhas do 5W2H p/ PDF, pacote pós-visita e texto ao cliente. */
export function linhas5w2h(plano: NcPlano5w2h | null | undefined): string[] {
  const p = normalizarPlano5w2h(plano);
  if (!p) return [];
  return [
    `O quê: ${p.oQue ?? 'a definir'}`,
    `Por quê: ${p.porQue ?? 'a definir'}`,
    `Onde: ${p.onde ?? 'a definir'}`,
    `Quando: ${p.quando ? formatDateBR(p.quando) : 'a definir'}`,
    `Quem: ${p.quem ?? 'a definir'}`,
    `Como: ${p.como ?? 'a definir'}`,
    `Quanto custa: ${p.quantoCusta === null ? 'a estimar' : formatarValorBRL(p.quantoCusta)}`,
  ];
}

// ---------------------------------------------------------------------------
// Assinatura / recusa / ausência da visita
// ---------------------------------------------------------------------------

/** Saneia a assinatura vinda do banco/backup (situação/data inválidas → null). */
export function normalizarAssinaturaVisita(raw: unknown): VisitaAssinatura | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;
  const situacao = rec.situacao;
  if (
    typeof situacao !== 'string' ||
    !(VISITA_ASSINATURA_SITUACOES as readonly string[]).includes(situacao)
  ) {
    return null;
  }
  const em = dataOuNull(rec.em);
  if (!em) return null;
  return {
    situacao: situacao as VisitaAssinatura['situacao'],
    nome: textoOuNull(rec.nome),
    cargo: textoOuNull(rec.cargo),
    em,
    motivo: textoOuNull(rec.motivo),
    testemunha: textoOuNull(rec.testemunha),
    registradoPor: textoOuNull(rec.registradoPor),
  };
}

/**
 * Erros que impedem gravar o registro (null = não registrado, válido).
 * Recusa sem quem recusou/motivo não é registro — é boato.
 */
export function validarAssinaturaVisita(
  assinatura: VisitaAssinatura | null | undefined
): string[] {
  if (!assinatura) return [];
  const erros: string[] = [];
  if (
    !(VISITA_ASSINATURA_SITUACOES as readonly string[]).includes(assinatura.situacao)
  ) {
    erros.push('Situação da assinatura inválida (assinada, recusada ou responsável ausente).');
    return erros;
  }
  if (!dataOuNull(assinatura.em)) {
    erros.push('Informe a data do registro de assinatura/recusa (DD/MM/AAAA).');
  }
  if (assinatura.situacao === 'assinada' && !textoOuNull(assinatura.nome)) {
    erros.push('Informe quem assinou pelo estabelecimento.');
  }
  if (assinatura.situacao === 'recusada') {
    if (!textoOuNull(assinatura.nome)) {
      erros.push('Informe quem recusou assinar pelo estabelecimento.');
    }
    if (!textoOuNull(assinatura.motivo)) {
      erros.push('Descreva o motivo da recusa de assinatura.');
    }
  }
  if (assinatura.situacao === 'ausente' && !textoOuNull(assinatura.motivo)) {
    erros.push('Descreva a ausência (quem não estava / o que foi orientado).');
  }
  return erros;
}

/** Avisos que não bloqueiam (recusa/ausência sem testemunha). */
export function avisosAssinaturaVisita(
  assinatura: VisitaAssinatura | null | undefined
): string[] {
  if (!assinatura) return [];
  if (
    (assinatura.situacao === 'recusada' || assinatura.situacao === 'ausente') &&
    !textoOuNull(assinatura.testemunha)
  ) {
    return [
      'Sem testemunha registrada: se houver alguém presente, registre o nome para reforçar o registro.',
    ];
  }
  return [];
}

/** Rótulo único do registro (card, PDF, pacote, manifesto). */
export function rotuloAssinaturaVisita(
  assinatura: VisitaAssinatura | null | undefined
): string {
  const a = normalizarAssinaturaVisita(assinatura);
  if (!a) return 'Assinatura não registrada';
  const quem = a.nome
    ? `${a.nome}${a.cargo ? ` (${a.cargo})` : ''}`
    : null;
  const testemunha = a.testemunha ? ` · testemunha: ${a.testemunha}` : '';
  if (a.situacao === 'assinada') {
    return `Assinada por ${quem ?? 'responsável pelo estabelecimento'} em ${formatDateBR(a.em)}${testemunha}`;
  }
  if (a.situacao === 'recusada') {
    return (
      `Assinatura recusada por ${quem ?? 'responsável pelo estabelecimento'} ` +
      `em ${formatDateBR(a.em)}${a.motivo ? ` — motivo: ${a.motivo}` : ''}${testemunha}`
    );
  }
  return (
    `Responsável ausente em ${formatDateBR(a.em)}` +
    `${quem ? ` (${quem})` : ''}${a.motivo ? ` — ${a.motivo}` : ''}${testemunha}`
  );
}

/**
 * Erro de coluna `assinatura` ausente (migração 059 não aplicada):
 * 42703 (Postgres) ou PGRST204 (schema cache do PostgREST) citando a
 * coluna. Com código e mensagem de outra coluna, não é este erro.
 */
export function ehErroColunaAssinaturaAusente(
  error: { code?: string | null; message?: string | null } | null | undefined
): boolean {
  if (!error) return false;
  const code = (error.code ?? '').trim().toUpperCase();
  const msg = (error.message ?? '').toLowerCase();
  if (code === '42703' || code === 'PGRST204') {
    return msg.includes('assinatura') || msg === '';
  }
  if (code) return false;
  return (
    msg.includes('assinatura') &&
    (msg.includes('does not exist') || msg.includes('could not find'))
  );
}
