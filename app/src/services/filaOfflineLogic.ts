// ============================================================================
// §100 onda 5 — Fila offline criptografada com expurgo (consenso §96/§97).
//
// Escopo FECHADO: só RASCUNHOS de campo — visita, checklist, temperaturas
// e RNC. Não é banco espelho: nada de cadastro de cliente, documento,
// financeiro ou anexo entra aqui (tipo fora da lista é recusado na porta).
// O rascunho vive no aparelho só até sincronizar; depois some.
//
// Criptografia: AES-GCM-256 via Web Crypto (navegador e Node >= 19, sem
// dependência nova), IV aleatório de 12 bytes por item, metadados do item
// como AAD (adulterar tipo/datas quebra a autenticação).
//   - Com PIN da RT: chave derivada por PBKDF2-SHA-256 (210 mil iterações,
//     salt aleatório por fila). O PIN nunca é gravado; sem PIN, sem leitura.
//   - Sem PIN (padrão, sem travar a UX em campo): chave de SESSÃO aleatória
//     guardada só em sessionStorage (some ao fechar a aba) e NUNCA junto do
//     ciphertext no localStorage. Honestidade: isso protege contra leitura
//     do localStorage isolado (outro app/extensão/backup do aparelho), não
//     contra código rodando na própria origem — para isso, PIN.
// Expurgo (regra dura, lógica pura abaixo): item sincronizado sai na hora;
// item com 24h ou mais sai mesmo sem sincronizar (rascunho velho em campo
// vira risco, não memória); logout apaga a fila inteira e a chave de sessão.
// ============================================================================

export const TIPOS_RASCUNHO_OFFLINE = [
  'visita',
  'checklist',
  'temperaturas',
  'rnc',
] as const;

export type TipoRascunhoOffline = (typeof TIPOS_RASCUNHO_OFFLINE)[number];

export const CHAVE_FILA_OFFLINE = 'pta-fila-offline-v1';
export const CHAVE_SESSAO_FILA = 'pta-fila-offline-sessao-v1';
/** Vida máxima do rascunho no aparelho: 24h, sincronizado ou não. */
export const EXPURGO_MS = 24 * 60 * 60 * 1000;
export const ITERACOES_PBKDF2_FILA = 210_000;
/** Teto de itens: fila de rascunho, não arquivo. */
export const MAX_ITENS_FILA = 100;

export interface ItemFilaOffline {
  id: string;
  tipo: TipoRascunhoOffline;
  estabId: string | null;
  criadoEm: string; // ISO
  atualizadoEm: string; // ISO
  /** Preenchido quando o rascunho já subiu: expurgo imediato. */
  sincronizadoEm: string | null;
  /** base64 do IV (12 bytes) — ou do salt+iv no modo PIN, ver envelope. */
  iv: string;
  /** base64 do ciphertext AES-GCM (inclui a tag). Nunca texto puro. */
  dados: string;
  /** 'sessao' = chave de sessão; 'pin' = PBKDF2 do PIN (salt em `salt`). */
  modoChave: 'sessao' | 'pin';
  salt: string | null;
}

export type MotivoExpurgo = 'sincronizado' | 'vencido-24h' | 'logout';

export function tipoPermitido(tipo: string): tipo is TipoRascunhoOffline {
  return (TIPOS_RASCUNHO_OFFLINE as readonly string[]).includes(tipo);
}

/**
 * Por que este item sai da fila agora — ou null se fica. Logout expurga
 * tudo; sincronizado expurga na hora; 24h desde a criação expurga mesmo
 * sem sincronizar (borda inclusive: exatamente 24h já sai). Data inválida
 * não prova frescor: sai como vencido.
 */
