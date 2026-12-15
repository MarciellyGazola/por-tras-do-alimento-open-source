// §92 — KPIs da consultoria: painel gerencial calculado SÓ de dados
// que o sistema já tem (clientes, visitas, NCs/exigências, documentos
// com validade, financeiro). Lógica pura, sem banco, sem meta
// inventada: número sem base aparece como 0/null com a base declarada,
// nunca como estimativa. Receita recorrente = lançamentos 'receber'
// gerados de contrato recorrente (origemContratoId/competencia, §75);
// lançamento manual NÃO vira recorrente por semelhança.

import type {
  Anexo,
  Caso,
  ChecklistItem,
  Estab,
  Exigencia,
  Financeiro,
  VerificacaoEficacia,
  Visita,
} from '../types/domain';
import { toISODateLocal } from '../utils/date';
import { resumoNaoConformidades } from './indicadoresQualidade';
import { statusEficaciaNc } from './similaridadeRnc';

export interface EntradaKpisConsultoria {
  estabs: Estab[];
  visitas: Visita[];
  exigencias: Exigencia[];
  anexos: Anexo[];
  checklist: ChecklistItem[];
  financeiro: Financeiro[];
  casos?: Caso[];
  verificacoesEficacia?: VerificacaoEficacia[];
  /** Referência YYYY-MM-DD (default hoje local). */
  hoje?: string;
}

export interface KpisConsultoria {
  referencia: string;
  competenciaAtual: string;
  clientes: { ativos: number; arquivados: number; novosNoMes: number };
  visitas: {
    mesAtual: number;
    mesAnterior: number;
    concluidasMesAtual: number;
    /** Clientes ativos sem visita concluída nos últimos 30 dias. */
    ativosSemVisita30d: number;
  };
  nc: {
    abertas: number;
    fechadas: number;
    /** Abertas (NC de visita não fechada + exigência não encerrada). */
    prazoVencido: number;
    prazoVencendo7d: number;
    dentroDoPrazo: number;
    semPrazo: number;
    /** % das abertas COM prazo que estão vencidas; null sem base. */
    pctVencidasEntreComPrazo: number | null;
  };
  documentos: {
    vencidos: number;
    vencendo30d: number;
    vencendo60d: number;
    /** Itens com validade considerados (anexos + checklist + alvará). */
    baseComValidade: number;
  };
  receita: {
    /** Recorrente da competência atual (contratos), recebido + aberto. */
    recorrenteMes: number;
    recorrenteRecebidoMes: number;
    recorrenteAbertoMes: number;
    contratosRecorrentesMes: number;
    /** Tudo que entrou (receber pago) no mês, recorrente ou não. */
    recebidoMes: number;
    /** A receber vencido e não pago (qualquer origem). */
    aReceberVencido: number;
    /** recorrenteMes ÷ clientes ativos; null sem cliente ativo. */
    ticketRecorrentePorClienteAtivo: number | null;
  };
}

function diasEntre(inicio: string, fim: string): number {
  const a = Date.parse(`${inicio}T00:00:00.000Z`);
  const b = Date.parse(`${fim}T00:00:00.000Z`);
  return Math.round((b - a) / 86_400_000);
}

