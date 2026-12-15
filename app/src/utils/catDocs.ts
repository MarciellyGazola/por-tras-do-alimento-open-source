import type { Anexo, CatDocDefinition } from '../types/domain';
import { normalizeSearch } from './search';

/**
 * 18 standard document checklist items (CAT_DOCS) shown for every client.
 * Contract Rule 3.1 (CONTRATO §3 regra 1, DECISOES-ONDA2 §29 Q7):
 * - Always render all 18 items for any client.
 * - Status "tem" is set by explicit operator action ("Tem (confirmado pela
 *   RT)") OR by the content classifier when the document passes the
 *   >= 0.90 threshold AND the 4 deterministic checks ("Tem (automático)",
 *   with source file + timestamp for audit).
 * - Filename-based attachment suggestion NEVER marks "tem" automatically.
 */
export const CAT_DOCS: readonly CatDocDefinition[] = [
  {
    key: 'alvara_sanitario',
    ordem: 1,
    titulo: 'Alvará Sanitário (Vigilância Sanitária)',
    categoria: 'Cadastro e Licenciamento',
    pastaPadrao: '1 · Cadastro e documentos legais',
    temValidade: true,
    palavrasChave: ['alvara sanitario', 'sanitario', 'alvara_sanitario', 'visa', 'licenca sanitaria'],
    marcadoresFortes: ['alvará sanitário', 'licença sanitária', 'vigilância sanitária'],
  },
  {
    key: 'alvara_funcionamento',
    ordem: 2,
    titulo: 'Alvará de Localização e Funcionamento',
    categoria: 'Cadastro e Licenciamento',
    pastaPadrao: '1 · Cadastro e documentos legais',
    temValidade: true,
    palavrasChave: ['funcionamento', 'localizacao', 'prefeitura', 'alvara municipal'],
    marcadoresFortes: ['alvará de localização e funcionamento', 'alvará de funcionamento'],
  },
  {
    key: 'appci_bombeiros',
    ordem: 3,
    titulo: 'APPCI / Alvará do Corpo de Bombeiros',
    categoria: 'Cadastro e Licenciamento',
    pastaPadrao: '1 · Cadastro e documentos legais',
    temValidade: true,
    palavrasChave: ['appci', 'ppci', 'bombeiro', 'bombeiros', 'incendio'],
    marcadoresFortes: ['appci', 'alvará do corpo de bombeiros', 'certificado de licenciamento do corpo de bombeiros', 'ppci'],
  },
  {
    key: 'registro_inspecao',
    ordem: 4,
    titulo: 'Registro no Serviço de Inspeção (SIM / CISPOA / SIF)',
    categoria: 'Cadastro e Licenciamento',
    pastaPadrao: '1 · Cadastro e documentos legais',
    temValidade: true,
    palavrasChave: ['cispoa', 'sisbi', 'inspecao', 'registro sim', 'registro sif', 'titulo registro'],
    marcadoresFortes: ['serviço de inspeção', 'título de registro', 'cispoa', 'sif', 'selo de inspeção'],
  },
  {
    key: 'licenca_ambiental',
    ordem: 5,
    titulo: 'Licença Ambiental ou Declaração de Isenção',
    categoria: 'Cadastro e Licenciamento',
    pastaPadrao: '1 · Cadastro e documentos legais',
    temValidade: true,
    palavrasChave: ['ambiental', 'fepam', 'licenca ambiental', 'isencao ambiental'],
    marcadoresFortes: ['licença ambiental', 'declaração de isenção ambiental', 'licença de operação'],
  },
  {
    key: 'art_rt',
    ordem: 6,
    titulo: 'ART / Anotação de Responsabilidade Técnica (CRMV)',
    categoria: 'Responsabilidade Técnica',
    pastaPadrao: '1 · Cadastro e documentos legais',
    temValidade: true,
    palavrasChave: ['art', 'crmv', 'responsabilidade tecnica', 'certidao rt', 'anotacao'],
    marcadoresFortes: ['anotação de responsabilidade técnica', 'certidão de rt', 'responsabilidade técnica'],
  },
  {
    key: 'contrato_social_cnpj',
    ordem: 7,
    titulo: 'Contrato Social e Cartão CNPJ',
    categoria: 'Cadastro e Licenciamento',
    pastaPadrao: '1 · Cadastro e documentos legais',
    temValidade: false,
    palavrasChave: ['contrato social', 'cartao cnpj', 'cnpj', 'requerimento empresario'],
    marcadoresFortes: ['contrato social', 'cartão cnpj', 'comprovante de inscrição e de situação cadastral'],
  },
  {
    key: 'diagnostico_inicial',
    ordem: 8,
    titulo: 'Diagnóstico Técnico Inicial',
    categoria: 'Diagnóstico e Consultoria',
    pastaPadrao: '2 · Diagnóstico',
    temValidade: false,
    palavrasChave: ['diagnostico', 'levantamento', 'avaliacao inicial'],
    marcadoresFortes: ['diagnóstico técnico', 'diagnóstico inicial', 'levantamento inicial'],
  },
  {
    key: 'manual_bpf',
    ordem: 9,
    titulo: 'Manual de Boas Práticas de Fabricação (BPF)',
    categoria: 'BPF e POPs',
    pastaPadrao: '3 · Manual de Boas Práticas e POPs',
    temValidade: true,
    palavrasChave: ['manual', 'bpf', 'boas praticas', 'mbpf'],
    marcadoresFortes: ['manual de boas práticas', 'manual de bpf', 'mbpf'],
  },
  {
    key: 'pops_higienizacao',
    ordem: 10,
    titulo: 'POPs (Higienização, Água, Pragas, Saúde e Resíduos)',
    categoria: 'BPF e POPs',
    pastaPadrao: '3 · Manual de Boas Práticas e POPs',
    temValidade: true,
    palavrasChave: ['pops', 'pop_', 'procedimento operacional', 'higienizacao'],
    marcadoresFortes: ['procedimento operacional padronizado'],
  },
  {
    key: 'laudo_potabilidade_agua',
    ordem: 11,
    titulo: 'Laudo de Potabilidade da Água (Físico-Químico e Microbiológico)',
    categoria: 'Controles e Laudos',
    pastaPadrao: '4 · Planilhas de controle',
    temValidade: true,
    palavrasChave: ['potabilidade', 'laudo agua', 'agua', 'microbiologico'],
    marcadoresFortes: ['laudo de potabilidade', 'potabilidade', 'análise da água'],
  },
  {
    key: 'limpeza_caixa_agua',
    ordem: 12,
    titulo: 'Certificado de Higienização de Reservatório de Água',
    categoria: 'Controles e Laudos',
    pastaPadrao: '4 · Planilhas de controle',
    temValidade: true,
    palavrasChave: ['caixa', 'reservatorio', 'limpeza agua', 'higienizacao reservatorio'],
    marcadoresFortes: ['higienização de reservatório', 'limpeza de caixa'],
  },
  {
    key: 'controle_pragas',
    ordem: 13,
    titulo: 'Certificado de Controle Integrado de Vetores e Pragas',
    categoria: 'Controles e Laudos',
    pastaPadrao: '4 · Planilhas de controle',
    temValidade: true,
    palavrasChave: ['pragas', 'dedetizacao', 'vetores', 'desratizacao', 'iscas'],
    marcadoresFortes: ['controle integrado de vetores e pragas', 'controle de pragas', 'dedetização', 'desratização'],
  },
  {
    key: 'planilhas_temperatura',
    ordem: 14,
    titulo: 'Planilhas de Controle de Temperatura e Calibração',
    categoria: 'Controles e Laudos',
    pastaPadrao: '4 · Planilhas de controle',
    temValidade: false,
    palavrasChave: ['temperatura', 'planilha', 'camara', 'termometro', 'calibracao'],
    marcadoresFortes: ['controle de temperatura', 'planilha de temperatura', 'calibração', 'monitoramento de temperatura'],
  },
  {
    key: 'aso_manipuladores',
    ordem: 15,
    titulo: 'ASOs (Atestados de Saúde Ocupacional) dos Manipuladores',
    categoria: 'Saúde e Treinamentos',
    pastaPadrao: '7 · Treinamentos',
    temValidade: true,
    palavrasChave: ['aso', 'saude ocupacional', 'exame', 'manipuladores'],
    marcadoresFortes: ['atestado de saúde ocupacional', 'aso'],
  },
  {
    key: 'capacitacao_manipuladores',
    ordem: 16,
    titulo: 'Certificado de Capacitação em Boas Práticas',
    categoria: 'Saúde e Treinamentos',
    pastaPadrao: '7 · Treinamentos',
    temValidade: true,
    palavrasChave: ['capacitacao', 'treinamento', 'curso', 'lista presenca'],
    marcadoresFortes: ['capacitação em boas práticas', 'certificado de capacitação', 'treinamento em boas práticas'],
  },
  {
    key: 'contrato_consultoria',
    ordem: 17,
    titulo: 'Contrato de Prestação de Serviços / Proposta Técnica',
    categoria: 'Contrato e Gestão',
    pastaPadrao: '6 · Contrato e proposta',
    temValidade: true,
    palavrasChave: ['contrato consultoria', 'proposta', 'prestacao', 'contrato rt'],
    marcadoresFortes: ['contrato de prestação de serviços', 'contrato de consultoria'],
  },
  {
    key: 'rotulagem_produtos',
    ordem: 18,
    titulo: 'Documentação de Rotulagem e Tabela Nutricional',
    categoria: 'Rotulagem e Produtos',
    pastaPadrao: '8 · Rotulagem',
    temValidade: false,
    palavrasChave: ['rotulo', 'rotulagem', 'nutricional', 'tabela nutricional', 'alergenicos'],
    marcadoresFortes: ['tabela nutricional', 'rotulagem nutricional', 'lista de ingredientes', 'informação nutricional'],
  },
] as const;

