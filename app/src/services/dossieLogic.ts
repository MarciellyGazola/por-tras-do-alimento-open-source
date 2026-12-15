// Onda §76 (frente C) — lógica pura do dossiê do cliente:
// cadastro estruturado (A7), treinamento ministrado pela RT (A12),
// horas × faturado × recebido (A31), limites de temperatura de
// referência por segmento (A22) e pescado na rotulagem (A11).
//
// FONTES conferidas em 11/12/2026 (fonte oficial quando afirmado):
// - RDC ANVISA 216/2004 (serviços de alimentação), itens 4.8.8,
//   4.8.11, 4.8.13, 4.8.15, 4.8.16 e 4.8.17 — texto da resolução
//   lido na íntegra nos itens citados.
// - Portaria SES/RS 799/2023, Anexo I, item 14.1/14.2: responsável
//   pelas atividades do serviço de alimentação com curso de
//   capacitação em BPF de no mínimo 12h; documento comprobatório
//   datado, com carga horária e conteúdo programático. Revoga as
//   Portarias SES 78/2009 e 325/2010; NÃO se aplica a indústria de
//   alimentos (é serviço de alimentação).
// - Decreto RS 57.708/2024 (SUSAF/RS), texto oficial (DOE-RS
//   11/07/2024): art. 9º, VIII — SIM mantém à disposição certificado
//   de participação em cursos básicos de BPF/produção; art. 12, III —
//   credenciamento pede certificado de capacitação do responsável
//   pelas operações. O decreto NÃO fixa carga horária mínima.
//   (Correção: é art. 9º, VIII — não art. 8º.)
// - RDC ANVISA 727/2022 (rotulagem de alimentos embalados), arts.
//   3º, VIII, 7º e 9º — denominação de venda, conteúdo líquido e
//   identificação de origem obrigatórios; denominação segue o
//   padrão de identidade e qualidade (PIQ) do alimento.
// - IN MAPA 21/2017 (peixe congelado), arts. 2º, 4º e 9º — texto
//   oficial do DOU lido: glaciamento até 12% do peso líquido
//   declarado, água do glaciamento fora do peso líquido, manter
//   ≤ −18 °C. ATENÇÃO: a Portaria SDA/MAPA 1.712/2026 revogou a
//   IN 21/2017 segundo fontes secundárias; o texto integral da
//   1.712/2026 está A CONFERIR (não localizado no DOU nesta frente),
//   portanto nenhum limite dela é afirmado aqui: os valores da
//   IN 21/2017 aparecem só como genealogia histórica [confirmar].
//
// Regra da casa: parâmetro sem fonte vigente conferida = [confirmar],
// nunca número inventado. LGPD: nenhum CPF em treinamento/cadastro.
// Precificação interna (horas×faturado) nunca vai a artefato
// compartilhável (certificado/lista de presença não têm preço).

import type { Estab, Financeiro, OperacaoRegistro, Tempo } from '../types/domain';
import { dadoNumero, dadoTexto, diasAte } from './operacaoLogic';
import { DADOS_RT } from './dadosRt';
import { sha256HexSync } from './emissaoLogic';

// ===========================================================================
// A7 — Cadastro estruturado: alertas e pendências
// ===========================================================================

export const INSPECAO_TIPOS = ['SIM', 'SIE', 'SIF', 'SISBI'] as const;

export interface AlertaCadastro {
  estabId: string;
  estabNome: string;
  item: string;
  data: string; // YYYY-MM-DD
  estado: 'vencido' | 'vencendo';
  dias: number;
}

/**
 * Alvará sanitário vencido ou vencendo em até 30 dias — alerta
 * derivado (sem botão dispensar; some quando a validade é renovada
 * no cadastro). Cliente arquivado não alerta. Sem validade
 * cadastrada não inventa alerta: vira pendência no dossiê.
 */
export function alertasCadastro(estabs: Estab[], hojeISO: string): AlertaCadastro[] {
  const alertas: AlertaCadastro[] = [];
  for (const e of estabs) {
    if (e.arquivado || !e.alvaraValidade) continue;
    const dias = diasAte(e.alvaraValidade, hojeISO);
    if (dias === null || dias > 30) continue;
    alertas.push({
      estabId: e.id,
      estabNome: e.nome,
      item: e.alvaraNumero
        ? `Alvará sanitário ${e.alvaraNumero}`
        : 'Alvará sanitário',
      data: e.alvaraValidade,
      estado: dias < 0 ? 'vencido' : 'vencendo',
      dias,
    });
  }
  return alertas.sort((a, b) => a.dias - b.dias);
}

