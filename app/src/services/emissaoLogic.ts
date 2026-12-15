// Onda §99 (consenso §96/§97, onda 3) — registro de emissão de
// documento: hash SHA-256 do conteúdo emitido, versão do conhecimento
// (normas citadas com fonte + data de conferência), marcação de
// jurisdição no documento (SIF/SIE/SIM/Anvisa/municipal + Lei
// 7.889/1989 art. 4º) e selo "Rascunho — em conferência normativa"
// quando item em quarentena/a conferir foi usado.
//
// Lógica pura (sem banco/rede): o registro nasce local (localStorage,
// ver persistirRegistroEmissao) — a tabela definitiva é a migração
// 051, preparada e NÃO aplicada (relay pendente, §99).
//
// §104 frente A: o registro só é PERSISTIDO depois do download
// (registrarEmissaoPosDownload) e guarda também o hash SHA-256 do
// ARQUIVO .docx baixado (hashArquivoSha256) — o hash impresso no
// documento é o do conteúdo canônico, porque o arquivo não pode
// conter o próprio hash. Visualizar sem baixar não emite registro.
// Nada aqui
// confirma norma: status/fonte/data vêm do monitor como estão;
// norma sem fonte oficial registrada sai como "sem fonte", nunca
// como conferida.

import type { MonitorNorma } from '../types/domain';
import { citacoesNormasCitadas } from './legislacaoLogic';

export const SELO_RASCUNHO_CONFERENCIA =
  'Rascunho — em conferência normativa';

export const CHAVE_REGISTROS_EMISSAO = 'pta-registros-emissao-v1';
export const LIMITE_REGISTROS_EMISSAO_LOCAL = 200;

// ---------------------------------------------------------------------------
// SHA-256 — versão síncrona pura (testável sem Web Crypto, mesmo
// resultado em qualquer ambiente) + versão assíncrona via Web Crypto
// (crypto.subtle), que é o caminho preferido no navegador. As duas
// DEVEM concordar — teste com vetores conhecidos em
// emissaoLogic.test.ts. Sem node:crypto: este módulo roda no browser.
// ---------------------------------------------------------------------------

const K_SHA256 = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
  0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
  0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function rotr(x: number, n: number): number {
  return ((x >>> n) | (x << (32 - n))) >>> 0;
}

/** SHA-256 hex (minúsculo) de um texto UTF-8 — síncrono, puro. */
export function sha256HexSync(texto: string): string {
  return sha256HexBytesSync(new TextEncoder().encode(texto));
}

/** SHA-256 hex (minúsculo) de bytes crus — síncrono, puro (§104:
 *  hash do arquivo .docx baixado, não só do conteúdo). */
export function sha256HexBytesSync(bytes: Uint8Array): string {
  const bitLen = bytes.length * 8;
  const comPadding = new Uint8Array(
    Math.ceil((bytes.length + 9) / 64) * 64,
  );
  comPadding.set(bytes);
  comPadding[bytes.length] = 0x80;
  const view = new DataView(comPadding.buffer);
  // Comprimento em bits (64 bits big-endian); textos do app são
  // muito menores que 2^32 bits, mas a parte alta entra correta.
  view.setUint32(comPadding.length - 4, bitLen >>> 0);
  view.setUint32(comPadding.length - 8, Math.floor(bitLen / 0x100000000));

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);

  for (let bloco = 0; bloco < comPadding.length; bloco += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(bloco + i * 4);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + s1 + ch + K_SHA256[i] + w[i]) >>> 0;
      const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (s0 + maj) >>> 0;
      h = g; g = f; f = e;
      e = (d + temp1) >>> 0;
      d = c; c = b; b = a;
      a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((h) => h.toString(16).padStart(8, '0'))
    .join('');
}

/**
 * SHA-256 hex via Web Crypto (crypto.subtle) — caminho do navegador.
 * Sem Web Crypto disponível (contexto inseguro/ambiente antigo),
 * cai para a versão síncrona: o hash é o mesmo, nunca fica sem
 * registro por falta de API.
 */