export function motivoExpurgo(
  item: Pick<ItemFilaOffline, 'criadoEm' | 'sincronizadoEm'>,
  agora: Date,
  evento: 'rotina' | 'logout' = 'rotina'
): MotivoExpurgo | null {
  if (evento === 'logout') return 'logout';
  if (item.sincronizadoEm) return 'sincronizado';
  const criado = Date.parse(item.criadoEm);
  if (Number.isNaN(criado)) return 'vencido-24h';
  return agora.getTime() - criado >= EXPURGO_MS ? 'vencido-24h' : null;
}

export interface ResultadoExpurgo {
  mantidos: ItemFilaOffline[];
  expurgados: Array<{ id: string; tipo: TipoRascunhoOffline; motivo: MotivoExpurgo }>;
}

/** Expurgo puro: devolve o que fica e o registro do que saiu (sem conteúdo). */
export function expurgarFila(
  itens: ItemFilaOffline[],
  agora: Date,
  evento: 'rotina' | 'logout' = 'rotina'
): ResultadoExpurgo {
  const mantidos: ItemFilaOffline[] = [];
  const expurgados: ResultadoExpurgo['expurgados'] = [];
  for (const item of itens) {
    const motivo = motivoExpurgo(item, agora, evento);
    if (motivo) expurgados.push({ id: item.id, tipo: item.tipo, motivo });
    else mantidos.push(item);
  }
  return { mantidos, expurgados };
}

/**
 * Enfileira substituindo o rascunho anterior do mesmo id (editar o mesmo
 * rascunho não duplica) e respeitando o teto: acima dele, os mais antigos
 * saem primeiro — e são devolvidos para a UI avisar, nunca somem calados.
 */
export function enfileirarItem(
  itens: ItemFilaOffline[],
  novo: ItemFilaOffline
): { itens: ItemFilaOffline[]; descartadosPorTeto: ItemFilaOffline[] } {
  if (!tipoPermitido(novo.tipo)) {
    throw new Error(
      `Tipo "${novo.tipo}" não entra na fila offline — só rascunhos de visita, checklist, temperaturas e RNC.`
    );
  }
  const semAnterior = itens.filter((i) => i.id !== novo.id);
  const todos = [...semAnterior, novo].sort((a, b) =>
    a.criadoEm.localeCompare(b.criadoEm)
  );
  const excesso = todos.length - MAX_ITENS_FILA;
  if (excesso <= 0) return { itens: todos, descartadosPorTeto: [] };
  return {
    itens: todos.slice(excesso),
    descartadosPorTeto: todos.slice(0, excesso),
  };
}

/** Leitura defensiva do que está gravado: lixo/corrompido = fila vazia. */
export function lerFilaGravada(bruto: string | null): ItemFilaOffline[] {
  if (!bruto) return [];
  try {
    const parsed = JSON.parse(bruto) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i): i is ItemFilaOffline =>
        !!i &&
        typeof i === 'object' &&
        typeof (i as ItemFilaOffline).id === 'string' &&
        tipoPermitido((i as ItemFilaOffline).tipo) &&
        typeof (i as ItemFilaOffline).dados === 'string' &&
        typeof (i as ItemFilaOffline).iv === 'string' &&
        typeof (i as ItemFilaOffline).criadoEm === 'string'
    );
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Criptografia (Web Crypto). Chave de sessão fica em sessionStorage; PIN
// nunca é gravado. Sem Web Crypto, a fila não grava texto puro: recusa.
// ---------------------------------------------------------------------------

function subtle(): SubtleCrypto {
  const c = globalThis.crypto;
  if (!c?.subtle) {
    throw new Error(
      'WebCrypto indisponível neste navegador — rascunho offline não é gravado sem criptografia.'
    );
  }
  return c.subtle;
}

function bytesParaBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

function base64ParaBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function aadDoItem(meta: {
  id: string;
  tipo: string;
  criadoEm: string;
  modoChave: string;
}): Uint8Array {
  return new TextEncoder().encode(
    `pta-fila-offline-v1|${meta.id}|${meta.tipo}|${meta.criadoEm}|${meta.modoChave}`
  );
}

