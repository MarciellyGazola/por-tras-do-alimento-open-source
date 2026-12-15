// Onda §79 (frente A) — modo primeira visita (diagnóstico guiado).
//
// Roteiro diagnóstico por segmento reusando o checklist §75
// (checklistSegmento): etapas de abertura/documentos, percurso pelos
// setores do template, manipuladores e encerramento. Os achados
// viram relatório + plano de ação com prazos por criticidade no
// padrão §59 (crítica 7d, alta 15d, média/baixa 30d — via
// auditoriasLogic, mesma régua do plano de ação de auditoria).
//
// Nada é gravado aqui: a página coleta, esta lógica monta; salvar
// (visita/NC) é decisão da RT na integração — nenhuma NC automática
// (§63). Sem CPF, sem preço: relatório compartilhável nasce limpo.
//
// Lógica pura: data injetada, nenhum acesso a banco/rede.

import type { Criticidade, Estab, VisitaItem } from '../types/domain';
import { CRITICIDADE_LABEL } from '../types/domain';
import {
  inferirSegmentoVisita,
  itensTemplateSegmento,
  resumoAvaliacaoChecklist,
  SEGMENTOS_VISITA,
  setoresDoTemplate,
  type SegmentoVisitaId,
} from './checklistSegmento';
import {
  PRAZO_PLANO_ACAO_DIAS,
  prazoPadraoPlanoAcao,
  sanitizarTextoRelatorio,
} from './auditoriasLogic';
import { DADOS_RT } from './dadosRt';

export type { SegmentoVisitaId };

// ---------------------------------------------------------------------------
// Roteiro guiado
// ---------------------------------------------------------------------------

export interface EtapaPrimeiraVisita {
  id: 'abertura' | 'documentos' | 'percurso' | 'manipuladores' | 'encerramento';
  titulo: string;
  orientacao: string;
  /** Itens observáveis da etapa (percurso = template do segmento). */
  itens: Array<{ setor: string; descricao: string; fonte?: string }>;
}

export function rotuloSegmento(segmentoId: SegmentoVisitaId): string {
  return (
    SEGMENTOS_VISITA.find((s) => s.id === segmentoId)?.rotulo ?? 'Geral'
  );
}

/** Segmento do cliente cadastrado (segmento manda, nome é fallback §75). */
export function segmentoDoCliente(
  cliente: Pick<Estab, 'segmento' | 'nome'>
): SegmentoVisitaId {
  return inferirSegmentoVisita(cliente.segmento, cliente.nome);
}

export function roteiroPrimeiraVisita(
  segmentoId: SegmentoVisitaId
): EtapaPrimeiraVisita[] {
  const template = itensTemplateSegmento(segmentoId);
  const setores = setoresDoTemplate(segmentoId);
  return [
    {
      id: 'abertura',
      titulo: 'Abertura',
      orientacao:
        'Apresentar-se, confirmar quem acompanha a visita, combinar o ' +
        'percurso e explicar que o resultado é um relatório com plano ' +
        'de ação e prazos — diagnóstico, não fiscalização.',
      itens: [
        { setor: 'Abertura', descricao: 'Responsável pelo estabelecimento identificado e acompanhando a visita' },
        { setor: 'Abertura', descricao: 'Atividade, produtos e canais de venda descritos pelo responsável' },
        { setor: 'Abertura', descricao: 'Histórico com o órgão de inspeção relatado (exigências, autos, prazos abertos)' },
      ],
    },
    {
      id: 'documentos',
      titulo: 'Documentos',
      orientacao:
        'Conferir o que existe e a validade de cada documento; o que ' +
        'não existir entra como achado, sem presumir irregularidade.',
      itens: [
        { setor: 'Documentação e Rastreabilidade', descricao: 'Alvará sanitário vigente e registro de inspeção (SIM/SIE/SIF/SISBI) disponíveis' },
        { setor: 'Documentação e Rastreabilidade', descricao: 'Manual de BPF e POPs existentes, atualizados e acessíveis à equipe' },
        { setor: 'Documentação e Rastreabilidade', descricao: 'Responsabilidade técnica formalizada (ART) ou pendência registrada' },
        { setor: 'Documentação e Rastreabilidade', descricao: 'Registros de controle de pragas, calibração e potabilidade da água arquivados' },
      ],
    },
    {
      id: 'percurso',
      titulo: `Percurso — ${rotuloSegmento(segmentoId)}`,
      orientacao:
        `Percorrer os setores (${setores.join(', ')}) marcando cada ` +
        'item como conforme, não conforme, não se aplica ou não ' +
        'avaliado. Item não conforme vira achado com criticidade.',
      itens: template.map((item) => ({
        setor: item.setor,
        descricao: item.descricao,
        fonte: item.fonte,
      })),
    },
    {
      id: 'manipuladores',
      titulo: 'Manipuladores',
      orientacao:
        'Observar a equipe trabalhando e conferir os metadados de ' +
        'validade (exames ocupacionais e capacitação) — sem coletar ' +
        'dado de saúde nem documento pessoal na visita.',
      itens: [
        { setor: 'Vestiários, Sanitários e Manipuladores', descricao: 'Uniforme, touca, higiene das mãos e ausência de adornos observados na prática' },
        { setor: 'Vestiários, Sanitários e Manipuladores', descricao: 'Validades dos exames ocupacionais da equipe conferidas (só a data)' },
        { setor: 'Vestiários, Sanitários e Manipuladores', descricao: 'Capacitação em boas práticas registrada, com lista de presença arquivada' },
      ],
    },
    {
      id: 'encerramento',
      titulo: 'Encerramento',
      orientacao:
        'Apresentar os achados na hora, combinar responsáveis e ' +
        'prazos do plano de ação e o próximo passo (proposta, retorno ' +
        'ou início do acompanhamento).',
      itens: [
        { setor: 'Encerramento', descricao: 'Achados apresentados ao responsável, sem surpresa posterior no relatório' },
        { setor: 'Encerramento', descricao: 'Responsável e prazo combinados para cada ação do plano' },
        { setor: 'Encerramento', descricao: 'Próximo passo combinado e registrado' },
      ],
    },
  ];
}