/** Campos do cadastro estruturado ainda não preenchidos (dossiê). */
export function pendenciasCadastro(e: Estab): string[] {
  const faltando: string[] = [];
  if (!e.alvaraNumero) faltando.push('número do alvará sanitário');
  if (!e.alvaraValidade) faltando.push('validade do alvará sanitário');
  if (!e.inspecaoTipo) faltando.push('tipo de inspeção (SIM/SIE/SIF/SISBI)');
  if (e.inspecaoTipo && !e.inspecaoNumero)
    faltando.push('número do registro de inspeção');
  if (!e.cnaePrincipal) faltando.push('CNAE principal');
  if (!e.responsavelLegal) faltando.push('responsável legal');
  return faltando;
}

/** CNAE: aceita 7 dígitos com ou sem máscara (XX.XX-X/XX). Formato, não mérito. */
export function validarCnae(cnae: string | null | undefined): string | null {
  if (!cnae || !cnae.trim()) return null;
  const digitos = cnae.replace(/\D/g, '');
  if (digitos.length !== 7)
    return 'CNAE principal deve ter 7 dígitos (ex.: 10.20-1/01).';
  return null;
}

export function formatarCnae(cnae: string | null | undefined): string | null {
  if (!cnae) return null;
  const d = cnae.replace(/\D/g, '');
  if (d.length !== 7) return cnae.trim() || null;
  return `${d.slice(0, 2)}.${d.slice(2, 4)}-${d[4]}/${d.slice(5)}`;
}

// ===========================================================================
// A12 — Treinamento ministrado pela RT
// ===========================================================================

export interface ParticipanteTreinamento {
  nome: string;
  funcao: string | null;
}

/** Participantes vivem em `dados.participantes` (sem CPF — LGPD). */
export function participantesTreinamento(
  dados: Record<string, unknown>
): ParticipanteTreinamento[] {
  const bruto = dados['participantes'];
  if (!Array.isArray(bruto)) return [];
  const lista: ParticipanteTreinamento[] = [];
  for (const item of bruto) {
    if (!item || typeof item !== 'object') continue;
    const nome = dadoTexto(item as Record<string, unknown>, 'nome');
    if (!nome) continue;
    lista.push({
      nome,
      funcao: dadoTexto(item as Record<string, unknown>, 'funcao'),
    });
  }
  return lista;
}

/** Texto do formulário: uma linha por participante, "Nome — Função". */
export function parseParticipantesTexto(texto: string): ParticipanteTreinamento[] {
  return texto
    .split('\n')
    .map((linha) => linha.trim())
    .filter(Boolean)
    .map((linha) => {
      const [nome, ...resto] = linha.split(/\s+[—–-]\s+/);
      return {
        nome: (nome ?? '').trim(),
        funcao: resto.join(' — ').trim() || null,
      };
    })
    .filter((p) => p.nome);
}

export function participantesParaTexto(lista: ParticipanteTreinamento[]): string {
  return lista
    .map((p) => (p.funcao ? `${p.nome} — ${p.funcao}` : p.nome))
    .join('\n');
}

const RE_CPF = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/;

/** Validação do treinamento ministrado (título = tema do curso). */
export function validarTreinamentoMinistrado(input: {
  titulo: string;
  dados: Record<string, unknown>;
}): string | null {
  if (!input.titulo.trim()) return 'Informe o tema do curso ministrado.';
  const carga = dadoNumero(input.dados, 'cargaHoraria');
  if (carga === null || carga <= 0)
    return 'Informe a carga horária do curso (horas).';
  const inicio = dadoTexto(input.dados, 'dataInicio');
  const fim = dadoTexto(input.dados, 'dataFim');
  if (!inicio) return 'Informe a data de início do curso.';
  if (fim && fim < inicio)
    return 'A data de término não pode ser anterior ao início.';
  for (const chave of Object.keys(input.dados)) {
    if (/cpf/i.test(chave))
      return 'CPF não é gravado em treinamento (LGPD) — só nome e função.';
  }
  for (const p of participantesTreinamento(input.dados)) {
    if (RE_CPF.test(p.nome) || (p.funcao && RE_CPF.test(p.funcao)))
      return 'Participante com número parecido com CPF — remova (LGPD): só nome e função.';
  }
  return null;
}

/**
 * Base normativa citável no certificado/registro, com escopo honesto:
 * SES 799/2023 só para serviço de alimentação; SUSAF só para
 * agroindústria sob SIM/credenciamento. Sem escopo casado, nenhuma
 * citação automática — a RT decide.
 */
