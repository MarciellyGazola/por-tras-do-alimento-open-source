import { useEffect, useState, type FormEvent } from 'react';
import { Plus, X } from 'lucide-react';

export interface CausaRaizResultado {
  porques: string[];
  causaRaiz: string;
  evidencia: string | null;
  /** true quando salvo por "Completar depois" (cadeia incompleta). */
  parcial: boolean;
}

interface CausaRaizModalProps {
  open: boolean;
  problema: string;
  porquesIniciais?: string[];
  causaRaizInicial?: string | null;
  evidenciaInicial?: string | null;
  onSave: (resultado: CausaRaizResultado) => Promise<void>;
  onClose: () => void;
}

type Metodo = '5porques' | '4m';

const MAX_PORQUES = 5;

const CATEGORIAS_4M = ['Mão de obra', 'Máquina', 'Método', 'Material'];

/**
 * Causa raiz guiada (onda §59) — shell reaproveitado do CasoFormModal
 * (mesmo overlay, largura, Esc fecha, erros em caixa vermelha).
 *
 * 3 passos: (1) método — "5 porquês" (recomendado) ou "Causa-efeito
 * 4M simplificado"; (2) cadeia — um campo "Por quê?" por vez, até 5;
 * (3) causa raiz pré-preenchida do último porquê (editável) +
 * evidência opcional. Obrigatório: 1 porquê + causa raiz em 1 linha.
 * "Completar depois" salva parcial ("Causa raiz parcial") — nada aqui
 * trava o salvamento da RNC. O método é só guia e NÃO é persistido:
 * o que fica guardado é a cadeia (porques) + causa raiz + evidência.
 */
