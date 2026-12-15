// ============================================================================
// Modelos — descrição do corpo (auditoria de UX, F10/F11 — 10/12/2026).
// Lógica pura: conta seções e parágrafos do corpo em texto puro e
// detecta o modelo "esqueleto" (só títulos de seção + no máximo uma
// linha) — sem reescrever nenhum seed (DECISOES-ONDA2 §41).
// ============================================================================

export interface DescricaoModelo {
  /** Seções numeradas ("1. OBJETIVO", "2. HIGIENE..."). */
  secoes: number;
  /** Linhas de texto real (inclui seção numerada com texto após o
   *  título, ex.: "1. OBJETIVO: padronizar..."). */
  paragrafos: number;
  /** true quando o corpo é só títulos (+ no máximo 1 linha): o
   *  documento gerado sai quase vazio. */
  soTitulos: boolean;
  /** Descrição de uma linha para a lista / pré-visualização. */
  descricao: string;
}

const NUMERADA = /^(\d+)[.)]\s*(.*)$/;

/** Linha em caixa alta (título) — tem letras e nada além de maiúsculas,
 *  números e pontuação. */
function ehTituloCaixaAlta(linha: string): boolean {
  if (!/[A-Za-zÀ-ÿ]/.test(linha)) return false;
  if (linha.length > 80) return false;
  return linha === linha.toUpperCase();
}

export function descreverModelo(corpo: string | null | undefined): DescricaoModelo {
  if (!corpo || corpo.trim().length === 0) {
    return { secoes: 0, paragrafos: 0, soTitulos: true, descricao: 'Modelo sem corpo.' };
  }
  let secoes = 0;
  let paragrafos = 0;
  for (const crua of corpo.split('\n')) {
    const linha = crua.trim();
    if (linha.length === 0) continue;
    // Linha de cabeçalho com placeholder ({{nome}}, {{data}}...) — não é
    // conteúdo do documento.
    if (linha.includes('{{')) continue;
    // Linha de timbre ("Responsável Técnica: Marcielly Borba Gazola") —
    // faz parte do cabeçalho do documento, não do corpo; não conta como
    // parágrafo (onda de aprimoramento geral, F11: sem isso o Manual demo
    // — só títulos + timbre + aviso — contava 2 "parágrafos" e o selo de
    // esqueleto não disparava).
    if (/^responsável( técnica)?:/i.test(linha)) continue;
    // Linha de aviso de demonstração — não é conteúdo do modelo.
    if (linha.startsWith('Texto de demonstração')) continue;
    const numerada = NUMERADA.exec(linha);
    if (numerada) {
      secoes += 1;
      // Seção numerada com texto real após o título (depois dos dois
      // pontos, ex.: "1. OBJETIVO: padronizar...") conta como parágrafo.
      // "1. OBJETIVO" sozinho é só título.
      const aposDoisPontos = linha.split(':').slice(1).join(':').trim();
      if (aposDoisPontos.length > 10) paragrafos += 1;
      continue;
    }
    if (ehTituloCaixaAlta(linha)) continue;
    paragrafos += 1;
  }
  const soTitulos = paragrafos <= 1;
  return {
    secoes,
    paragrafos,
    soTitulos,
    descricao: soTitulos
      ? 'Modelo sem texto — só títulos de seção'
      : `${secoes} ${secoes === 1 ? 'seção' : 'seções'} · ${paragrafos} ${paragrafos === 1 ? 'parágrafo' : 'parágrafos'}`,
  };
}

