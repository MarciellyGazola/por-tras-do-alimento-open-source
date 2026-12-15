// §81 (frente C) — documentos autocriáveis em cadeia: lógica pura.
//
// Mandato da Marci: os documentos de cada cliente, do obrigatório ao
// desenvolvimento, autocriáveis seguindo padrão; o sistema pede o
// próximo documento a ela ("me envie X", motivo, o que ele gera), um
// documento gera o outro; só quando não der, declara por quê e pede
// instrução. Modelos vindos da rede só entram como estrutura/padrão
// em palavras próprias, com fonte citada — nunca cópia.
//
// Regras da casa que esta lógica NÃO quebra:
// - Nada auto-finaliza: o que nasce daqui é RASCUNHO para revisão dela.
// - "Tem" nunca é automático fora das regras existentes (§63/CONTRATO
//   §3 regra 1): o checklist manda. Anexo/documento encontrado sem
//   confirmação vira evidência para ela conferir, nunca "tem".
// - Base legal aqui é GENÉRICA (licenciamento, autocontrole...), sem
//   artigo inventado; onde a aplicabilidade é incerta, "a conferir" —
//   a norma vigente se confere na fonte oficial antes de afirmar.
//
// Base existente reutilizada: CAT_DOCS (18 itens, utils/catDocs.ts),
// ChecklistItem (tem/falta/n.a./a_conferir + validade), Anexo, Doc e
// Modelo (modelos-mãe §68/§72 com placeholders {{nome}} etc. — a
// substituição é a mesma do gerador, utils/docxGenerator.ts).

import type { Anexo, ChecklistItem, Doc, Estab, Modelo } from '../types/domain';
import { CAT_DOCS, getCatDocByKey } from '../utils/catDocs';
import { normalizeSearch } from '../utils/search';
import { substituirPlaceholders } from '../utils/docxGenerator';

// ===========================================================================
// 1. MAPA DE DEPENDÊNCIAS
// ===========================================================================

/** Como procurar o modelo-mãe que gera o rascunho deste nó. */
export interface BuscaModelo {
  /** Categoria preferida do modelo (desempate, não requisito). */
  categoria?: string;
  /** Trechos que o título do modelo precisa conter (um basta). */
  tituloContem: string[];
}

export interface NoCadeia {
  key: string;
  titulo: string;
  /** Posição na cadeia (desempate de ordenação da fila). */
  ordem: number;
  obrigatorio: boolean;
  /** Base genérica, sem artigo inventado; incerto = "a conferir". */
  baseLegal: string;
  dependeDe: string[];
  /** Nós que este documento destrava (inverso de dependeDe). */
  gera: string[];
  /** Presente quando o sistema consegue gerar rascunho por modelo. */
  geravelPorModelo?: BuscaModelo;
  /** Presente quando NÃO gera: documento de terceiro/órgão — pede, não cria. */
  naoGeravelMotivo?: string;
}

const tituloCat = (key: string): string => getCatDocByKey(key)?.titulo ?? key;

const NAO_GERAVEL_ORGAO =
  'Documento emitido por órgão/terceiro — o sistema não cria; pede o envio (ou a renovação) a você.';
const NAO_GERAVEL_TERCEIRO =
  'Documento de terceiro (empresa/profissional contratado) — o sistema não cria; pede o envio a você.';