export function baseNormativaTreinamento(escopo: string | null): string[] {
  const s = (escopo ?? '').toLowerCase();
  const bases: string[] = [];
  if (/servi[çc]o de alimenta|refei|mercado|padaria|restaurante|varejo/.test(s)) {
    bases.push(
      'Portaria SES/RS nº 799/2023, Anexo I, itens 14.1–14.2 — curso de capacitação em Boas Práticas para serviços de alimentação, mínimo de 12 horas, com documento comprobatório datado, carga horária e conteúdo programático.'
    );
  }
  if (/pescado|agroind|sim|susaf|embutid|latic|frigor/.test(s)) {
    bases.push(
      'Decreto RS nº 57.708/2024 (SUSAF/RS), art. 9º, VIII e art. 12, III — certificado de participação/capacitação em boas práticas de fabricação arquivado no SIM e exigido no credenciamento; o decreto não fixa carga horária mínima.'
    );
  }
  return bases;
}

function formatarDataBR(iso: string | null): string {
  if (!iso) return '—';
  const [a, m, d] = iso.slice(0, 10).split('-');
  return a && m && d ? `${d}/${m}/${a}` : iso;
}

export interface DadosCertificado {
  participante: string;
  funcao: string | null;
  curso: string;
  cliente: string | null;
  cargaHoraria: number | null;
  dataInicio: string | null;
  dataFim: string | null;
  conteudoProgramatico: string | null;
  escopo: string | null;
}

export function dadosCertificado(
  registro: OperacaoRegistro,
  participante: ParticipanteTreinamento,
  clienteNome: string | null
): DadosCertificado {
  return {
    participante: participante.nome,
    funcao: participante.funcao,
    curso: registro.titulo,
    cliente: clienteNome,
    cargaHoraria: dadoNumero(registro.dados, 'cargaHoraria'),
    dataInicio: dadoTexto(registro.dados, 'dataInicio'),
    dataFim: dadoTexto(registro.dados, 'dataFim'),
    conteudoProgramatico: dadoTexto(registro.dados, 'conteudoProgramatico'),
    escopo: dadoTexto(registro.dados, 'escopo'),
  };
}

/**
 * §104 blindagem (incremento de concorrente como correção): código
 * de verificação do certificado = início do SHA-256 do conteúdo
 * canônico. O código/QR carrega SÓ o hash — nenhum dado pessoal
 * (nome, função, cliente) vai no QR impresso; quem confere compara
 * o código com o certificado apresentado/regenerado. Alterar
 * qualquer campo muda o código.
 */
export function codigoVerificacaoCertificado(d: DadosCertificado): string {
  const canonico = JSON.stringify({
    participante: d.participante,
    funcao: d.funcao,
    curso: d.curso,
    cliente: d.cliente,
    cargaHoraria: d.cargaHoraria,
    dataInicio: d.dataInicio,
    dataFim: d.dataFim,
    conteudoProgramatico: d.conteudoProgramatico,
    escopo: d.escopo,
    rt: DADOS_RT.crmv,
  });
  const hex = sha256HexSync(canonico).slice(0, 16).toUpperCase();
  return hex.replace(/(.{4})(?=.)/g, '$1-');
}

/** Payload do QR do certificado: só o código-hash, sem dado pessoal. */
export function payloadQrCertificado(d: DadosCertificado): string {
  return `PTA-CERT:${codigoVerificacaoCertificado(d).replace(/-/g, '')}`;
}

/**
 * Texto do certificado (visão imprimível/PDF pelo navegador).
 * Sem CPF, sem preço — artefato compartilhável.
 */
export function textoCertificado(d: DadosCertificado): string {
  const periodo =
    d.dataInicio && d.dataFim && d.dataFim !== d.dataInicio
      ? `de ${formatarDataBR(d.dataInicio)} a ${formatarDataBR(d.dataFim)}`
      : `em ${formatarDataBR(d.dataInicio)}`;
  const linhas = [
    'CERTIFICADO DE PARTICIPAÇÃO',
    '',
    `Certifico que ${d.participante}${d.funcao ? ` (${d.funcao})` : ''} participou do curso "${d.curso}"${d.cliente ? `, realizado para ${d.cliente}` : ''}, ${periodo}, com carga horária de ${d.cargaHoraria ?? '—'} horas.`,
  ];
  if (d.conteudoProgramatico) {
    linhas.push('', `Conteúdo programático: ${d.conteudoProgramatico}`);
  }
  const bases = baseNormativaTreinamento(d.escopo);
  if (bases.length > 0) {
    linhas.push('', 'Base normativa:', ...bases.map((b) => `- ${b}`));
  }
  linhas.push(
    '',
    `${DADOS_RT.cidade}, ${formatarDataBR(d.dataFim ?? d.dataInicio)}.`,
    '',
    '________________________________________',
    `${DADOS_RT.nome} — Médica Veterinária, Responsável Técnica`,
    DADOS_RT.crmv,
    '',
    `Código de verificação: ${codigoVerificacaoCertificado(d)}`,
    'O QR impresso carrega só este código (hash do conteúdo) — nenhum dado pessoal. Conferência: regenerar o certificado no sistema e comparar o código; divergência = documento alterado.'
  );
  return linhas.join('\n');
}