export interface ArmazenamentoMinimo {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
  removeItem(chave: string): void;
}

function armazenamentoPadrao(): ArmazenamentoMinimo | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function sessaoPadrao(): ArmazenamentoMinimo | null {
  try {
    return typeof sessionStorage !== 'undefined' ? sessionStorage : null;
  } catch {
    return null;
  }
}

/**
 * Chave de sessão: aleatória, só em sessionStorage (fecha a aba, some).
 * Sem sessionStorage (teste/SSR), gera efêmera em memória — o chamador
 * injeta o armazenamento nos testes.
 */
let chaveEfemera: string | null = null;
export function obterMaterialChaveSessao(
  sessao: ArmazenamentoMinimo | null = sessaoPadrao()
): string {
  const existente = sessao?.getItem(CHAVE_SESSAO_FILA) ?? chaveEfemera;
  if (existente) return existente;
  const material = bytesParaBase64(
    globalThis.crypto.getRandomValues(new Uint8Array(32))
  );
  if (sessao) sessao.setItem(CHAVE_SESSAO_FILA, material);
  else chaveEfemera = material;
  return material;
}

async function derivarChavePin(pin: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await subtle().importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return subtle().deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: ITERACOES_PBKDF2_FILA },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function chaveSessao(materialBase64: string): Promise<CryptoKey> {
  return subtle().importKey(
    'raw',
    base64ParaBytes(materialBase64) as BufferSource,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export interface NovoRascunhoOffline {
  id: string;
  tipo: TipoRascunhoOffline;
  estabId?: string | null;
  /** Conteúdo do rascunho (serializável). Só existe em claro em memória. */
  conteudo: unknown;
  criadoEm?: string;
}

/**
 * Criptografa e grava o rascunho na fila (expurgando vencidos/sincronizados
 * antes). Com `pin`, a chave deriva do PIN; sem, usa a chave de sessão.
 * Devolve o item gravado (sem conteúdo em claro) e quantos foram expurgados.
 */
export async function gravarRascunhoOffline(
  rascunho: NovoRascunhoOffline,
  opcoes: {
    pin?: string;
    agora?: Date;
    armazenamento?: ArmazenamentoMinimo | null;
    sessao?: ArmazenamentoMinimo | null;
  } = {}
): Promise<{ item: ItemFilaOffline; expurgados: number }> {
  if (!tipoPermitido(rascunho.tipo)) {
    throw new Error(
      `Tipo "${rascunho.tipo}" não entra na fila offline — só rascunhos de visita, checklist, temperaturas e RNC.`
    );
  }
  const agora = opcoes.agora ?? new Date();
  const armazenamento = opcoes.armazenamento ?? armazenamentoPadrao();
  const criadoEm = rascunho.criadoEm ?? agora.toISOString();
  const modoChave: ItemFilaOffline['modoChave'] = opcoes.pin ? 'pin' : 'sessao';
  const salt = opcoes.pin
    ? globalThis.crypto.getRandomValues(new Uint8Array(16))
    : null;
  const chave = opcoes.pin
    ? await derivarChavePin(opcoes.pin, salt!)
    : await chaveSessao(obterMaterialChaveSessao(opcoes.sessao ?? sessaoPadrao()));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const meta = { id: rascunho.id, tipo: rascunho.tipo, criadoEm, modoChave };
  const cifrado = await subtle().encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource, additionalData: aadDoItem(meta) as BufferSource },
    chave,
    new TextEncoder().encode(JSON.stringify(rascunho.conteudo ?? null))
  );
  const item: ItemFilaOffline = {
    id: rascunho.id,
    tipo: rascunho.tipo,
    estabId: rascunho.estabId ?? null,
    criadoEm,
    atualizadoEm: agora.toISOString(),
    sincronizadoEm: null,
    iv: bytesParaBase64(iv),
    dados: bytesParaBase64(new Uint8Array(cifrado)),
    modoChave,
    salt: salt ? bytesParaBase64(salt) : null,
  };
  if (!armazenamento) return { item, expurgados: 0 };
  const atuais = lerFilaGravada(armazenamento.getItem(CHAVE_FILA_OFFLINE));
  const { mantidos, expurgados } = expurgarFila(atuais, agora);
  const { itens } = enfileirarItem(mantidos, item);
  armazenamento.setItem(CHAVE_FILA_OFFLINE, JSON.stringify(itens));
  return { item, expurgados: expurgados.length };
}

