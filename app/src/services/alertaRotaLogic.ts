// Onda §98 (consenso §96/§97) — alertas com rota de ação de 1 clique
// + dead-man switch da vigilância (36h).
//
// Lógica pura sobre o que já existe:
//   - alertaClienteLogic (vencimentos por cliente, §79);
//   - vigilanciaLogic (fila a conferir / rota de adequação, §81);
//   - legislacaoLogic.alertaJobAtrasado (limite de 36h, §29 Q9).
//
// Cada alerta ganha UMA ação sugerida com destino clicável (seção ou
// cliente/aba) — a UI só executa o destino nos callbacks que já tem.
// Nada é enviado, aplicado ou dispensado aqui: ver o alerta nunca o
// esconde; ele some quando o registro muda de estado.
//
// Dead-man: se a última verificação da vigilância tem mais de 36h
// (ou nunca houve), o alerta é CRÍTICO — silêncio da vigilância não
// significa "nada mudou", significa que ninguém conferiu.

import type { Verificacao } from '../types/domain';
import type {
  CategoriaVencimentoCliente,
  VencimentoCliente,
} from './alertaClienteLogic';
import type { ItemFilaAConferir, RotaAdequacao } from './vigilanciaLogic';
import { alertaJobAtrasado, LIMITE_VERIFICACAO_HORAS } from './legislacaoLogic';

/**
 * Destino da ação de 1 clique — mapeável aos callbacks existentes:
 * - 'abrir-cliente' → handleOpenClient(estabId, aba)
 * - 'navegar'       → handleNavigate(secao)
 */
export type DestinoRotaAcao =
  | {
      acao: 'abrir-cliente';
      estabId: string;
      aba: 'resumo' | 'visitas' | 'documentos' | 'operacao' | 'treinamentos';
    }
  | { acao: 'navegar'; secao: 'legislacao' | 'arts' | 'exigencias' | 'operacao' };

export interface AcaoSugerida {
  /** Verbo curto do botão (1 clique). */
  rotulo: string;
  /** Por que esta é a ação — uma frase, sem inventar dado. */
  motivo: string;
  destino: DestinoRotaAcao;
  prioridade: 'critica' | 'alta' | 'normal';
}

// ---------------------------------------------------------------------------
// Vencimento do cliente (§79) → ação sugerida
// ---------------------------------------------------------------------------

const ROTA_POR_CATEGORIA: Record<
  CategoriaVencimentoCliente,
  { rotulo: string; destino: (estabId: string) => DestinoRotaAcao }
> = {
  alvara: {
    rotulo: 'Abrir documentos do cliente',
    destino: (estabId) => ({ acao: 'abrir-cliente', estabId, aba: 'documentos' }),
  },
  aso: {
    rotulo: 'Abrir operação do cliente',
    destino: (estabId) => ({ acao: 'abrir-cliente', estabId, aba: 'operacao' }),
  },
  capacitacao: {
    rotulo: 'Abrir treinamentos do cliente',
    destino: (estabId) => ({ acao: 'abrir-cliente', estabId, aba: 'treinamentos' }),
  },
  calibracao: {
    rotulo: 'Abrir operação do cliente',
    destino: (estabId) => ({ acao: 'abrir-cliente', estabId, aba: 'operacao' }),
  },
  art: {
    rotulo: 'Renovar ART',
    destino: () => ({ acao: 'navegar', secao: 'arts' }),
  },
  exigencia: {
    rotulo: 'Responder exigência',
    destino: () => ({ acao: 'navegar', secao: 'exigencias' }),
  },
  nc: {
    rotulo: 'Abrir visitas/NCs do cliente',
    destino: (estabId) => ({ acao: 'abrir-cliente', estabId, aba: 'visitas' }),
  },
};

