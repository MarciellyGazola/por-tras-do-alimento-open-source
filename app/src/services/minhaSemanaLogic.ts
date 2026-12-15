// Onda §79 (frente A) — painel "minha semana".
//
// Agrega os próximos 7 dias a partir de hoje (hoje + 6, janela
// inclusiva de 7 dias) numa lista única por dia: agenda, visitas,
// prazos de NC e de exigência, auditorias (campo/relatório/plano de
// ação), contas a receber e vencimentos (alvará/ASO/calibração/ART
// via alertaClienteLogic). Itens abertos já vencidos não somem:
// entram numa seção "atrasados" destacada, do mais antigo ao mais
// recente. Sem modo concurso (vetado pela Marci) e sem dispensar:
// tudo é derivado dos dados a cada render, padrão §74.
//
// Lógica pura: hoje injetado, nenhum acesso a banco/rede.

import type {
  Agenda,
  Art,
  Auditoria,
  Estab,
  Exigencia,
  Financeiro,
  OperacaoRegistro,
  Visita,
} from '../types/domain';
import { ACHADO_SEVERIDADE_LABEL } from '../types/domain';
import { coletarVencimentosCliente } from './alertaClienteLogic';
import { statusEfetivoPlano } from './planoAcaoLogic';
import { diasAte } from './operacaoLogic';

export type TipoItemSemana =
  | 'agenda'
  | 'visita'
  | 'nc'
  | 'exigencia'
  | 'auditoria'
  | 'receber'
  | 'vencimento';

export interface ItemSemana {
  /** Id estável p/ a UI (origem + registro). */
  id: string;
  tipo: TipoItemSemana;
  titulo: string;
  detalhe: string | null;
  data: string; // YYYY-MM-DD
  /** Dias a partir de hoje; negativo = atrasado. */
  dias: number;
  atrasado: boolean;
  /** Hoje ou atrasado — destaque visual na página. */
  urgente: boolean;
  estabId: string | null;
  clienteNome: string | null;
  /** Só contas a receber. */
  valor: number | null;
  /** Hora HH:MM quando houver (agenda). */
  hora: string | null;
}

export interface FontesMinhaSemana {
  estabs: Estab[];
  agenda?: Agenda[];
  visitas?: Visita[];
  exigencias?: Exigencia[];
  auditorias?: Auditoria[];
  financeiro?: Financeiro[];
  operacao?: OperacaoRegistro[];
  arts?: Art[];
  /** NCs fechadas (verificação eficaz §59) — fora dos prazos. */
  ncIdsFechadas?: Iterable<string>;
}

export interface DiaSemana {
  data: string; // YYYY-MM-DD
  itens: ItemSemana[];
}

export interface MinhaSemana {
  hoje: string;
  /** Último dia da janela (hoje + 6). */
  fim: string;
  atrasados: ItemSemana[];
  dias: DiaSemana[];
  resumo: {
    totalAtrasados: number;
    totalSemana: number;
    visitas: number;
    auditorias: number;
    prazos: number;
    receberSemana: number;
    receberAtrasado: number;
  };
}

export const DIAS_JANELA_SEMANA = 7;

function somarDiasISO(dataISO: string, dias: number): string {
  const base = Date.parse(`${dataISO}T00:00:00Z`);
  if (Number.isNaN(base)) return dataISO;
  return new Date(base + dias * 86_400_000).toISOString().slice(0, 10);
}

const PESO_TIPO: Record<TipoItemSemana, number> = {
  auditoria: 0,
  visita: 1,
  agenda: 2,
  exigencia: 3,
  nc: 4,
  vencimento: 5,
  receber: 6,
};

function ordenar(itens: ItemSemana[]): ItemSemana[] {
  return itens.sort(
    (a, b) =>
      a.dias - b.dias ||
      (a.hora ?? '99:99').localeCompare(b.hora ?? '99:99') ||
      PESO_TIPO[a.tipo] - PESO_TIPO[b.tipo] ||
      a.titulo.localeCompare(b.titulo, 'pt-BR')
  );
}