export async function sha256HexWebCrypto(texto: string): Promise<string> {
  return sha256HexBytesWebCrypto(new TextEncoder().encode(texto));
}

/** SHA-256 hex de bytes via Web Crypto, com fallback síncrono. */
export async function sha256HexBytesWebCrypto(
  bytes: Uint8Array,
): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return sha256HexBytesSync(bytes);
  const digest = await subtle.digest('SHA-256', bytes as BufferSource);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** SHA-256 hex do arquivo (Blob) exatamente como baixado (§104). */
export async function sha256HexBlob(blob: Blob): Promise<string> {
  return sha256HexBytesWebCrypto(new Uint8Array(await blob.arrayBuffer()));
}

// ---------------------------------------------------------------------------
// Jurisdição do documento (§97: todo documento diz o regime aplicável
// e a norma de competência que o sustenta — Lei 7.889/1989 art. 4º).
// A fonte é o registro de inspeção declarado no cliente
// (Estab.inspecaoTipo). Não declarado/desconhecido NUNCA vira um
// regime presumido: sai "não declarada" e dispara o selo.
// ---------------------------------------------------------------------------

export type RegimeJurisdicao =
  | 'SIF'
  | 'SIE'
  | 'SIM'
  | 'SISBI'
  | 'Anvisa'
  | 'municipal'
  | 'nao-declarada';

export interface JurisdicaoEmissao {
  regime: RegimeJurisdicao;
  /** Rótulo que vai impresso no documento. */
  rotulo: string;
  /** Norma de competência que sustenta o regime. */
  baseCompetencia: string;
  /** false = jurisdição não declarada (item a conferir → selo). */
  declarada: boolean;
}

const BASE_LEI_7889 =
  'Lei nº 7.889/1989, art. 4º (competência por âmbito de comércio)';

export function derivarJurisdicao(
  inspecaoTipo: string | null | undefined,
): JurisdicaoEmissao {
  const bruto = (inspecaoTipo ?? '').trim().toUpperCase();
  switch (bruto) {
    case 'SIF':
      return {
        regime: 'SIF',
        rotulo: 'SIF — inspeção federal (MAPA), comércio interestadual/internacional',
        baseCompetencia: BASE_LEI_7889,
        declarada: true,
      };
    case 'SIE':
      return {
        regime: 'SIE',
        rotulo: 'SIE — inspeção estadual, comércio intermunicipal',
        baseCompetencia: BASE_LEI_7889,
        declarada: true,
      };
    case 'SIM':
      return {
        regime: 'SIM',
        rotulo: 'SIM — inspeção municipal, comércio só municipal',
        baseCompetencia: BASE_LEI_7889,
        declarada: true,
      };
    case 'SISBI':
      return {
        regime: 'SISBI',
        rotulo: 'SIM com equivalência SISBI-POA — inspeção municipal reconhecida',
        baseCompetencia: `${BASE_LEI_7889}; equivalência SISBI-POA conforme reconhecimento do serviço local`,
        declarada: true,
      };
    case 'ANVISA':
    case 'VISA':
    case 'VIGILANCIA SANITARIA':
    case 'VIGILÂNCIA SANITÁRIA':
      return {
        regime: 'Anvisa',
        rotulo: 'Anvisa/vigilância sanitária — regime sanitário (não é inspeção de POA)',
        baseCompetencia:
          'competência sanitária (Anvisa/vigilância); a Lei nº 7.889/1989, art. 4º, trata da inspeção de produtos de origem animal e não substitui a norma sanitária aplicável',
        declarada: true,
      };
    case 'MUNICIPAL':
      return {
        regime: 'municipal',
        rotulo: 'Municipal — vigilância/serviço municipal',
        baseCompetencia: BASE_LEI_7889,
        declarada: true,
      };
    default:
      return {
        regime: 'nao-declarada',
        rotulo:
          'Jurisdição não declarada — declarar SIF/SIE/SIM/Anvisa/municipal no cadastro do cliente antes de tratar como documento final',
        baseCompetencia: BASE_LEI_7889,
        declarada: false,
      };
  }
}

