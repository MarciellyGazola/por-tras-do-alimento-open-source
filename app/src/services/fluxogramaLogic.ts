// ============================================================================
// §72 — vínculo fluxograma ↔ produto/ficha técnica (lógica pura).
//
// A partir de um produto cadastrado (e do produto-padrão do catálogo RIISPOA
// vinculado, quando houver), escolhe a variante de fluxograma do segmento e
// monta o documento já preenchendo produto/denominação/norma/registro. Os
// placeholders do estabelecimento ({{nome}}, {{segmento}}, {{cidade}},
// {{data}}) continuam para o gerador de .docx, como nos demais modelos.
// Nada é inventado: campo sem dado vira marcador visível "[preencher: …]",
// nunca some em silêncio nem ganha valor presumido.
//
// §78 FILA (catálogo compartilhado de etapas): hoje as etapas típicas
// vivem como texto dentro de cada variante (modelos-68.json). O
// desenho p/ compartilhar sem duplicar: catálogo único de etapas
// (id, nome, segmento(s), entradas/saídas, PCC/PPRO candidato,
// jurisdições onde a etapa/exigência vale) como fonte única JSON;
// variantes passam a ser listas de ids de etapa + notas do segmento;
// o corpo do modelo é GERADO do catálogo (como hoje o seed é gerado
// do JSON) e a montagem por produto permite incluir/excluir etapa
// com registro. Não coube na §78 sem reescrever as 9 variantes e a
// montagem — fica na fila com este desenho.
// ============================================================================

import type { Modelo, Produto, ProdutoPadrao, ProdutoPadraoCategoria } from '../types/domain';

export const MODELO_FLUXOGRAMA_MAE = 'fluxograma-producao';

/** Categoria do catálogo de produtos padrão → variante de fluxograma (§72). */
export const FLUXOGRAMA_POR_CATEGORIA: Record<ProdutoPadraoCategoria, string> = {
  carnes: 'fluxograma-carnes-embutidos',
  leite: 'fluxograma-leite-queijos',
  ovos: 'fluxograma-ovos',
  pescado: 'fluxograma-pescado',
  mel_apicolas: 'fluxograma-mel-apicolas',
};

/** Todas as variantes por segmento (as 5 do catálogo + 4 fora dele). */
export const MODELOS_FLUXOGRAMA_SEGMENTO = [
  ...Object.values(FLUXOGRAMA_POR_CATEGORIA),
  'fluxograma-panificacao',
  'fluxograma-refeicoes-prontas',
  'fluxograma-mercado-varejo',
  'fluxograma-hortifruti',
] as const;

/**
 * Escolhe o modelo de fluxograma para o produto: variante da categoria do
 * produto-padrão vinculado; sem vínculo (ou variante ausente no banco, ex.:
 * migração 035 ainda não aplicada), cai para o modelo-mãe adaptável.
 * Retorna null só se nem o modelo-mãe existir.
 */
export function escolherModeloFluxograma(
  modelos: Modelo[],
  produtoPadrao: ProdutoPadrao | null | undefined,
): Modelo | null {
  if (produtoPadrao) {
    const varianteId = FLUXOGRAMA_POR_CATEGORIA[produtoPadrao.categoria];
    const variante = modelos.find((m) => m.id === varianteId);
    if (variante) return variante;
  }
  return modelos.find((m) => m.id === MODELO_FLUXOGRAMA_MAE) ?? null;
}

export interface FluxogramaProdutoMontado {
  modeloId: string;
  titulo: string;
  corpo: string;
  /** Campos do produto que ficaram como "[preencher: …]" por falta de dado. */
  camposPendentes: string[];
}

function preencher(
  corpo: string,
  placeholder: string,
  valor: string | null | undefined,
  rotulo: string,
  pendentes: string[],
): string {
  const token = `{{${placeholder}}}`;
  if (!corpo.includes(token)) return corpo;
  const limpo = (valor ?? '').trim();
  if (limpo) return corpo.split(token).join(limpo);
  pendentes.push(rotulo);
  return corpo.split(token).join(`[preencher: ${rotulo}]`);
}

/**
 * Monta o fluxograma do produto a partir do modelo escolhido, preenchendo
 * {{produto}}, {{denominacao_padrao}}, {{norma_produto}} e
 * {{registro_produto}} com dados reais do cadastro/catálogo. A descrição do
 * produto cadastrada, quando existe, entra como linha própria logo após o
 * cabeçalho (é insumo da descrição do produto do estudo APPCC).
 */
export function montarFluxogramaProduto(
  modelo: Modelo,
  produto: Produto,
  produtoPadrao: ProdutoPadrao | null | undefined,
): FluxogramaProdutoMontado {
  const pendentes: string[] = [];
  let corpo = modelo.corpo ?? '';
  corpo = preencher(corpo, 'produto', produto.nome, 'nome do produto', pendentes);
  corpo = preencher(
    corpo,
    'denominacao_padrao',
    produtoPadrao?.nomePadrao,
    'denominação padrão (vincular produto-padrão do catálogo)',
    pendentes,
  );
  corpo = preencher(
    corpo,
    'norma_produto',
    produtoPadrao ? `${produtoPadrao.normaRef}${produtoPadrao.artigoRef ? `, ${produtoPadrao.artigoRef}` : ''}` : null,
    'norma de identidade do produto',
    pendentes,
  );
  corpo = preencher(
    corpo,
    'registro_produto',
    produto.registroSim,
    'número de registro do produto no serviço de inspeção',
    pendentes,
  );

  const descricao = (produto.descricao ?? '').trim();
  if (descricao) {
    const linhas = corpo.split('\n');
    // Insere após a linha "Produto: …" do cabeçalho, se ela existir.
    const idx = linhas.findIndex((l) => l.startsWith('Produto:'));
    const linhaDescricao = `Descrição cadastrada do produto: ${descricao}`;
    if (idx >= 0) linhas.splice(idx + 1, 0, linhaDescricao);
    else linhas.unshift(linhaDescricao);
    corpo = linhas.join('\n');
  }

  return {
    modeloId: modelo.id,
    titulo: `Fluxograma de produção — ${produto.nome}`,
    corpo,
    camposPendentes: pendentes,
  };
}