/** Lista de presença imprimível (assinatura no papel; sem CPF). */
export function textoListaPresenca(
  registro: OperacaoRegistro,
  clienteNome: string | null
): string {
  const participantes = participantesTreinamento(registro.dados);
  const linhas = [
    `LISTA DE PRESENÇA — ${registro.titulo}`,
    clienteNome ? `Estabelecimento: ${clienteNome}` : '',
    `Data(s): ${formatarDataBR(dadoTexto(registro.dados, 'dataInicio'))}${
      dadoTexto(registro.dados, 'dataFim')
        ? ` a ${formatarDataBR(dadoTexto(registro.dados, 'dataFim'))}`
        : ''
    } · Carga horária: ${dadoNumero(registro.dados, 'cargaHoraria') ?? '—'} h`,
    `Ministrado por: ${DADOS_RT.nome} (${DADOS_RT.crmv})`,
    '',
    'Nº | Nome | Função | Assinatura',
  ];
  participantes.forEach((p, i) => {
    linhas.push(`${i + 1} | ${p.nome} | ${p.funcao ?? ''} | ______________________`);
  });
  if (participantes.length === 0) {
    linhas.push('(nenhum participante cadastrado ainda)');
  }
  return linhas.filter((l) => l !== '').join('\n');
}

// ===========================================================================
// A31 — Horas × faturado × recebido (visão interna da RT)
// ===========================================================================

export interface LinhaHorasFaturado {
  estabId: string;
  estabNome: string;
  /** Horas registradas no Controle de Tempo no período. */
  horas: number;
  registrosTempo: number;
  /** Valor lançado nos registros de tempo (referência dela). */
  valorTempo: number;
  /** Cobranças "receber" com vencimento no período (faturado). */
  faturado: number;
  cobrancas: number;
  /** Recebido com data de pagamento no período. */
  recebido: number;
  /** A receber em aberto (todas as datas — foto atual). */
  aberto: number;
  /** null quando não há hora registrada — nunca inventa divisor. */
  faturadoPorHora: number | null;
  recebidoPorHora: number | null;
  leitura: string;
}

function noPeriodo(data: string | null, de: string | null, ate: string | null): boolean {
  if (!data) return false;
  const d = data.slice(0, 10);
  if (de && d < de) return false;
  if (ate && d > ate) return false;
  return true;
}

/**
 * Cruzamento honesto por cliente/período. Semântica declarada:
 * horas pela data do registro de tempo; faturado pelo vencimento da
 * cobrança; recebido pela data do pagamento; aberto é a foto atual
 * (sem recorte de período). Cliente sem hora registrada aparece com
 * R$/h null e leitura explícita — hora não se inventa.
 */
export function cruzarHorasFaturado(
  tempo: Tempo[],
  financeiro: Financeiro[],
  estabs: Estab[],
  de: string | null,
  ate: string | null
): LinhaHorasFaturado[] {
  const nome = new Map(estabs.map((e) => [e.id, e.nome]));
  const ids = new Set<string>();
  for (const t of tempo) if (noPeriodo(t.data, de, ate)) ids.add(t.estabId);
  for (const f of financeiro) {
    if (f.tipo !== 'receber') continue;
    if (noPeriodo(f.vencimento, de, ate) || noPeriodo(f.pagoEm, de, ate) || !f.pago)
      ids.add(f.estabId);
  }
  const linhas: LinhaHorasFaturado[] = [];
  for (const estabId of ids) {
    const tempos = tempo.filter(
      (t) => t.estabId === estabId && noPeriodo(t.data, de, ate)
    );
    const horas = tempos.reduce((s, t) => s + (t.horas || 0), 0);
    const valorTempo = tempos.reduce((s, t) => s + (t.valor || 0), 0);
    const cobrancasPeriodo = financeiro.filter(
      (f) =>
        f.estabId === estabId &&
        f.tipo === 'receber' &&
        noPeriodo(f.vencimento, de, ate)
    );
    const faturado = cobrancasPeriodo.reduce((s, f) => s + f.valor, 0);
    const recebido = financeiro
      .filter(
        (f) =>
          f.estabId === estabId &&
          f.tipo === 'receber' &&
          f.pago &&
          noPeriodo(f.pagoEm, de, ate)
      )
      .reduce((s, f) => s + f.valor, 0);
    const aberto = financeiro
      .filter((f) => f.estabId === estabId && f.tipo === 'receber' && !f.pago)
      .reduce((s, f) => s + f.valor, 0);
    const leitura =
      horas <= 0 && faturado > 0
        ? 'Sem hora registrada no período — R$/h não calculado; registrar o tempo para a leitura valer.'
        : horas > 0 && faturado <= 0
          ? 'Horas registradas sem cobrança com vencimento no período.'
          : horas <= 0
            ? 'Sem horas nem cobrança no período (só saldo em aberto).'
            : 'Horas e cobrança registrados no período.';
    linhas.push({
      estabId,
      estabNome: nome.get(estabId) ?? 'Cliente',
      horas: Math.round(horas * 100) / 100,
      registrosTempo: tempos.length,
      valorTempo,
      faturado,
      cobrancas: cobrancasPeriodo.length,
      recebido,
      aberto,
      faturadoPorHora: horas > 0 ? faturado / horas : null,
      recebidoPorHora: horas > 0 ? recebido / horas : null,
      leitura,
    });
  }
  return linhas.sort((a, b) => b.faturado - a.faturado || b.horas - a.horas);
}

