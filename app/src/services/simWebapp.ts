import type { Estab, Exigencia } from '../types/domain';
import { supabase } from './supabaseClient';
import { buildEstabCodigo, canGerarMinuta } from '../utils/exigencias';

// ============================================================================
// Módulo SIM — cliente do webapp (Google Apps Script)
// Ver sim-module/apps-script/Code.gs (doPost) e sim-module/fluxo-sim.md.
//
// LGPD (CONTRATO.md §5): o front-end NUNCA envia nome, razão social, CNPJ
// ou endereço ao webapp — só o código anonimizado do cliente ("Cliente A —
// pescado, Rio dos Índios/RS") e o estab_id (chave interna, sem significado
// fora do banco). O mapa de anonimização (mapaCodigos) é enviado VAZIO:
// o script anonimiza o texto extraído com regex (CNPJ/CPF/e-mail) antes de
// chamar o Gemini. Ver fluxo-sim.md §6 — limitação conhecida.
// ============================================================================

function readViteEnv(name: string): string {
  // import.meta.env só existe no build Vite; em Node (testes) é undefined.
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> })
    .env;
  return env?.[name]?.trim() ?? '';
}

const simWebappUrl = readViteEnv('VITE_SIM_WEBAPP_URL');
const simToken = readViteEnv('VITE_SIM_TOKEN');

export const isSimWebappConfigured = Boolean(simWebappUrl && simToken);

/** Token do webapp (uso interno — nunca exibir nem registrar em log). */
export function getSimWebappToken(): string {
  return simToken;
}

export interface SimWebappPayload {
  /** §83: access_token da sessão Supabase (cerca real; token é 2º fator). */
  sessaoToken?: string;
  token: string;
  estabId: string;
  estabCodigo: string;
  estabSetor: string;
  origem: string;
  numero: string | null;
  titulo: string | null;
  prazo: string | null;
  dataRecebimento: string | null;
  arquivoNome: string | null;
  arquivoMime: string;
  arquivoBase64: string;
  contextoBase: string;
  mapaCodigos: Array<{ real: string; codigo: string }>;
  exigenciaId?: string;
  arquivoAssetId?: string | null;
}

export interface SimWebappResult {
  ok: boolean;
  exigenciaId?: string;
  respostaId?: string;
  status?: string;
  erro?: string;
}

export interface BuildSimPayloadParams {
  exigencia: Exigencia;
  estab: Estab;
  allEstabs: Estab[];
  arquivoBase64: string;
  arquivoMime: string;
  token: string;
}

/**
 * Detecta nome de arquivo de ASO pelo token "ASO" como palavra isolada
 * (início/fim ou cercado de separador). "CASO", "FRASCO" e afins não
 * disparam: o "aso" precisa estar isolado por algo que não seja letra
 * ou dígito. Comparação sem acento e sem diferenciar maiúsculas.
 */
export function isAsoFileName(arquivoNome: string | null | undefined): boolean {
  if (!arquivoNome) return false;
  return /(?:^|[^a-z0-9])aso(?:[^a-z0-9]|$)/i.test(arquivoNome);
}

/**
 * Monta o payload EXATO que o doPost do Code.gs espera.
 * Campos identificáveis (nome/razão/CNPJ) NÃO entram aqui — só o código.
 *
 * Guardas (fluxo-sim.md §6.1):
 * - a minuta só é gerada antes da resposta ao órgão (recebida, em_analise
 *   ou rascunho_pronto) — a guarda do botão na tela é a primeira barreira;
 *   esta é a segunda, no limite do envio externo, para que nenhuma chamada
 *   (nem uma futura) gere minuta de exigência respondida ou encerrada;
 * - arquivo com cara de ASO (Atestado de Saúde Ocupacional — dado de saúde
 *   de terceiro, por CPF) NUNCA segue para o webapp: não existe caminho de
 *   anexo para exigência no app, mas um ASO enviado por engano como
 *   "exigência" seria barrado aqui, antes de sair do app.
 */
