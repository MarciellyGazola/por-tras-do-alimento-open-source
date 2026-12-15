// §92 — Camada GFSI (FSSC 22000 / IFS Food / BRCGS Food Safety /
// ISO 22000): estrutura de TEMAS em palavras próprias da consultoria,
// para preparar e evidenciar — NUNCA reproduz texto, cláusula ou
// numeração dos esquemas privados (documentos sob direitos autorais;
// a RT confere o requisito no documento oficial do esquema que o
// cliente comprou). O sistema não certifica, não pontua auditoria de
// certificação e não afirma conformidade com esquema nenhum: só
// mapeia os PACs que o cliente já tem para os temas que esses
// esquemas costumam cobrar, e aponta o tema sem PAC correspondente.

import type { Pac } from '../types/domain';

export type EsquemaGfsi = 'FSSC 22000' | 'IFS Food' | 'BRCGS Food Safety' | 'ISO 22000';

export interface EsquemaInfo {
  nome: EsquemaGfsi;
  /** O que é, em palavras próprias (sem texto do esquema). */
  descricao: string;
  /** Onde costuma ser exigido. */
  ondeAparece: string;
  /** Ênfase típica, em palavras próprias. */
  enfase: string;
}

export const ESQUEMAS_GFSI: EsquemaInfo[] = [
  {
    nome: 'FSSC 22000',
    descricao:
      'Esquema de certificação de terceira parte reconhecido pela GFSI, montado sobre um sistema de gestão da segurança de alimentos no molde da ISO 22000, com requisitos adicionais do próprio esquema.',
    ondeAparece:
      'Indústrias e grandes compradores, sobretudo exportação e mercados exigentes.',
    enfase: 'Sistema de gestão funcionando: política, objetivos, análise crítica e melhoria contínua, além da base operacional.',
  },
  {
    nome: 'IFS Food',
    descricao:
      'Esquema privado de certificação de segurança e qualidade de alimentos e do processo de produção, reconhecido pela GFSI.',
    ondeAparece: 'Varejo europeu e fornecedores de marca própria.',
    enfase: 'Processo produtivo e qualidade do produto, com avaliação graduada do atendimento.',
  },
  {
    nome: 'BRCGS Food Safety',
    descricao:
      'Padrão privado auditável de segurança, qualidade e operação para quem fabrica alimentos, avaliado por terceira parte.',
    ondeAparece: 'Varejistas, especialmente Reino Unido/Europa, e marca própria.',
    enfase: 'Fábrica e operação: estrutura, fluxo, controle de processo e cultura de segurança de alimentos.',
  },
  {
    nome: 'ISO 22000',
    descricao:
      'Norma de sistema de gestão da segurança de alimentos (não é esquema GFSI por si só; é a base sobre a qual o FSSC se monta).',
    ondeAparece: 'Empresas que querem o sistema de gestão sem necessariamente o esquema completo.',
    enfase: 'Gestão por processos, comunicação na cadeia e APPCC integrado ao sistema.',
  },
];

export interface TemaGfsi {
  id: string;
  titulo: string;
  /** O que o tema pede na prática, em palavras próprias. */
  oQueEvidenciar: string;
  /** Termos (sem acento, minúsculos) p/ casar com título/descrição do PAC. */
  termosPac: string[];
}

/**
 * Temas comuns aos esquemas, em palavras próprias. Sem número de
 * cláusula, sem citação: a correspondência fina é conferida pela RT
 * no documento oficial de cada esquema.
 */