export const MAPA_DEPENDENCIAS: readonly NoCadeia[] = [
  {
    key: 'contrato_social_cnpj',
    titulo: tituloCat('contrato_social_cnpj'),
    ordem: 1,
    obrigatorio: true,
    baseLegal: 'cadastro e identificação do estabelecimento',
    dependeDe: [],
    gera: [
      'contrato_consultoria', 'alvara_funcionamento', 'appci_bombeiros',
      'licenca_ambiental', 'alvara_sanitario', 'registro_inspecao',
      'diagnostico_inicial', 'laudo_potabilidade_agua', 'limpeza_caixa_agua',
      'controle_pragas', 'aso_manipuladores',
    ],
    naoGeravelMotivo:
      'Documento societário/da Receita — o sistema não cria; pede o envio a você. É a raiz da cadeia: identifica o cliente para todos os demais.',
  },
  {
    key: 'contrato_consultoria',
    titulo: tituloCat('contrato_consultoria'),
    ordem: 2,
    obrigatorio: false,
    baseLegal: 'contratual (prestação de serviços/RT) — forma e exigência a conferir',
    dependeDe: ['contrato_social_cnpj'],
    gera: ['art_rt'],
    geravelPorModelo: {
      categoria: 'Comercial',
      tituloContem: [
        'contrato de responsabilidade técnica',
        'contrato de prestação de serviços',
        'contrato de consultoria',
        'proposta de serviços',
      ],
    },
  },
  {
    key: 'art_rt',
    titulo: tituloCat('art_rt'),
    ordem: 3,
    obrigatorio: true,
    baseLegal: 'responsabilidade técnica (conselho profissional)',
    dependeDe: ['contrato_consultoria'],
    gera: [],
    naoGeravelMotivo:
      'Anotação emitida/registrada no conselho profissional — o sistema não cria nem inventa número; pede o envio a você.',
  },
  {
    key: 'alvara_funcionamento',
    titulo: tituloCat('alvara_funcionamento'),
    ordem: 4,
    obrigatorio: true,
    baseLegal: 'licenciamento municipal',
    dependeDe: ['contrato_social_cnpj'],
    gera: [],
    naoGeravelMotivo: NAO_GERAVEL_ORGAO,
  },
  {
    key: 'appci_bombeiros',
    titulo: tituloCat('appci_bombeiros'),
    ordem: 5,
    obrigatorio: true,
    baseLegal: 'licenciamento de segurança contra incêndio — aplicabilidade a conferir',
    dependeDe: ['contrato_social_cnpj'],
    gera: [],
    naoGeravelMotivo: NAO_GERAVEL_ORGAO,
  },
  {
    key: 'licenca_ambiental',
    titulo: tituloCat('licenca_ambiental'),
    ordem: 6,
    obrigatorio: true,
    baseLegal: 'licenciamento ambiental — aplicabilidade/isenção a conferir',
    dependeDe: ['contrato_social_cnpj'],
    gera: [],
    naoGeravelMotivo: NAO_GERAVEL_ORGAO,
  },
  {
    key: 'alvara_sanitario',
    titulo: tituloCat('alvara_sanitario'),
    ordem: 7,
    obrigatorio: true,
    baseLegal: 'licenciamento sanitário',
    dependeDe: ['contrato_social_cnpj'],
    gera: [],
    naoGeravelMotivo: NAO_GERAVEL_ORGAO,
  },
  {
    key: 'registro_inspecao',
    titulo: tituloCat('registro_inspecao'),
    ordem: 8,
    obrigatorio: true,
    baseLegal: 'inspeção de produtos de origem animal — aplicabilidade a conferir',
    dependeDe: ['contrato_social_cnpj'],
    gera: [],
    naoGeravelMotivo: NAO_GERAVEL_ORGAO,
  },
  {
    key: 'diagnostico_inicial',
    titulo: tituloCat('diagnostico_inicial'),
    ordem: 9,
    obrigatorio: false,
    baseLegal: 'desenvolvimento da consultoria (base dos documentos seguintes)',
    dependeDe: ['contrato_social_cnpj'],
    gera: ['fluxograma_producao', 'manual_bpf'],
    geravelPorModelo: {
      categoria: 'Diagnóstico',
      tituloContem: ['diagnóstico', 'checklist estratégico'],
    },
  },
  {
    key: 'fluxograma_producao',
    titulo: 'Fluxograma de Produção',
    ordem: 10,
    obrigatorio: true,
    baseLegal: 'autocontrole/APPCC — exigência conforme o segmento, a conferir',
    dependeDe: ['diagnostico_inicial'],
    gera: ['fichas_tecnicas', 'manual_bpf', 'pacs_autocontrole'],
    geravelPorModelo: { categoria: 'Produção', tituloContem: ['fluxograma'] },
  },
  {
    key: 'fichas_tecnicas',
    titulo: 'Fichas Técnicas dos Produtos',
    ordem: 11,
    obrigatorio: false,
    baseLegal: 'desenvolvimento (padronização do produto; alimenta a rotulagem)',
    dependeDe: ['fluxograma_producao'],
    gera: ['rotulagem_produtos'],
    geravelPorModelo: {
      categoria: 'Produção',
      tituloContem: ['ficha técnica', 'ficha tecnica'],
    },
  },
  {
    key: 'manual_bpf',
    titulo: tituloCat('manual_bpf'),
    ordem: 12,
    obrigatorio: true,
    baseLegal: 'boas práticas de fabricação / autocontrole',
    dependeDe: ['diagnostico_inicial', 'fluxograma_producao'],
    gera: ['pops_higienizacao', 'pacs_autocontrole', 'capacitacao_manipuladores'],
    geravelPorModelo: {
      tituloContem: ['manual de boas práticas', 'manual de bpf', 'manual bpf'],
    },
  },
  {
    key: 'pops_higienizacao',
    titulo: tituloCat('pops_higienizacao'),
    ordem: 13,
    obrigatorio: true,
    baseLegal: 'boas práticas / procedimentos operacionais (autocontrole)',
    dependeDe: ['manual_bpf'],
    gera: ['pacs_autocontrole', 'registros_diarios', 'planilhas_temperatura'],
    geravelPorModelo: {
      tituloContem: ['procedimento operacional padronizado', 'pops'],
    },
  },
  {
    key: 'pacs_autocontrole',
    titulo: 'PACs / Programas de Autocontrole (PPHO, PSO, APPCC)',
    ordem: 14,
    obrigatorio: true,
    baseLegal: 'autocontrole — escopo conforme o segmento, a conferir',
    dependeDe: ['manual_bpf', 'pops_higienizacao', 'fluxograma_producao'],
    gera: ['registros_diarios'],
    geravelPorModelo: {
      tituloContem: ['autocontrole', 'appcc', 'ppho', 'pac '],
    },
  },
  {
    key: 'registros_diarios',
    titulo: 'Registros Diários (formulários de monitoramento)',
    ordem: 15,
    obrigatorio: true,
    baseLegal: 'autocontrole (monitoramento e registro)',
    dependeDe: ['pops_higienizacao', 'pacs_autocontrole'],
    gera: [],
    geravelPorModelo: {
      categoria: 'Formulários',
      tituloContem: [
        'índice mestre de formulários',
        'formulários dos pops',
        'registros diários',
        'registro diário',
      ],
    },
  },
  {
    key: 'planilhas_temperatura',
    titulo: tituloCat('planilhas_temperatura'),
    ordem: 16,
    obrigatorio: true,
    baseLegal: 'autocontrole (monitoramento de temperatura/calibração)',
    dependeDe: ['pops_higienizacao'],
    gera: [],
    geravelPorModelo: {
      tituloContem: ['planilha de temperatura', 'controle de temperatura', 'planilha'],
    },
  },
  {
    key: 'laudo_potabilidade_agua',
    titulo: tituloCat('laudo_potabilidade_agua'),
    ordem: 17,
    obrigatorio: true,
    baseLegal: 'autocontrole (água) — periodicidade a conferir',
    dependeDe: ['contrato_social_cnpj'],
    gera: [],
    naoGeravelMotivo:
      'Laudo de laboratório — o sistema não cria nem inventa resultado de análise; pede o envio a você.',
  },
  {
    key: 'limpeza_caixa_agua',
    titulo: tituloCat('limpeza_caixa_agua'),
    ordem: 18,
    obrigatorio: true,
    baseLegal: 'autocontrole (água/reservatório) — periodicidade a conferir',
    dependeDe: ['contrato_social_cnpj'],
    gera: [],
    naoGeravelMotivo: NAO_GERAVEL_TERCEIRO,
  },
  {
    key: 'controle_pragas',
    titulo: tituloCat('controle_pragas'),
    ordem: 19,
    obrigatorio: true,
    baseLegal: 'autocontrole (vetores e pragas)',
    dependeDe: ['contrato_social_cnpj'],
    gera: [],
    naoGeravelMotivo: NAO_GERAVEL_TERCEIRO,
  },
  {
    key: 'aso_manipuladores',
    titulo: tituloCat('aso_manipuladores'),
    ordem: 20,
    obrigatorio: true,
    baseLegal: 'saúde ocupacional dos manipuladores',
    dependeDe: ['contrato_social_cnpj'],
    gera: [],
    naoGeravelMotivo:
      'Atestado de profissional de saúde ocupacional — o sistema não cria; pede o envio a você.',
  },
  {
    key: 'capacitacao_manipuladores',
    titulo: tituloCat('capacitacao_manipuladores'),
    ordem: 21,
    obrigatorio: true,
    baseLegal: 'capacitação em boas práticas — carga/conteúdo a conferir',
    dependeDe: ['manual_bpf'],
    gera: [],
    geravelPorModelo: {
      tituloContem: [
        'capacitação em boas práticas',
        'certificado de capacitação',
        'certificado de treinamento',
        'treinamento em boas práticas',
      ],
    },
  },
  {
    key: 'rotulagem_produtos',
    titulo: tituloCat('rotulagem_produtos'),
    ordem: 22,
    obrigatorio: true,
    baseLegal: 'rotulagem de alimentos — exigências conforme o produto, a conferir',
    dependeDe: ['fichas_tecnicas'],
    gera: [],
    geravelPorModelo: {
      tituloContem: ['rotulagem', 'tabela nutricional', 'rótulo'],
    },
  },
];

