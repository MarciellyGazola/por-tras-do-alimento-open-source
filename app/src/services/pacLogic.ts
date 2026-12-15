// §104 frente A — PAC em .docx com os campos REAIS do cadastro.
//
// Antes o PAC não gerava documento: a lista só editava o registro e
// o PAC simplificado saía como texto em textarea, com a jurisdição
// vazia (a tela passava ''). Aqui o corpo do documento nasce dos
// campos que o sistema já tem (número, título, objetivo, campo de
// aplicação, frequências, responsáveis, revisão, arquivamento);
// campo não preenchido sai como [preencher: ...] — nunca inventado,
// e o selo de rascunho da emissão (§99/§104) dispara por isso.

import type { Pac, PacStatus } from '../types/domain';

export const PAC_STATUS_ROTULO: Record<PacStatus, string> = {
  vigente: 'Vigente',
  em_revisao: 'Em revisão',
  desatualizado: 'Desatualizado',
};

function dataBR(iso: string | null): string | null {
  if (!iso) return null;
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

function campo(rotulo: string, valor: string | null | undefined): string {
  const v = valor?.trim();
  return `${rotulo} | ${v ? v : `[preencher: ${rotulo.toLowerCase()}]`}`;
}

/** Título do documento do PAC: "PAC 01 — Higienização ..." */
export function tituloDocumentoPac(pac: Pac): string {
  return `${pac.numero} — ${pac.titulo}`;
}

/**
 * Corpo do .docx do PAC (texto puro no formato do gerador: tabela
 * "Campo | Valor" em sequência, subtítulos em maiúsculas).
 * A jurisdição NÃO entra aqui: ela vai na marcação de emissão
 * (emissaoLogic), derivada do registro de inspeção do cliente —
 * nunca vazia nem presumida.
 */
export function gerarTextoPac(pac: Pac, clienteNome: string): string {
  const linhas: string[] = [
    'IDENTIFICAÇÃO DO PROCEDIMENTO',
    campo('Estabelecimento', clienteNome),
    campo('Procedimento', tituloDocumentoPac(pac)),
    campo('Status', PAC_STATUS_ROTULO[pac.status]),
    campo('Revisão', pac.versao),
    campo('Estabelecido em', dataBR(pac.dataElaboracao)),
    campo('Próxima revisão', dataBR(pac.dataRevisao)),
    '',
    'OBJETIVO',
    pac.descricao?.trim() || '[preencher: objetivo do procedimento]',
    '',
    'CAMPO DE APLICAÇÃO',
    pac.campoAplicacao?.trim() ||
      '[preencher: onde o procedimento se aplica (setores/equipamentos/produtos)]',
    '',
    'MONITORAMENTO E VERIFICAÇÃO',
    campo('Frequência de monitoramento', pac.frequenciaMonitoramento),
    campo('Responsável pelo monitoramento', pac.responsavelMonitoramento),
    campo('Frequência de verificação', pac.frequenciaVerificacao),
    campo(
      'Prazo de arquivamento dos registros',
      pac.prazoArquivamentoMeses != null
        ? `${pac.prazoArquivamentoMeses} meses`
        : null,
    ),
    '',
    'PROCEDIMENTO',
    '[preencher: passo a passo do procedimento, limites/critérios de aceitação e ação corretiva quando sair do padrão — conferir a norma vigente da jurisdição declarada antes de tratar como documento final]',
    '',
    'REGISTROS',
    '[preencher: planilha/formulário onde o monitoramento é registrado e onde fica arquivado]',
    '',
    // §104 blindagem: PAC vigente é documento assinável — sem bloco
    // de aprovação ele saía sem onde a RT/responsável assinar.
    // Placeholders da RT resolvem na geração; responsável do
    // estabelecimento é campo manual (linha), nunca inventado.
    'APROVAÇÃO',
    '{{cidade_rt}}, {{data}}.',
    '',
    '________________________________________',
    '{{responsavel_tecnico}} — Médica Veterinária — {{crmv}} — Responsável Técnica',
    '',
    '________________________________________',
    'Responsável pelo estabelecimento: ______________________ Cargo: ______________________',
  ];
  if (pac.status === 'desatualizado') {
    linhas.push(
      '',
      'ATENÇÃO: este PAC está marcado como DESATUALIZADO no sistema — revisar e aprovar nova revisão antes de apresentar como vigente.',
    );
  }
  return linhas.join('\n');
}
