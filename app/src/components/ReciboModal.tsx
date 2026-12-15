import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { Estab, Financeiro } from '../types/domain';
import { formatDateBR } from '../utils/date';
import { formatarValorBRL } from '../services/financeiroLogic';

interface ReciboModalProps {
  open: boolean;
  lancamento: Financeiro | null;
  estab: Estab | null;
  onClose: () => void;
}

/**
 * Visualização do recibo (CONTRATO §3.4) — RASCUNHO.
 * Só é exibido para lançamento pago com número de recibo.
 * Auditoria de UX (A4, 10/12/2026): enquanto os dados do emitente
 * estiverem "a confirmar com o contador", o documento sai carimbado
 * como RASCUNHO, SEM o número sequencial e SEM botão Imprimir — o
 * número sequencial só existe no recibo válido.
 * PERGUNTA PARA A MARCI (não improvisado): o número continua sendo
 * reservado/consumido ao marcar como recebido (invariante do
 * repositório — o contador nunca diminui nem reutiliza). Para de
 * fato não consumir número num rascunho, falta um passo de
 * confirmação dos dados do emitente antes da numeração — decisão
 * dela (e do contador).
 */
export function ReciboModal({ open, lancamento, estab, onClose }: ReciboModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || !lancamento) return null;

  const pagadorNome = estab?.razao ?? estab?.nome ?? 'Pagador não identificado';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recibo-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <h2 id="recibo-title" className="text-xl font-semibold text-[#1B3A2E]">
            Recibo — rascunho
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar recibo"
            className="p-2 text-[#8C7B6E] hover:text-[#1A1A18] rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-5">
          {/* Aviso do contador — CONTRATO §3.4 */}
          <div
            role="note"
            className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#7D4D39] flex items-start gap-3"
          >
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#B07A63]" />
            <p>
              <strong className="text-[#1B3A2E]">
                Rascunho — conferir com o contador
              </strong>{' '}
              — este recibo NÃO é um documento válido para uso real. O
              número sequencial só aparece no recibo válido, após a
              confirmação dos dados do emitente.
            </p>
          </div>

          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-6 space-y-4 text-sm text-[#1A1A18]">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E8D5CC]">
              <div>
                <p className="text-2xl font-semibold text-[#1B3A2E]">Recibo</p>
                <p className="mt-1 inline-block px-2 py-0.5 rounded border-2 border-[#B07A63] text-xs font-bold uppercase tracking-wide text-[#B07A63]">
                  Rascunho — conferir com o contador
                </p>
              </div>
              <p className="text-xs text-[#8C7B6E] tabular-nums">
                Data do recebimento: {formatDateBR(lancamento.pagoEm)}
              </p>
            </div>

            <dl className="space-y-3">
              <div>
                <dt className="text-xs font-medium text-[#8C7B6E]">Emitente</dt>
                <dd className="mt-0.5">
                  Marcielly Borba Gazola — Médica Veterinária, CRMV-RS 25.629
                </dd>
                <dd className="mt-0.5 text-[#6E5E52]">
                  CPF/CNPJ do emitente: a confirmar com o contador
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-[#8C7B6E]">Pagador</dt>
                <dd className="mt-0.5">{pagadorNome}</dd>
                <dd className="mt-0.5 text-[#6E5E52]">
                  CPF/CNPJ do pagador:{' '}
                  {lancamento.cpfCnpjPagador ?? 'não informado'}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-[#8C7B6E]">Descrição</dt>
                <dd className="mt-0.5">{lancamento.descricao}</dd>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E8D5CC]">
                <div>
                  <dt className="text-xs font-medium text-[#8C7B6E]">Valor</dt>
                  <dd className="mt-0.5 text-2xl font-semibold tabular-nums text-[#1B3A2E]">
                    {formatarValorBRL(lancamento.valor)}
                  </dd>
                </div>
                {lancamento.formaPagamento && (
                  <div className="text-right">
                    <dt className="text-xs font-medium text-[#8C7B6E]">
                      Forma de pagamento
                    </dt>
                    <dd className="mt-0.5">{lancamento.formaPagamento}</dd>
                  </div>
                )}
              </div>
            </dl>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#E8D5CC] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap shrink-0"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