export function CausaRaizModal({
  open,
  problema,
  porquesIniciais,
  causaRaizInicial,
  evidenciaInicial,
  onSave,
  onClose,
}: CausaRaizModalProps) {
  const [passo, setPasso] = useState<1 | 2 | 3>(1);
  const [metodo, setMetodo] = useState<Metodo>('5porques');
  const [porques, setPorques] = useState<string[]>(['']);
  const [causaRaiz, setCausaRaiz] = useState('');
  const [evidencia, setEvidencia] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setPasso(1);
    setMetodo('5porques');
    setPorques(
      porquesIniciais && porquesIniciais.length > 0 ? [...porquesIniciais] : ['']
    );
    setCausaRaiz(causaRaizInicial ?? '');
    setEvidencia(evidenciaInicial ?? '');
    setErrors([]);
    setSaving(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, saving]);

  if (!open) return null;

  const porquesPreenchidos = porques.map((p) => p.trim()).filter((p) => p.length > 0);
  const ultimoPorque = porquesPreenchidos[porquesPreenchidos.length - 1] ?? '';

  const irParaPasso3 = () => {
    if (porquesPreenchidos.length === 0) {
      setErrors(['Responda ao menos o primeiro "Por quê?" para continuar.']);
      return;
    }
    setErrors([]);
    // Pré-preenche a causa raiz com o último porquê, só quando ela
    // ainda está vazia (nunca sobrescreve o que a RT já escreveu).
    if (!causaRaiz.trim()) setCausaRaiz(ultimoPorque);
    setPasso(3);
  };

  const salvar = async (parcial: boolean) => {
    if (saving) return;
    if (!parcial) {
      const nextErrors: string[] = [];
      if (porquesPreenchidos.length === 0) {
        nextErrors.push('Responda ao menos um "Por quê?".');
      }
      if (!causaRaiz.trim()) {
        nextErrors.push('Informe a causa raiz em 1 linha.');
      }
      setErrors(nextErrors);
      if (nextErrors.length > 0) return;
    }
    setSaving(true);
    try {
      await onSave({
        porques: porquesPreenchidos.slice(0, MAX_PORQUES),
        causaRaiz: causaRaiz.trim(),
        evidencia: evidencia.trim() || null,
        parcial,
      });
      onClose();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Erro ao salvar a causa raiz.']);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (passo === 1) setPasso(2);
    else if (passo === 2) irParaPasso3();
    else void salvar(false);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="causa-raiz-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2 id="causa-raiz-title" className="text-xl font-semibold text-[#1B3A2E]">
              Investigar causa raiz
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              Passo {passo} de 3 · {problema}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar investigação de causa raiz"
            className="p-2 text-[#8C7B6E] hover:text-[#1A1A18] rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
          {errors.length > 0 && (
            <div
              role="alert"
              className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D] space-y-1"
            >
              {errors.map((err) => (
                <p key={err}>{err}</p>
              ))}
            </div>
          )}

          {passo === 1 && (
            <div className="space-y-3">
              <p className="text-sm text-[#1A1A18]">
                Escolha o método da investigação:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMetodo('5porques')}
                  aria-pressed={metodo === '5porques'}
                  className={`p-4 rounded-lg border text-left transition-colors ${
                    metodo === '5porques'
                      ? 'border-[#1B3A2E] bg-[#EFE4D6]'
                      : 'border-[#CDA08C] bg-[#FAF7F1] hover:bg-[#EFE4D6]/60'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#1B3A2E]">
                    5 porquês <span className="text-xs font-medium text-[#B07A63]">· recomendado</span>
                  </p>
                  <p className="mt-1 text-xs text-[#6E5E52] leading-relaxed">
                    Pergunte “por quê?” até 5 vezes, seguindo a cadeia do
                    problema até a causa.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setMetodo('4m')}
                  aria-pressed={metodo === '4m'}
                  className={`p-4 rounded-lg border text-left transition-colors ${
                    metodo === '4m'
                      ? 'border-[#1B3A2E] bg-[#EFE4D6]'
                      : 'border-[#CDA08C] bg-[#FAF7F1] hover:bg-[#EFE4D6]/60'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#1B3A2E]">
                    Causa-efeito (4M simplificado)
                  </p>
                  <p className="mt-1 text-xs text-[#6E5E52] leading-relaxed">
                    Olhe a cadeia por 4 ângulos: mão de obra, máquina,
                    método e material.
                  </p>
                </button>
              </div>
              {metodo === '4m' && (
                <p className="text-xs text-[#8C7B6E]">
                  No próximo passo, use as categorias como guia: {CATEGORIAS_4M.join(' · ')}.
                </p>
              )}
            </div>
          )}

          {passo === 2 && (
            <div className="space-y-3">
              <div className="p-3 rounded-md bg-[#EFE4D6]/70 border border-[#E8D5CC]">
                <p className="text-xs text-[#8C7B6E]">Problema</p>
                <p className="text-sm font-medium text-[#1A1A18]">{problema}</p>
              </div>
              {metodo === '4m' && (
                <p className="text-xs text-[#8C7B6E]">
                  Guia 4M: {CATEGORIAS_4M.join(' · ')} — cada “por quê?”
                  pode olhar um ângulo diferente.
                </p>
              )}
              {porques.map((porque, idx) => (
                <div key={idx}>
                  <label
                    htmlFor={`porque-${idx}`}
                    className="block text-sm font-medium text-[#1B3A2E] mb-1"
                  >
                    Por quê? ({idx + 1}
                    {idx === 0 ? ' — obrigatório' : ' — opcional'})
                  </label>
                  <input
                    id={`porque-${idx}`}
                    type="text"
                    value={porque}
                    onChange={(e) =>
                      setPorques((prev) =>
                        prev.map((p, i) => (i === idx ? e.target.value : p))
                      )
                    }
                    placeholder={
                      idx === 0
                        ? 'Ex.: Termostato desregulado'
                        : 'Ex.: Ninguém confere o termostato na rotina'
                    }
                    className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                  />
                </div>
              ))}
              {porques.length < MAX_PORQUES && (
                <button
                  type="button"
                  onClick={() => setPorques((prev) => [...prev, ''])}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#1B3A2E] text-[#1B3A2E] hover:bg-[#EFE4D6]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adicionar outro porquê ({porques.length}/{MAX_PORQUES})</span>
                </button>
              )}
            </div>
          )}

          {passo === 3 && (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="causa-raiz"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Causa raiz <span className="text-[#8F2D2D]">*</span>
                </label>
                <input
                  id="causa-raiz"
                  type="text"
                  value={causaRaiz}
                  onChange={(e) => setCausaRaiz(e.target.value)}
                  placeholder="Ex.: POP de monitoramento sem checagem diária do termostato"
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                />
                <p className="mt-1 text-xs text-[#8C7B6E]">
                  Sugerida a partir do último “por quê?” — edite à vontade.
                </p>
              </div>
              <div>
                <label
                  htmlFor="causa-evidencia"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Evidência (opcional)
                </label>
                <input
                  id="causa-evidencia"
                  type="text"
                  value={evidencia}
                  onChange={(e) => setEvidencia(e.target.value)}
                  placeholder="O que comprova? Ex.: registro de temperatura 03–05/12"
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                />
              </div>
              {porquesPreenchidos.length > 0 && (
                <div className="p-3 rounded-md bg-[#EFE4D6]/70 border border-[#E8D5CC]">
                  <p className="text-xs font-medium text-[#1B3A2E]">Cadeia registrada</p>
                  <ol className="mt-1 list-decimal list-inside text-xs text-[#4A433D] space-y-0.5">
                    {porquesPreenchidos.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-[#E8D5CC] flex flex-wrap items-center justify-between gap-3">
            <div>
              {passo > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setErrors([]);
                    setPasso((passo - 1) as 1 | 2);
                  }}
                  disabled={saving}
                  className="px-4 py-2 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] transition-colors disabled:opacity-50"
                >
                  Voltar
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void salvar(true)}
                disabled={saving}
                title="Salva o que já foi respondido, marcado como parcial"
                className="px-4 py-2 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap disabled:opacity-50"
              >
                Completar depois
              </button>
              {passo < 3 ? (
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap disabled:opacity-60"
                >
                  Continuar
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap disabled:opacity-60"
                >
                  {saving ? 'Salvando...' : 'Salvar causa raiz'}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