// ===========================================================================
// A22 — Limites de temperatura de referência por segmento
// ===========================================================================

export type SegmentoTemperatura =
  | 'servicos-alimentacao'
  | 'pescado'
  | 'carnes-embutidos'
  | 'leite'
  | 'ovos'
  | 'mel'
  | 'mercado-varejo';

export interface LimiteTemperatura {
  id: string;
  segmento: SegmentoTemperatura;
  contexto: string;
  /** Texto do limite como a norma escreve; null = [confirmar]. */
  limite: string | null;
  operador: '<=' | '>=' | '<' | '>' | null;
  valorC: number | null;
  fonte: string;
  // §82: referência nunca nasce 'vigente' sem confirmação da RT.
  status: 'confirmar';
  observacao: string;
}

const RDC216 = 'RDC ANVISA nº 216/2004 (serviços de alimentação)';

export const LIMITES_TEMPERATURA_REFERENCIA: LimiteTemperatura[] = [
  {
    id: 'sa-coccao', segmento: 'servicos-alimentacao',
    contexto: 'Cocção — todas as partes do alimento',
    limite: 'mínimo 70 °C', operador: '>=', valorC: 70,
    fonte: `${RDC216}, item 4.8.8`, status: 'confirmar',
    observacao: 'Combinação tempo×temperatura inferior só se comprovadamente assegurar a qualidade higiênico-sanitária.',
  },
  {
    id: 'sa-quente', segmento: 'servicos-alimentacao',
    contexto: 'Conservação a quente do alimento preparado',
    limite: 'superior a 60 °C, por no máximo 6 horas', operador: '>', valorC: 60,
    fonte: `${RDC216}, item 4.8.15`, status: 'confirmar',
    observacao: 'Tempo e temperatura que não favoreçam multiplicação microbiana.',
  },
  {
    id: 'sa-resfriamento', segmento: 'servicos-alimentacao',
    contexto: 'Resfriamento do alimento preparado',
    limite: 'de 60 °C a 10 °C em até 2 horas', operador: null, valorC: null,
    fonte: `${RDC216}, item 4.8.16`, status: 'confirmar',
    observacao: 'Depois: refrigeração inferior a 5 °C ou congelamento ≤ −18 °C.',
  },
  {
    id: 'sa-refrigerado', segmento: 'servicos-alimentacao',
    contexto: 'Conservação sob refrigeração (após resfriamento)',
    limite: 'inferior a 5 °C', operador: '<', valorC: 5,
    fonte: `${RDC216}, item 4.8.16`, status: 'confirmar',
    observacao: 'Preparado a ≤ 4 °C: consumo em até 5 dias (item 4.8.17).',
  },
  {
    id: 'sa-congelado', segmento: 'servicos-alimentacao',
    contexto: 'Conservação sob congelamento',
    limite: 'igual ou inferior a −18 °C', operador: '<=', valorC: -18,
    fonte: `${RDC216}, item 4.8.16`, status: 'confirmar',
    observacao: '',
  },
  {
    id: 'sa-descongelamento', segmento: 'servicos-alimentacao',
    contexto: 'Descongelamento sob refrigeração',
    limite: 'inferior a 5 °C', operador: '<', valorC: 5,
    fonte: `${RDC216}, item 4.8.13`, status: 'confirmar',
    observacao: 'Ou micro-ondas com cocção imediata; não recongelar (4.8.14).',
  },
  {
    id: 'sa-fritura', segmento: 'servicos-alimentacao',
    contexto: 'Óleos e gorduras de fritura',
    limite: 'não superior a 180 °C', operador: '<=', valorC: 180,
    fonte: `${RDC216}, item 4.8.11`, status: 'confirmar',
    observacao: 'Substituir ao sinal de alteração físico-química/sensorial.',
  },
  {
    id: 'pescado-congelado', segmento: 'pescado',
    contexto: 'Peixe congelado — manutenção e fim do congelamento rápido (centro térmico)',
    limite: null, operador: '<=', valorC: null,
    fonte: '[confirmar] Portaria SDA/MAPA nº 1.712/2026 — texto integral a conferir',
    status: 'confirmar',
    observacao: 'Genealogia: a IN MAPA 21/2017 (revogação pela 1.712/2026 a conferir — DOU integral não lido) fixava ≤ −18 °C (arts. 2º e 9º). Não afirmar até ler o texto integral vigente.',
  },
  {
    id: 'pescado-resfriado', segmento: 'pescado',
    contexto: 'Pescado resfriado/fresco — câmara e balcão',
    limite: null, operador: null, valorC: null,
    fonte: '[confirmar] RIISPOA (Decreto nº 9.013/2017) e norma específica do produto',
    status: 'confirmar',
    observacao: 'Sem número afirmado nesta frente; definir no POP/autocontrole com a fonte conferida.',
  },
  {
    id: 'carnes-camara', segmento: 'carnes-embutidos',
    contexto: 'Câmara de resfriados / balcão de carnes',
    limite: null, operador: null, valorC: null,
    fonte: '[confirmar] RIISPOA e RTIQ do produto; varejo: norma sanitária local',
    status: 'confirmar',
    observacao: 'Limite varia por produto/processo; não inventar referência única.',
  },
  {
    id: 'leite-recepcao', segmento: 'leite',
    contexto: 'Recepção e conservação do leite cru refrigerado',
    limite: null, operador: null, valorC: null,
    fonte: '[confirmar] IN MAPA vigente de qualidade do leite cru',
    status: 'confirmar',
    observacao: 'Conferir a IN vigente antes de fixar o número no POP.',
  },
  {
    id: 'ovos-conservacao', segmento: 'ovos',
    contexto: 'Conservação de ovos',
    limite: null, operador: null, valorC: null,
    fonte: '[confirmar] RIISPOA / norma específica de ovos',
    status: 'confirmar',
    observacao: '',
  },
  {
    id: 'mel-conservacao', segmento: 'mel',
    contexto: 'Conservação de mel e produtos apícolas',
    limite: null, operador: null, valorC: null,
    fonte: '[confirmar] RIISPOA / RTIQ do mel',
    status: 'confirmar',
    observacao: 'Temperatura ambiente controlada costuma ser o parâmetro — confirmar na fonte.',
  },
  {
    id: 'mercado-frios', segmento: 'mercado-varejo',
    contexto: 'Balcão/câmara de frios e congelados no varejo',
    limite: null, operador: null, valorC: null,
    fonte: '[confirmar] norma sanitária estadual/municipal + recomendação do fabricante no rótulo',
    status: 'confirmar',
    observacao: 'No varejo, a referência prática é a do rótulo do fabricante e a norma local — registrar a adotada no POP.',
  },
];