export function getCatDocByKey(key: string): CatDocDefinition | undefined {
  return CAT_DOCS.find((item) => item.key === key);
}

// Rótulos dos extras por ramo do SIM de Rio dos Índios/RS (Rodada 8 —
// onda de normas municipais; migração 021, Decreto 028/2024) e do SIM de
// Frederico Westphalen/RS (onda dos extras de FW, §55; migração 022,
// Decreto 020/2023). Os extras vivem no banco
// (public.checklist_setor, semeados norma a norma dos decretos)
// e NÃO entram em CAT_DOCS: a base de 18 itens é a mesma para todo
// cliente, enquanto os extras são por ramo/município e chegam com
// status 'a_conferir'. Este mapa só dá o título de exibição na lista
// "Extras por ramo" (RevisaoClassificacaoPage).
export const ROTULO_CHECKLIST_SETOR_EXTRA: Readonly<Record<string, string>> = {
  sim_ri_documentos_projeto:
    'Documentos de projeto para registro no SIM (plantas, memoriais, fluxograma, CND)',
  sim_ri_programas_autocontrole:
    'Programas de autocontrole por categoria (PPHO, PSO, APPCC)',
  sim_ri_cronograma_analises: 'Cronograma oficial de análises laboratoriais',
  sim_ri_cloro_residual_diario: 'Cloro residual da água, leitura e registro diários',
  sim_ri_rastreabilidade_recall: 'Rastreabilidade e recall',
  sim_ri_registro_diario: 'Registro diário de entradas e saídas',
  sim_ri_renovacao_anual: 'Renovação anual do registro no SIM',
  sim_fw_documentos_projeto:
    'Documentos de projeto para registro no SIM (plantas, memoriais, fluxograma)',
  sim_fw_programas_autocontrole:
    'Programas de autocontrole por categoria (PPHO, PSO, APPCC)',
  sim_fw_cronograma_analises: 'Cronograma oficial de análises laboratoriais',
  sim_fw_cloro_residual_diario: 'Cloro residual da água, leitura e registro diários',
  sim_fw_rastreabilidade_recall: 'Rastreabilidade e recall',
  sim_fw_registro_diario: 'Registro diário de entradas e saídas',
  sim_fw_renovacao_anual: 'Renovação anual do registro no SIM',
  // Base ampliada — Implementação B (§58): extras APPCC/PPHO semeados
  // pela migração 023 (segmento 'Indústria de alimentos (POA)').
  plano_appcc: 'Plano APPCC',
  ppho_pso: 'PPHO / PSO (Procedimentos Padrão de Higiene Operacional / Procedimento Sanitário Operacional)',
} as const;

