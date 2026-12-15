import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  FolderOpen,
  PackageCheck,
  X,
} from 'lucide-react';
import type {
  Anexo,
  ChecklistItem,
  Estab,
  VerificacaoEficacia,
  Visita,
} from '../types/domain';
import { formatDateBR } from '../utils/date';
import { copiarTextoParaAreaTransferencia } from '../utils/copiarTexto';
import { montarPacotePosVisita } from '../services/pacotePosVisitaLogic';

// Onda 4 — pacote pós-visita em 1 clique: manifesto honesto do que
// está pronto/pendente, plano de ação com evidência, dossiê do
// cliente, texto copiável p/ o cliente, manifesto p/ baixar e o PDF
// do relatório. Nada é fingido: pendência aparece como pendência.

interface PacotePosVisitaModalProps {
  open: boolean;
  estab: Estab | null;
  visita: Visita | null;
  visitasCliente?: Visita[];
  anexos?: Anexo[];
  checklist?: ChecklistItem[];
  verificacoes?: VerificacaoEficacia[];
  onGeneratePdf: (visita: Visita, estab: Estab) => void;
  /** Abre o dossiê do cliente (aba visitas/documentos). */
  onOpenDossie?: (estabId: string) => void;
  onClose: () => void;
}

export function PacotePosVisitaModal({
  open,
  estab,
  visita,
  visitasCliente,
  anexos,
  checklist,
  verificacoes,
  onGeneratePdf,
  onOpenDossie,
  onClose,
}: PacotePosVisitaModalProps) {
  const [copiado, setCopiado] = useState<'cliente' | 'manifesto' | null>(null);
  const [erroCopia, setErroCopia] = useState<string | null>(null);

  const pacote = useMemo(
    () =>
      open && estab && visita
        ? montarPacotePosVisita({
            estab,
            visita,
            visitasCliente,
            anexos,
            checklist,
            verificacoes,
          })
        : null,
    [open, estab, visita, visitasCliente, anexos, checklist, verificacoes]
  );

  if (!open || !estab || !visita || !pacote) return null;

  const copiar = async (texto: string, qual: 'cliente' | 'manifesto') => {
    setErroCopia(null);
    try {
      await copiarTextoParaAreaTransferencia(texto);
      setCopiado(qual);
    } catch {
      setErroCopia('Não foi possível copiar — selecione o texto manualmente.');
    }
  };

  const baixarManifesto = () => {
    const blob = new Blob([pacote.manifestoTexto], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = pacote.nomeArquivoManifesto;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pacote-pos-visita-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#1A1A18]/65"
    >
      <div className="w-full max-w-3xl max-h-[92vh] rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E8D5CC] flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <PackageCheck className="w-5 h-5 text-[#1B3A2E] shrink-0" />
            <div className="min-w-0">
              <h2 id="pacote-pos-visita-title" className="text-xl font-semibold text-[#1B3A2E] truncate">
                Pacote pós-visita — {estab.nome}
              </h2>
              <p className="text-xs text-[#8C7B6E] truncate tabular-nums">
                {formatDateBR(visita.data)} · {visita.tipo} · {visita.status} · conformidade{' '}
                {pacote.conformidadePct.toFixed(1).replace('.', ',')}% (N/A fora do denominador) · {pacote.ncsRegistradas} NC(s) registrada(s)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar pacote pós-visita"
            className="p-2 rounded text-[#8C7B6E] hover:text-[#1A1A18] hover:bg-[#EFE4D6] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4 text-sm">
          <div
            className={`p-3 rounded-md border flex items-start gap-2 ${
              pacote.completo
                ? 'bg-[#EAF2EC] border-[#4A7A60] text-[#1B3A2E]'
                : 'bg-[#F6ECE6] border-[#CDA08C] text-[#5C4F44]'
            }`}
          >
            {pacote.completo ? (
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            )}
            <p>
              {pacote.completo
                ? 'Pacote completo: relatório, plano de ação e evidências sem pendência.'
                : `Pacote com ${pacote.pendencias.length} pendência(s) — dá para entregar o relatório, mas o plano de ação ainda cobra o que está abaixo.`}
            </p>
          </div>

          <ul className="divide-y divide-[#E8D5CC] rounded-lg border border-[#E8D5CC]">
            {pacote.itens.map((item) => (
              <li key={item.chave} className="p-3 flex items-start gap-2.5">
                {item.estado === 'pronto' ? (
                  <CheckCircle2 className="w-4 h-4 mt-0.5 text-[#4A7A60] shrink-0" />
                ) : item.estado === 'pendente' ? (
                  <AlertTriangle className="w-4 h-4 mt-0.5 text-[#8F2D2D] shrink-0" />
                ) : (
                  <span className="w-4 h-4 mt-0.5 text-center text-[#8C7B6E] shrink-0">—</span>
                )}
                <div className="min-w-0">
                  <p className="font-medium text-[#1A1A18]">
                    {item.titulo}{' '}
                    <span className="text-[11px] font-medium text-[#8C7B6E]">
                      {item.estado === 'pronto'
                        ? 'pronto'
                        : item.estado === 'pendente'
                          ? 'pendente'
                          : 'não se aplica'}
                    </span>
                  </p>
                  <p className="text-xs text-[#6E5E52]">{item.detalhe}</p>
                </div>
              </li>
            ))}
          </ul>

          {pacote.pendencias.length > 0 && (
            <section aria-label="Pendências do pacote">
              <h3 className="font-semibold text-[#8F2D2D] mb-1.5">Pendências</h3>
              <ul className="list-disc pl-5 space-y-1 text-xs text-[#5C4F44]">
                {pacote.pendencias.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </section>
          )}

          {pacote.evidenciasAnexadas.length > 0 && (
            <section aria-label="Evidências anexadas">
              <h3 className="font-semibold text-[#1B3A2E] mb-1.5">Evidências no dossiê</h3>
              <ul className="text-xs text-[#5C4F44] space-y-1">
                {pacote.evidenciasAnexadas.map((a) => (
                  <li key={a.id}>
                    {a.nome} <span className="text-[#8C7B6E]">({a.pasta})</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-label="Texto para o cliente">
            <h3 className="font-semibold text-[#1B3A2E] mb-1.5">Texto p/ enviar ao cliente</h3>
            <pre className="whitespace-pre-wrap rounded-md border border-[#E8D5CC] bg-[#FAF7F1] p-3 text-xs leading-relaxed text-[#1A1A18] font-sans">
              {pacote.textoCliente}
            </pre>
          </section>

          {erroCopia && <p className="text-xs font-medium text-[#8F2D2D]">{erroCopia}</p>}
        </div>

        <div className="px-5 py-3.5 border-t border-[#E8D5CC] flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onGeneratePdf(visita, estab)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
          >
            <FileText className="w-3.5 h-3.5" />
            Relatório em PDF
          </button>
          <button
            type="button"
            onClick={() => void copiar(pacote.textoCliente, 'cliente')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
          >
            <Copy className="w-3.5 h-3.5" />
            {copiado === 'cliente' ? 'Texto copiado' : 'Copiar texto do cliente'}
          </button>
          <button
            type="button"
            onClick={baixarManifesto}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
          >
            <Download className="w-3.5 h-3.5" />
            Baixar manifesto
          </button>
          {onOpenDossie && (
            <button
              type="button"
              onClick={() => onOpenDossie(estab.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              Abrir dossiê
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="ml-auto px-3.5 py-2 text-xs font-medium rounded-md text-[#6E5E52] hover:bg-[#EFE4D6]"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