/**
 * Tabela configurável: overrides da RT (por id) substituem o limite
 * exibido SEM apagar a fonte — o item passa a declarar que o valor
 * adotado é dela. Frente A (F01) consome esta função/dados.
 */
export function limitesTemperatura(
  segmento?: SegmentoTemperatura,
  overrides: Record<string, { limite: string; valorC?: number | null }> = {}
): LimiteTemperatura[] {
  return LIMITES_TEMPERATURA_REFERENCIA.filter(
    (l) => !segmento || l.segmento === segmento
  ).map((l) => {
    const o = overrides[l.id];
    if (!o) return l;
    return {
      ...l,
      limite: o.limite,
      valorC: o.valorC ?? l.valorC,
      observacao: `${l.observacao} Limite adotado pela RT no POP (configurado): ${o.limite}.`.trim(),
    };
  });
}

// ===========================================================================
// A11 — Pescado na rotulagem
// ===========================================================================

export interface EntradaPescadoRotulagem {
  denominacaoVenda: string | null;
  especieComum: string | null;
  especieCientifica: string | null;
  /** Peso líquido declarado no rótulo (g) — sem o gelo do glaciamento. */
  pesoLiquidoDeclaradoG: number | null;
  /** Peso após desglaciar/drenar, conferido por amostragem (g). */
  pesoDrenadoG: number | null;
  /** Peso total congelado com a camada de gelo (g), se pesado. */
  pesoGlaciadoTotalG: number | null;
  origem: string | null;
  inspecao: string | null; // ex.: "SIM nº …", "SISBI", "SIF nº …"
  conservacao: string | null; // instrução de conservação do rótulo
}

