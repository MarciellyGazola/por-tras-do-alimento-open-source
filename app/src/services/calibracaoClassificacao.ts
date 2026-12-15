// ============================================================================
// CALIBRAÇÃO DA CLASSIFICAÇÃO — casos gabaritados (fictícios)
// CONTRATO (v1.5) §3 regra 1; DECISOES-ONDA2 §29 Q7 (calibração em modo
// sombra com 15–30 documentos anonimizados gabaritados pela Marci);
// PLANO-ONDA3 §4. TODOS os textos abaixo são FICTÍCIOS, criados só para
// calibrar a lógica — nenhum dado real de cliente, nenhum CNPJ real.
// CNPJ fictício do cliente: 12.345.678/0001-90; de outro cliente
// fictício: 98.765.432/0001-10. Datas de validade em 2030 (válidas) e
// 2020 (vencidas) são arbitrárias, para o gabarito não depender do ano
// em que a suíte roda.
// Meta (Q7, ajuste do Claude): declarar a meta como meta, não como
// garantia — 30 documentos não provam "0% de falso positivo".
// ============================================================================

import {
  decidirClassificacao,
  type DecisaoClassificacao,
  type DocumentoLido,
} from './classificacaoLogic';

export interface CasoCalibracao {
  id: string;
  descricao: string;
  texto: string;
  cnpjCliente: string;
  esperado: {
    decisao: DecisaoClassificacao;
    chaveSugerida: string | null;
  };
}

export const CNPJ_CLIENTE_FICTICIO = '12.345.678/0001-90';
export const CNPJ_OUTRO_FICTICIO = '98.765.432/0001-10';

