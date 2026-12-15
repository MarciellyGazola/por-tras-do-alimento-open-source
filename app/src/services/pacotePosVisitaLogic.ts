// Onda 4 (12/12/2026) — pacote pós-visita em 1 clique + dossiê.
//
// Um clique numa visita monta o pacote que a RT entrega/arquiva:
// manifesto honesto do que está pronto e do que falta (relatório PDF,
// plano de ação com status/evidência/prazo/verificado, evidências
// anexadas ao dossiê), o resumo do dossiê do cliente e o texto
// copiável p/ enviar ao cliente. Nada é fingido: NC sem ação/prazo/
// responsável/evidência aparece como pendência, visita em rascunho
// não vira "relatório pronto" e anexo que não existe não é listado.
//
// Funções puras sobre as coleções já carregadas (sem banco/rede, sem
// migração): anexos ligam por `visitaId` ou por `evidenciaAnexoId`
// da NC; checklist entra só como contagem do dossiê.

import type {
  Anexo,
  ChecklistItem,
  Estab,
  VerificacaoEficacia,
  Visita,
} from '../types/domain';
import { formatDateBR, toISODateLocal } from '../utils/date';
import { contarNcs } from '../utils/visitaRules';
import {
  linhaPlanoAcao,
  pendenciasPlano,
  prazoPlanoInfo,
  resumoPlanoAcao,
  statusEfetivoPlano,
  temEvidenciaPlano,
  PLANO_ACAO_STATUS_LABEL,
  type ResumoPlanoAcao,
} from './planoAcaoLogic';
import {
  formatarConformidadeChecklist,
  resumoAvaliacaoChecklist,
} from './checklistSegmento';
import {
  compararComVisitaAnterior,
  type ComparativoVisitaAnterior,
} from './comparativoVisitaLogic';
import {
  linhas5w2h,
  pendencias5w2h,
  rotuloAssinaturaVisita,
} from './nc5w2hAssinaturaLogic';

export type ItemPacoteEstado = 'pronto' | 'pendente' | 'nao-aplicavel';

export interface ItemPacotePosVisita {
  chave: 'relatorio' | 'plano-acao' | 'evidencias' | 'assinatura' | 'dossie';
  titulo: string;
  estado: ItemPacoteEstado;
  detalhe: string;
}

export interface ResumoDossieCliente {
  visitasTotal: number;
  visitasConcluidas: number;
  ultimaVisitaData: string | null;
  ncsAbertas: number;
  ncsVerificadas: number;
  anexosTotal: number;
  checklistTem: number;
  checklistFalta: number;
  checklistAConferir: number;
}

export interface PacotePosVisita {
  estabNome: string;
  visitaData: string;
  visitaTipo: string;
  visitaStatus: Visita['status'];
  /** Recalculado dos itens (N/A fora do denominador); 0 sem julgados. */
  conformidadePct: number;
  /** Comparativo c/ a visita anterior concluída; null sem anterior. */
  comparativo: ComparativoVisitaAnterior | null;
  ncsRegistradas: number;
  plano: ResumoPlanoAcao;
  /** Rótulo do registro de ciência (assinada/recusada/ausente/não registrada). */
  assinaturaRotulo: string;
  itens: ItemPacotePosVisita[];
  /** Pendências concretas, uma por linha (vazio = pacote completo). */
  pendencias: string[];
  /** Anexos do dossiê ligados a esta visita ou às evidências das NCs. */
  evidenciasAnexadas: { id: string; nome: string; pasta: string }[];
  dossie: ResumoDossieCliente;
  /** Texto pronto p/ copiar e enviar ao cliente (só fatos registrados). */
  textoCliente: string;
  /** Manifesto completo em texto (p/ baixar junto do PDF). */
  manifestoTexto: string;
  nomeArquivoManifesto: string;
  /** true só quando não há pendência nenhuma. */
  completo: boolean;
}

export interface MontarPacoteInput {
  estab: Pick<Estab, 'id' | 'nome'>;
  visita: Visita;
  /** Todas as visitas do cliente (dossiê); padrão: só esta. */
  visitasCliente?: Visita[];
  anexos?: Anexo[];
  checklist?: ChecklistItem[];
  verificacoes?: VerificacaoEficacia[];
  hoje?: string | Date;
}