export interface ChecagemPescado {
  item: string;
  status: 'ok' | 'falta' | 'confirmar';
  detalhe: string;
  fonte: string;
}

export interface AvaliacaoPescadoRotulagem {
  checagens: ChecagemPescado[];
  /** % de glaciamento calculado; null sem os pesos necessários. */
  glaciamentoPct: number | null;
  leitura: string;
}

const FONTE_727 = 'RDC ANVISA nº 727/2022';
const FONTE_1712 =
  '[confirmar] Portaria SDA/MAPA nº 1.712/2026 (texto integral a conferir; revogação da IN MAPA 21/2017 a conferir)';

export function avaliarPescadoRotulagem(
  e: EntradaPescadoRotulagem
): AvaliacaoPescadoRotulagem {
  const checagens: ChecagemPescado[] = [];
  const tem = (v: string | null) => Boolean(v && v.trim());

  // §78: denominação oficial depende da jurisdição — o padrão de
  // nomenclatura da Portaria SDA/MAPA 1.485/2025 é p/ registro no
  // DIPOA (e cadastro e-SISBI); não impor a SIM sem SISBI.
  const inspecaoTxt = (e.inspecao ?? '').toLowerCase();
  const jurisdicaoPescado = /\bsif\b|sisbi|dipoa/.test(inspecaoTxt)
    ? 'sif-sisbi'
    : /\bsim\b|\bsie\b|municipal|estadual/.test(inspecaoTxt)
      ? 'local'
      : 'declarar';
  checagens.push({
    item: 'Denominação oficial de venda',
    status: tem(e.denominacaoVenda) ? 'confirmar' : 'falta',
    detalhe: tem(e.denominacaoVenda)
      ? `"${e.denominacaoVenda!.trim()}" — conferir se é a denominação oficial do padrão de identidade e qualidade do produto na jurisdição declarada (${
          jurisdicaoPescado === 'sif-sisbi'
            ? 'SIF/SISBI: padrão de nomenclatura da Portaria SDA/MAPA nº 1.485/2025 (registro DIPOA/e-SISBI)'
            : jurisdicaoPescado === 'local'
              ? 'SIM/SIE: denominação conforme a norma do serviço local — a Portaria 1.485/2025 (DIPOA) não se impõe a SIM sem SISBI [confirmar norma local]'
              : 'jurisdição não declarada — declarar SIF/SISBI, SIE ou SIM/municipal antes de fechar a denominação'
        }).`
      : 'Sem denominação oficial de venda informada.',
    fonte: `${FONTE_727}, arts. 7º, I e 9º, I (denominação do PIQ, no painel principal); nomenclatura POA: Portaria SDA/MAPA nº 1.485/2025, art. 1º (escopo DIPOA/SISBI — fonte conferida em 11/12/2026)`,
  });
  checagens.push({
    item: 'Espécie (nome comum)',
    status: tem(e.especieComum) ? 'ok' : 'falta',
    detalhe: tem(e.especieComum)
      ? e.especieComum!.trim()
      : 'Espécie não identificada — denominação genérica ("peixe") não indica a verdadeira natureza do alimento.',
    fonte: `${FONTE_727}, art. 3º, VIII; denominação específica do pescado: ${FONTE_1712}`,
  });
  checagens.push({
    item: 'Espécie (nome científico)',
    status: tem(e.especieCientifica) ? 'ok' : 'confirmar',
    detalhe: tem(e.especieCientifica)
      ? e.especieCientifica!.trim()
      : 'Nome científico não informado — confirmar se a norma específica do produto o exige no rótulo.',
    fonte: FONTE_1712,
  });
  checagens.push({
    item: 'Conteúdo/peso líquido declarado',
    status:
      e.pesoLiquidoDeclaradoG !== null && e.pesoLiquidoDeclaradoG > 0
        ? 'ok'
        : 'falta',
    detalhe:
      e.pesoLiquidoDeclaradoG !== null && e.pesoLiquidoDeclaradoG > 0
        ? `${e.pesoLiquidoDeclaradoG} g declarados (sem o gelo do glaciamento).`
        : 'Peso líquido declarado não informado.',
    fonte: `${FONTE_727}, art. 7º, VIII (conteúdo líquido)`,
  });

  let glaciamentoPct: number | null = null;
  if (
    e.pesoGlaciadoTotalG !== null &&
    e.pesoDrenadoG !== null &&
    e.pesoLiquidoDeclaradoG !== null &&
    e.pesoLiquidoDeclaradoG > 0 &&
    e.pesoGlaciadoTotalG >= e.pesoDrenadoG
  ) {
    glaciamentoPct =
      Math.round(
        ((e.pesoGlaciadoTotalG - e.pesoDrenadoG) / e.pesoLiquidoDeclaradoG) *
          1000
      ) / 10;
  }
  checagens.push({
    item: 'Glaciamento × peso líquido',
    status: glaciamentoPct === null ? 'confirmar' : 'confirmar',
    detalhe:
      glaciamentoPct === null
        ? 'Informe peso total glaciado, peso drenado e peso líquido declarado para calcular o % de glaciamento.'
        : `Glaciamento calculado: ${glaciamentoPct.toLocaleString('pt-BR')}% do peso líquido declarado. A IN MAPA 21/2017 (revogação a conferir) limitava a 12% e excluía a água do glaciamento do peso líquido — confirmar o limite vigente no texto integral da 1.712/2026 antes de concluir conformidade.`,
    fonte: FONTE_1712,
  });

  // §78: peso drenado (sem o gelo) × líquido declarado — checagem
  // sempre visível, não só quando falta.
  checagens.push({
    item: 'Peso drenado sem gelo × líquido declarado',
    status:
      e.pesoDrenadoG === null || e.pesoLiquidoDeclaradoG === null
        ? 'falta'
        : e.pesoDrenadoG < e.pesoLiquidoDeclaradoG
          ? 'falta'
          : 'ok',
    detalhe:
      e.pesoDrenadoG === null
        ? 'Peso drenado (após desglaciar, sem o gelo) não conferido — pesar por amostragem: o gelo do glaciamento não conta no peso líquido declarado.'
        : e.pesoLiquidoDeclaradoG === null
          ? `Drenado sem gelo: ${e.pesoDrenadoG} g — falta o peso líquido declarado p/ comparar.`
          : e.pesoDrenadoG < e.pesoLiquidoDeclaradoG
            ? `Drenado sem gelo ${e.pesoDrenadoG} g < líquido declarado ${e.pesoLiquidoDeclaradoG} g — o consumidor recebe menos produto que o declarado; investigar amostragem/processo.`
            : `Drenado sem gelo ${e.pesoDrenadoG} g ≥ líquido declarado ${e.pesoLiquidoDeclaradoG} g (gelo fora do peso declarado).`,
    fonte: `${FONTE_727}, arts. 4º, I e 7º, VIII; princípio do glaciamento fora do peso líquido: ${FONTE_1712}`,
  });
  if (
    e.pesoGlaciadoTotalG !== null &&
    e.pesoDrenadoG !== null &&
    e.pesoGlaciadoTotalG < e.pesoDrenadoG
  ) {
    checagens.push({
      item: 'Peso glaciado menor que o drenado',
      status: 'falta',
      detalhe: `Total glaciado ${e.pesoGlaciadoTotalG} g < drenado ${e.pesoDrenadoG} g — pesagem inconsistente (o total com gelo não pode ser menor que o drenado sem gelo); repesar.`,
      fonte: 'Conferência de bancada (consistência das pesagens)',
    });
  }

  checagens.push({
    item: 'Identificação de origem',
    status: tem(e.origem) ? 'ok' : 'falta',
    detalhe: tem(e.origem) ? e.origem!.trim() : 'Origem não informada.',
    fonte: `${FONTE_727}, art. 7º, IX`,
  });
  checagens.push({
    item: 'Registro de inspeção',
    status: tem(e.inspecao) ? 'ok' : 'falta',
    detalhe: tem(e.inspecao)
      ? e.inspecao!.trim()
      : 'Sem registro de inspeção (SIM/SIE/SIF/SISBI) informado para o rótulo.',
    fonte: 'RIISPOA (Decreto nº 9.013/2017) — carimbo/registro do serviço de inspeção; formato exato [confirmar] na norma do serviço',
  });
  checagens.push({
    item: 'Instruções de conservação',
    status: tem(e.conservacao) ? 'ok' : 'falta',
    detalhe: tem(e.conservacao)
      ? e.conservacao!.trim()
      : 'Sem instrução de conservação (temperatura) informada.',
    fonte: `${FONTE_727}, art. 7º, XII; temperatura de conservação do pescado congelado: ${FONTE_1712}`,
  });

  const faltas = checagens.filter((c) => c.status === 'falta').length;
  const confirmar = checagens.filter((c) => c.status === 'confirmar').length;
  const leitura =
    faltas > 0
      ? `${faltas} item(ns) faltando e ${confirmar} a confirmar na norma vigente — não fechar o rótulo assim.`
      : `${confirmar} item(ns) dependem do texto integral da Portaria 1.712/2026 — o restante está preenchido; conformidade final só após conferir a norma.`;
  return { checagens, glaciamentoPct, leitura };
}
