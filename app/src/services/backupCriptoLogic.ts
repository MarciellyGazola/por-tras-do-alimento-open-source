// Onda §79 (frente B) — Backup criptografado com senha da RT +
// lembrete local de backup.
//
// Criptografia: WebCrypto (globalThis.crypto.subtle — navegador e
// Node >= 19, sem dependência nova, custo zero).
//   - chave: PBKDF2-SHA-256, 600 mil iterações (recomendação OWASP
//     p/ PBKDF2-HMAC-SHA256), salt aleatório de 16 bytes por arquivo;
//   - cifra: AES-GCM-256, IV aleatório de 12 bytes por arquivo
//     (autenticada: senha errada OU arquivo adulterado falham na
//     verificação — os dois casos são indistinguíveis e a mensagem
//     diz os dois, sem fingir diagnóstico);
//   - formato versionado (JSON .json.enc): cabeçalho em claro com
//     formato/versão/algoritmo/iterações/salt/iv + dados cifrados em
//     base64. O cabeçalho entra como AAD (additionalData), então
//     adulterar versão/iterações/salt também quebra a autenticação.
//
// A SENHA NUNCA É ARMAZENADA — nem aqui, nem no localStorage, nem no
// arquivo. Sem a senha não há recuperação (nem pela RT, nem pelo
// sistema): a UI avisa isso antes de exportar (LGPD: o backup contém
// dados pessoais de clientes; criptografado, pode sair do aparelho,
// mas a senha guarda-se separada do arquivo).
//
// Lembrete: função pura sobre {frequenciaDias, ultimoBackupEm} — a
// persistência (localStorage, só datas/frequência) é da UI. Não há
// download "automático" silencioso: navegador não grava arquivo sem
// gesto da usuária; o lembrete é o que dispara a ação dela.

export const FORMATO_BACKUP_CRIPTO = 'por-tras-do-alimento-backup-criptografado';
export const VERSAO_BACKUP_CRIPTO = 1;
export const ITERACOES_PBKDF2 = 600_000;
/** Piso aceito na leitura: arquivo com KDF fraco é recusado. */
export const ITERACOES_MINIMAS = 100_000;
const ITERACOES_MAXIMAS = 2_000_000;
export const SENHA_MINIMA = 8;

export interface EnvelopeBackupCripto {
  formato: typeof FORMATO_BACKUP_CRIPTO;
  versao: number;
  algoritmo: 'AES-GCM-256';
  kdf: 'PBKDF2-SHA-256';
  iteracoes: number;
  /** base64, 16 bytes aleatórios por arquivo. */
  salt: string;
  /** base64, 12 bytes aleatórios por arquivo. */
  iv: string;
  criadoEm: string;
  /** base64 do ciphertext AES-GCM (inclui a tag de autenticação). */
  dados: string;
}

function subtle(): SubtleCrypto {
  const cryptoGlobal = globalThis.crypto;
  if (!cryptoGlobal?.subtle) {
    throw new Error(
      'WebCrypto indisponível neste navegador/ambiente — não é possível criptografar o backup aqui.'
    );
  }
  return cryptoGlobal.subtle;
}

function bytesParaBase64(bytes: Uint8Array): string {
  let binario = '';
  const TAMANHO_BLOCO = 0x8000;
  for (let i = 0; i < bytes.length; i += TAMANHO_BLOCO) {
    binario += String.fromCharCode(...bytes.subarray(i, i + TAMANHO_BLOCO));
  }
  return btoa(binario);
}