// ---------------------------------------------------------------------------
// Normas citadas e versão do conhecimento: o retrato do que o sistema
// sabia na emissão (norma + status no monitor + fonte oficial + data
// da conferência). Se o limite/status mudar depois, o registro prova
// com qual versão o documento saiu (§97, Perplexity).
// ---------------------------------------------------------------------------

export interface NormaCitadaEmissao {
  /** Slug/identificador da norma no monitor. */
  norma: string;
  /** Status no monitor na emissão ('vigente' | 'a conferir' | 'revogada'). */
  status: string;
  /** URL da fonte oficial registrada, ou null (nunca inventada). */
  fonte: string | null;
  /** Data da conferência registrada (ISO), ou null. */
  verificadaEm: string | null;
}

/**
 * Normas do monitor citadas no texto final, já no formato do
 * registro (status + fonte oficial + data de conferência como estão
 * no monitor — sem fonte/data, sai null, nunca inventado).
 */
export function normasCitadasParaEmissao(
  textoFinal: string,
  normas: MonitorNorma[],
): NormaCitadaEmissao[] {
  const porSlug = new Map(normas.map((n) => [n.norma, n]));
  return citacoesNormasCitadas(textoFinal, normas).map((c) => {
    const norma = porSlug.get(c.norma);
    return {
      norma: c.norma,
      status: c.status,
      fonte: norma?.urlFonte ?? null,
      verificadaEm: norma?.verificadaEm ?? null,
    };
  });
}

function normasCanonicas(
  normas: NormaCitadaEmissao[],
): NormaCitadaEmissao[] {
  const porNorma = new Map<string, NormaCitadaEmissao>();
  for (const n of normas) {
    const norma = n.norma.trim();
    if (!norma || porNorma.has(norma)) continue;
    porNorma.set(norma, {
      norma,
      status: n.status.trim() || 'a conferir',
      fonte: n.fonte?.trim() || null,
      verificadaEm: n.verificadaEm?.trim() || null,
    });
  }
  return [...porNorma.values()].sort((a, b) =>
    a.norma.localeCompare(b.norma),
  );
}

/**
 * Versão do conhecimento: identificador curto e determinístico do
 * conjunto de normas citadas (status+fonte+data). Mesmo conjunto →
 * mesma versão; mudou status/fonte/data de qualquer norma citada →
 * versão nova.
 */
export function versaoConhecimento(normas: NormaCitadaEmissao[]): string {
  const canonico = JSON.stringify(normasCanonicas(normas));
  return `vc-${sha256HexSync(canonico).slice(0, 12)}`;
}

// ---------------------------------------------------------------------------
// Selo de rascunho: item em quarentena/a conferir usado no documento.
// Dispara quando (a) norma citada não está 'vigente' no monitor
// (a conferir ou revogada), (b) a jurisdição não foi declarada, ou
// (c) o texto carrega marcador explícito [confirmar]/[a conferir].
// ---------------------------------------------------------------------------