export function getNoCadeia(key: string): NoCadeia | undefined {
  return MAPA_DEPENDENCIAS.find((no) => no.key === key);
}

/** Chaves dos 4 nós extras (fora dos 18 CAT_DOCS). */
export const NOS_EXTRAS = [
  'fluxograma_producao',
  'fichas_tecnicas',
  'pacs_autocontrole',
  'registros_diarios',
] as const;

// ===========================================================================
// 2. ESTADO DA CADEIA DO CLIENTE
// ===========================================================================

export type EstadoNo = 'tem' | 'falta' | 'vencido' | 'a_conferir' | 'n.a.';

export interface EstadoNoCadeia {
  key: string;
  titulo: string;
  ordem: number;
  obrigatorio: boolean;
  baseLegal: string;
  estado: EstadoNo;
  validade: string | null; // YYYY-MM-DD
  dependeDe: string[];
  gera: string[];
  /** Dependências que ainda não estão "tem" (nem "n.a."): travam este nó. */
  bloqueios: string[];
  /**
   * Anexo/documento encontrado sem confirmação no checklist. É só
   * evidência para ela conferir — NUNCA vira "tem" sozinho (§63).
   */
  evidencia: string | null;
  geravel: boolean;
}

function hojeISO(hoje: string | Date): string {
  if (typeof hoje === 'string') return hoje.slice(0, 10);
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

/** Documento/anexo do cliente cujo título casa com a busca do nó. */
function evidenciaDoNo(
  no: NoCadeia,
  anexos: Anexo[],
  docs: Doc[],
): string | null {
  const trechos = (no.geravelPorModelo?.tituloContem ?? [no.titulo]).map(
    normalizeSearch,
  );
  const limpa = (texto: string) =>
    normalizeSearch(texto).replace(/[_.-]+/g, ' ');
  const casa = (texto: string) =>
    trechos.some((t) => t && limpa(texto).includes(limpa(t)));
  const docFinal = docs.find((d) => d.status === 'final' && casa(d.titulo));
  if (docFinal)
    return `Documento final "${docFinal.titulo}" existe — confirmar no checklist para contar como "tem".`;
  const docRascunho = docs.find((d) => casa(d.titulo));
  if (docRascunho)
    return `Rascunho "${docRascunho.titulo}" existe — revisar/finalizar e confirmar no checklist.`;
  const anexo = anexos.find((a) => casa(a.nome));
  if (anexo)
    return `Anexo "${anexo.nome}" parece ser este documento — conferir e confirmar no checklist.`;
  return null;
}

/**
 * Estado derivado de cada nó da cadeia para um cliente.
 * O checklist manda: "tem" só vem dele (regras existentes, §63);
 * validade vencida rebaixa "tem" para "vencido". Nó sem item de
 * checklist (extras, ou base ainda não semeada) nasce "a_conferir" —
 * nunca "falta" nem "tem" inventados.
 */
export function estadoCadeiaCliente(
  estab: Estab,
  checklist: ChecklistItem[],
  anexos: Anexo[],
  docs: Doc[],
  hoje: string | Date,
): EstadoNoCadeia[] {
  const hojeStr = hojeISO(hoje);
  const itens = new Map(
    checklist
      .filter((i) => i.estabId === estab.id)
      .map((i) => [i.key, i] as const),
  );
  const anexosCliente = anexos.filter((a) => a.estabId === estab.id);
  const docsCliente = docs.filter((d) => d.estabId === estab.id);

  const parcial = MAPA_DEPENDENCIAS.map((no) => {
    const item = itens.get(no.key);
    const anexoVinculado = item?.anexoId
      ? anexosCliente.find((a) => a.id === item.anexoId)
      : undefined;
    const validade = item?.validade ?? anexoVinculado?.validade ?? null;
    let estado: EstadoNo;
    if (!item) estado = 'a_conferir';
    else if (item.status === 'tem')
      estado = validade && validade < hojeStr ? 'vencido' : 'tem';
    else estado = item.status;
    return {
      no,
      estado,
      validade,
      evidencia:
        estado === 'tem' || estado === 'n.a.'
          ? null
          : evidenciaDoNo(no, anexosCliente, docsCliente),
    };
  });

  const estadoPorKey = new Map(parcial.map((p) => [p.no.key, p.estado]));
  return parcial.map(({ no, estado, validade, evidencia }) => ({
    key: no.key,
    titulo: no.titulo,
    ordem: no.ordem,
    obrigatorio: no.obrigatorio,
    baseLegal: no.baseLegal,
    estado,
    validade,
    dependeDe: [...no.dependeDe],
    gera: [...no.gera],
    bloqueios:
      estado === 'tem' || estado === 'n.a.'
        ? []
        : no.dependeDe.filter((dep) => {
            const e = estadoPorKey.get(dep);
            return e !== 'tem' && e !== 'n.a.';
          }),
    evidencia,
    geravel: Boolean(no.geravelPorModelo),
  }));
}

export interface ResumoCadeia {
  tem: number;
  falta: number;
  vencido: number;
  aConferir: number;
  naoSeAplica: number;
  /** Obrigatórios aplicáveis ainda sem "tem" válido. */
  obrigatoriosPendentes: number;
}

export function resumoCadeia(estados: EstadoNoCadeia[]): ResumoCadeia {
  const conta = (e: EstadoNo) => estados.filter((n) => n.estado === e).length;
  return {
    tem: conta('tem'),
    falta: conta('falta'),
    vencido: conta('vencido'),
    aConferir: conta('a_conferir'),
    naoSeAplica: conta('n.a.'),
    obrigatoriosPendentes: estados.filter(
      (n) => n.obrigatorio && n.estado !== 'tem' && n.estado !== 'n.a.',
    ).length,
  };
}

// ===========================================================================
// 3. FILA DE PEDIDOS ("me envie X" / gerar rascunho / instruir)
// ===========================================================================

export type TipoPedido = 'enviar' | 'gerar-rascunho' | 'instruir';

export interface PedidoDocumento {
  key: string;
  titulo: string;
  /** Por que o sistema está pedindo (base + situação). */
  motivo: string;
  /** Títulos dos documentos que este destrava/gera. */
  gera: string[];
  tipo: TipoPedido;
  obrigatorio: boolean;
  estado: EstadoNo;
  /** Modelo-mãe casado (só em 'gerar-rascunho'). */
  modeloTitulo: string | null;
}

/**
 * Modelo-mãe casado para o nó: título precisa conter um dos trechos
 * procurados; categoria preferida desempata. Sem casamento, null —
 * o sistema declara e pede instrução, não inventa modelo.
 */
export function casarModelo(no: NoCadeia, modelos: Modelo[]): Modelo | null {
  if (!no.geravelPorModelo) return null;
  const trechos = no.geravelPorModelo.tituloContem.map(normalizeSearch);
  const candidatos = modelos.filter(
    (m) =>
      m.corpo &&
      m.corpo.trim().length > 0 &&
      trechos.some((t) => t && normalizeSearch(m.titulo).includes(t)),
  );
  if (candidatos.length === 0) return null;
  const categoria = no.geravelPorModelo.categoria
    ? normalizeSearch(no.geravelPorModelo.categoria)
    : null;
  return (
    candidatos.find(
      (m) => categoria && normalizeSearch(m.categoria) === categoria,
    ) ?? candidatos[0]
  );
}

const PESO_ESTADO: Record<EstadoNo, number> = {
  vencido: 0,
  falta: 1,
  a_conferir: 2,
  tem: 3,
  'n.a.': 3,
};

/**
 * Fila ordenada de pedidos acionáveis: obrigatórios primeiro; dentro
 * do grupo, vencido antes de falta antes de a_conferir; desempate
 * pela ordem da cadeia. Só entra quem está destravado (dependências
 * "tem"/"n.a.") — quem está bloqueado espera o pedido da dependência,
 * que já está na fila. Um documento gera o outro.
 */
export function filaPedidosDocumentos(
  estab: Estab,
  checklist: ChecklistItem[],
  anexos: Anexo[],
  docs: Doc[],
  modelos: Modelo[],
  hoje: string | Date,
): PedidoDocumento[] {
  const estados = estadoCadeiaCliente(estab, checklist, anexos, docs, hoje);
  const tituloPorKey = new Map(estados.map((e) => [e.key, e.titulo]));

  const pedidos: PedidoDocumento[] = [];
  for (const e of estados) {
    if (e.estado === 'tem' || e.estado === 'n.a.') continue;
    if (e.bloqueios.length > 0) continue; // espera a dependência
    const no = getNoCadeia(e.key);
    if (!no) continue;
    const gera = e.gera.map((k) => tituloPorKey.get(k) ?? k);
    const destrava = gera.length
      ? ` Com ele, destrava: ${gera.join('; ')}.`
      : '';
    const base = `${e.obrigatorio ? 'Obrigatório' : 'Desenvolvimento'} — ${e.baseLegal}.`;

    let tipo: TipoPedido;
    let motivo: string;
    let modeloTitulo: string | null = null;
    if (e.estado === 'a_conferir') {
      // Antes de gerar/pedir de novo: confirmar se já existe.
      tipo = 'enviar';
      motivo =
        `Me envie ${e.titulo} se o cliente já tiver — ou confirme que falta. ` +
        `${base}${e.evidencia ? ` ${e.evidencia}` : ''}${destrava}`;
    } else if (no.naoGeravelMotivo) {
      tipo = 'enviar';
      motivo =
        e.estado === 'vencido'
          ? `Me envie ${e.titulo} renovado (o atual venceu${e.validade ? ` em ${e.validade.split('-').reverse().join('/')}` : ''}). ${no.naoGeravelMotivo} ${base}${destrava}`
          : `Me envie ${e.titulo}. ${no.naoGeravelMotivo} ${base}${destrava}`;
    } else {
      const modelo = casarModelo(no, modelos);
      if (modelo) {
        tipo = 'gerar-rascunho';
        modeloTitulo = modelo.titulo;
        motivo =
          `Posso gerar o rascunho de ${e.titulo} a partir do modelo "${modelo.titulo}" ` +
          `para você revisar — nada é finalizado sozinho. ${base}${destrava}`;
      } else {
        tipo = 'instruir';
        const procura = no.geravelPorModelo?.tituloContem.join('" / "') ?? '';
        motivo =
          `Não consigo gerar ${e.titulo}: nenhum modelo-mãe casado ` +
          `(procurei título com "${procura}"). Me instrua: envie um modelo/padrão ` +
          `(da rede só estrutura, em palavras próprias, com fonte citada) ou me diga ` +
          `como quer este documento. ${base}${destrava}`;
      }
    }
    pedidos.push({
      key: e.key,
      titulo: e.titulo,
      motivo,
      gera,
      tipo,
      obrigatorio: e.obrigatorio,
      estado: e.estado,
      modeloTitulo,
    });
  }

  return pedidos.sort(
    (a, b) =>
      Number(b.obrigatorio) - Number(a.obrigatorio) ||
      PESO_ESTADO[a.estado] - PESO_ESTADO[b.estado] ||
      (getNoCadeia(a.key)?.ordem ?? 99) - (getNoCadeia(b.key)?.ordem ?? 99),
  );
}

// ===========================================================================
// 4. RASCUNHO DEPENDENTE (a partir do modelo-mãe casado)
// ===========================================================================

export type ResultadoRascunho =
  | {
      ok: true;
      texto: string;
      modeloTitulo: string;
      /** Campos que ficaram [preencher: …] para ela completar. */
      pendencias: string[];
    }
  | { ok: false; motivo: string };

// Placeholders do estabelecimento que o gerador conhece
// (utils/docxGenerator.ts); campo vazio vira [preencher: campo] aqui,
// em vez de sumir da linha — rascunho mostra o que falta.
const CAMPOS_ESTAB = [
  'nome', 'razao', 'cnpj', 'segmento', 'cidade',
  'endereco', 'responsavel', 'contato',
] as const;

/**
 * Monta o rascunho do nó a partir do modelo-mãe casado, substituindo
 * os placeholders conhecidos com os dados do cliente (mesma função do
 * gerador de documentos) e marcando [preencher: …] no que falta.
 * Cabeçalho declara RASCUNHO + fonte (modelo). Sem modelo casado ou
 * nó não gerável: { ok: false, motivo } — declara e pede instrução.
 * NUNCA grava nem finaliza: devolve texto para revisão dela.
 */
export function gerarRascunhoDependente(
  noOuKey: NoCadeia | string,
  estab: Estab,
  modelos: Modelo[],
  hoje: string | Date = new Date(),
): ResultadoRascunho {
  const no = typeof noOuKey === 'string' ? getNoCadeia(noOuKey) : noOuKey;
  if (!no) return { ok: false, motivo: `Documento desconhecido na cadeia: ${String(noOuKey)}.` };
  if (no.naoGeravelMotivo)
    return {
      ok: false,
      motivo: `${no.titulo} não é gerável pelo sistema. ${no.naoGeravelMotivo}`,
    };
  const modelo = casarModelo(no, modelos);
  if (!modelo)
    return {
      ok: false,
      motivo:
        `Sem modelo-mãe casado para ${no.titulo} ` +
        `(procurei título com "${no.geravelPorModelo?.tituloContem.join('" / "') ?? ''}"). ` +
        'Me instrua: envie um modelo/padrão (da rede só estrutura, em palavras próprias, com fonte citada) ou me diga como quer este documento.',
    };

  const pendencias: string[] = [];
  let corpo = modelo.corpo ?? '';
  for (const campo of CAMPOS_ESTAB) {
    const valor = estab[campo];
    if (!valor || String(valor).trim() === '') {
      const marcador = `[preencher: ${campo}]`;
      corpo = corpo.replace(
        new RegExp(`\\{\\{\\s*${campo}\\s*\\}\\}`, 'gi'),
        () => {
          if (!pendencias.includes(campo)) pendencias.push(campo);
          return marcador;
        },
      );
    }
  }

  const data = typeof hoje === 'string' ? new Date(`${hojeISO(hoje)}T12:00:00`) : hoje;
  const { texto, naoResolvidos } = substituirPlaceholders(corpo, estab, data);
  let textoFinal = texto;
  for (const naoResolvido of naoResolvidos) {
    const campo = naoResolvido.replace(/[{}\s]/g, '');
    if (!pendencias.includes(campo)) pendencias.push(campo);
    textoFinal = textoFinal.split(naoResolvido).join(`[preencher: ${campo}]`);
  }

  const cabecalho = [
    'RASCUNHO — revisar (nada aqui está finalizado; conferir dados e norma vigente antes de aprovar)',
    `Documento: ${no.titulo} · Cliente: ${estab.nome}`,
    `Fonte do padrão: modelo "${modelo.titulo}"${modelo.categoria ? ` (categoria ${modelo.categoria})` : ''} — estrutura/padrão em palavras próprias, sem cópia de terceiros.`,
    pendencias.length
      ? `Falta preencher: ${pendencias.map((p) => `[preencher: ${p}]`).join(', ')}.`
      : 'Sem campos [preencher: …] pendentes.',
    '',
  ].join('\n');

  return {
    ok: true,
    texto: `${cabecalho}\n${textoFinal}`,
    modeloTitulo: modelo.titulo,
    pendencias,
  };
}

// Reexportado para testes/conferência: os 18 CAT_DOCS estão todos no mapa.
export const KEYS_CAT_DOCS = CAT_DOCS.map((d) => d.key);