function base64ParaBytes(base64: string): Uint8Array {
  let binario: string;
  try {
    binario = atob(base64);
  } catch {
    throw new Error('Arquivo de backup criptografado inválido: base64 corrompido.');
  }
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

function validarSenha(senha: string): void {
  if (!senha || senha.length < SENHA_MINIMA) {
    throw new Error(
      `Defina uma senha de pelo menos ${SENHA_MINIMA} caracteres para o backup criptografado.`
    );
  }
}

async function derivarChave(
  senha: string,
  salt: Uint8Array,
  iteracoes: number
): Promise<CryptoKey> {
  const material = await subtle().importKey(
    'raw',
    new TextEncoder().encode(senha),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return subtle().deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: iteracoes },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

function aadDoCabecalho(cabecalho: {
  formato: string;
  versao: number;
  iteracoes: number;
}): Uint8Array {
  return new TextEncoder().encode(
    `${cabecalho.formato}|v${cabecalho.versao}|${cabecalho.iteracoes}`
  );
}

/**
 * Criptografa o payload do backup (objeto ou JSON já serializado) e
 * devolve o envelope JSON pronto para gravar como `.json.enc`.
 * `iteracoes` é injetável só para teste rápido; produção usa o padrão.
 */
export async function criptografarBackup(
  payload: unknown,
  senha: string,
  opcoes: { iteracoes?: number; agora?: Date } = {}
): Promise<string> {
  validarSenha(senha);
  const iteracoes = opcoes.iteracoes ?? ITERACOES_PBKDF2;
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const chave = await derivarChave(senha, salt, iteracoes);
  const texto = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const cifrado = await subtle().encrypt(
    {
      name: 'AES-GCM',
      iv: iv as BufferSource,
      additionalData: aadDoCabecalho({
        formato: FORMATO_BACKUP_CRIPTO,
        versao: VERSAO_BACKUP_CRIPTO,
        iteracoes,
      }) as BufferSource,
    },
    chave,
    new TextEncoder().encode(texto)
  );
  const envelope: EnvelopeBackupCripto = {
    formato: FORMATO_BACKUP_CRIPTO,
    versao: VERSAO_BACKUP_CRIPTO,
    algoritmo: 'AES-GCM-256',
    kdf: 'PBKDF2-SHA-256',
    iteracoes,
    salt: bytesParaBase64(salt),
    iv: bytesParaBase64(iv),
    criadoEm: (opcoes.agora ?? new Date()).toISOString(),
    dados: bytesParaBase64(new Uint8Array(cifrado)),
  };
  return JSON.stringify(envelope, null, 2);
}

/** O texto é um envelope de backup criptografado deste sistema? */
export function ehBackupCriptografado(texto: string): boolean {
  try {
    const parsed = JSON.parse(texto) as Partial<EnvelopeBackupCripto>;
    return parsed?.formato === FORMATO_BACKUP_CRIPTO;
  } catch {
    return false;
  }
}

function lerEnvelope(texto: string): EnvelopeBackupCripto {
  let parsed: unknown;
  try {
    parsed = JSON.parse(texto);
  } catch {
    throw new Error('Arquivo inválido: não é um backup criptografado (.json.enc) legível.');
  }
  const env = parsed as Partial<EnvelopeBackupCripto>;
  if (!env || env.formato !== FORMATO_BACKUP_CRIPTO) {
    throw new Error(
      'Arquivo inválido: não é um backup criptografado do Por Trás do Alimento.'
    );
  }
  if (env.versao !== VERSAO_BACKUP_CRIPTO) {
    throw new Error(
      `Versão de backup criptografado não suportada: ${String(env.versao)} (este sistema lê a versão ${VERSAO_BACKUP_CRIPTO}).`
    );
  }
  if (
    env.algoritmo !== 'AES-GCM-256' ||
    env.kdf !== 'PBKDF2-SHA-256' ||
    typeof env.iteracoes !== 'number' ||
    env.iteracoes < ITERACOES_MINIMAS ||
    env.iteracoes > ITERACOES_MAXIMAS ||
    typeof env.salt !== 'string' ||
    typeof env.iv !== 'string' ||
    typeof env.dados !== 'string'
  ) {
    throw new Error('Arquivo de backup criptografado inválido: cabeçalho incompleto ou adulterado.');
  }
  return env as EnvelopeBackupCripto;
}

/**
 * Descriptografa o envelope e devolve o payload (objeto JSON).
 * Senha errada e arquivo adulterado produzem o MESMO erro claro —
 * o AES-GCM não distingue os dois, e fingir que distingue seria
 * inventar diagnóstico.
 */
export async function descriptografarBackup(
  textoEnvelope: string,
  senha: string
): Promise<unknown> {
  if (!senha) throw new Error('Informe a senha do backup criptografado.');
  const env = lerEnvelope(textoEnvelope);
  const chave = await derivarChave(senha, base64ParaBytes(env.salt), env.iteracoes);
  let claro: ArrayBuffer;
  try {
    claro = await subtle().decrypt(
      {
        name: 'AES-GCM',
        iv: base64ParaBytes(env.iv) as BufferSource,
        additionalData: aadDoCabecalho(env) as BufferSource,
      },
      chave,
      base64ParaBytes(env.dados) as BufferSource
    );
  } catch {
    throw new Error(
      'Não foi possível abrir o backup: senha incorreta ou arquivo adulterado/corrompido. Confira a senha e tente de novo — sem a senha certa, o conteúdo não pode ser recuperado.'
    );
  }
  try {
    return JSON.parse(new TextDecoder().decode(claro));
  } catch {
    throw new Error('Backup descriptografado, mas o conteúdo interno não é um JSON válido.');
  }
}

// ---------------------------------------------------------------------------
// Lembrete local de backup (função pura)
// ---------------------------------------------------------------------------

export interface ConfigLembreteBackup {
  /** A cada quantos dias lembrar (1–365). */
  frequenciaDias: number;
  /** YYYY-MM-DD do último backup feito, ou null se nunca. */
  ultimoBackupEm: string | null;
}

export type EstadoLembreteBackup =
  | 'nunca'
  | 'em_dia'
  | 'vence_hoje'
  | 'vencido';

export interface LembreteBackup {
  estado: EstadoLembreteBackup;
  /** YYYY-MM-DD do próximo backup devido (hoje, se nunca fez). */
  proximoEm: string;
  /** Dias até vencer (negativo = dias de atraso). */
  diasRestantes: number;
  deveLembrar: boolean;
}

function somarDias(iso: string, dias: number): string {
  const base = Date.parse(`${iso}T00:00:00.000Z`);
  const d = new Date(base);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

function diferencaDias(deIso: string, ateIso: string): number {
  const de = Date.parse(`${deIso}T00:00:00.000Z`);
  const ate = Date.parse(`${ateIso}T00:00:00.000Z`);
  return Math.round((ate - de) / 86_400_000);
}

function validarDataIso(iso: string, campo: string): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || Number.isNaN(Date.parse(`${iso}T00:00:00.000Z`))) {
    throw new Error(`Data inválida em ${campo}: esperado YYYY-MM-DD.`);
  }
}

/**
 * Estado do lembrete para `hojeIso` (YYYY-MM-DD, injetado p/ teste).
 * Nunca fez backup = lembrar já. Vencido/vence hoje = lembrar.
 */
export function calcularLembreteBackup(
  config: ConfigLembreteBackup,
  hojeIso: string
): LembreteBackup {
  if (
    !Number.isInteger(config.frequenciaDias) ||
    config.frequenciaDias < 1 ||
    config.frequenciaDias > 365
  ) {
    throw new Error('Frequência do lembrete deve ser de 1 a 365 dias.');
  }
  validarDataIso(hojeIso, 'hoje');
  if (!config.ultimoBackupEm) {
    return { estado: 'nunca', proximoEm: hojeIso, diasRestantes: 0, deveLembrar: true };
  }
  validarDataIso(config.ultimoBackupEm, 'último backup');
  const proximoEm = somarDias(config.ultimoBackupEm, config.frequenciaDias);
  const diasRestantes = diferencaDias(hojeIso, proximoEm);
  const estado: EstadoLembreteBackup =
    diasRestantes < 0 ? 'vencido' : diasRestantes === 0 ? 'vence_hoje' : 'em_dia';
  return {
    estado,
    proximoEm,
    diasRestantes,
    deveLembrar: estado !== 'em_dia',
  };
}

/** Nova config após um backup feito (não muta a anterior). */
export function registrarBackupFeito(
  config: ConfigLembreteBackup,
  dataIso: string
): ConfigLembreteBackup {
  validarDataIso(dataIso, 'data do backup');
  return { ...config, ultimoBackupEm: dataIso };
}
