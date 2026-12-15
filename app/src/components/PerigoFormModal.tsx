import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  PERIGO_AREAS,
  PERIGO_AREA_LABEL,
  PERIGO_CATEGORIAS,
  PERIGO_CATEGORIA_LABEL,
  type Perigo,
  type PerigoArea,
  type PerigoCategoria,
  type PerigoFonteOficial,
  type PerigoInput,
  type PerigoLimite,
} from '../types/domain';

interface PerigoFormModalProps {
  open: boolean;
  editing: Perigo | null;
  onSave: (input: PerigoInput, editingId?: string) => Promise<void>;
  onClose: () => void;
}

interface LimiteDraft {
  parametro: string;
  limite: string;
  unidade: string;
  normaSlug: string;
  // Proveniência §64 preservada ao editar (não editável neste formulário).
  norma: string | null;
  artigo: string | null;
  fonteUrl: string | null;
  verificadoEm: string | null;
  genealogia: string | null;
}

function toLimiteDraft(l: PerigoLimite): LimiteDraft {
  return {
    parametro: l.parametro,
    limite: l.limite,
    unidade: l.unidade ?? '',
    normaSlug: l.normaSlug ?? '',
    norma: l.norma ?? null,
    artigo: l.artigo ?? null,
    fonteUrl: l.fonteUrl ?? null,
    verificadoEm: l.verificadoEm ?? null,
    genealogia: l.genealogia ?? null,
  };
}

function toPerigoLimite(d: LimiteDraft): PerigoLimite | null {
  const parametro = d.parametro.trim();
  const limite = d.limite.trim();
  if (!parametro || !limite) return null;
  return {
    parametro,
    limite,
    unidade: d.unidade.trim() || null,
    normaSlug: d.normaSlug.trim() || null,
    norma: d.norma,
    artigo: d.artigo,
    fonteUrl: d.fonteUrl,
    verificadoEm: d.verificadoEm,
    genealogia: d.genealogia,
  };
}

function fonteParaTexto(f: PerigoFonteOficial): string {
  return f.url ? `${f.titulo} | ${f.url}` : f.titulo;
}

function textoParaFontes(
  texto: string,
  anteriores: PerigoFonteOficial[]
): PerigoFonteOficial[] {
  return texto
    .split('\n')
    .map((linha) => linha.trim())
    .filter((linha) => linha.length > 0)
    .map((linha) => {
      const [tituloBruto, urlBruta] = linha.split('|').map((x) => x.trim());
      const anterior = anteriores.find((f) => f.titulo === tituloBruto);
      return {
        titulo: tituloBruto,
        orgao: anterior?.orgao ?? null,
        ano: anterior?.ano ?? null,
        url: urlBruta || anterior?.url || null,
        uso: anterior?.uso ?? null,
      };
    });
}