export function montarMinhaSemana(
  fontes: FontesMinhaSemana,
  hojeISO: string
): MinhaSemana {
  const fim = somarDiasISO(hojeISO, DIAS_JANELA_SEMANA - 1);
  const clientes = new Map(fontes.estabs.map((e) => [e.id, e]));
  const nomeCliente = (estabId: string | null) =>
    estabId ? (clientes.get(estabId)?.nome ?? null) : null;
  const clienteAtivo = (estabId: string | null) =>
    estabId === null || clientes.get(estabId)?.arquivado !== true;

  const todos: ItemSemana[] = [];
  const empurrar = (
    item: Omit<ItemSemana, 'dias' | 'atrasado' | 'urgente'>,
    incluirAtrasado: boolean
  ) => {
    const dias = diasAte(item.data, hojeISO);
    if (dias === null) return;
    if (dias >= DIAS_JANELA_SEMANA) return;
    if (dias < 0 && !incluirAtrasado) return;
    todos.push({
      ...item,
      dias,
      atrasado: dias < 0,
      urgente: dias <= 0,
    });
  };

  // Agenda: compromisso não feito; atrasado continua visível.
  for (const agenda of fontes.agenda ?? []) {
    if (agenda.feito) continue;
    empurrar(
      {
        id: `agenda:${agenda.id}`,
        tipo: 'agenda',
        titulo: agenda.titulo,
        detalhe: agenda.area,
        data: agenda.dia,
        estabId: null,
        clienteNome: null,
        valor: null,
        hora: agenda.inicio,
      },
      true
    );
  }

  // Visitas: só as da janela (visita passada é histórico, não atraso).
  for (const visita of fontes.visitas ?? []) {
    if (!clienteAtivo(visita.estabId)) continue;
    empurrar(
      {
        id: `visita:${visita.id}`,
        tipo: 'visita',
        titulo: `Visita ${visita.tipo.toLowerCase()}`,
        detalhe: visita.status === 'Rascunho' ? 'Rascunho' : null,
        data: visita.data,
        estabId: visita.estabId,
        clienteNome: nomeCliente(visita.estabId),
        valor: null,
        hora: null,
      },
      false
    );
  }

  // Prazos de NC (ação corretiva) — abertos, atrasado destaca.
  const fechadas = new Set(fontes.ncIdsFechadas ?? []);
  for (const visita of fontes.visitas ?? []) {
    if (!clienteAtivo(visita.estabId)) continue;
    for (const nc of visita.ncs) {
      if (!nc.prazo || fechadas.has(nc.id)) continue;
      // Onda 3: verificada não cobra; aguardando verificação cobra na verificação, não no prazo da ação.
      const plano = statusEfetivoPlano(nc, visita.data);
      if (plano === 'verificada-eficaz' || plano === 'aguardando-verificacao') continue;
      empurrar(
        {
          id: `nc:${nc.id}`,
          tipo: 'nc',
          titulo: `Prazo NC (${nc.setor})`,
          detalhe: nc.descricao,
          data: nc.prazo,
          estabId: visita.estabId,
          clienteNome: nomeCliente(visita.estabId),
          valor: null,
          hora: null,
        },
        true
      );
    }
  }

  // Exigências abertas com prazo.
  for (const exigencia of fontes.exigencias ?? []) {
    if (exigencia.status === 'encerrada' || !exigencia.prazo) continue;
    if (!clienteAtivo(exigencia.estabId)) continue;
    empurrar(
      {
        id: `exigencia:${exigencia.id}`,
        tipo: 'exigencia',
        titulo: 'Prazo de exigência',
        detalhe: exigencia.titulo?.trim() || exigencia.numero?.trim() || null,
        data: exigencia.prazo,
        estabId: exigencia.estabId,
        clienteNome: nomeCliente(exigencia.estabId),
        valor: null,
        hora: null,
      },
      true
    );
  }

  // Auditorias: campo (agendada), relatório (em curso) e plano de ação.
  for (const auditoria of fontes.auditorias ?? []) {
    if (!auditoria.ativo || auditoria.status === 'concluida') continue;
    const base = {
      tipo: 'auditoria' as const,
      estabId: auditoria.estabId,
      clienteNome: auditoria.auditadoNome,
      valor: null,
      hora: null,
    };
    if (auditoria.status === 'agendada' && auditoria.dataCampo) {
      empurrar(
        {
          ...base,
          id: `auditoria-campo:${auditoria.id}`,
          titulo: 'Auditoria em campo',
          detalhe: auditoria.esquema,
          data: auditoria.dataCampo,
        },
        true
      );
    }
    if (
      (auditoria.status === 'em-campo' || auditoria.status === 'relatorio') &&
      auditoria.dataRelatorio
    ) {
      empurrar(
        {
          ...base,
          id: `auditoria-relatorio:${auditoria.id}`,
          titulo: 'Entrega do relatório de auditoria',
          detalhe: auditoria.esquema,
          data: auditoria.dataRelatorio,
        },
        true
      );
    }
    for (const achado of auditoria.achados) {
      if (!achado.prazoPlanoAcao || achado.status === 'verificado-eficaz') {
        continue;
      }
      empurrar(
        {
          ...base,
          id: `auditoria-achado:${auditoria.id}:${achado.descricao}`,
          titulo: `Plano de ação (${ACHADO_SEVERIDADE_LABEL[achado.severidade].toLowerCase()})`,
          detalhe: achado.descricao,
          data: achado.prazoPlanoAcao,
        },
        true
      );
    }
  }

  // Contas a receber em aberto (pagar não entra no painel da semana).
  for (const lancamento of fontes.financeiro ?? []) {
    if (lancamento.tipo !== 'receber' || lancamento.pago) continue;
    if (!lancamento.vencimento) continue;
    if (!clienteAtivo(lancamento.estabId)) continue;
    empurrar(
      {
        id: `receber:${lancamento.id}`,
        tipo: 'receber',
        titulo: 'Conta a receber',
        detalhe: lancamento.descricao,
        data: lancamento.vencimento,
        estabId: lancamento.estabId,
        clienteNome: nomeCliente(lancamento.estabId),
        valor: lancamento.valor,
        hora: null,
      },
      true
    );
  }

  // Vencimentos documentais/operacionais (sem NC/exigência: já acima).
  const vencimentos = coletarVencimentosCliente(
    {
      estabs: fontes.estabs,
      operacao: fontes.operacao,
      arts: fontes.arts,
    },
    hojeISO,
    {
      janelaDias: DIAS_JANELA_SEMANA - 1,
      categorias: ['alvara', 'aso', 'capacitacao', 'calibracao', 'art'],
    }
  );
  for (const vencimento of vencimentos) {
    empurrar(
      {
        id: `vencimento:${vencimento.estabId}:${vencimento.categoria}:${vencimento.data}:${vencimento.rotulo}`,
        tipo: 'vencimento',
        titulo: vencimento.rotulo,
        detalhe: null,
        data: vencimento.data,
        estabId: vencimento.estabId,
        clienteNome: vencimento.clienteNome,
        valor: null,
        hora: null,
      },
      true
    );
  }

  const atrasados = ordenar(todos.filter((i) => i.atrasado));
  const daSemana = todos.filter((i) => !i.atrasado);
  const dias: DiaSemana[] = Array.from(
    { length: DIAS_JANELA_SEMANA },
    (_, indice) => {
      const data = somarDiasISO(hojeISO, indice);
      return {
        data,
        itens: ordenar(daSemana.filter((i) => i.data === data)),
      };
    }
  );

  const somaReceber = (itens: ItemSemana[]) =>
    Math.round(
      itens
        .filter((i) => i.tipo === 'receber')
        .reduce((acc, i) => acc + (i.valor ?? 0), 0) * 100
    ) / 100;

  return {
    hoje: hojeISO,
    fim,
    atrasados,
    dias,
    resumo: {
      totalAtrasados: atrasados.length,
      totalSemana: daSemana.length,
      visitas: daSemana.filter((i) => i.tipo === 'visita').length,
      auditorias: daSemana.filter((i) => i.tipo === 'auditoria').length,
      prazos: [...atrasados, ...daSemana].filter(
        (i) => i.tipo === 'nc' || i.tipo === 'exigencia'
      ).length,
      receberSemana: somaReceber(daSemana),
      receberAtrasado: somaReceber(atrasados),
    },
  };
}