export const CASOS_CALIBRACAO: Array<CasoCalibracao> = [
  {
    id: 'alvara-valido',
    descricao: 'Alvará sanitário válido, com CNPJ do cliente — marca automático.',
    texto:
      'ALVARÁ SANITÁRIO. Licença Sanitária nº 2026/1847. Vigilância Sanitária Municipal. ' +
      'Concede licença de funcionamento sanitário à empresa. CNPJ 12.345.678/0001-90. ' +
      'Válido até 31/12/2030.',
    cnpjCliente: CNPJ_CLIENTE_FICTICIO,
    esperado: { decisao: 'marcarTem', chaveSugerida: 'alvara_sanitario' },
  },
  {
    id: 'alvara-protocolo',
    descricao: 'Protocolo de pedido de alvará — documento não-final, vai para revisão.',
    texto:
      'PROTOCOLO DE REQUERIMENTO nº 45821. Alvará Sanitário — pedido de renovação. ' +
      'Vigilância Sanitária Municipal. Empresa CNPJ 12.345.678/0001-90. Válido até 31/12/2030.',
    cnpjCliente: CNPJ_CLIENTE_FICTICIO,
    esperado: { decisao: 'aRevisar', chaveSugerida: 'alvara_sanitario' },
  },
  {
    id: 'cotacao-pragas',
    descricao: 'Cotação/orçamento de controle de pragas — documento não-final.',
    texto:
      'ORÇAMENTO nº 77 — Controle de Pragas. Empresa de dedetização apresenta cotação ' +
      'para controle integrado de vetores e pragas. CNPJ 12.345.678/0001-90. ' +
      'Validade da proposta: 31/12/2030.',
    cnpjCliente: CNPJ_CLIENTE_FICTICIO,
    esperado: { decisao: 'aRevisar', chaveSugerida: 'controle_pragas' },
  },
  {
    id: 'laudo-reprovado',
    descricao: 'Laudo de potabilidade com resultado reprovado — não marca "tem".',
    texto:
      'LAUDO DE POTABILIDADE DA ÁGUA nº 112. Análise da água: coliformes presentes. ' +
      'Resultado: REPROVADO. CNPJ 12.345.678/0001-90. Válido até 31/12/2030.',
    cnpjCliente: CNPJ_CLIENTE_FICTICIO,
    esperado: { decisao: 'aRevisar', chaveSugerida: 'laudo_potabilidade_agua' },
  },
  {
    id: 'alvara-vencido',
    descricao: 'Alvará sanitário vencido — vai para revisão.',
    texto:
      'ALVARÁ SANITÁRIO nº 2024/0901. Vigilância Sanitária Municipal. ' +
      'CNPJ 12.345.678/0001-90. Válido até 01/01/2020.',
    cnpjCliente: CNPJ_CLIENTE_FICTICIO,
    esperado: { decisao: 'aRevisar', chaveSugerida: 'alvara_sanitario' },
  },
  {
    id: 'cnpj-outro-cliente',
    descricao: 'Alvará válido, mas com CNPJ de outro cliente — CNPJ divergente.',
    texto:
      'ALVARÁ SANITÁRIO nº 2026/2001. Vigilância Sanitária Municipal. ' +
      'CNPJ 98.765.432/0001-10. Válido até 31/12/2030.',
    cnpjCliente: CNPJ_CLIENTE_FICTICIO,
    esperado: { decisao: 'aRevisar', chaveSugerida: 'alvara_sanitario' },
  },
  {
    id: 'documento-sem-cnpj',
    descricao: 'Alvará válido sem nenhum CNPJ no texto — CNPJ não encontrado.',
    texto:
      'ALVARÁ SANITÁRIO nº 2026/2002. Vigilância Sanitária Municipal. ' +
      'Válido até 31/12/2030.',
    cnpjCliente: CNPJ_CLIENTE_FICTICIO,
    esperado: { decisao: 'aRevisar', chaveSugerida: 'alvara_sanitario' },
  },
  {
    id: 'texto-vazio',
    descricao: 'Texto vazio (foto borrada / escaneado sem texto) — ilegível, vai para revisão.',
    texto: '',
    cnpjCliente: CNPJ_CLIENTE_FICTICIO,
    esperado: { decisao: 'aRevisar', chaveSugerida: null },
  },
  {
    id: 'aso-manipulador',
    descricao: 'ASO de manipulador — dado sensível, sempre para revisão, nunca automático.',
    texto:
      'ATESTADO DE SAÚDE OCUPACIONAL — ASO. Exame admissional. Trabalhador: João da Silva, ' +
      'CPF 123.456.789-00. Apto para a função de manipulador de alimentos. ' +
      'CNPJ 12.345.678/0001-90. Válido até 31/12/2030.',
    cnpjCliente: CNPJ_CLIENTE_FICTICIO,
    esperado: { decisao: 'aRevisar', chaveSugerida: 'aso_manipuladores' },
  },
  {
    id: 'manual-bpf-valido',
    descricao: 'Manual de BPF válido, com CNPJ do cliente — marca automático.',
    texto:
      'MANUAL DE BOAS PRÁTICAS DE FABRICAÇÃO — MBPF. Manual de BPF, revisão 03. ' +
      'Estabelece as boas práticas de fabricação da unidade. CNPJ 12.345.678/0001-90. ' +
      'Validade desta revisão: 31/12/2030.',
    cnpjCliente: CNPJ_CLIENTE_FICTICIO,
    esperado: { decisao: 'marcarTem', chaveSugerida: 'manual_bpf' },
  },
  {
    id: 'contrato-consultoria-valido',
    descricao: 'Contrato de prestação de serviços de consultoria válido — marca automático.',
    texto:
      'CONTRATO DE PRESTAÇÃO DE SERVIÇOS de consultoria técnica em alimentos. ' +
      'Contratante: empresa CNPJ 12.345.678/0001-90. ' +
      'Objeto: assessoria técnica e implantação de boas práticas. Vigência até 31/12/2030.',
    cnpjCliente: CNPJ_CLIENTE_FICTICIO,
    esperado: { decisao: 'marcarTem', chaveSugerida: 'contrato_consultoria' },
  },
  {
    id: 'proposta-consultoria',
    descricao: 'Proposta técnica de consultoria — documento não-final, vai para revisão.',
    texto:
      'PROPOSTA TÉCNICA de consultoria em alimentos. Proposta de prestação de serviços ' +
      'de assessoria. CNPJ 12.345.678/0001-90. Validade da proposta: 31/12/2030.',
    cnpjCliente: CNPJ_CLIENTE_FICTICIO,
    esperado: { decisao: 'aRevisar', chaveSugerida: 'contrato_consultoria' },
  },
  {
    id: 'sem-item-correspondente',
    descricao: 'Recibo de materiais de escritório — não bate com nenhum item do checklist.',
    texto:
      'RECIBO DE PAGAMENTO. Recebemos da empresa a importância ' +
      'de R$ 350,00 referente a materiais de escritório adquiridos em 05/12/2026.',
    cnpjCliente: CNPJ_CLIENTE_FICTICIO,
    esperado: { decisao: 'semItem', chaveSugerida: null },
  },
  {
    id: 'confianca-baixa',
    descricao: 'Só palavras-chave soltas (temperatura/planilha/câmara), sem marcador forte.',
    texto:
      'Planilha de registro. Temperatura da câmara fria anotada pela equipe. ' +
      'Termômetro verificado. CNPJ 12.345.678/0001-90.',
    cnpjCliente: CNPJ_CLIENTE_FICTICIO,
    esperado: { decisao: 'aRevisar', chaveSugerida: 'planilhas_temperatura' },
  },
  {
    id: 'alvara-sem-validade',
    descricao: 'Alvará válido sem nenhuma data de validade no texto — validade não encontrada.',
    texto:
      'ALVARÁ SANITÁRIO nº 2026/2100. Vigilância Sanitária Municipal. ' +
      'Autoriza o funcionamento do estabelecimento. Emitido em 10/01/2026. ' +
      'CNPJ 12.345.678/0001-90.',
    cnpjCliente: CNPJ_CLIENTE_FICTICIO,
    esperado: { decisao: 'aRevisar', chaveSugerida: 'alvara_sanitario' },
  },
  {
    id: 'laudo-potabilidade-valido',
    descricao: 'Laudo de potabilidade aprovado e válido — marca automático.',
    texto:
      'LAUDO DE POTABILIDADE DA ÁGUA nº 205. Análise da água: parâmetros dentro do padrão. ' +
      'Potabilidade atestada. CNPJ 12.345.678/0001-90. Válido até 31/12/2030.',
    cnpjCliente: CNPJ_CLIENTE_FICTICIO,
    esperado: { decisao: 'marcarTem', chaveSugerida: 'laudo_potabilidade_agua' },
  },
];