function slugNome(nome: string): string {
  return (
    nome
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || 'cliente'
  );
}

export function montarPacotePosVisita(input: MontarPacoteInput): PacotePosVisita {
  const { estab, visita } = input;
  const hoje = input.hoje ?? toISODateLocal(new Date());
  const visitasCliente = (input.visitasCliente ?? [visita]).filter(
    (v) => v.estabId === estab.id
  );
  const anexosCliente = (input.anexos ?? []).filter((a) => a.estabId === estab.id);
  const checklistCliente = (input.checklist ?? []).filter(
    (c) => c.estabId === estab.id
  );

  const resumoChecklist = resumoAvaliacaoChecklist(visita.itens);
  const conformidadeTexto = formatarConformidadeChecklist(resumoChecklist);
  const comparativo = compararComVisitaAnterior(visita, visitasCliente);

  const plano = resumoPlanoAcao([visita], hoje, input.verificacoes);
  const planoDossie = resumoPlanoAcao(visitasCliente, hoje, input.verificacoes);
  const ncsRegistradas = contarNcs(visita);

  const idsEvidencia = new Set(
    visita.ncs.map((nc) => nc.evidenciaAnexoId).filter(Boolean) as string[]
  );
  const evidenciasAnexadas = anexosCliente
    .filter((a) => a.visitaId === visita.id || idsEvidencia.has(a.id))
    .map((a) => ({ id: a.id, nome: a.nome, pasta: a.pasta }));

  const pendencias: string[] = [];
  if (visita.status !== 'Concluída') {
    pendencias.push('Visita ainda em rascunho — conclua antes de entregar o relatório.');
  }
  for (const nc of visita.ncs) {
    const faltas = pendenciasPlano(nc);
    if (faltas.length > 0) {
      pendencias.push(`NC "${nc.descricao}" (${nc.setor}): falta ${faltas.join(', ')}.`);
    }
    // 5W2H: o quê/quando/quem já são cobrados acima (ação/prazo/
    // responsável); aqui só o específico do plano estruturado.
    const faltas5w2h = pendencias5w2h(nc.plano5w2h).filter(
      (f) => f !== 'o quê' && f !== 'quando' && f !== 'quem'
    );
    if (faltas5w2h.length > 0) {
      pendencias.push(
        `NC "${nc.descricao}" (${nc.setor}): 5W2H incompleto — falta ${faltas5w2h.join(', ')}.`
      );
    }
    const prazo = prazoPlanoInfo(nc, visita.data, hoje);
    if (prazo.estado === 'vencido') {
      pendencias.push(`NC "${nc.descricao}" (${nc.setor}): ${prazo.rotulo.toLowerCase()}.`);
    }
  }
  // Ciência do estabelecimento: visita concluída sem registro de
  // assinatura/recusa/ausência é pacote incompleto (recusa e
  // ausência REGISTRADAS são fato, não pendência).
  const assinaturaRotulo = rotuloAssinaturaVisita(visita.assinatura);
  if (visita.status === 'Concluída' && !visita.assinatura) {
    pendencias.push(
      'Assinatura/ciência do estabelecimento não registrada (assinada, recusada ou responsável ausente).'
    );
  }
  const itensNcSemRegistro = ncsRegistradas - visita.ncs.length;
  if (itensNcSemRegistro > 0) {
    pendencias.push(
      `${itensNcSemRegistro} item(ns) do checklist marcado(s) NC sem plano de ação registrado.`
    );
  }

  const itens: ItemPacotePosVisita[] = [
    {
      chave: 'relatorio',
      titulo: 'Relatório de visita (PDF)',
      estado: visita.status === 'Concluída' ? 'pronto' : 'pendente',
      detalhe:
        visita.status === 'Concluída'
          ? `Visita concluída em ${formatDateBR(visita.data)} · conformidade ${conformidadeTexto}.`
          : 'Visita em rascunho: o PDF sai, mas não é o relatório final.',
    },
    {
      chave: 'plano-acao',
      titulo: 'Plano de ação (status · evidência · prazo · verificado)',
      estado:
        visita.ncs.length === 0
          ? 'nao-aplicavel'
          : pendencias.some((p) => p.startsWith('NC "') || p.includes('sem plano'))
            ? 'pendente'
            : 'pronto',
      detalhe:
        visita.ncs.length === 0
          ? 'Nenhuma NC registrada nesta visita.'
          : `${plano.total} NC(s): ${plano.abertas} aberta(s), ${plano.verificadas} verificada(s) eficaz(es), ` +
            `${plano.aguardandoEvidencia} aguardando evidência, ${plano.aguardandoVerificacao} aguardando verificação` +
            (plano.vencidas > 0 ? `, ${plano.vencidas} com prazo vencido` : '') +
            '.',
    },
    {
      chave: 'evidencias',
      titulo: 'Evidências no dossiê',
      estado:
        visita.ncs.length === 0
          ? 'nao-aplicavel'
          : plano.semEvidencia > 0
            ? 'pendente'
            : 'pronto',
      detalhe:
        visita.ncs.length === 0
          ? 'Sem NC, sem evidência a cobrar.'
          : `${evidenciasAnexadas.length} anexo(s) ligado(s) a esta visita/evidências` +
            (plano.semEvidencia > 0
              ? `; ${plano.semEvidencia} NC(s) ainda sem evidência registrada.`
              : '; todas as NCs têm evidência registrada.'),
    },
    {
      chave: 'assinatura',
      titulo: 'Assinatura/ciência do estabelecimento',
      estado: visita.assinatura ? 'pronto' : 'pendente',
      detalhe: visita.assinatura
        ? `${assinaturaRotulo}.`
        : 'Não registrada: registre assinada, recusada (quem + motivo) ou responsável ausente.',
    },
    {
      chave: 'dossie',
      titulo: 'Dossiê do cliente',
      estado: 'pronto',
      detalhe:
        `${visitasCliente.length} visita(s) registrada(s), ${anexosCliente.length} anexo(s), ` +
        `checklist: ${checklistCliente.filter((c) => c.status === 'tem').length} tem / ` +
        `${checklistCliente.filter((c) => c.status === 'falta').length} falta / ` +
        `${checklistCliente.filter((c) => c.status === 'a_conferir').length} a conferir.`,
    },
  ];

  const dossie: ResumoDossieCliente = {
    visitasTotal: visitasCliente.length,
    visitasConcluidas: visitasCliente.filter((v) => v.status === 'Concluída').length,
    ultimaVisitaData:
      visitasCliente.map((v) => v.data).sort().at(-1) ?? null,
    ncsAbertas: planoDossie.abertas,
    ncsVerificadas: planoDossie.verificadas,
    anexosTotal: anexosCliente.length,
    checklistTem: checklistCliente.filter((c) => c.status === 'tem').length,
    checklistFalta: checklistCliente.filter((c) => c.status === 'falta').length,
    checklistAConferir: checklistCliente.filter((c) => c.status === 'a_conferir').length,
  };

  const linhasNc = visita.ncs.map((nc, i) => {
    const status = statusEfetivoPlano(nc, visita.data, input.verificacoes);
    const plano5w2h = linhas5w2h(nc.plano5w2h);
    return (
      `${i + 1}. [${nc.setor}] ${nc.descricao}\n` +
      `   Ação: ${nc.acaoCorretiva?.trim() || 'a definir'}\n` +
      `   ${linhaPlanoAcao(nc, visita.data)}` +
      (plano5w2h.length > 0
        ? `\n   Plano 5W2H:\n${plano5w2h.map((l) => `   - ${l}`).join('\n')}`
        : '') +
      (temEvidenciaPlano(nc) && nc.evidenciaPlano?.trim()
        ? `\n   Evidência: ${nc.evidenciaPlano.trim()}`
        : '') +
      (status === 'nao-eficaz' && nc.verificacaoObs?.trim()
        ? `\n   Verificação: não eficaz — ${nc.verificacaoObs.trim()}`
        : '')
    );
  });

  const textoCliente = [
    `Olá! Segue o resumo da visita técnica de ${formatDateBR(visita.data)} em ${estab.nome} (${visita.tipo}).`,
    `Conformidade do checklist: ${conformidadeTexto}.`,
    ...(comparativo ? [comparativo.textoResumo] : []),
    visita.ncs.length === 0 && itensNcSemRegistro === 0
      ? 'Não foram registradas não conformidades nesta visita.'
      : visita.ncs.length === 0
        ? `Há ${itensNcSemRegistro} item(ns) do checklist marcado(s) NC ainda sem plano de ação registrado.`

      : `Plano de ação (${visita.ncs.length} ${visita.ncs.length === 1 ? 'item' : 'itens'}):\n${linhasNc.join('\n')}`,
    ...(visita.assinatura ? [`Ciência do estabelecimento: ${assinaturaRotulo}.`] : []),
    visita.status === 'Concluída' && pendencias.length === 0
      ? 'O relatório completo em PDF segue em anexo. Qualquer dúvida, estou à disposição.'
      : 'Este é um resumo parcial — o relatório final ainda está em conferência. Qualquer dúvida, estou à disposição.',
    'Marcielly Borba Gazola · Médica Veterinária · CRMV-RS 25.629',
  ].join('\n\n');

  const manifestoTexto = [
    `PACOTE PÓS-VISITA — ${estab.nome}`,
    `Visita: ${formatDateBR(visita.data)} · ${visita.tipo} · ${visita.status} · conformidade ${conformidadeTexto}`,
    `Assinatura/ciência: ${assinaturaRotulo}`,
    ...(comparativo ? [comparativo.textoResumo] : []),
    '',
    'CONTEÚDO DO PACOTE',
    ...itens.map(
      (item) =>
        `- [${item.estado === 'pronto' ? 'pronto' : item.estado === 'pendente' ? 'PENDENTE' : 'não se aplica'}] ${item.titulo}: ${item.detalhe}`
    ),
    '',
    'PLANO DE AÇÃO',
    ...(linhasNc.length > 0 ? linhasNc : ['Nenhuma NC registrada nesta visita.']),
    '',
    'EVIDÊNCIAS ANEXADAS AO DOSSIÊ',
    ...(evidenciasAnexadas.length > 0
      ? evidenciasAnexadas.map((a) => `- ${a.nome} (${a.pasta})`)
      : ['Nenhum anexo ligado a esta visita/evidências.']),
    '',
    'PENDÊNCIAS',
    ...(pendencias.length > 0 ? pendencias.map((p) => `- ${p}`) : ['Nenhuma — pacote completo.']),
    '',
    'DOSSIÊ DO CLIENTE',
    `- Visitas: ${dossie.visitasTotal} (${dossie.visitasConcluidas} concluída(s))` +
      (dossie.ultimaVisitaData
        ? ` · última em ${formatDateBR(dossie.ultimaVisitaData)}`
        : ''),
    `- NCs no dossiê: ${dossie.ncsAbertas} aberta(s) · ${dossie.ncsVerificadas} verificada(s) eficaz(es)`,
    `- Anexos: ${dossie.anexosTotal} · Checklist: ${dossie.checklistTem} tem / ${dossie.checklistFalta} falta / ${dossie.checklistAConferir} a conferir`,
    '',
    'Por Trás do Alimento · Marcielly Borba Gazola · CRMV-RS 25.629',
  ].join('\n');

  return {
    estabNome: estab.nome,
    visitaData: visita.data,
    visitaTipo: visita.tipo,
    visitaStatus: visita.status,
    conformidadePct: resumoChecklist.pctConformidade ?? 0,
    comparativo,
    ncsRegistradas,
    plano,
    assinaturaRotulo,
    itens,
    pendencias,
    evidenciasAnexadas,
    dossie,
    textoCliente,
    manifestoTexto,
    nomeArquivoManifesto: `Pacote_Pos_Visita_${slugNome(estab.nome)}_${visita.data}.txt`,
    completo: pendencias.length === 0,
  };
}

export { PLANO_ACAO_STATUS_LABEL };