/** Ação de 1 clique para um vencimento do cliente. Vencido = alta. */
export function acaoParaVencimento(item: VencimentoCliente): AcaoSugerida {
  const rota = ROTA_POR_CATEGORIA[item.categoria];
  return {
    rotulo: rota.rotulo,
    motivo:
      item.estado === 'vencido'
        ? `${item.rotulo} venceu há ${Math.abs(item.dias)} dia(s) — resolver no destino.`
        : item.dias === 0
          ? `${item.rotulo} vence hoje — resolver no destino.`
          : `${item.rotulo} vence em ${item.dias} dia(s) — adiantar no destino.`,
    destino: rota.destino(item.estabId),
    prioridade: item.estado === 'vencido' ? 'alta' : 'normal',
  };
}

// ---------------------------------------------------------------------------
// Vigilância (§81) → ação sugerida
// ---------------------------------------------------------------------------

/** Item da fila a conferir → conferir na Legislação (fonte oficial). */
export function acaoParaItemFila(item: ItemFilaAConferir): AcaoSugerida {
  return {
    rotulo: 'Conferir na Legislação',
    motivo: item.motivo,
    destino: { acao: 'navegar', secao: 'legislacao' },
    prioridade: 'alta',
  };
}

/**
 * Rota de adequação de um cliente → abrir o cliente (resumo/dossiê).
 * Cliente incerto não vira "afetado": a ação é confirmar o escopo.
 */
export function acaoParaRotaCliente(
  estabId: string,
  rota: RotaAdequacao
): AcaoSugerida {
  if (rota.incerto && !rota.afetado) {
    return {
      rotulo: 'Confirmar escopo na Legislação',
      motivo:
        'Escopo da norma ainda não registrado — confirmar se alcança este cliente antes de avisar.',
      destino: { acao: 'navegar', secao: 'legislacao' },
      prioridade: 'normal',
    };
  }
  return {
    rotulo: 'Abrir cliente afetado',
    motivo:
      rota.passos[0] ??
      'Cliente no escopo registrado da norma — ver rota de adequação.',
    destino: { acao: 'abrir-cliente', estabId, aba: 'resumo' },
    prioridade: 'alta',
  };
}

// ---------------------------------------------------------------------------
// Dead-man switch da vigilância (36h)
// ---------------------------------------------------------------------------

export interface AlertaDeadMan {
  severidade: 'critica';
  /** Horas desde a última verificação; null = nunca verificou. */
  horasDesdeUltima: number | null;
  nuncaVerificado: boolean;
  limiteHoras: number;
  mensagem: string;
  acao: AcaoSugerida;
}

/**
 * Dead-man da vigilância: última verificação há mais de `limiteHoras`
 * (padrão 36h) — ou nenhuma verificação registrada — gera alerta
 * CRÍTICO com ação de 1 clique para a Legislação. Em dia (≤ limite,
 * inclusive na borda) devolve null. Reusa alertaJobAtrasado: a fonte
 * de verdade é o log de verificações, nunca uma flag armazenada.
 */
export function alertaDeadManVigilancia(
  verificacoes: Verificacao[],
  agora: Date,
  limiteHoras: number = LIMITE_VERIFICACAO_HORAS
): AlertaDeadMan | null {
  const atraso = alertaJobAtrasado(verificacoes, agora, limiteHoras);
  if (atraso === null) return null;
  const acao: AcaoSugerida = {
    rotulo: 'Verificar normas agora',
    motivo: 'A vigilância está silenciosa — conferir as fontes oficiais.',
    destino: { acao: 'navegar', secao: 'legislacao' },
    prioridade: 'critica',
  };
  if (atraso.nuncaVerificado) {
    return {
      severidade: 'critica',
      horasDesdeUltima: null,
      nuncaVerificado: true,
      limiteHoras,
      mensagem:
        'CRÍTICO — vigilância sem nenhuma verificação registrada. Silêncio não significa que nada mudou: ninguém conferiu.',
      acao,
    };
  }
  const horas = Math.floor(atraso.horasDesdeUltima);
  return {
    severidade: 'critica',
    horasDesdeUltima: atraso.horasDesdeUltima,
    nuncaVerificado: false,
    limiteHoras,
    mensagem: `CRÍTICO — vigilância silenciosa há ${horas}h (limite ${limiteHoras}h). Silêncio não significa que nada mudou: a última conferência foi há ${horas}h.`,
    acao,
  };
}