export function motivosSeloRascunho(input: {
  texto: string;
  jurisdicao: JurisdicaoEmissao;
  normasCitadas: NormaCitadaEmissao[];
}): string[] {
  const motivos: string[] = [];
  for (const n of normasCanonicas(input.normasCitadas)) {
    if (n.status !== 'vigente') {
      motivos.push(`norma citada em quarentena: ${n.norma} (${n.status})`);
    }
  }
  if (!input.jurisdicao.declarada) {
    motivos.push('jurisdição do estabelecimento não declarada');
  }
  if (/\[\s*(confirmar|a conferir)\s*\]/i.test(input.texto)) {
    motivos.push('marcador [confirmar]/[a conferir] no texto do documento');
  }
  if (/\[\s*preencher/i.test(input.texto)) motivos.push('campo [preencher] no texto do documento');
  if (/\{\{\w+\}\}/.test(input.texto)) motivos.push('placeholder {{...}} não resolvido no texto do documento');
  return motivos;
}

// ---------------------------------------------------------------------------
// Registro de emissão
// ---------------------------------------------------------------------------

export interface RegistroEmissao {
  /** Determinístico a partir do hash (reexportar o mesmo conteúdo
   *  atualiza o mesmo registro local, não duplica). */
  id: string;
  algoritmo: 'SHA-256';
  /** Hash do conteúdo canônico — é o impresso no documento. */
  hashSha256: string;
  /** §104: hash do arquivo .docx baixado (null em registros antigos
   *  ou quando só houve visualização — esses nem são persistidos). */
  hashArquivoSha256?: string | null;
  /** §104: nome do arquivo baixado. */
  nomeArquivo?: string | null;
  emitidoEm: string; // ISO
  titulo: string;
  clienteNome: string | null;
  docId: string | null;
  versaoDoc: number | null;
  jurisdicao: JurisdicaoEmissao;
  /** SELO_RASCUNHO_CONFERENCIA ou null (sem item em quarentena). */
  selo: string | null;
  motivosSelo: string[];
  versaoConhecimento: string;
  normasCitadas: NormaCitadaEmissao[];
}

export interface EntradaEmissao {
  titulo: string;
  /** Texto FINAL do documento (placeholders já resolvidos), sem as
   *  linhas de marcação — o hash não inclui a si mesmo. */
  textoFinal: string;
  clienteNome?: string | null;
  docId?: string | null;
  versaoDoc?: number | null;
  /** Registro de inspeção declarado no cliente (Estab.inspecaoTipo). */
  inspecaoTipo?: string | null;
  normasCitadas?: NormaCitadaEmissao[];
  emitidoEm?: string; // ISO; padrão: agora
}

/**
 * Forma canônica do conteúdo emitido — é sobre ELA que o hash é
 * calculado. CRLF vira LF (o mesmo texto gerado em ambientes
 * diferentes hasheia igual); o resto é exato: qualquer mudança de
 * título, texto, jurisdição ou versão do conhecimento muda o hash.
 */
export function conteudoCanonicoEmissao(
  entrada: EntradaEmissao,
  jurisdicao: JurisdicaoEmissao,
  normas: NormaCitadaEmissao[],
): string {
  return JSON.stringify({
    titulo: entrada.titulo,
    texto: entrada.textoFinal.replace(/\r\n/g, '\n'),
    clienteNome: entrada.clienteNome?.trim() || null,
    docId: entrada.docId ?? null,
    versaoDoc: entrada.versaoDoc ?? null,
    jurisdicao: jurisdicao.regime,
    versaoConhecimento: versaoConhecimento(normas),
    normasCitadas: normasCanonicas(normas),
  });
}

function montarComHash(
  entrada: EntradaEmissao,
  hashSha256: string,
): RegistroEmissao {
  const jurisdicao = derivarJurisdicao(entrada.inspecaoTipo);
  const normas = normasCanonicas(entrada.normasCitadas ?? []);
  const motivos = motivosSeloRascunho({
    texto: entrada.textoFinal,
    jurisdicao,
    normasCitadas: normas,
  });
  return {
    id: `emissao-${hashSha256.slice(0, 16)}`,
    algoritmo: 'SHA-256',
    hashSha256,
    emitidoEm: entrada.emitidoEm ?? new Date().toISOString(),
    titulo: entrada.titulo,
    clienteNome: entrada.clienteNome?.trim() || null,
    docId: entrada.docId ?? null,
    versaoDoc: entrada.versaoDoc ?? null,
    jurisdicao,
    selo: motivos.length > 0 ? SELO_RASCUNHO_CONFERENCIA : null,
    motivosSelo: motivos,
    versaoConhecimento: versaoConhecimento(normas),
    normasCitadas: normas,
  };
}

/** Registro de emissão com hash síncrono (puro/testável). */
export function montarRegistroEmissao(
  entrada: EntradaEmissao,
): RegistroEmissao {
  const jurisdicao = derivarJurisdicao(entrada.inspecaoTipo);
  const canonico = conteudoCanonicoEmissao(
    entrada,
    jurisdicao,
    entrada.normasCitadas ?? [],
  );
  return montarComHash(entrada, sha256HexSync(canonico));
}

/** Mesmo registro, hash via Web Crypto (caminho do navegador). */
export async function montarRegistroEmissaoAsync(
  entrada: EntradaEmissao,
): Promise<RegistroEmissao> {
  const jurisdicao = derivarJurisdicao(entrada.inspecaoTipo);
  const canonico = conteudoCanonicoEmissao(
    entrada,
    jurisdicao,
    entrada.normasCitadas ?? [],
  );
  return montarComHash(entrada, await sha256HexWebCrypto(canonico));
}

function dataBRdeISO(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

/**
 * Linhas de marcação que vão IMPRESSAS no documento (preview e
 * .docx): selo (quando houver), jurisdição + base de competência,
 * normas citadas com fonte e data, e o registro (hash + versão do
 * conhecimento + data de emissão).
 */
export function linhasMarcacaoEmissao(registro: RegistroEmissao): string[] {
  const linhas: string[] = [];
  if (registro.selo) {
    linhas.push(registro.selo);
    // §104: os motivos do selo vão impressos — quem recebe o
    // documento sabe exatamente o que está em conferência.
    if (registro.motivosSelo.length > 0) {
      linhas.push(`Motivo(s) do selo: ${registro.motivosSelo.join('; ')}.`);
    }
  }
  linhas.push(
    `Jurisdição: ${registro.jurisdicao.rotulo}. Base de competência: ${registro.jurisdicao.baseCompetencia}.`,
  );
  if (registro.normasCitadas.length === 0) {
    linhas.push(
      'Normas citadas na emissão: nenhuma norma do monitor citada neste documento.',
    );
  } else {
    for (const n of registro.normasCitadas) {
      linhas.push(
        `Norma citada: ${n.norma} — status no monitor: ${n.status}; ` +
          `fonte oficial: ${n.fonte ?? 'sem fonte oficial registrada'}; ` +
          `conferida em: ${
            n.verificadaEm
              ? dataBRdeISO(n.verificadaEm)
              : 'sem data de conferência registrada'
          }.`,
      );
    }
  }
  linhas.push(
    `Registro de emissão: hash do conteúdo SHA-256 ${registro.hashSha256} · ` +
      `versão do conhecimento ${registro.versaoConhecimento} · ` +
      `emitido em ${dataBRdeISO(registro.emitidoEm)}.`,
  );
  return linhas;
}

// ---------------------------------------------------------------------------
// Registro LOCAL de emissões (localStorage) — mínimo viável até a
// migração 051 ser aprovada/aplicada via relay. Estado corrompido ou
// desconhecido é descartado item a item, nunca vira registro válido.
// ---------------------------------------------------------------------------

function ehRegistroValido(valor: unknown): valor is RegistroEmissao {
  if (typeof valor !== 'object' || valor === null) return false;
  const r = valor as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    r.algoritmo === 'SHA-256' &&
    typeof r.hashSha256 === 'string' &&
    /^[0-9a-f]{64}$/.test(r.hashSha256) &&
    typeof r.emitidoEm === 'string' &&
    typeof r.titulo === 'string' &&
    typeof r.versaoConhecimento === 'string' &&
    (r.hashArquivoSha256 === undefined ||
      r.hashArquivoSha256 === null ||
      (typeof r.hashArquivoSha256 === 'string' &&
        /^[0-9a-f]{64}$/.test(r.hashArquivoSha256))) &&
    (r.nomeArquivo === undefined ||
      r.nomeArquivo === null ||
      typeof r.nomeArquivo === 'string') &&
    Array.isArray(r.normasCitadas) &&
    Array.isArray(r.motivosSelo) &&
    typeof r.jurisdicao === 'object' &&
    r.jurisdicao !== null &&
    typeof (r.jurisdicao as Record<string, unknown>).rotulo === 'string'
  );
}

export function normalizarRegistrosEmissao(
  bruto: unknown,
): RegistroEmissao[] {
  if (!Array.isArray(bruto)) return [];
  return bruto.filter(ehRegistroValido);
}

/**
 * Acrescenta (ou atualiza, se o mesmo conteúdo for reexportado) um
 * registro, mais recente primeiro, com teto local — o registro é
 * trilha de emissão, não arquivo infinito no aparelho.
 */
export function adicionarRegistroEmissao(
  lista: RegistroEmissao[],
  novo: RegistroEmissao,
  limite: number = LIMITE_REGISTROS_EMISSAO_LOCAL,
): RegistroEmissao[] {
  const semDuplicata = lista.filter((r) => r.id !== novo.id);
  return [novo, ...semDuplicata].slice(0, Math.max(1, limite));
}

export interface StorageEmissao {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
}

/**
 * Persiste o registro no aparelho. Storage injetável p/ teste; sem
 * storage (SSR/teste) ou com falha de escrita (cota/privado), devolve
 * false e NÃO lança — a emissão do documento nunca quebra por causa
 * do registro local.
 */
export function persistirRegistroEmissao(
  registro: RegistroEmissao,
  storage?: StorageEmissao | null,
): boolean {
  const alvo =
    storage ??
    (typeof window !== 'undefined' ? window.localStorage : null);
  if (!alvo) return false;
  try {
    const bruto = alvo.getItem(CHAVE_REGISTROS_EMISSAO);
    const atuais = normalizarRegistrosEmissao(
      bruto ? (JSON.parse(bruto) as unknown) : [],
    );
    alvo.setItem(
      CHAVE_REGISTROS_EMISSAO,
      JSON.stringify(adicionarRegistroEmissao(atuais, registro)),
    );
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// §104 frente A — emissão PÓS-download, lista e exportação dos hashes.
// Antes o registro era persistido ANTES de gerar/baixar: se a geração
// falhasse, ficava registro de documento que nunca saiu; e o hash era
// só do conteúdo. Agora: baixa primeiro, hasheia o arquivo baixado e
// só então persiste. Se o download lançar, nada é persistido.
// ---------------------------------------------------------------------------

export interface ResultadoEmissaoPosDownload {
  /** Registro final, já com hash do arquivo e nome do arquivo. */
  registro: RegistroEmissao;
  /** true se o registro local foi gravado (storage pode falhar). */
  persistido: boolean;
}

export async function registrarEmissaoPosDownload(input: {
  blob: Blob;
  nomeArquivo: string;
  registro: RegistroEmissao;
  /** Dispara o download de verdade (baixarDocx). Injetável p/ teste. */
  baixar: (blob: Blob, nomeArquivo: string) => void;
  storage?: StorageEmissao | null;
}): Promise<ResultadoEmissaoPosDownload> {
  // 1) Download primeiro — se lançar, nenhum registro nasce.
  input.baixar(input.blob, input.nomeArquivo);
  // 2) Hash do arquivo exatamente como baixado.
  const hashArquivoSha256 = await sha256HexBlob(input.blob);
  const registro: RegistroEmissao = {
    ...input.registro,
    hashArquivoSha256,
    nomeArquivo: input.nomeArquivo,
  };
  // 3) Só agora persiste.
  const persistido = persistirRegistroEmissao(registro, input.storage);
  return { registro, persistido };
}

/** Registros de emissão salvos no aparelho (mais recente primeiro). */
export function lerRegistrosEmissao(
  storage?: StorageEmissao | null,
): RegistroEmissao[] {
  const alvo =
    storage ??
    (typeof window !== 'undefined' ? window.localStorage : null);
  if (!alvo) return [];
  try {
    const bruto = alvo.getItem(CHAVE_REGISTROS_EMISSAO);
    return normalizarRegistrosEmissao(
      bruto ? (JSON.parse(bruto) as unknown) : [],
    );
  } catch {
    return [];
  }
}

function celulaCsv(valor: string): string {
  return `"${valor.replace(/"/g, '""')}"`;
}

/**
 * Exportação CSV (separador ";", abre direto no Excel pt-BR) da
 * trilha de emissões: conteúdo × arquivo, selo/motivos, jurisdição,
 * versão do conhecimento e normas citadas.
 */
export function exportarRegistrosEmissaoCsv(
  registros: RegistroEmissao[],
): string {
  const cabecalho = [
    'emitido_em',
    'titulo',
    'cliente',
    'arquivo',
    'hash_conteudo_sha256',
    'hash_arquivo_sha256',
    'selo',
    'motivos_selo',
    'jurisdicao',
    'versao_conhecimento',
    'normas_citadas',
  ];
  const linhas = registros.map((r) =>
    [
      r.emitidoEm,
      r.titulo,
      r.clienteNome ?? '',
      r.nomeArquivo ?? '',
      r.hashSha256,
      r.hashArquivoSha256 ?? '',
      r.selo ?? '',
      r.motivosSelo.join('; '),
      r.jurisdicao.regime,
      r.versaoConhecimento,
      r.normasCitadas
        .map((n) => `${n.norma} (${n.status})`)
        .join('; '),
    ]
      .map(celulaCsv)
      .join(';'),
  );
  return [cabecalho.map(celulaCsv).join(';'), ...linhas].join('\n');
}

// ---------------------------------------------------------------------------
// §104 blindagem (incremento de concorrente como correção, não módulo
// novo): norma mudou no monitor depois da emissão → documento emitido
// que a citava entra em alerta p/ a RT rever. Compara o retrato da
// emissão (status/fonte/data) com o monitor atual. Nunca conclui que
// o documento está errado/revogado: só aponta a divergência p/
// conferência na fonte oficial. Monitor vazio/não carregado = sem
// alerta (não inventa "norma sumiu" por falha de carga).
// ---------------------------------------------------------------------------

export interface EmissaoAfetadaNorma {
  registro: RegistroEmissao;
  /** Divergências legíveis: "norma X: status vigente → revogada". */
  mudancas: string[];
}

export function emissoesAfetadasPorMudancaNorma(
  registros: RegistroEmissao[],
  normasMonitor: MonitorNorma[],
): EmissaoAfetadaNorma[] {
  if (normasMonitor.length === 0) return [];
  const atual = new Map(normasMonitor.map((n) => [n.norma, n]));
  const afetadas: EmissaoAfetadaNorma[] = [];
  for (const registro of registros) {
    const mudancas: string[] = [];
    for (const citada of normasCanonicas(registro.normasCitadas)) {
      const hoje = atual.get(citada.norma);
      if (!hoje) {
        mudancas.push(
          `${citada.norma}: não consta mais no monitor (na emissão: ${citada.status}) — conferir na fonte oficial`,
        );
        continue;
      }
      if (hoje.status !== citada.status) {
        mudancas.push(
          `${citada.norma}: status ${citada.status} → ${hoje.status} no monitor`,
        );
      }
      if ((hoje.urlFonte ?? null) !== citada.fonte) {
        mudancas.push(`${citada.norma}: fonte oficial registrada mudou`);
      }
      if ((hoje.verificadaEm ?? null) !== citada.verificadaEm) {
        mudancas.push(
          `${citada.norma}: conferência atualizada em ${
            hoje.verificadaEm
              ? dataBRdeISO(hoje.verificadaEm)
              : 'data não registrada'
          } (emissão usou ${
            citada.verificadaEm
              ? dataBRdeISO(citada.verificadaEm)
              : 'sem data registrada'
          })`,
        );
      }
    }
    if (mudancas.length > 0) afetadas.push({ registro, mudancas });
  }
  return afetadas;
}
