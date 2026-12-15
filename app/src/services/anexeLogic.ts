// ============================================================================
// "ANEXE" UNIVERSAL — plano proposto, log sombra e limpeza (onda §63,
// passo 2 do §61; SEM camada de IA nesta onda).
//
// Pipeline: captura → compressão (utils/imageCompression.ts) → bucket
// privado `anexos` (prefixo `recebidos/`) com status 'recebido' → PDF
// nativo lido local (services/leitorDocumento.ts) → classificação
// determinística + 4 checagens (services/classificacaoLogic.ts via
// classificacaoUpload.ts) → PLANO PROPOSTO (este módulo) → confirmação
// da RT em 1 toque → log sombra só com metadados.
//
// AUTONOMIA v1: NADA grava automaticamente, nem checklist. Mesmo
// quando a classificação determinística devolveria 'marcarTem' (as 4
// checagens passaram), aqui isso vira só um plano proposto aguardando
// a RT — `statusDestino` é sempre 'a_revisar'. Foto/PDF escaneado vai
// para a fila "a revisar" (sem OCR, sem IA). ASO sempre "a revisar"
// (dado sensível): o plano nunca sugere marcar o checklist de ASO.
// ============================================================================

import type {
  AssistenteAcao,
  AssistenteAcaoTipo,
  AssistenteRecebido,
  Estab,
} from '../types/domain';
import { getCatDocByKey, rotuloChecklistSetor } from '../utils/catDocs';
import { extrairCnpjs } from './classificacaoLogic';
import type { ResultadoClassificacaoUpload } from './classificacaoUpload';

/** Chave do item de ASO no checklist (CAT_DOCS). */
export const CHAVE_ASO = 'aso_manipuladores';

export interface PlanoAnexe {
  /** v1: sempre aguarda a RT — nada grava sozinho. */
  statusDestino: 'a_revisar';
  estabIdSugerido: string | null;
  pastaSugerida: string | null;
  checklistKeySugerida: string | null;
  validadeSugerida: string | null;
  confianca: number | null;
  /** Motivo técnico (ex.: 'ok', 'aso_dado_sensivel',
   *  'imagem_sem_leitura_local') — exibir via `rotuloMotivoAnexe`. */
  motivo: string;
  ehAso: boolean;
  /** Cadeia máxima de um nível: arquivar e, quando fizer sentido,
   *  marcar o item do checklist — só depois da confirmação da RT. */
  acoes: Array<
    | { tipo: 'arquivar'; descricao: string }
    | { tipo: 'marcar_checklist'; checklistKey: string; descricao: string }
  >;
}

/**
 * Identifica o cliente pelo CNPJ presente no texto lido do documento.
 * Comparação só de dígitos contra `estab.cnpj`. Sem match ou ambíguo
 * (2+ clientes casando — ex.: mesmo CNPJ cadastrado em dois clientes,
 * ou documento citando dois clientes) devolve null: quem decide é a
 * RT na fila, nunca um chute.
 */
export function identificarClientePorCnpj(
  texto: string,
  estabs: Estab[]
): Estab | null {
  const cnpjs = new Set(extrairCnpjs(texto));
  if (cnpjs.size === 0) return null;
  const casados = estabs.filter((estab) => {
    const digitos = (estab.cnpj ?? '').replace(/\D/g, '');
    return digitos.length === 14 && cnpjs.has(digitos);
  });
  return casados.length === 1 ? casados[0] : null;
}

/**
 * Monta o plano proposto a partir do resultado da classificação
 * determinística. Nunca executa nada: o plano é a sugestão que a RT
 * confirma (ou descarta) em 1 toque.
 *
 * - 'marcarTem' → plano com arquivar (pasta padrão do item) + marcar
 *   checklist, aguardando confirmação — NÃO marca nada aqui.
 * - 'aRevisar' → plano com a sugestão que houver (pode ser nenhuma);
 *   marcar checklist só é sugerido quando há item sugerido E não é ASO.
 * - ASO (motivo 'aso_dado_sensivel' ou chave 'aso_manipuladores') →
 *   `ehAso: true` e ações SEM 'marcar_checklist': só arquivar, e a RT
 *   decide na fila. Nunca se sugere marcar ASO como "tem" pelo plano.
 * - Foto (motivo 'imagem_sem_leitura_local') → plano sem sugestão de
 *   item: sem leitura local não há o que sugerir.
 *
 * Cliente sugerido: o identificado pelo CNPJ do documento tem
 * precedência; sem ele, vale o cliente de contexto (de onde o Anexe
 * foi aberto), se houver.
 */