// ---------------------------------------------------------------------------
// Achados → plano de ação (prazos §59)
// ---------------------------------------------------------------------------

export interface AchadoPrimeiraVisita {
  setor: string;
  descricao: string;
  criticidade: Criticidade;
  acaoCorretiva?: string | null;
  responsavel?: string | null;
  /** Override do prazo padrão §59, em dias a partir da visita. */
  prazoDias?: number | null;
}

export interface ItemPlanoAcao {
  ordem: number;
  setor: string;
  descricao: string;
  criticidade: Criticidade;
  criticidadeRotulo: string;
  acaoCorretiva: string;
  responsavel: string;
  prazoDias: number;
  prazoData: string; // YYYY-MM-DD
}

/** Criticidade → severidade do plano de ação (§59 via auditoriasLogic). */
const SEVERIDADE_DA_CRITICIDADE = {
  critica: 'critica',
  alta: 'maior',
  media: 'menor',
  baixa: 'observacao',
} as const;

const PESO_CRITICIDADE: Record<Criticidade, number> = {
  critica: 0,
  alta: 1,
  media: 2,
  baixa: 3,
};

export function prazoDiasPadrao(criticidade: Criticidade): number {
  // Mesma régua §59: crítica 7d, alta 15d, média/baixa 30d.
  return PRAZO_PLANO_ACAO_DIAS[SEVERIDADE_DA_CRITICIDADE[criticidade]];
}

/**
 * Plano de ação ordenado por criticidade (crítica primeiro) e, dentro
 * dela, pelo prazo mais curto. Ação corretiva vazia não é inventada:
 * sai "[a definir com o responsável]".
 */
export function montarPlanoAcao(
  achados: AchadoPrimeiraVisita[],
  dataVisitaISO: string
): ItemPlanoAcao[] {
  const s = sanitizarTextoRelatorio;
  return achados
    .filter((a) => a.descricao.trim())
    .map((achado) => {
      const prazoDias =
        achado.prazoDias !== null &&
        achado.prazoDias !== undefined &&
        Number.isFinite(achado.prazoDias) &&
        achado.prazoDias > 0
          ? Math.round(achado.prazoDias)
          : prazoDiasPadrao(achado.criticidade);
      return {
        setor: s(achado.setor),
        descricao: s(achado.descricao),
        criticidade: achado.criticidade,
        criticidadeRotulo: CRITICIDADE_LABEL[achado.criticidade],
        acaoCorretiva: achado.acaoCorretiva?.trim()
          ? s(achado.acaoCorretiva)
          : '[a definir com o responsável]',
        responsavel: achado.responsavel?.trim()
          ? s(achado.responsavel)
          : '[a definir]',
        prazoDias,
        prazoData: prazoPadraoPlanoAcao(
          SEVERIDADE_DA_CRITICIDADE[achado.criticidade],
          dataVisitaISO
        ),
        // prazoData do override: recalcula a partir dos dias escolhidos.
        ...(prazoDias !== prazoDiasPadrao(achado.criticidade)
          ? {
              prazoData: new Date(
                Date.parse(`${dataVisitaISO}T00:00:00Z`) +
                  prazoDias * 86_400_000
              )
                .toISOString()
                .slice(0, 10),
            }
          : {}),
      };
    })
    .sort(
      (a, b) =>
        PESO_CRITICIDADE[a.criticidade] - PESO_CRITICIDADE[b.criticidade] ||
        a.prazoDias - b.prazoDias ||
        a.setor.localeCompare(b.setor, 'pt-BR')
    )
    .map((item, indice) => ({ ordem: indice + 1, ...item }));
}