// §104 auditoria documentos/modelos 12/12/2026: prontidão sem schema.
// Não afirma conformidade; só sinaliza o que revisar antes de emitir.
export interface AuditoriaModelo {
  nivel: 'pronto' | 'revisar' | 'incompleto';
  pendencias: string[];
  placeholders: string[];
  camposManuais: number;
  temNotaValidade: boolean;
  temJurisdicao: boolean;
  temQuarentena: boolean;
}
const PLACEHOLDERS_CONHECIDOS = new Set(['nome','razao','cnpj','segmento','cidade','endereco','responsavel','contato','data','responsavel_tecnico','crmv','telefone_rt','cidade_rt','email_rt','cpf_rt','empresa_consultoria','produto','denominacao_padrao','norma_produto','registro_produto']);
export function auditarModelo(corpo: string | null | undefined): AuditoriaModelo {
  const texto = corpo ?? '';
  const placeholders = [...new Set([...texto.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]))];
  const desconhecidos = placeholders.filter((p) => !PLACEHOLDERS_CONHECIDOS.has(p));
  // Campo manual: ____ e também [preencher]/[confirmar] (auditoria §104
  // contou 68/34 nos modelos RT — antes só o ____ entrava na conta).
  const camposManuais = (texto.match(/_{4,}|\[preencher\]|\[confirmar\]/gi) ?? []).length;
  const temNotaValidade = /NOTA DE VALIDADE|conferir a redação vigente|conferir sempre o texto/i.test(texto);
  // Jurisdição: token de serviço em caixa alta ou declaração explícita.
  // Sem fronteira de palavra, "sim"/"assim" contava como SIM (falso ok).
  const temJurisdicao = /\bSIF\b|\bSIE\b|\bSIM\b|\bSISBI\b/.test(texto)
    || /JURISDIÇÃO|jurisdição \(declarar|Anvisa|vigilância/i.test(texto);
  const temQuarentena = /a conferir|quarentena|consulta pública/i.test(texto);
  // §104 restante: nome/CRMV/telefone da RT literais no corpo são
  // hardcoded — o certo é placeholder resolvido na geração (dadosRt).
  const rtHardcoded = /Marcielly|Maricelly|CRMV[-/ ]?RS[: ]?\s?25\.?629|99676-3416/i.test(texto);
  // CP citada sem a ressalva de consulta pública em nenhum ponto.
  const cpSemRessalva = /1\.362\/2025/.test(texto) && !/consulta pública/i.test(texto);
  const pendencias: string[] = [];
  if (descreverModelo(texto).soTitulos) pendencias.push('corpo esqueleto');
  if (texto.trim().length < 900) pendencias.push('corpo curto');
  if (desconhecidos.length) pendencias.push(`placeholder desconhecido: ${desconhecidos.join(', ')}`);
  // §104 blindagem: {{{{chave}}}} (escape de geração) — o gerador
  // normaliza, mas o modelo deve ser corrigido na fonte (migração 060).
  if (/\{\{\{\{\w+\}\}\}\}/.test(texto)) pendencias.push('placeholder com chaves duplicadas {{{{...}}}} — corrigir no modelo');
  if (rtHardcoded) pendencias.push('RT/CRMV hardcoded — usar {{responsavel_tecnico}}/{{crmv}}');
  if (cpSemRessalva) pendencias.push('CP 1.362/2025 sem ressalva de consulta pública');
  if (!temNotaValidade) pendencias.push('sem nota de validade/conferência');
  if (!temJurisdicao) pendencias.push('sem jurisdição declarada');
  if (temQuarentena) pendencias.push('item em quarentena/a conferir');
  const nivel = pendencias.some((p) => p.includes('esqueleto') || p.includes('desconhecido')) ? 'incompleto' : pendencias.length ? 'revisar' : 'pronto';
  return { nivel, pendencias, placeholders, camposManuais, temNotaValidade, temJurisdicao, temQuarentena };
}

/** §104 veredito: CP é proposta; rebaixa qualquer citação a antecipação. */
export function rebaixarConsultaPublica(texto: string): string {
  return texto
    .replace(/CP 1\.362\/2025(?! \(consulta pública)/g, 'CP 1.362/2025 (consulta pública — proposta, não norma vigente)')
    .replace(/NOVO — CP/g, 'ANTECIPAÇÃO (consulta pública) — CP')
    .replace(/NOVOS EXIGIDOS PELA/g, 'NOVOS PROPOSTOS NA')
    .replace(/NOVO REQUISITO CP/g, 'REQUISITO PROPOSTO NA CP');
}