export function montarPlanoAnexe(input: {
  resultado: ResultadoClassificacaoUpload;
  estabIdentificado: Estab | null;
  estabContexto?: Estab | null;
}): PlanoAnexe {
  const { resultado } = input;
  const estabSugerido = input.estabIdentificado ?? input.estabContexto ?? null;

  const chave =
    resultado.tipo === 'marcarTem'
      ? resultado.chave
      : resultado.classificacaoSugerida;
  const motivo = resultado.tipo === 'marcarTem' ? 'ok' : resultado.motivo;
  const ehAso = motivo === 'aso_dado_sensivel' || chave === CHAVE_ASO;
  const ehFoto = motivo === 'imagem_sem_leitura_local';

  // Foto sem leitura local: nenhuma sugestão de item/pasta/validade,
  // mesmo que algo tenha vindo no resultado (defensivo).
  const checklistKeySugerida = ehFoto ? null : chave;
  const catDoc = checklistKeySugerida
    ? getCatDocByKey(checklistKeySugerida)
    : undefined;
  const pastaSugerida = catDoc?.pastaPadrao ?? null;
  const validadeSugerida =
    !ehFoto && resultado.tipo === 'marcarTem' ? resultado.validade : null;
  const confianca = ehFoto
    ? null
    : resultado.tipo === 'marcarTem'
      ? resultado.confianca
      : resultado.confianca;

  const acoes: PlanoAnexe['acoes'] = [
    {
      tipo: 'arquivar',
      descricao: pastaSugerida
        ? `Arquivar na pasta ${pastaSugerida}${
            estabSugerido ? ` de ${estabSugerido.nome}` : ''
          }`
        : `Arquivar${
            estabSugerido ? ` nos anexos de ${estabSugerido.nome}` : ' (escolher o cliente)'
          }`,
    },
  ];
  if (checklistKeySugerida && !ehAso) {
    acoes.push({
      tipo: 'marcar_checklist',
      checklistKey: checklistKeySugerida,
      descricao: `Marcar "${rotuloChecklistSetor(checklistKeySugerida)}" como tem no checklist`,
    });
  }

  return {
    statusDestino: 'a_revisar',
    estabIdSugerido: estabSugerido?.id ?? null,
    pastaSugerida,
    checklistKeySugerida,
    validadeSugerida,
    confianca,
    motivo,
    ehAso,
    acoes,
  };
}

// ---------------------------------------------------------------------------
// Log sombra (só metadados)
// ---------------------------------------------------------------------------

/**
 * Monta uma entrada do log sombra (§61). Por construção, NENHUM trecho
 * lido nem CNPJ entra: a função só recebe e devolve os campos do tipo
 * `AssistenteAcao` (metadados derivados) — `camposChecados` são só
 * NOMES de campos (ex.: 'cnpj', 'legibilidade', 'validade', 'final'),
 * nunca valores. O `id` é gerado por quem grava.
 */
export function montarAcaoSombra(input: {
  recebidoId: string | null;
  estabId: string | null;
  tipoAcao: AssistenteAcaoTipo;
  tipoDocumento: string | null;
  camposChecados: string[];
  score: number | null;
  decisao: string;
  agora: Date;
}): Omit<AssistenteAcao, 'id'> {
  return {
    recebidoId: input.recebidoId,
    estabId: input.estabId,
    tipoAcao: input.tipoAcao,
    tipoDocumento: input.tipoDocumento,
    camposChecados: [...input.camposChecados],
    score: input.score,
    decisao: input.decisao,
    criadoEm: input.agora.toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Limpeza de descartados
// ---------------------------------------------------------------------------

/** Retenção padrão do arquivo de um recebido descartado, em dias. */
export const DIAS_RETENCAO_DESCARTADO_PADRAO = 7;

/**
 * IDs dos recebidos descartados cujo ARQUIVO já pode ser removido do
 * bucket (o registro e o log sombra permanecem): status 'descartado',
 * `assetId` não vazio e `atualizadoEm` há pelo menos `diasRetencao`
 * dias (padrão 7). Com `forcarTodos`, todos os descartados com arquivo
 * entram, sem esperar a retenção. Data inválida não entra (na dúvida,
 * não apaga).
 */
export function selecionarDescartadosParaLimpeza(
  recebidos: AssistenteRecebido[],
  hoje: Date,
  opcoes?: { forcarTodos?: boolean; diasRetencao?: number }
): string[] {
  const diasRetencao = opcoes?.diasRetencao ?? DIAS_RETENCAO_DESCARTADO_PADRAO;
  const limiteMs = hoje.getTime() - diasRetencao * 86_400_000;
  return recebidos
    .filter((recebido) => {
      if (recebido.status !== 'descartado') return false;
      if (!recebido.assetId.trim()) return false;
      if (opcoes?.forcarTodos) return true;
      const atualizado = new Date(recebido.atualizadoEm).getTime();
      return !Number.isNaN(atualizado) && atualizado <= limiteMs;
    })
    .map((recebido) => recebido.id);
}

// ---------------------------------------------------------------------------
// Rótulos legíveis dos motivos técnicos
// ---------------------------------------------------------------------------

const ROTULOS_MOTIVO: Record<string, string> = {
  ok: 'Documento reconhecido e conferido — aguardando sua confirmação',
  aso_dado_sensivel:
    'Possível ASO (dado sensível de saúde) — sempre revisar antes de arquivar',
  imagem_sem_leitura_local:
    'Foto ou imagem — não dá para ler aqui; confira e arquive manualmente',
  documento_word_sem_leitura_local:
    'Documento Word — não dá para ler aqui; confira e arquive manualmente',
  ilegivel: 'Não foi possível ler o texto do PDF (pode ser escaneado)',
  cnpj_divergente: 'O CNPJ do documento não é o do cliente',
  cnpj_nao_encontrado: 'Não encontrei CNPJ no documento',
  validade_nao_encontrada: 'Não encontrei a data de validade no documento',
  vencido: 'Documento vencido',
  confianca_baixa: 'Reconhecimento com pouca certeza — confira a sugestão',
  sem_item_correspondente:
    'Não reconheci o tipo do documento — escolha onde arquivar',
  nao_avaliada: 'Ainda não avaliado',
};

/** Motivo técnico → texto legível para a RT. Motivo desconhecido (ex.:
 *  marcador de documento não-final, como 'protocolo' ou 'minuta')
 *  vira uma frase honesta com o marcador, nunca o código cru sozinho. */
export function rotuloMotivoAnexe(motivo: string): string {
  const conhecido = ROTULOS_MOTIVO[motivo];
  if (conhecido) return conhecido;
  if (!motivo.trim()) return 'Aguardando revisão';
  return `Documento parece não ser a versão final/apta ("${motivo.replace(/_/g, ' ')}") — confira antes de arquivar`;
}