function LimitesEditor({
  titulo,
  descricao,
  valores,
  onChange,
}: {
  titulo: string;
  descricao: string;
  valores: LimiteDraft[];
  onChange: (next: LimiteDraft[]) => void;
}) {
  return (
    <div className="space-y-2">
      <div>
        <p className="text-sm font-medium text-[#1B3A2E]">{titulo}</p>
        <p className="text-xs text-[#8C7B6E]">{descricao}</p>
      </div>
      {valores.map((item, idx) => (
        <div
          key={idx}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end p-3 rounded-md border border-[#E8D5CC] bg-[#FFFDF9]"
        >
          <div className="sm:col-span-3">
            <label className="block text-xs text-[#6E5E52] mb-1">Parâmetro</label>
            <input
              type="text"
              value={item.parametro}
              onChange={(e) =>
                onChange(
                  valores.map((v, i) =>
                    i === idx ? { ...v, parametro: e.target.value } : v
                  )
                )
              }
              placeholder="Ex.: Salmonella spp."
              className="w-full px-2.5 py-1.5 text-xs rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-xs text-[#6E5E52] mb-1">Limite</label>
            <input
              type="text"
              value={item.limite}
              onChange={(e) =>
                onChange(
                  valores.map((v, i) =>
                    i === idx ? { ...v, limite: e.target.value } : v
                  )
                )
              }
              placeholder="Ex.: ausência em 25 g"
              className="w-full px-2.5 py-1.5 text-xs rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-[#6E5E52] mb-1">Unidade</label>
            <input
              type="text"
              value={item.unidade}
              onChange={(e) =>
                onChange(
                  valores.map((v, i) =>
                    i === idx ? { ...v, unidade: e.target.value } : v
                  )
                )
              }
              placeholder="Ex.: UFC/g"
              className="w-full px-2.5 py-1.5 text-xs rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-[#6E5E52] mb-1">Norma (slug)</label>
            <input
              type="text"
              value={item.normaSlug}
              onChange={(e) =>
                onChange(
                  valores.map((v, i) =>
                    i === idx ? { ...v, normaSlug: e.target.value } : v
                  )
                )
              }
              placeholder="Ex.: rdc-anvisa-724-2022"
              className="w-full px-2.5 py-1.5 text-xs rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
            />
          </div>
          <div className="sm:col-span-1 flex justify-end">
            <button
              type="button"
              onClick={() => onChange(valores.filter((_, i) => i !== idx))}
              aria-label="Remover limite"
              className="p-1.5 text-[#8C7B6E] hover:text-[#8F2D2D]"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          onChange([
            ...valores,
            {
              parametro: '',
              limite: '',
              unidade: '',
              normaSlug: '',
              norma: null,
              artigo: null,
              fonteUrl: null,
              verificadoEm: null,
              genealogia: null,
            },
          ])
        }
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#1B3A2E] text-[#1B3A2E] hover:bg-[#EFE4D6]"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Adicionar linha</span>
      </button>
    </div>
  );
}

/**
 * Biblioteca de perigos (ondas §59 + §64) — formulário de criar/editar.
 * Limites são texto qualitativo e só entram com fonte conferida;
 * campo vazio = "Sem limite legal estabelecido" / "A conferir pela
 * RT". Referências científicas e vínculos com produtos do catálogo
 * são preservados ao editar (curadoria da §64), não editados aqui.
 */
export function PerigoFormModal({ open, editing, onSave, onClose }: PerigoFormModalProps) {
  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState<PerigoCategoria>('biologico');
  const [ondeAparece, setOndeAparece] = useState('');
  const [setoresText, setSetoresText] = useState('');
  const [limites, setLimites] = useState<LimiteDraft[]>([]);
  const [parametros, setParametros] = useState<LimiteDraft[]>([]);
  const [controles, setControles] = useState('');
  const [fontesText, setFontesText] = useState('');
  const [areas, setAreas] = useState<PerigoArea[]>([]);
  const [pacTemasText, setPacTemasText] = useState('');
  const [observacao, setObservacao] = useState('');
  const [qualidadeFraude, setQualidadeFraude] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const editingId = editing?.id ?? 'new';
  useEffect(() => {
    if (!open) return;
    setNome(editing?.nome ?? '');
    setCategoria(editing?.categoria ?? 'biologico');
    setOndeAparece(editing?.ondeAparece ?? '');
    setSetoresText((editing?.setores ?? []).join(', '));
    setLimites((editing?.limitesLegais ?? []).map(toLimiteDraft));
    setParametros((editing?.parametrosLaudo ?? []).map(toLimiteDraft));
    setControles(editing?.controles ?? '');
    setFontesText((editing?.fontesOficiais ?? []).map(fonteParaTexto).join('\n'));
    setAreas(editing?.areas ?? []);
    setPacTemasText((editing?.pacTemas ?? []).join(', '));
    setObservacao(editing?.observacao ?? '');
    setQualidadeFraude(editing?.qualidadeFraude ?? false);
    setErrors([]);
    setSaving(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingId]);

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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const nextErrors: string[] = [];
    if (!nome.trim()) nextErrors.push('Informe o nome do perigo.');
    setErrors(nextErrors);
    if (nextErrors.length > 0) return;

    setSaving(true);
    try {
      await onSave(
        {
          nome: nome.trim(),
          categoria,
          ondeAparece: ondeAparece.trim() || null,
          setores: setoresText
            .split(',')
            .map((s) => s.trim())
            .filter((s) => s.length > 0),
          limitesLegais: limites
            .map(toPerigoLimite)
            .filter((l): l is PerigoLimite => l !== null),
          parametrosLaudo: parametros
            .map(toPerigoLimite)
            .filter((l): l is PerigoLimite => l !== null),
          controles: controles.trim() || null,
          // Curadoria §64 preservada: editar a ficha não apaga a
          // evidência nem o vínculo com o catálogo.
          referenciasCientificas: editing?.referenciasCientificas ?? [],
          fontesOficiais: textoParaFontes(
            fontesText,
            editing?.fontesOficiais ?? []
          ),
          areas,
          produtosPadraoIds: editing?.produtosPadraoIds ?? [],
          pacTemas: pacTemasText
            .split(',')
            .map((s) => s.trim())
            .filter((s) => s.length > 0),
          observacao: observacao.trim() || null,
          qualidadeFraude,
        },
        editing?.id
      );
      onClose();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Erro ao salvar o perigo.']);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="perigo-form-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2 id="perigo-form-title" className="text-xl font-semibold text-[#1B3A2E]">
              {editing ? 'Editar perigo' : 'Novo perigo'}
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              Limites e parâmetros só entram com o que a RT confirmar.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar formulário de perigo"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="perigo-nome"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Nome <span className="text-[#8F2D2D]">*</span>
              </label>
              <input
                id="perigo-nome"
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Salmonella spp."
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>
            <div>
              <label
                htmlFor="perigo-categoria"
                className="block text-sm font-medium text-[#1B3A2E] mb-1"
              >
                Categoria
              </label>
              <select
                id="perigo-categoria"
                value={categoria}
                onChange={(e) => setCategoria(e.target.value as PerigoCategoria)}
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
              >
                {PERIGO_CATEGORIAS.map((c) => (
                  <option key={c} value={c}>
                    {PERIGO_CATEGORIA_LABEL[c]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="perigo-onde"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Onde aparece
            </label>
            <input
              id="perigo-onde"
              type="text"
              value={ondeAparece}
              onChange={(e) => setOndeAparece(e.target.value)}
              placeholder="Ex.: pescado, câmaras frias"
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
            />
          </div>

          <div>
            <label
              htmlFor="perigo-setores"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Setores (separados por vírgula)
            </label>
            <input
              id="perigo-setores"
              type="text"
              value={setoresText}
              onChange={(e) => setSetoresText(e.target.value)}
              placeholder="Ex.: Recepção, Armazenamento, Expedição"
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
            />
          </div>

          <div>
            <p className="block text-sm font-medium text-[#1B3A2E] mb-1">
              Áreas de alimento
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PERIGO_AREAS.map((area) => {
                const ativa = areas.includes(area);
                return (
                  <button
                    key={area}
                    type="button"
                    aria-pressed={ativa}
                    onClick={() =>
                      setAreas((prev) =>
                        ativa ? prev.filter((a) => a !== area) : [...prev, area]
                      )
                    }
                    className={`px-2.5 py-1 text-xs rounded-full border transition-colors ${
                      ativa
                        ? 'bg-[#1B3A2E] text-[#FAF7F1] border-[#1B3A2E]'
                        : 'bg-[#FAF7F1] text-[#5C4F44] border-[#CDA08C] hover:bg-[#EFE4D6]'
                    }`}
                  >
                    {PERIGO_AREA_LABEL[area]}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-md border border-[#E8D5CC] bg-[#FFFDF9] cursor-pointer">
            <input
              type="checkbox"
              checked={qualidadeFraude}
              onChange={(e) => setQualidadeFraude(e.target.checked)}
              className="mt-0.5"
            />
            <span className="text-sm text-[#1A1A18]">
              Marcador de qualidade/fraude
              <span className="block text-xs text-[#8C7B6E]">
                Entra na visão “Qualidade e fraude” da biblioteca, sem sair da
                biblioteca completa.
              </span>
            </span>
          </label>

          <LimitesEditor
            titulo="Limite legal"
            descricao="Valor + norma. Vazio = “Sem limite legal estabelecido” (nunca inventar)."
            valores={limites}
            onChange={setLimites}
          />

          <LimitesEditor
            titulo="Parâmetros de laudo"
            descricao="O que pedir no laudo. Vazio = “A conferir pela RT”."
            valores={parametros}
            onChange={setParametros}
          />

          <div>
            <label
              htmlFor="perigo-controles"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Controles
            </label>
            <textarea
              id="perigo-controles"
              value={controles}
              onChange={(e) => setControles(e.target.value)}
              rows={3}
              placeholder="Como controlar este perigo no processo."
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70 leading-relaxed"
            />
          </div>

          <div>
            <label
              htmlFor="perigo-fontes"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Fontes oficiais (uma por linha: título | link)
            </label>
            <textarea
              id="perigo-fontes"
              value={fontesText}
              onChange={(e) => setFontesText(e.target.value)}
              rows={2}
              placeholder="Ex.: RDC ANVISA 724/2022 | https://www.gov.br/..."
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70 leading-relaxed"
            />
          </div>

          <div>
            <label
              htmlFor="perigo-pac-temas"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              PACs relacionados (separados por vírgula)
            </label>
            <input
              id="perigo-pac-temas"
              type="text"
              value={pacTemasText}
              onChange={(e) => setPacTemasText(e.target.value)}
              placeholder="Ex.: Controle de temperaturas, PPHO"
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
            />
          </div>

          <div>
            <label
              htmlFor="perigo-observacao"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Observação
            </label>
            <textarea
              id="perigo-observacao"
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              rows={2}
              placeholder="Ressalvas, lacunas e o que ainda está a conferir."
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70 leading-relaxed"
            />
          </div>

          {(editing?.referenciasCientificas.length ?? 0) > 0 && (
            <div className="p-3 rounded-md border border-dashed border-[#CDA08C] bg-[#FFFDF9]">
              <p className="text-xs font-medium text-[#8A5641]">
                Referências científicas vinculadas: {editing!.referenciasCientificas.length}
              </p>
              <p className="mt-1 text-xs text-[#8C7B6E] leading-relaxed">
                A evidência curada da ficha é preservada ao salvar; ela é exibida na
                biblioteca com autor, ano e link.
              </p>
            </div>
          )}

          <div className="pt-4 border-t border-[#E8D5CC] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Registrar perigo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
