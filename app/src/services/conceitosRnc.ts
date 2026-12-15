// Onda §59 — Busca por conceito (RNC inteligente).
//
// Vocabulário CURADO PELA RT, estático em código (não tabela, não IA,
// sem "aprendizado" nesta onda): cada conceito agrupa os termos que a
// RT usaria para falar da mesma ideia. A expansão alimenta a busca
// textual de casos (CasosPage) e o componente de texto do score de
// similaridade (similaridadeRnc.ts). Pode ser ajustado pela RT quando
// um termo novo aparecer no campo — basta editar CONCEITOS_RNC.
//
// Regra de acento: tudo é comparado normalizado (normalizeSearch), sem
// acento e em minúsculas; os termos aqui já estão sem acento na forma
// normalizada (a comparação normaliza os dois lados).

import { normalizeSearch } from '../utils/search';

export interface ConceitoRnc {
  conceito: string;
  termos: string[];
}

export const CONCEITOS_RNC: ConceitoRnc[] = [
  {
    conceito: 'cadeia do frio',
    termos: [
      'frio',
      'temperatura',
      'refrigeracao',
      'refrigerado',
      'congelamento',
      'congelado',
      'camara fria',
      'termometro',
      'termostato',
    ],
  },
  {
    conceito: 'temperatura de recebimento',
    termos: ['recebimento', 'temperatura na recepcao'],
  },
  {
    conceito: 'higiene pessoal',
    termos: [
      'higiene',
      'maos',
      'lavagem das maos',
      'uniforme',
      'touca',
      'mascara',
      'adorno',
      'unha',
    ],
  },
  {
    conceito: 'saude do manipulador',
    termos: ['aso', 'exame periodico', 'exame ocupacional', 'atestado de saude'],
  },
  {
    conceito: 'capacitacao',
    termos: ['treinamento', 'capacitacao', 'reciclagem', 'curso'],
  },
  {
    conceito: 'higienizacao',
    termos: [
      'limpeza',
      'higienizacao',
      'sanitizacao',
      'detergente',
      'sanitizante',
      'ppho',
      'pso',
    ],
  },
  {
    conceito: 'controle de pragas',
    termos: ['pragas', 'vetores', 'ratos', 'insetos', 'dedetizacao', 'telas', 'ralos'],
  },
  {
    conceito: 'agua',
    termos: ['agua', 'potabilidade', 'cloro', 'cloro residual', 'reservatorio', "caixa d'agua"],
  },
  {
    conceito: 'rastreabilidade e recall',
    termos: ['rastreabilidade', 'recall', 'recolhimento', 'lote', 'rastrear'],
  },
  {
    conceito: 'rotulagem',
    termos: ['rotulo', 'rotulagem', 'etiqueta', 'validade no rotulo', 'informacao nutricional'],
  },
  {
    conceito: 'documentacao e registros',
    termos: ['documento', 'registro', 'planilha', 'arquivamento', 'pop', 'procedimento'],
  },
  {
    conceito: 'recebimento de materia-prima',
    termos: ['recebimento', 'materia-prima', 'fornecedor', 'nota fiscal'],
  },
  {
    conceito: 'armazenamento',
    termos: ['armazenamento', 'estoque', 'empilhamento', 'palete', 'estrado'],
  },
  {
    conceito: 'manipulacao e producao',
    termos: ['manipulacao', 'producao', 'processamento', 'contaminacao cruzada', 'fluxo'],
  },
  {
    conceito: 'contaminacao cruzada',
    termos: ['contaminacao cruzada', 'contato entre cru e pronto', 'tabua', 'faca'],
  },
  {
    conceito: 'alergenicos',
    termos: ['alergenico', 'gluten', 'lactose', 'soja', 'leite', 'amendoim', 'crustaceo'],
  },
  {
    conceito: 'residuos',
    termos: ['residuo', 'lixo', 'descarte', 'efluente'],
  },
  {
    conceito: 'estrutura e instalacoes',
    termos: [
      'estrutura',
      'instalacao',
      'piso',
      'parede',
      'teto',
      'ventilacao',
      'iluminacao',
      'ralo',
    ],
  },
  {
    conceito: 'appcc e pcc',
    termos: ['appcc', 'haccp', 'pcc', 'ponto critico', 'limite critico', 'monitoramento'],
  },
  {
    conceito: 'laudo e analise laboratorial',
    termos: ['laudo', 'analise', 'laboratorio', 'microbiologico', 'amostra', 'swab'],
  },
  {
    conceito: 'validade e vencimento',
    termos: ['validade', 'vencimento', 'vencido', 'prazo de validade'],
  },
  {
    conceito: 'fornecedor',
    termos: ['fornecedor', 'procedencia', 'qualificacao de fornecedor'],
  },
];

/**
 * Expande uma consulta pelos conceitos: normaliza o texto, encontra
 * os conceitos cujos termos aparecem na consulta e devolve os termos
 * expandidos (consulta original primeiro, depois os termos do conceito
 * que ainda não estavam nela, sem duplicata). Sem conceito acionado,
 * devolve só o texto normalizado.
 *
 * Ex.: expandirConsulta('frio') → ['frio', 'temperatura',
 * 'refrigeracao', 'refrigerado', 'congelamento', 'congelado',
 * 'camara fria', 'termometro', 'termostato'].
 */
export function expandirConsulta(texto: string): string[] {
  const normalizado = normalizeSearch(texto);
  if (!normalizado) return [];
  const termos: string[] = [normalizado];
  const vistos = new Set<string>([normalizado]);

  for (const grupo of CONCEITOS_RNC) {
    const acionado = grupo.termos.some((termo) => normalizado.includes(termo));
    if (!acionado) continue;
    for (const termo of grupo.termos) {
      if (!vistos.has(termo)) {
        vistos.add(termo);
        termos.push(termo);
      }
    }
  }
  return termos;
}

/**
 * Conceitos acionados por uma consulta (para a linha de transparência
 * da busca: "Buscou 'frio' — também procuramos: ...").
 */
export function conceitosAcionados(texto: string): ConceitoRnc[] {
  const normalizado = normalizeSearch(texto);
  if (!normalizado) return [];
  return CONCEITOS_RNC.filter((grupo) =>
    grupo.termos.some((termo) => normalizado.includes(termo))
  );
}

/**
 * Sinônimos de um token isolado (para o componente de texto do score
 * de similaridade): todos os termos dos conceitos que contêm o token,
 * mais o próprio token. Sem conceito, devolve só o token.
 */
export function sinonimosDoToken(token: string): string[] {
  const normalizado = normalizeSearch(token);
  if (!normalizado) return [];
  const sinonimos = new Set<string>([normalizado]);
  for (const grupo of CONCEITOS_RNC) {
    if (grupo.termos.some((termo) => termo === normalizado || termo.includes(normalizado))) {
      for (const termo of grupo.termos) sinonimos.add(termo);
    }
  }
  return [...sinonimos];
}