/**
 * Título de exibição de uma chave de checklist: título CAT_DOCS quando
 * a chave é um dos 18 itens base; senão o título do extra por ramo
 * (ROTULO_CHECKLIST_SETOR_EXTRA); senão a própria chave (nunca vazio).
 */
export function rotuloChecklistSetor(chave: string): string {
  return (
    getCatDocByKey(chave)?.titulo ?? ROTULO_CHECKLIST_SETOR_EXTRA[chave] ?? chave
  );
}

/**
 * Suggests the best-matching client attachment for a checklist item based on
 * accent-insensitive filename tokens (with a slight preference for matching folder).
 * Pure suggestion helper: NEVER changes checklist status to "tem".
 */
export function suggestAnexoForChecklistItem(
  catDoc: CatDocDefinition,
  clientAnexos: Anexo[],
  alreadyLinkedAnexoIds: Set<string> = new Set()
): Anexo | null {
  if (clientAnexos.length === 0) return null;

  let bestAnexo: Anexo | null = null;
  let bestScore = 0;

  for (const anexo of clientAnexos) {
    if (alreadyLinkedAnexoIds.has(anexo.id)) continue;

    const normalizedName = normalizeSearch(anexo.nome).replace(/[_.-]+/g, ' ');
    const tokens = normalizedName.split(/\s+/).filter(Boolean);

    let score = 0;
    for (const kw of catDoc.palavrasChave) {
      const normKw = normalizeSearch(kw);
      if (!normKw) continue;
      if (normKw.includes(' ')) {
        if (normalizedName.includes(normKw)) {
          score += 5;
        }
      } else if (tokens.includes(normKw)) {
        score += 4;
      } else if (normKw.length >= 4 && normalizedName.includes(normKw)) {
        score += 2;
      }
    }

    if (score > 0 && anexo.pasta === catDoc.pastaPadrao) {
      score += 1;
    }

    if (score > bestScore) {
      bestScore = score;
      bestAnexo = anexo;
    }
  }

  return bestScore >= 2 ? bestAnexo : null;
}
