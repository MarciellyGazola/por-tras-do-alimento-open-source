// ============================================================================
// §83 SEGURANÇA — lógica pura anti-invasão (sem React, sem rede).
// Mandato Marci 11/12/2026: "o mais avançado para prevenir invasões".
// Defesa em profundidade no cliente; a cerca de verdade é RLS no banco
// (migração 045) + auth do Supabase — isto aqui fecha XSS, CSV injection,
// link perigoso, upload disfarçado e força bruta na tela de login.
// ============================================================================

// ---------------------------------------------------------------------------
// 1. Sanitização de HTML gerado (mammoth .docx → dangerouslySetInnerHTML)
// Allowlist: só tags de documento, nenhum atributo de evento/estilo,
// href/src só http(s)/mailto/tel/data:image. Sem DOM (roda em teste Node).
// ---------------------------------------------------------------------------

const TAGS_PERMITIDAS = new Set([
  'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'sub', 'sup',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'blockquote', 'a', 'img', 'span', 'div', 'hr',
]);

const TAGS_COM_CONTEUDO_REMOVIDO = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'form', 'svg', 'math',
  'link', 'meta', 'title', 'textarea', 'button', 'input', 'select',
  'video', 'audio', 'source', 'canvas', 'template', 'noscript',
]);

/** URL segura para href/src: http, https, mailto, tel, âncora, blob/data:image. */
export function urlSegura(url: string | null | undefined): string | null {
  if (!url) return null;
  const limpa = url.trim().replace(/[\u0000-\u0020\u007f]/g, '');
  if (!limpa) return null;
  if (limpa.startsWith('#')) return limpa;
  const esquema = /^([a-z][a-z0-9+.-]*):/i.exec(limpa)?.[1]?.toLowerCase();
  if (limpa.startsWith('//')) return null; // protocol-relative = host externo
  if (!esquema) return limpa; // caminho relativo
  if (['http', 'https', 'mailto', 'tel', 'blob'].includes(esquema)) return limpa;
  if (esquema === 'data' && /^data:image\/(png|jpeg|jpg|gif|webp);/i.test(limpa)) return limpa;
  return null;
}

function escaparAtributo(valor: string): string {
  return valor.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

export function sanitizarHtmlDocumento(html: string): string {
  let saida = '';
  let removendo: string | null = null;
  const re = /<!--[\s\S]*?-->|<\/?([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^<>]*?)?)\s*\/?>|[^<]+|</g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const trecho = m[0];
    if (trecho.startsWith('<!--')) continue;
    if (!m[1]) {
      if (!removendo) saida += trecho === '<' ? '&lt;' : trecho;
      continue;
    }
    const tag = m[1].toLowerCase();
    const fechamento = trecho.startsWith('</');
    if (removendo) {
      if (fechamento && tag === removendo) removendo = null;
      continue;
    }
    if (TAGS_COM_CONTEUDO_REMOVIDO.has(tag)) {
      if (!fechamento && !trecho.endsWith('/>')) removendo = tag;
      continue;
    }
    if (!TAGS_PERMITIDAS.has(tag)) continue; // tag some, texto fica
    if (fechamento) {
      saida += `</${tag}>`;
      continue;
    }
    let attrs = '';
    const bruto = m[2] ?? '';
    if (tag === 'a') {
      const href = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(bruto);
      const seguro = urlSegura(href?.[1] ?? href?.[2] ?? href?.[3]);
      if (seguro) attrs = ` href="${escaparAtributo(seguro)}" target="_blank" rel="noopener noreferrer"`;
    } else if (tag === 'img') {
      const src = /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(bruto);
      const seguro = urlSegura(src?.[1] ?? src?.[2] ?? src?.[3]);
      if (!seguro || !(seguro.startsWith('data:image/') || seguro.startsWith('blob:'))) continue; // sem tracking pixel
      const alt = /\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(bruto);
      attrs = ` src="${escaparAtributo(seguro)}" alt="${escaparAtributo(alt?.[1] ?? alt?.[2] ?? '')}"`;
    } else if (tag === 'td' || tag === 'th') {
      for (const nome of ['colspan', 'rowspan']) {
        const v = new RegExp(`\\b${nome}\\s*=\\s*"?([0-9]{1,2})"?`, 'i').exec(bruto);
        if (v) attrs += ` ${nome}="${v[1]}"`;
      }
    }
    saida += `<${tag}${attrs}>`;
  }
  return saida;
}

