// Onda §62, frente C (item 5) — ação primária dos alertas da Início.
//
// No teste como usuária (§61), a Início "só alerta, não resolve": cada
// cartão exigia abrir item a item, sem ação sugerida. Esta lógica pura
// mapeia cada tipo de alerta que a Início já mostra para a ação primária
// sugerida { rotulo, destino }, com destinos como união discriminada
// mapeável SOMENTE aos callbacks que a InicioPage já recebe
// (onOpenClient, onOpenExigencia, onOpenRnc, onNavigate).
//
// Regra de permanência: NÃO existe botão "dispensar/visto" nem estado
// local de "oculto". Os alertas são derivados dos dados a cada render;
// o cartão/linha só some quando o registro muda de estado (documento
// renovado, exigência encerrada, verificação registrada, norma
// revisada). Ver um alerta nunca o esconde.

/** Alertas que a Início já mostra, com os ids necessários ao destino. */
export type AlertaInicio =
  | {
      tipo: 'validade-anexo';
      estabId: string;
      status: 'vencido' | 'vencendo';
    }
  | {
      tipo: 'validade-checklist';
      estabId: string;
      status: 'vencido' | 'vencendo';
    }
  | {
      tipo: 'exigencia-prazo';
      exigenciaId: string;
      status: 'vencido' | 'vence_hoje' | 'vencendo';
    }
  | {
      tipo: 'verificacao-eficacia';
      visitaId: string;
      ncId: string;
      estado: 'vencida' | 'vencendo';
    }
  | {
      // §74 A3: prazo da ação corretiva da NC vencido/vencendo.
      tipo: 'nc-prazo';
      visitaId: string;
      ncId: string;
      estado: 'vencido' | 'vencendo';
    }
  | {
      // §74 A6: ART vencida/vencendo (60 dias).
      tipo: 'art-vencendo';
      artId: string;
      estado: 'vencida' | 'vencendo';
    }
  | {
      tipo: 'verificacao-normas';
      motivo: 'mudanca-pendente' | 'falha' | 'atraso' | 'nunca-verificado';
    };

/**
 * Destino da ação primária — união discriminada mapeável aos callbacks
 * existentes da InicioPage:
 * - 'abrir-cliente'   → onOpenClient(estabId, aba)
 * - 'abrir-exigencia' → onOpenExigencia(exigenciaId)
 * - 'abrir-rnc'       → onOpenRnc(visita, nc) (objetos resolvidos na página)
 * - 'navegar'         → onNavigate(secao)
 */
export type DestinoAcaoPrimaria =
  | { acao: 'abrir-cliente'; estabId: string; aba: 'checklist' }
  | { acao: 'abrir-exigencia'; exigenciaId: string }
  | { acao: 'abrir-rnc'; visitaId: string; ncId: string }
  | { acao: 'navegar'; secao: 'legislacao' | 'arts' };

export interface AcaoPrimaria {
  rotulo: string;
  destino: DestinoAcaoPrimaria;
}

/**
 * Ação primária sugerida para um alerta da Início.
 *
 * Decisão: vencido e vencendo têm o MESMO rótulo e destino — a ação que
 * resolve é a mesma (renovar, atualizar, responder, registrar); a
 * urgência já está declarada no selo/prazo da linha, não precisa mudar
 * o verbo do botão.
 */
export function acaoPrimariaDoAlerta(alerta: AlertaInicio): AcaoPrimaria {
  switch (alerta.tipo) {
    case 'validade-anexo':
      // Renovar = anexar o documento novo: abre o cliente na aba
      // checklist, onde ela anexa. Visualizar o anexo atual (olho)
      // continua como ação secundária na linha.
      return {
        rotulo: 'Renovar documento',
        destino: { acao: 'abrir-cliente', estabId: alerta.estabId, aba: 'checklist' },
      };
    case 'validade-checklist':
      return {
        rotulo: 'Atualizar checklist',
        destino: { acao: 'abrir-cliente', estabId: alerta.estabId, aba: 'checklist' },
      };
    case 'exigencia-prazo':
      return {
        rotulo: 'Responder exigência',
        destino: { acao: 'abrir-exigencia', exigenciaId: alerta.exigenciaId },
      };
    case 'verificacao-eficacia':
      return {
        rotulo: 'Registrar verificação',
        destino: { acao: 'abrir-rnc', visitaId: alerta.visitaId, ncId: alerta.ncId },
      };
    case 'nc-prazo':
      return {
        rotulo: 'Cobrar ação corretiva',
        destino: { acao: 'abrir-rnc', visitaId: alerta.visitaId, ncId: alerta.ncId },
      };
    case 'art-vencendo':
      return {
        rotulo: 'Renovar ART',
        destino: { acao: 'navegar', secao: 'arts' },
      };
    case 'verificacao-normas':
      // Um botão primário por cartão (não repetido por linha): qualquer
      // motivo (mudança pendente, falha, atraso, nunca verificado) se
      // resolve revisando as normas na página de Legislação.
      return {
        rotulo: 'Revisar normas',
        destino: { acao: 'navegar', secao: 'legislacao' },
      };
  }
}