export const TEMAS_GFSI: TemaGfsi[] = [
  {
    id: 'gestao-compromisso',
    titulo: 'Gestão e compromisso da direção',
    oQueEvidenciar:
      'Política e objetivos de segurança de alimentos, responsabilidades definidas, análise crítica periódica e recursos — evidência de que a direção participa, não só assina.',
    termosPac: ['gestao', 'politica', 'objetivo', 'analise critica', 'responsabilidade', 'cultura'],
  },
  {
    id: 'bpf-prp',
    titulo: 'Pré-requisitos e boas práticas (BPF/PPHO)',
    oQueEvidenciar:
      'Estrutura, fluxo, higiene pessoal e do ambiente, água, vestiários e regras de acesso funcionando e registrados.',
    termosPac: ['bpf', 'boas praticas', 'ppho', 'higiene', 'pre-requisito', 'prp', 'agua', 'potabilidade'],
  },
  {
    id: 'appcc',
    titulo: 'APPCC / análise de perigos',
    oQueEvidenciar:
      'Estudo de perigos por etapa com medidas de controle, limites com fonte, monitoramento, ação corretiva e verificação — revisado quando o processo muda.',
    termosPac: ['appcc', 'haccp', 'perigo', 'pcc', 'analise de risco'],
  },
  {
    id: 'limpeza-desinfeccao',
    titulo: 'Limpeza e desinfecção',
    oQueEvidenciar:
      'Procedimento por área/equipamento, produtos e diluições, frequência, responsável e verificação de eficácia.',
    termosPac: ['limpeza', 'desinfeccao', 'higienizacao', 'sanitizacao'],
  },
  {
    id: 'pragas',
    titulo: 'Controle de pragas',
    oQueEvidenciar:
      'Mapa de iscas/armadilhas, inspeções registradas, tendência de capturas e ação quando há ocorrência.',
    termosPac: ['praga', 'isca', 'armadilha', 'vetor'],
  },
  {
    id: 'manutencao-calibracao',
    titulo: 'Manutenção e calibração',
    oQueEvidenciar:
      'Plano de manutenção preventiva, calibração de instrumentos de medição com certificado e controle de vidro/plástico quebrável e corpos estranhos.',
    termosPac: ['manutencao', 'calibracao', 'instrumento', 'vidro', 'corpo estranho', 'metal'],
  },
  {
    id: 'fornecedores-materia-prima',
    titulo: 'Fornecedores e matéria-prima',
    oQueEvidenciar:
      'Critério de aprovação e avaliação de fornecedores, especificação de compra, recebimento conferido e registro de não conformidade do insumo.',
    termosPac: ['fornecedor', 'materia-prima', 'materia prima', 'recebimento', 'compra', 'insumo'],
  },
  {
    id: 'rastreabilidade-recall',
    titulo: 'Rastreabilidade e recolhimento (recall)',
    oQueEvidenciar:
      'Lote rastreável da matéria-prima ao cliente, teste de rastreabilidade/mock recall periódico com tempo e balanço de massa registrados.',
    termosPac: ['rastreabilidade', 'recall', 'recolhimento', 'lote'],
  },
  {
    id: 'alergenos',
    titulo: 'Gestão de alérgenos',
    oQueEvidenciar:
      'Alérgenos identificados por produto, segregação e limpeza validada entre produções, rotulagem conferida contra a fórmula.',
    termosPac: ['alergeno', 'alergico', 'gluten', 'lactose'],
  },
  {
    id: 'fraude-defesa',
    titulo: 'Fraude e defesa dos alimentos',
    oQueEvidenciar:
      'Avaliação de vulnerabilidade a fraude (troca/adulteração de insumo) e de defesa (acesso e sabotagem), com medidas proporcionais registradas.',
    termosPac: ['fraude', 'defesa', 'food defense', 'vulnerabilidade', 'adulteracao'],
  },
  {
    id: 'treinamento-pessoas',
    titulo: 'Treinamento e competência',
    oQueEvidenciar:
      'Matriz de treinamento por função, capacitação registrada com conteúdo e presença, ASO em dia e avaliação de eficácia.',
    termosPac: ['treinamento', 'capacitacao', 'manipulador', 'aso', 'competencia'],
  },
  {
    id: 'auditoria-interna-nc',
    titulo: 'Auditoria interna, NC e ação corretiva',
    oQueEvidenciar:
      'Auditorias internas programadas, não conformidades com causa raiz, correção, ação corretiva e verificação de eficácia dentro do prazo.',
    termosPac: ['auditoria interna', 'nao conformidade', 'acao corretiva', 'verificacao de eficacia'],
  },
  {
    id: 'documentos-registros',
    titulo: 'Controle de documentos e registros',
    oQueEvidenciar:
      'Documento vigente identificado e acessível no ponto de uso, versão controlada, registro legível guardado pelo prazo definido.',
    termosPac: ['documento', 'registro', 'controle de versao', 'arquivamento'],
  },
  {
    id: 'produto-rotulagem',
    titulo: 'Produto, especificação e rotulagem',
    oQueEvidenciar:
      'Especificação do produto acabado, ficha técnica coerente com o rótulo, liberação de lote com critério e reclamação de cliente tratada.',
    termosPac: ['rotulagem', 'rotulo', 'especificacao', 'ficha tecnica', 'liberacao', 'reclamacao'],
  },
];

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

export interface CoberturaTemaGfsi {
  tema: TemaGfsi;
  /** PACs do cliente que casam com o tema (qualquer status). */
  pacs: Pac[];
  /** Tem ao menos um PAC vigente no tema. */
  coberto: boolean;
  /** Casa, mas nenhum vigente (em revisão/desatualizado). */
  parcial: boolean;
}

export interface CoberturaGfsi {
  temas: CoberturaTemaGfsi[];
  cobertos: number;
  parciais: number;
  semPac: number;
  totalTemas: number;
  /** % de temas com PAC vigente; null sem temas (nunca acontece). */
  pctCoberto: number | null;
  /** Aviso fixo p/ UI/documento. */
  aviso: string;
}

export const AVISO_GFSI =
  'Camada de preparação em palavras próprias: nenhum texto, cláusula ou numeração de FSSC/IFS/BRCGS/ISO é reproduzido aqui. Cobertura de tema por PAC não é conformidade com esquema nem certificação — o requisito oficial se confere no documento do esquema e a certificação é de organismo acreditado.';

/**
 * Mapeia os PACs de um cliente (ou de todos, sem estabId) para os
 * temas. Casamento por termo no título/descrição/campo de aplicação
 * do PAC — heurística declarada: PAC mal titulado pode não casar, e
 * casar não prova atendimento ao requisito do esquema.
 */
export function avaliarCoberturaGfsi(pacs: Pac[], estabId?: string): CoberturaGfsi {
  const doCliente = estabId ? pacs.filter((p) => p.estabId === estabId) : pacs;
  const temas = TEMAS_GFSI.map((tema) => {
    const casados = doCliente.filter((pac) => {
      const texto = normalizar(
        `${pac.titulo} ${pac.descricao ?? ''} ${pac.campoAplicacao ?? ''}`
      );
      return tema.termosPac.some((termo) => texto.includes(termo));
    });
    const coberto = casados.some((p) => p.status === 'vigente');
    return { tema, pacs: casados, coberto, parcial: !coberto && casados.length > 0 };
  });
  const cobertos = temas.filter((t) => t.coberto).length;
  return {
    temas,
    cobertos,
    parciais: temas.filter((t) => t.parcial).length,
    semPac: temas.filter((t) => t.pacs.length === 0).length,
    totalTemas: temas.length,
    pctCoberto:
      temas.length === 0 ? null : Math.round((cobertos / temas.length) * 100),
    aviso: AVISO_GFSI,
  };
}