// ---------------------------------------------------------------------------
// 2. CSV injection: célula começando com = + - @ (ou tab/CR antes) vira
// fórmula no Excel/Sheets. Prefixa apóstrofo (OWASP) + escape normal.
// ---------------------------------------------------------------------------

export function celulaCsvSegura(valor: string): string {
  let v = valor ?? '';
  if (/^[\t\r\n ]*[=+\-@|%]/.test(v) && !/^-\d{1,3}(\.\d{3})*,\d+$/.test(v.trim())) v = `'${v}`;
  return /[";\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

// ---------------------------------------------------------------------------
// 3. Upload: magic bytes conferem com o tipo declarado (anti-disfarce).
// ---------------------------------------------------------------------------

export type TipoUpload = 'pdf' | 'docx' | 'jpeg' | 'png' | 'webp';

export function detectarTipoPorMagicBytes(bytes: Uint8Array): TipoUpload | null {
  const comeca = (...assinatura: number[]) =>
    assinatura.every((b, i) => bytes[i] === b);
  if (comeca(0x25, 0x50, 0x44, 0x46)) return 'pdf'; // %PDF
  if (comeca(0xff, 0xd8, 0xff)) return 'jpeg';
  if (comeca(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'png';
  if (
    comeca(0x52, 0x49, 0x46, 0x46) &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) return 'webp'; // RIFF....WEBP
  if (comeca(0x50, 0x4b, 0x03, 0x04)) return 'docx'; // ZIP (OOXML)
  return null;
}

const MIME_POR_TIPO_UPLOAD: Record<TipoUpload, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/** true se os primeiros bytes batem com o MIME declarado/inferido. */
export function magicBytesConferem(mime: string, bytes: Uint8Array): boolean {
  const detectado = detectarTipoPorMagicBytes(bytes);
  return detectado !== null && MIME_POR_TIPO_UPLOAD[detectado] === mime;
}

// ---------------------------------------------------------------------------
// 4. Login: trava progressiva local (complementa o rate limit do Supabase,
// que é a cerca real). 5 falhas → espera crescente, teto 15 min.
// ---------------------------------------------------------------------------

export interface EstadoTentativasLogin {
  falhas: number;
  bloqueadoAte: number; // epoch ms
}

export const LOGIN_MAX_FALHAS = 5;

export function registrarFalhaLogin(
  estado: EstadoTentativasLogin,
  agora: number,
): EstadoTentativasLogin {
  const falhas = estado.falhas + 1;
  if (falhas < LOGIN_MAX_FALHAS) return { falhas, bloqueadoAte: 0 };
  const esperaSeg = Math.min(30 * 2 ** (falhas - LOGIN_MAX_FALHAS), 15 * 60);
  return { falhas, bloqueadoAte: agora + esperaSeg * 1000 };
}

export function segundosRestantesBloqueio(
  estado: EstadoTentativasLogin,
  agora: number,
): number {
  return Math.max(0, Math.ceil((estado.bloqueadoAte - agora) / 1000));
}

/** Mensagem de erro genérica: nunca vaza detalhe interno do servidor. */
export function mensagemErroLogin(mensagemOriginal: string): string {
  const m = mensagemOriginal.toLowerCase();
  if (m.includes('invalid login') || m.includes('invalid credentials')) {
    return 'E-mail ou senha incorretos.';
  }
  if (m.includes('rate limit') || m.includes('too many')) {
    return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
  }
  if (m.includes('email not confirmed')) {
    return 'Conta ainda não confirmada. Fale com a administração do sistema.';
  }
  return 'Não foi possível entrar agora. Verifique a conexão e tente de novo.';
}