function competenciaAnterior(competencia: string): string {
  const [ano, mes] = competencia.split('-').map(Number);
  const d = new Date(Date.UTC(ano, mes - 2, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

const arred2 = (v: number) => Math.round(v * 100) / 100;

export function calcularKpisConsultoria(
  entrada: EntradaKpisConsultoria
): KpisConsultoria {
  const hoje = entrada.hoje ?? toISODateLocal(new Date());
  const competenciaAtual = hoje.slice(0, 7);
  const compAnterior = competenciaAnterior(competenciaAtual);
  const ativos = entrada.estabs.filter((e) => !e.arquivado);
  const idsAtivos = new Set(ativos.map((e) => e.id));

  // Visitas só de clientes ativos (arquivado não infla o painel).
  const visitasAtivas = entrada.visitas.filter((v) => idsAtivos.has(v.estabId));
  const visitasMes = visitasAtivas.filter(
    (v) => v.data.slice(0, 7) === competenciaAtual
  );
  const comVisita30d = new Set(
    visitasAtivas
      .filter(
        (v) =>
          v.status === 'Concluída' &&
          diasEntre(v.data, hoje) >= 0 &&
          diasEntre(v.data, hoje) <= 30
      )
      .map((v) => v.estabId)
  );

  // NC abertas/fechadas: mesma definição do §58/§59 (não duplicar regra).
  const resumo = resumoNaoConformidades(
    visitasAtivas,
    entrada.exigencias.filter((e) => idsAtivos.has(e.estabId)),
    undefined,
    entrada.casos,
    entrada.verificacoesEficacia
  );
  // Prazo das abertas: NC de visita não fechada (eficaz) + exigência
  // não encerrada, pelo prazo registrado de cada uma.
  let prazoVencido = 0;
  let prazoVencendo7d = 0;
  let dentroDoPrazo = 0;
  let semPrazo = 0;
  const classificarPrazo = (prazo: string | null | undefined) => {
    if (!prazo) {
      semPrazo += 1;
      return;
    }
    const dias = diasEntre(hoje, prazo);
    if (dias < 0) prazoVencido += 1;
    else if (dias <= 7) prazoVencendo7d += 1;
    else dentroDoPrazo += 1;
  };
  for (const visita of visitasAtivas) {
    for (const nc of visita.ncs) {
      if (
        statusEficaciaNc(nc, visita.data, entrada.verificacoesEficacia ?? [], hoje) ===
        'eficaz'
      ) {
        continue;
      }
      classificarPrazo(nc.prazo);
    }
  }
  for (const exigencia of entrada.exigencias) {
    if (!idsAtivos.has(exigencia.estabId)) continue;
    if (exigencia.status === 'encerrada') continue;
    classificarPrazo(exigencia.prazo);
  }
  const abertasComPrazo = prazoVencido + prazoVencendo7d + dentroDoPrazo;

  // Documentos vencendo: anexos + checklist (≠ n.a.) + alvará do
  // cadastro, só clientes ativos. Buckets exclusivos.
  const validades: string[] = [];
  for (const anexo of entrada.anexos) {
    if (idsAtivos.has(anexo.estabId) && anexo.validade) validades.push(anexo.validade);
  }
  for (const item of entrada.checklist) {
    if (idsAtivos.has(item.estabId) && item.validade && item.status !== 'n.a.') {
      validades.push(item.validade);
    }
  }
  for (const estab of ativos) {
    if (estab.alvaraValidade) validades.push(estab.alvaraValidade);
  }
  let vencidos = 0;
  let vencendo30d = 0;
  let vencendo60d = 0;
  for (const validade of validades) {
    const dias = diasEntre(hoje, validade);
    if (dias < 0) vencidos += 1;
    else if (dias <= 30) vencendo30d += 1;
    else if (dias <= 60) vencendo60d += 1;
  }

  // Receita: recorrente = gerado de contrato (origem/competência).
  const receber = entrada.financeiro.filter(
    (f) => f.tipo === 'receber' && idsAtivos.has(f.estabId)
  );
  const recorrenteMesItens = receber.filter(
    (f) =>
      (f.origemContratoId || f.competencia) &&
      (f.competencia ?? f.vencimento?.slice(0, 7)) === competenciaAtual
  );
  const soma = (itens: Financeiro[]) =>
    arred2(itens.reduce((s, f) => s + f.valor, 0));
  const recorrenteMes = soma(recorrenteMesItens);
  const recebidoMes = soma(
    receber.filter((f) => f.pago && f.pagoEm?.slice(0, 7) === competenciaAtual)
  );
  const aReceberVencido = soma(
    receber.filter((f) => !f.pago && f.vencimento && f.vencimento < hoje)
  );

  return {
    referencia: hoje,
    competenciaAtual,
    clientes: {
      ativos: ativos.length,
      arquivados: entrada.estabs.length - ativos.length,
      novosNoMes: ativos.filter(
        (e) => e.criadoEm?.slice(0, 7) === competenciaAtual
      ).length,
    },
    visitas: {
      mesAtual: visitasMes.length,
      mesAnterior: visitasAtivas.filter(
        (v) => v.data.slice(0, 7) === compAnterior
      ).length,
      concluidasMesAtual: visitasMes.filter((v) => v.status === 'Concluída')
        .length,
      ativosSemVisita30d: ativos.filter((e) => !comVisita30d.has(e.id)).length,
    },
    nc: {
      abertas: resumo.abertas,
      fechadas: resumo.fechadas,
      prazoVencido,
      prazoVencendo7d,
      dentroDoPrazo,
      semPrazo,
      pctVencidasEntreComPrazo:
        abertasComPrazo === 0
          ? null
          : Math.round((prazoVencido / abertasComPrazo) * 100),
    },
    documentos: {
      vencidos,
      vencendo30d,
      vencendo60d,
      baseComValidade: validades.length,
    },
    receita: {
      recorrenteMes,
      recorrenteRecebidoMes: soma(recorrenteMesItens.filter((f) => f.pago)),
      recorrenteAbertoMes: soma(recorrenteMesItens.filter((f) => !f.pago)),
      contratosRecorrentesMes: new Set(
        recorrenteMesItens.map((f) => f.origemContratoId ?? f.estabId)
      ).size,
      recebidoMes,
      aReceberVencido,
      ticketRecorrentePorClienteAtivo:
        ativos.length === 0 ? null : arred2(recorrenteMes / ativos.length),
    },
  };
}

export function formatarReais(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}