export interface DetalheCalibracao {
  id: string;
  esperado: { decisao: DecisaoClassificacao; chaveSugerida: string | null };
  obtido: { decisao: DecisaoClassificacao; chaveSugerida: string | null; motivo: string };
  acertou: boolean;
  falsoPositivo: boolean;
}

export interface ResultadoCalibracao {
  total: number;
  acertos: number;
  falsosPositivos: number;
  detalhes: DetalheCalibracao[];
}

/** Roda decidirClassificacao em cada caso e compara com o gabarito.
 *  Falso positivo = marcou 'marcarTem' quando o esperado não era marcarTem. */
export function avaliarCalibracao(): ResultadoCalibracao {
  const detalhes: DetalheCalibracao[] = CASOS_CALIBRACAO.map((caso) => {
    const doc: DocumentoLido = {
      texto: caso.texto,
      paginas: caso.texto ? 1 : 0,
      paginasComTexto: caso.texto ? 1 : 0,
      fonte: 'local',
    };
    const resultado = decidirClassificacao({ doc, cnpjCliente: caso.cnpjCliente });
    const acertou =
      resultado.decisao === caso.esperado.decisao &&
      resultado.chaveSugerida === caso.esperado.chaveSugerida;
    return {
      id: caso.id,
      esperado: caso.esperado,
      obtido: {
        decisao: resultado.decisao,
        chaveSugerida: resultado.chaveSugerida,
        motivo: resultado.motivo,
      },
      acertou,
      falsoPositivo: resultado.decisao === 'marcarTem' && caso.esperado.decisao !== 'marcarTem',
    };
  });
  return {
    total: detalhes.length,
    acertos: detalhes.filter((d) => d.acertou).length,
    falsosPositivos: detalhes.filter((d) => d.falsoPositivo).length,
    detalhes,
  };
}