/** Descriptografa um item. PIN errado/adulteração = erro, nunca conteúdo parcial. */
export async function lerRascunhoOffline(
  item: ItemFilaOffline,
  opcoes: { pin?: string; sessao?: ArmazenamentoMinimo | null } = {}
): Promise<unknown> {
  let chave: CryptoKey;
  if (item.modoChave === 'pin') {
    if (!opcoes.pin) throw new Error('Rascunho protegido por PIN — informe o PIN para abrir.');
    if (!item.salt) throw new Error('Rascunho corrompido (sem salt).');
    chave = await derivarChavePin(opcoes.pin, base64ParaBytes(item.salt));
  } else {
    chave = await chaveSessao(
      obterMaterialChaveSessao(opcoes.sessao ?? sessaoPadrao())
    );
  }
  try {
    const claro = await subtle().decrypt(
      {
        name: 'AES-GCM',
        iv: base64ParaBytes(item.iv) as BufferSource,
        additionalData: aadDoItem(item) as BufferSource,
      },
      chave,
      base64ParaBytes(item.dados) as BufferSource
    );
    return JSON.parse(new TextDecoder().decode(claro)) as unknown;
  } catch {
    throw new Error(
      'Não foi possível abrir o rascunho offline (PIN/chave errados ou dado adulterado).'
    );
  }
}

/**
 * Expurga a fila gravada conforme o evento e regrava só o que fica.
 * 'logout' apaga tudo e a chave de sessão. Devolve quantos saíram.
 * Falha de armazenamento nunca quebra o fluxo principal (logout/sync).
 */
export function expurgarFilaGravada(
  evento: 'rotina' | 'logout' | 'sincronizou',
  opcoes: {
    agora?: Date;
    /** No evento 'sincronizou', ids que acabaram de subir. */
    idsSincronizados?: string[];
    armazenamento?: ArmazenamentoMinimo | null;
    sessao?: ArmazenamentoMinimo | null;
  } = {}
): number {
  const armazenamento = opcoes.armazenamento ?? armazenamentoPadrao();
  const sessao = opcoes.sessao ?? sessaoPadrao();
  try {
    if (evento === 'logout') {
      const total = armazenamento
        ? lerFilaGravada(armazenamento.getItem(CHAVE_FILA_OFFLINE)).length
        : 0;
      armazenamento?.removeItem(CHAVE_FILA_OFFLINE);
      sessao?.removeItem(CHAVE_SESSAO_FILA);
      chaveEfemera = null;
      return total;
    }
    if (!armazenamento) return 0;
    const agora = opcoes.agora ?? new Date();
    let itens = lerFilaGravada(armazenamento.getItem(CHAVE_FILA_OFFLINE));
    if (evento === 'sincronizou' && opcoes.idsSincronizados?.length) {
      const ids = new Set(opcoes.idsSincronizados);
      itens = itens.map((i) =>
        ids.has(i.id) ? { ...i, sincronizadoEm: agora.toISOString() } : i
      );
    }
    const { mantidos, expurgados } = expurgarFila(itens, agora);
    if (mantidos.length === 0) armazenamento.removeItem(CHAVE_FILA_OFFLINE);
    else armazenamento.setItem(CHAVE_FILA_OFFLINE, JSON.stringify(mantidos));
    return expurgados.length;
  } catch {
    return 0;
  }
}