/** Achados a partir dos itens NC do checklist (criticidade editável depois). */
export function achadosDosItensNc(
  itens: VisitaItem[],
  criticidadePadrao: Criticidade = 'media'
): AchadoPrimeiraVisita[] {
  return itens
    .filter((item) => item.situacao === 'NC')
    .map((item) => ({
      setor: item.setor,
      descricao: item.obs?.trim()
        ? `${item.descricao} — ${item.obs.trim()}`
        : item.descricao,
      criticidade: criticidadePadrao,
    }));
}

// ---------------------------------------------------------------------------
// Relatório do diagnóstico
// ---------------------------------------------------------------------------

export interface RelatorioPrimeiraVisitaInput {
  clienteNome: string;
  segmentoId: SegmentoVisitaId;
  dataVisita: string; // YYYY-MM-DD
  acompanhante?: string | null;
  itens?: VisitaItem[];
  achados: AchadoPrimeiraVisita[];
  observacoes?: string | null;
}

export interface RelatorioPrimeiraVisita {
  titulo: string;
  clienteNome: string;
  segmentoRotulo: string;
  dataVisita: string;
  acompanhante: string | null;
  resumoChecklist: string | null;
  planoAcao: ItemPlanoAcao[];
  observacoes: string | null;
  assinatura: { nome: string; registro: string; telefone: string; email: string };
  texto: string;
}

function fmtData(iso: string): string {
  const [ano, mes, dia] = iso.split('-');
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : iso;
}

export function montarRelatorioPrimeiraVisita(
  input: RelatorioPrimeiraVisitaInput
): RelatorioPrimeiraVisita {
  const s = sanitizarTextoRelatorio;
  const planoAcao = montarPlanoAcao(input.achados, input.dataVisita);
  const resumo = input.itens ? resumoAvaliacaoChecklist(input.itens) : null;
  const resumoChecklist = resumo
    ? `${resumo.rotulo}${resumo.pctConformidade !== null ? ` · ${resumo.pctConformidade.toLocaleString('pt-BR')}% de conformidade entre os julgados` : ''} · ${resumo.naoConformes} não conforme(s)`
    : null;

  const clienteNome = s(input.clienteNome);
  const segmentoRotulo = rotuloSegmento(input.segmentoId);
  const acompanhante = input.acompanhante?.trim()
    ? s(input.acompanhante)
    : null;
  const observacoes = input.observacoes?.trim()
    ? s(input.observacoes)
    : null;

  const linhas = [
    'RELATÓRIO DE PRIMEIRA VISITA — DIAGNÓSTICO',
    `Estabelecimento: ${clienteNome}`,
    `Segmento: ${segmentoRotulo}`,
    `Data da visita: ${fmtData(input.dataVisita)}`,
    ...(acompanhante ? [`Acompanhado por: ${acompanhante}`] : []),
    ...(resumoChecklist ? [`Checklist: ${resumoChecklist}`] : []),
    '',
    'ACHADOS E PLANO DE AÇÃO',
    ...(planoAcao.length > 0
      ? planoAcao.map(
          (item) =>
            `${item.ordem}. [${item.criticidadeRotulo}] ${item.setor} — ${item.descricao} | Ação: ${item.acaoCorretiva} | Responsável: ${item.responsavel} | Prazo: ${fmtData(item.prazoData)} (${item.prazoDias} dias)`
        )
      : ['Nenhum achado registrado nesta visita.']),
    ...(observacoes ? ['', 'OBSERVAÇÕES', observacoes] : []),
    '',
    DADOS_RT.nome,
    `${DADOS_RT.crmv} · ${DADOS_RT.telefone} · ${DADOS_RT.email}`,
  ];

  return {
    titulo: 'Relatório de primeira visita — diagnóstico',
    clienteNome,
    segmentoRotulo,
    dataVisita: input.dataVisita,
    acompanhante,
    resumoChecklist,
    planoAcao,
    observacoes,
    assinatura: {
      nome: DADOS_RT.nome,
      registro: DADOS_RT.crmv,
      telefone: DADOS_RT.telefone,
      email: DADOS_RT.email,
    },
    texto: linhas.join('\n'),
  };
}