// ---------------------------------------------------------------------------
// §80 — geração guiada automática (sem editor visual, decisão da Marci):
// ela explica em respostas curtas e o sistema monta pelo padrão do
// modelo-mãe/variante (§72). Resposta vazia vira "[preencher: …]"
// visível — nada é inventado a partir do silêncio.
// ---------------------------------------------------------------------------

export interface RespostasFluxogramaGuiado {
  /** Matéria-prima e origem (fornecedor/inspeção). */
  materiaPrima?: string;
  /** Etapas principais na ordem, uma por linha ou separadas por ";". */
  etapas?: string;
  /** Há reprocesso/reaproveitamento? Como? */
  reprocesso?: string;
  /** Etapa crítica conhecida (PCC/PPRO) e o que controla. */
  etapaCritica?: string;
  /** Embalagem, armazenamento e expedição. */
  embalagemArmazenamento?: string;
}

export const PERGUNTAS_FLUXOGRAMA_GUIADO: Array<{
  chave: keyof RespostasFluxogramaGuiado;
  pergunta: string;
  ajuda: string;
}> = [
  {
    chave: 'materiaPrima',
    pergunta: 'Qual é a matéria-prima e de onde ela vem?',
    ajuda: 'Ex.: filé de tilápia congelado de fornecedor sob inspeção federal.',
  },
  {
    chave: 'etapas',
    pergunta: 'Quais são as etapas, na ordem em que acontecem?',
    ajuda: 'Uma por linha ou separadas por ponto e vírgula. Ex.: recebimento; armazenamento; fracionamento; pesagem; embalagem; rotulagem; expedição.',
  },
  {
    chave: 'reprocesso',
    pergunta: 'Há reprocesso ou reaproveitamento? Como é feito?',
    ajuda: 'Se não há, escreva "não há".',
  },
  {
    chave: 'etapaCritica',
    pergunta: 'Alguma etapa é crítica (PCC/PPRO)? O que ela controla?',
    ajuda: 'Ex.: congelamento controla crescimento microbiano. Sem limite numérico aqui — limite só com fonte.',
  },
  {
    chave: 'embalagemArmazenamento',
    pergunta: 'Como embala, armazena e expede?',
    ajuda: 'Ex.: embalagem primária selada, câmara de congelados, expedição refrigerada.',
  },
];

function linhasEtapas(etapas: string | undefined): string[] {
  return (etapas ?? '')
    .split(/[\n;]+/)
    .map((e) => e.trim().replace(/^\d+[.)]\s*/, ''))
    .filter(Boolean);
}

/**
 * Monta o fluxograma guiado: corpo do modelo (padrão §72) + seção
 * "Explicação da RT" com as respostas e as etapas numeradas na ordem
 * explicada. É a geração automática pedida — sem editor manual.
 */
export function montarFluxogramaGuiado(
  modelo: Modelo,
  produto: Produto,
  produtoPadrao: ProdutoPadrao | null | undefined,
  respostas: RespostasFluxogramaGuiado,
): FluxogramaProdutoMontado {
  const base = montarFluxogramaProduto(modelo, produto, produtoPadrao);
  const pendentes = [...base.camposPendentes];
  const campo = (valor: string | undefined, rotulo: string): string => {
    const limpo = (valor ?? '').trim();
    if (limpo) return limpo;
    pendentes.push(rotulo);
    return `[preencher: ${rotulo}]`;
  };
  const etapas = linhasEtapas(respostas.etapas);
  const secao = [
    '',
    '## Explicação da RT (geração automática guiada — §80)',
    '',
    `Matéria-prima e origem: ${campo(respostas.materiaPrima, 'matéria-prima e origem')}`,
    '',
    'Etapas na ordem explicada pela RT:',
    ...(etapas.length > 0
      ? etapas.map((e, i) => `${i + 1}. ${e}`)
      : [`1. ${campo(undefined, 'etapas do processo, na ordem')}`]),
    '',
    `Reprocesso/reaproveitamento: ${campo(respostas.reprocesso, 'reprocesso (ou "não há")')}`,
    `Etapa crítica (PCC/PPRO): ${campo(respostas.etapaCritica, 'etapa crítica e o que ela controla')}`,
    `Embalagem, armazenamento e expedição: ${campo(respostas.embalagemArmazenamento, 'embalagem, armazenamento e expedição')}`,
    '',
    'Confirmação in loco: validar este fluxograma na planta, em todos os turnos, antes de aprovar (padrão do modelo-mãe §72).',
  ].join('\n');
  return { ...base, corpo: `${base.corpo}\n${secao}`, camposPendentes: pendentes };
}