export function buildSimWebappPayload(params: BuildSimPayloadParams): SimWebappPayload {
  const { exigencia, estab, allEstabs, arquivoBase64, arquivoMime, token } = params;
  if (!canGerarMinuta(exigencia.status)) {
    throw new Error(
      'A minuta só pode ser gerada antes da resposta ao órgão. ' +
        'Esta exigência já foi respondida ou encerrada.'
    );
  }
  if (isAsoFileName(exigencia.arquivoNome)) {
    throw new Error(
      'Este arquivo parece ser um ASO (Atestado de Saúde Ocupacional). ' +
        'ASOs contêm dado de saúde de terceiros e nunca passam pelo fluxo ' +
        'de minuta — registre a exigência com o documento do órgão (RNC, ' +
        'ofício ou auto de infração).'
    );
  }
  return {
    token,
    estabId: estab.id,
    estabCodigo: buildEstabCodigo(estab, allEstabs),
    estabSetor: estab.segmento ?? 'não informado',
    origem: exigencia.origem,
    numero: exigencia.numero,
    titulo: exigencia.titulo,
    prazo: exigencia.prazo,
    dataRecebimento: exigencia.dataRecebimento,
    arquivoNome: exigencia.arquivoNome,
    arquivoMime,
    arquivoBase64,
    // Base de conhecimento (modelos/POPs/normas) ainda não é carregada pelo
    // app — o script usa o texto padrão "(nenhum modelo enviado...)".
    contextoBase: '',
    // LGPD: o front-end não envia identificadores para anonimização.
    mapaCodigos: [],
    // Reaproveita a exigência já criada pelo upload (sem duplicar a linha)
    // e registra o arquivo no bucket 'exigencias' — ver fluxo-sim.md §6.
    exigenciaId: exigencia.id,
    arquivoAssetId: exigencia.arquivoAssetId,
  };
}

/** Converte um Blob/File para base64 (sem o prefixo data:). */
export async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

export function getSimWebappConfigError(): string | null {
  if (isSimWebappConfigured) return null;
  return (
    'Módulo SIM ainda não configurado: a conexão automática com o órgão ' +
    'ainda não foi ativada. A exigência continua registrada e a minuta pode ' +
    'ser escrita manualmente.'
  );
}

/**
 * Dispara a geração da minuta no webapp do Apps Script.
 * Usa Content-Type text/plain para não disparar preflight CORS no Apps
 * Script (o doPost lê o corpo como JSON de qualquer forma).
 * NADA é enviado ao SIM por esta chamada — o script só grava a minuta
 * como rascunho no Supabase.
 *
 * Erros de rede, resposta inválida e `{ ok: false }` viram Error com
 * mensagem amigável para a tela — a chamada nunca trava o fluxo manual:
 * quem chama exibe o erro e a minuta manual continua disponível.
 * `overrides` existe só para os testes (fetch injetado + URL de teste);
 * em produção a chamada usa `fetch` global e as variáveis de ambiente.
 */
export async function gerarMinutaViaWebapp(
  payload: SimWebappPayload,
  overrides?: { fetchImpl?: typeof fetch; url?: string }
): Promise<SimWebappResult> {
  const url = overrides?.url ?? simWebappUrl;
  const fetchImpl = overrides?.fetchImpl ?? fetch;
  if (!overrides?.url && !isSimWebappConfigured) {
    throw new Error(getSimWebappConfigError() ?? 'Módulo SIM não configurado.');
  }
  if (!url) {
    throw new Error(getSimWebappConfigError() ?? 'Módulo SIM não configurado.');
  }

  // §83: anexa o access_token da sessão logada — o Code.gs valida no
  // Supabase e confere o e-mail da RT. VITE_SIM_TOKEN sozinho NÃO é
  // segredo (vai no bundle); é só segundo fator.
  let payloadFinal = payload;
  if (supabase && !payload.sessaoToken) {
    const { data } = await supabase.auth.getSession();
    if (data.session?.access_token) {
      payloadFinal = { ...payload, sessaoToken: data.session.access_token };
    }
  }
  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payloadFinal),
    });
  } catch (err) {
    throw new Error(
      `Não foi possível alcançar o módulo SIM: ${err instanceof Error ? err.message : 'erro de rede'}.`
    );
  }

  let parsed: unknown;
  try {
    parsed = (await response.json()) as unknown;
  } catch {
    throw new Error('O módulo SIM devolveu uma resposta inválida.');
  }

  // O Apps Script não define status HTTP (o 403 de token inválido chega
  // como 200 com `{ ok: false }` no corpo — ver fluxo-sim.md §6.3 item 3),
  // então o erro é lido do campo `ok`. Corpo nulo, texto ou outro formato
  // que não seja um objeto com `ok` booleano é resposta inválida — sem
  // isso, `result.ok` de um corpo nulo estourava TypeError cru na tela.
  if (!isSimWebappResult(parsed)) {
    throw new Error('O módulo SIM devolveu uma resposta inválida.');
  }

  if (!parsed.ok) {
    const erro = typeof parsed.erro === 'string' ? parsed.erro.trim() : '';
    throw new Error(erro ? erro : 'O módulo SIM não conseguiu gerar a minuta.');
  }
  return parsed;
}

function isSimWebappResult(value: unknown): value is SimWebappResult {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { ok?: unknown }).ok === 'boolean'
  );
}
