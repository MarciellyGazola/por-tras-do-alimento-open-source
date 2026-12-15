// Onda §79 (frente A) — painel de alertas de vencimento por cliente.
// Mensagens prontas (alertaClienteLogic) para a RT revisar e enviar:
// copiar, abrir WhatsApp pré-preenchido ou abrir e-mail
// pré-preenchido. NUNCA envio automático — o clique é dela, e o
// texto continua editável no aplicativo de destino.

import { useState } from 'react';
import { AlertTriangle, ArrowRight, Check, Copy, Mail, MessageCircle } from 'lucide-react';
import type { AlertaClienteMensagem } from '../services/alertaClienteLogic';
import {
  acaoParaVencimento,
  type AcaoSugerida,
} from '../services/alertaRotaLogic';
import { formatDateBR } from '../utils/date';

export interface AlertaClientePanelProps {
  alertas: AlertaClienteMensagem[];
  /** Aviso opcional ao copiar (ex.: toast da página). */
  onCopiar?: (alerta: AlertaClienteMensagem) => void;
  /** §98 — rota de ação de 1 clique por item (destino seção/cliente).
   *  Sem este callback, nenhum botão de ação aparece. */
  onAcao?: (acao: AcaoSugerida) => void;
}

export function AlertaClientePanel({ alertas, onCopiar, onAcao }: AlertaClientePanelProps) {
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  const copiar = async (alerta: AlertaClienteMensagem) => {
    try {
      await navigator.clipboard.writeText(alerta.mensagemWhatsapp);
      setCopiadoId(alerta.estabId);
      onCopiar?.(alerta);
      window.setTimeout(() => setCopiadoId(null), 2000);
    } catch {
      setCopiadoId(null);
    }
  };

  if (alertas.length === 0) {
    return (
      <p className="text-sm text-[#6E5E52] bg-[#FAF7F1] border border-[#E8D5CC] rounded-lg px-4 py-3">
        Nenhum vencimento próximo para avisar aos clientes.
      </p>
    );
  }

  return (
    <section aria-labelledby="alerta-cliente-titulo" className="space-y-3">
      <div>
        <h2 id="alerta-cliente-titulo" className="text-xl font-semibold text-[#1B3A2E]">
          Avisar clientes sobre vencimentos
        </h2>
        <p className="text-sm text-[#6E5E52]">
          Mensagem pronta por cliente. Revise antes de enviar — nada é
          enviado automaticamente.
        </p>
      </div>

      {alertas.map((alerta) => (
        <article
          key={alerta.estabId}
          className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] px-4 py-4 space-y-3"
        >
          <header className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-[#1B3A2E]">{alerta.clienteNome}</h3>
            {alerta.vencidos > 0 && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#8F2D2D] bg-[#F7E8E6] border border-[#D8B4B0] rounded-full px-2 py-0.5">
                <AlertTriangle className="w-3 h-3" />
                {alerta.vencidos} vencido(s)
              </span>
            )}
            {alerta.vencendo > 0 && (
              <span className="text-xs font-medium text-[#8A5641] bg-[#F6ECE6] border border-[#CDA08C] rounded-full px-2 py-0.5">
                {alerta.vencendo} vencendo
              </span>
            )}
          </header>

          <ul className="text-sm space-y-1">
            {alerta.itens.map((item) => {
              const acao = acaoParaVencimento(item);
              return (
                <li
                  key={`${item.categoria}-${item.data}-${item.rotulo}`}
                  className={`flex flex-wrap items-center gap-x-3 gap-y-1 ${
                    item.estado === 'vencido' ? 'text-[#8F2D2D]' : 'text-[#1B3A2E]'
                  }`}
                >
                  <span>
                    {item.rotulo} — {formatDateBR(item.data)}
                    {item.dias < 0
                      ? ` (vencido há ${Math.abs(item.dias)} dia(s))`
                      : item.dias === 0
                        ? ' (hoje)'
                        : ` (em ${item.dias} dia(s))`}
                  </span>
                  {onAcao && (
                    <button
                      type="button"
                      onClick={() => onAcao(acao)}
                      title={acao.motivo}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap"
                    >
                      <span>{acao.rotulo}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          <details className="text-sm">
            <summary className="cursor-pointer text-[#2F5240] font-medium">
              Ver mensagem pronta
            </summary>
            <pre className="mt-2 whitespace-pre-wrap rounded-md bg-white/60 border border-[#E8D5CC] px-3 py-3 text-[#1B3A2E]">
              {alerta.mensagemWhatsapp}
            </pre>
          </details>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => copiar(alerta)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-md border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6] transition-colors"
            >
              {copiadoId === alerta.estabId ? (
                <Check className="w-4 h-4" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              {copiadoId === alerta.estabId ? 'Copiado' : 'Copiar mensagem'}
            </button>
            {alerta.linkWhatsapp && (
              <a
                href={alerta.linkWhatsapp}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Abrir WhatsApp
              </a>
            )}
            {alerta.linkEmail && (
              <a
                href={alerta.linkEmail}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors"
              >
                <Mail className="w-4 h-4" />
                Abrir e-mail
              </a>
            )}
            {!alerta.linkWhatsapp && !alerta.linkEmail && (
              <span className="text-xs text-[#8C7B6E] self-center">
                Sem telefone/e-mail reconhecível no cadastro — copie a
                mensagem para enviar.
              </span>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}
