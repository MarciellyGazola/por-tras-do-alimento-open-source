import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Search, X } from 'lucide-react';
import {
  PRODUTO_PADRAO_CATEGORIA_LABEL,
  type Estab,
  type Produto,
  type ProdutoInput,
  type ProdutoPadrao,
  type ProdutoStatus,
  type SubtipoLinguica,
  type TipoEspecialLinguica,
  type TipoProduto,
} from '../types/domain';
import { parseValorDecimal } from '../services/financeiroLogic';
import {
  filtrarProdutosPadrao,
  validarVinculoProduto,
} from '../services/produtosPadraoLogic';

export type ProdutoFormInput = ProdutoInput;

export const PRODUTO_TIPO_LABEL: Record<TipoProduto, string> = {
  linguica: 'Linguiça (valida pelo RTIQ — IN MAPA 4/2000)',
  outro: 'Outro (sem validação RTIQ)',
};

export const LINGUICA_SUBTIPO_LABEL: Record<SubtipoLinguica, string> = {
  frescal: 'Frescal',
  cozida: 'Cozida',
  dessecada: 'Dessecada',
};

/** Tipo especial da linguiça (correção de normas, Rodada 6 —
 *  IN MAPA 4/2000, Anexo III, com a redação da IN SDA 33/2017). */
export const LINGUICA_TIPO_ESPECIAL_LABEL: Record<TipoEspecialLinguica, string> = {
  toscana: 'Toscana',
  calabresa: 'Calabresa',
  portuguesa: 'Portuguesa',
  blumenau: 'Blumenau',
  colonial: 'Colonial',
  paio: 'Paio',
  outra: 'Outra',
};

interface ProdutoFormModalProps {
  open: boolean;
  editing: Produto | null;
  estabs: Estab[];
  // Onda §60 (migração 028): catálogo de produtos padrão para o picker
  // opcional — [] quando a migração ainda não foi aplicada (o picker
  // some e o formulário continua funcionando sem vínculo).
  produtosPadrao?: ProdutoPadrao[];
  onSave: (input: ProdutoFormInput, editingId?: string) => Promise<void>;
  onClose: () => void;
}

export const PRODUTO_STATUS_LABEL: Record<ProdutoStatus, string> = {
  rascunho: 'Rascunho',
  final: 'Final',
  arquivada: 'Arquivada',
};

interface FormState {
  estabId: string;
  nome: string;
  produtoPadraoId: string;
  tipoProduto: TipoProduto | '';
  linguicaSubtipo: SubtipoLinguica | '';
  linguicaTipoEspecial: TipoEspecialLinguica | '';
  descricao: string;
  rendimentoTexto: string;
  unidadeRendimento: string;
  status: ProdutoStatus;
  registroSim: string;
  obs: string;
}

function buildInitialState(editing: Produto | null, estabs: Estab[]): FormState {
  if (!editing) {
    return {
      estabId: estabs.length > 0 ? estabs[0].id : '',
      nome: '',
      produtoPadraoId: '',
      tipoProduto: '',
      linguicaSubtipo: '',
      linguicaTipoEspecial: '',
      descricao: '',
      rendimentoTexto: '',
      unidadeRendimento: '',
      status: 'rascunho',
      registroSim: '',
      obs: '',
    };
  }
  return {
    estabId: editing.estabId,
    nome: editing.nome,
    produtoPadraoId: editing.produtoPadraoId ?? '',
    tipoProduto: editing.tipoProduto ?? '',
    linguicaSubtipo: editing.linguicaSubtipo ?? '',
    linguicaTipoEspecial: editing.linguicaTipoEspecial ?? '',
    descricao: editing.descricao ?? '',
    rendimentoTexto:
      editing.rendimento === null
        ? ''
        : String(editing.rendimento).replace('.', ','),
    unidadeRendimento: editing.unidadeRendimento ?? '',
    status: editing.status,
    registroSim: editing.registroSim ?? '',
    obs: editing.obs ?? '',
  };
}

/**
 * Produtos (fichas técnicas) — Onda 3A (CONTRATO §3 regra 10;
 * PLANO-ONDA3 §3.1). A ficha pertence a um cliente; o rendimento é o
 * peso final / nº de porções — sem ele, não há custo por porção.
 * Preço de venda NÃO entra aqui (isso é 3B) nem valores nutricionais (3C).
 */
export function ProdutoFormModal({
  open,
  editing,
  estabs,
  produtosPadrao = [],
  onSave,
  onClose,
}: ProdutoFormModalProps) {
  const [form, setForm] = useState<FormState>(() => buildInitialState(editing, estabs));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  // Onda §62 — combobox pesquisável do produto-padrão (substitui o
  // select nativo de 173 opções da §60).
  const [buscaPadrao, setBuscaPadrao] = useState('');
  const [listaPadraoAberta, setListaPadraoAberta] = useState(false);

  // Inicializa apenas ao abrir ou trocar o produto editado — nunca sobrescreve
  // o que a RT está digitando.
  const editingId = editing?.id ?? 'new';
  useEffect(() => {
    if (!open) return;
    setForm(buildInitialState(editing, estabs));
    setErrors([]);
    setSaving(false);
    setBuscaPadrao('');
    setListaPadraoAberta(false);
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

  const padraoSelecionado = useMemo(
    () => produtosPadrao.find((p) => p.id === form.produtoPadraoId) ?? null,
    [produtosPadrao, form.produtoPadraoId]
  );
  const resultadosPadrao = useMemo(
    () =>
      filtrarProdutosPadrao(produtosPadrao, {
        busca: buscaPadrao,
        categoria: 'todas',
        nivel: 'todos',
        status: 'todos',
      }),
    [produtosPadrao, buscaPadrao]
  );
  // Onda §62 — validação ao vivo do vínculo. Sem o catálogo
  // carregado não há como validar (o campo some e o vínculo
  // existente é preservado, como na §60).
  const validacaoVinculo =
    produtosPadrao.length > 0
      ? validarVinculoProduto(
          {
            nome: form.nome,
            tipoProduto: form.tipoProduto === '' ? null : form.tipoProduto,
            produtoPadraoId: form.produtoPadraoId || null,
          },
          padraoSelecionado
        )
      : { nivel: 'ok' as const, mensagens: [] as string[] };

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const nextErrors: string[] = [];
    if (!form.estabId.trim()) {
      nextErrors.push('Selecione o cliente da ficha técnica.');
    }
    if (!form.nome.trim()) {
      nextErrors.push('Informe o nome do produto.');
    }
    const rendimentoTexto = form.rendimentoTexto.trim();
    const rendimentoParsed =
      rendimentoTexto === '' ? null : parseValorDecimal(rendimentoTexto);
    if (rendimentoTexto !== '' && (rendimentoParsed === null || rendimentoParsed <= 0)) {
      nextErrors.push('O rendimento deve ser um número maior que zero (ou deixe em branco).');
    }
    // Onda §62 — bloqueio de vínculo impede salvar (aviso não).
    if (validacaoVinculo.nivel === 'bloqueio') {
      nextErrors.push(...validacaoVinculo.mensagens);
    }
    setErrors(nextErrors);
    if (nextErrors.length > 0) return;

    const input: ProdutoFormInput = {
      estabId: form.estabId,
      nome: form.nome.trim(),
      produtoPadraoId: form.produtoPadraoId || null,
      tipoProduto: form.tipoProduto === '' ? null : form.tipoProduto,
      linguicaSubtipo:
        form.tipoProduto === 'linguica' && form.linguicaSubtipo !== ''
          ? form.linguicaSubtipo
          : null,
      linguicaTipoEspecial:
        form.tipoProduto === 'linguica' && form.linguicaTipoEspecial !== ''
          ? form.linguicaTipoEspecial
          : null,
      descricao: form.descricao.trim() || null,
      rendimento: rendimentoParsed,
      unidadeRendimento: form.unidadeRendimento.trim() || null,
      status: form.status,
      registroSim: form.registroSim.trim() || null,
      obs: form.obs.trim() || null,
    };

    setSaving(true);
    try {
      await onSave(input, editing?.id);
      onClose();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Erro ao salvar produto.']);
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70';
  const labelCls = 'block text-sm font-medium text-[#1B3A2E] mb-1';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="produto-form-title"
    >
      <div className="w-full max-w-2xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div>
            <h2 id="produto-form-title" className="text-xl font-semibold text-[#1B3A2E]">
              {editing ? 'Editar produto' : 'Novo produto'}
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              Ficha técnica do produto — ingredientes, rendimento e custo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar formulário de produto"
            className="p-2 text-[#8C7B6E] hover:text-[#1A1A18] rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="overflow-y-auto px-6 py-5 space-y-4 flex-1 min-h-0">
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
              <label htmlFor="produto-estab" className={labelCls}>
                Cliente <span className="text-[#8F2D2D]">*</span>
              </label>
              <select
                id="produto-estab"
                required
                value={form.estabId}
                onChange={(e) => setForm((prev) => ({ ...prev, estabId: e.target.value }))}
                className={inputCls}
              >
                {estabs.length === 0 && <option value="">Nenhum cliente cadastrado</option>}
                {estabs.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="produto-status" className={labelCls}>
                Status
              </label>
              <select
                id="produto-status"
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, status: e.target.value as ProdutoStatus }))
                }
                className={inputCls}
              >
                {(Object.keys(PRODUTO_STATUS_LABEL) as ProdutoStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {PRODUTO_STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="produto-nome" className={labelCls}>
              Nome do produto <span className="text-[#8F2D2D]">*</span>
            </label>
            <input
              id="produto-nome"
              type="text"
              required
              value={form.nome}
              onChange={(e) => setForm((prev) => ({ ...prev, nome: e.target.value }))}
              placeholder="Ex.: Linguiça colonial, Queijo colonial"
              className={inputCls}
            />
          </div>

          {/* Onda §60/§62 — picker opcional do produto-padrão
              (migração 028): combobox pesquisável (busca sem acento
              via filtrarProdutosPadrao) no lugar do select nativo
              de 173 opções. Escolher o padrão preenche o nome só se
              estiver vazio e vincula a ficha ao catálogo; NÃO
              preenche o tipo de produto nem a categoria. Sem o
              catálogo carregado o campo some e o formulário
              continua sem vínculo. Bloqueio de vínculo impede
              salvar; aviso mostra e permite. */}
          {produtosPadrao.length > 0 && (
            <div
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setListaPadraoAberta(false);
                }
              }}
            >
              <label htmlFor="produto-padrao-busca" className={labelCls}>
                Produto-padrão (RIISPOA / RTIQ)
              </label>

              {padraoSelecionado ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 px-3 py-2 text-sm rounded-md bg-[#EFE4D6] border border-[#CDA08C] text-[#1B3A2E]">
                    <span className="font-medium">{padraoSelecionado.nomePadrao}</span>
                    <span className="text-xs text-[#6E5E52]">
                      {PRODUTO_PADRAO_CATEGORIA_LABEL[padraoSelecionado.categoria]}
                      {padraoSelecionado.nivel === 2 ? ' · só definição' : ''}
                      {padraoSelecionado.status === 'revogada' ? ' · revogada' : ''}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({ ...prev, produtoPadraoId: '' }));
                      setBuscaPadrao('');
                    }}
                    className="px-3 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6] transition-colors"
                  >
                    Remover vínculo (sem produto-padrão / não regulamentado)
                  </button>
                </div>
              ) : form.produtoPadraoId ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center px-3 py-2 text-sm rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-[#8F2D2D]">
                    Vínculo fora do catálogo: {form.produtoPadraoId}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({ ...prev, produtoPadraoId: '' }));
                      setBuscaPadrao('');
                    }}
                    className="px-3 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6] transition-colors"
                  >
                    Remover vínculo (sem produto-padrão / não regulamentado)
                  </button>
                </div>
              ) : null}

              <div className="relative mt-2">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7B6E] pointer-events-none" />
                <input
                  id="produto-padrao-busca"
                  type="text"
                  role="combobox"
                  aria-expanded={listaPadraoAberta}
                  aria-controls="produto-padrao-lista"
                  value={buscaPadrao}
                  onChange={(e) => {
                    setBuscaPadrao(e.target.value);
                    setListaPadraoAberta(true);
                  }}
                  onFocus={() => setListaPadraoAberta(true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.preventDefault();
                    if (e.key === 'Escape') {
                      e.stopPropagation();
                      setListaPadraoAberta(false);
                    }
                  }}
                  placeholder={
                    padraoSelecionado
                      ? 'Buscar outro produto-padrão para trocar o vínculo...'
                      : 'Buscar por nome, sinônimo ou norma (ex.: linguiça, carne seca, IN 4/2000)...'
                  }
                  className={`${inputCls} pl-9`}
                />
                {listaPadraoAberta && (
                  <ul
                    id="produto-padrao-lista"
                    role="listbox"
                    className="absolute z-10 mt-1 w-full max-h-64 overflow-y-auto rounded-md bg-[#FAF7F1] border border-[#CDA08C] shadow-lg divide-y divide-[#E8D5CC]"
                  >
                    {resultadosPadrao.length === 0 ? (
                      <li className="px-3 py-2 text-sm text-[#8C7B6E]">
                        Nenhum produto-padrão encontrado para essa busca.
                      </li>
                    ) : (
                      resultadosPadrao.slice(0, 30).map((padrao) => (
                        <li key={padrao.id}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={padrao.id === form.produtoPadraoId}
                            onClick={() => {
                              setForm((prev) => ({
                                ...prev,
                                produtoPadraoId: padrao.id,
                                // Preenche o nome só quando ainda está
                                // vazio — o nome digitado pela RT nunca
                                // é sobrescrito.
                                nome:
                                  prev.nome.trim() === ''
                                    ? padrao.nomePadrao
                                    : prev.nome,
                              }));
                              setBuscaPadrao('');
                              setListaPadraoAberta(false);
                            }}
                            className="w-full text-left px-3 py-2 hover:bg-[#EFE4D6] transition-colors"
                          >
                            <span className="block text-sm font-medium text-[#1B3A2E]">
                              {padrao.nomePadrao}
                              {padrao.nivel === 2 ? ' (só definição)' : ''}
                              {padrao.status === 'revogada' ? (
                                <span className="text-[#8F2D2D]"> (revogada)</span>
                              ) : null}
                            </span>
                            <span className="block text-xs text-[#6E5E52]">
                              {PRODUTO_PADRAO_CATEGORIA_LABEL[padrao.categoria]} ·{' '}
                              {padrao.normaRef}
                            </span>
                          </button>
                        </li>
                      ))
                    )}
                    {resultadosPadrao.length > 30 && (
                      <li className="px-3 py-2 text-xs text-[#8C7B6E]">
                        +{resultadosPadrao.length - 30} resultados — refine a
                        busca para ver os demais.
                      </li>
                    )}
                  </ul>
                )}
              </div>

              {padraoSelecionado ? (
                <p className="text-xs text-[#8C7B6E] mt-1">
                  baseado em: {padraoSelecionado.nomePadrao} —{' '}
                  {padraoSelecionado.normaRef}, {padraoSelecionado.artigoRef}
                </p>
              ) : !form.produtoPadraoId ? (
                <p className="text-xs text-[#8C7B6E] mt-1">
                  Opcional — vincule a ficha à denominação-padrão do produto
                  quando ela existir no catálogo. Sem vínculo: sem
                  produto-padrão / não regulamentado.
                </p>
              ) : null}

              {validacaoVinculo.nivel === 'bloqueio' && (
                <div
                  role="alert"
                  className="mt-2 p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D] space-y-1"
                >
                  {validacaoVinculo.mensagens.map((mensagem) => (
                    <p key={mensagem}>{mensagem}</p>
                  ))}
                </div>
              )}
              {validacaoVinculo.nivel === 'aviso' && (
                <div
                  role="status"
                  className="mt-2 p-3 rounded-md bg-[#F6F0DC] border border-[#D9C07A] text-sm text-[#7A5C14] space-y-1"
                >
                  {validacaoVinculo.mensagens.map((mensagem) => (
                    <p key={mensagem}>{mensagem}</p>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <label htmlFor="produto-tipo" className={labelCls}>
              Tipo de produto (validação RTIQ)
            </label>
            <select
              id="produto-tipo"
              value={form.tipoProduto}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  tipoProduto: e.target.value as TipoProduto | '',
                }))
              }
              className={inputCls}
            >
              <option value="">Não informado (sem validação)</option>
              {(Object.keys(PRODUTO_TIPO_LABEL) as TipoProduto[]).map((t) => (
                <option key={t} value={t}>
                  {PRODUTO_TIPO_LABEL[t]}
                </option>
              ))}
            </select>
            <p className="text-xs text-[#8C7B6E] mt-1">
              O tipo diz qual RTIQ se aplica à ficha — hoje só a linguiça
              (IN MAPA 4/2000) é validada.
            </p>
          </div>

          {form.tipoProduto === 'linguica' && (
            <div>
              <label htmlFor="produto-subtipo-linguica" className={labelCls}>
                Subtipo da linguiça (validação centesimal do RTIQ)
              </label>
              <select
                id="produto-subtipo-linguica"
                value={form.linguicaSubtipo}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    linguicaSubtipo: e.target.value as SubtipoLinguica | '',
                  }))
                }
                className={inputCls}
              >
                <option value="">Não informado (sem validação centesimal)</option>
                {(Object.keys(LINGUICA_SUBTIPO_LABEL) as SubtipoLinguica[]).map(
                  (s) => (
                    <option key={s} value={s}>
                      {LINGUICA_SUBTIPO_LABEL[s]}
                    </option>
                  ),
                )}
              </select>
              <p className="text-xs text-[#8C7B6E] mt-1">
                Os limites de umidade, gordura, proteína e cálcio do RTIQ
                (IN MAPA 4/2000, Anexo III) dependem do subtipo.
              </p>
            </div>
          )}

          {form.tipoProduto === 'linguica' && (
            <div>
              <label htmlFor="produto-tipo-especial-linguica" className={labelCls}>
                Tipo especial da linguiça (regras do RTIQ)
              </label>
              <select
                id="produto-tipo-especial-linguica"
                value={form.linguicaTipoEspecial}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    linguicaTipoEspecial: e.target.value as TipoEspecialLinguica | '',
                  }))
                }
                className={inputCls}
              >
                <option value="">Não informado</option>
                {(Object.keys(LINGUICA_TIPO_ESPECIAL_LABEL) as TipoEspecialLinguica[]).map(
                  (t) => (
                    <option key={t} value={t}>
                      {LINGUICA_TIPO_ESPECIAL_LABEL[t]}
                    </option>
                  ),
                )}
              </select>
              <p className="text-xs text-[#8C7B6E] mt-1">
                A toscana é linguiça frescal (crua): CMS sempre proibida
                nela. Proteínas não cárneas são proibidas em toscana,
                calabresa, portuguesa, blumenau e colonial (IN SDA 33/2017).
              </p>
            </div>
          )}

          <div>
            <label htmlFor="produto-descricao" className={labelCls}>
              Descrição
            </label>
            <textarea
              id="produto-descricao"
              value={form.descricao}
              onChange={(e) => setForm((prev) => ({ ...prev, descricao: e.target.value }))}
              rows={2}
              placeholder="Ex.: Linguiça suína defumada, embalagem de 1 kg."
              className={`${inputCls} leading-relaxed`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="produto-rendimento" className={labelCls}>
                Rendimento (peso final / nº de porções)
              </label>
              <input
                id="produto-rendimento"
                type="text"
                inputMode="decimal"
                value={form.rendimentoTexto}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, rendimentoTexto: e.target.value }))
                }
                placeholder="Ex.: 0,95 ou 10"
                className={inputCls}
              />
              <p className="text-xs text-[#8C7B6E] mt-1">
                Sem rendimento, a ficha não mostra custo por porção/unidade.
              </p>
            </div>

            <div>
              <label htmlFor="produto-unidade-rendimento" className={labelCls}>
                Unidade do rendimento
              </label>
              <input
                id="produto-unidade-rendimento"
                type="text"
                value={form.unidadeRendimento}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, unidadeRendimento: e.target.value }))
                }
                placeholder="Ex.: kg, porções, unidades"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label htmlFor="produto-registro-sim" className={labelCls}>
              Registro/carimbo do SIM
            </label>
            <input
              id="produto-registro-sim"
              type="text"
              value={form.registroSim}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, registroSim: e.target.value }))
              }
              placeholder="Ex.: SIM/FW 123/2024"
              className={inputCls}
            />
            <p className="text-xs text-[#8C7B6E] mt-1">
              Opcional — vai para o rótulo do produto (aba “Rotulagem”). Sem
              registro, a aba mostra o aviso “Registro do SIM não informado”.
            </p>
          </div>

          <div>
            <label htmlFor="produto-obs" className={labelCls}>
              Observações
            </label>
            <textarea
              id="produto-obs"
              value={form.obs}
              onChange={(e) => setForm((prev) => ({ ...prev, obs: e.target.value }))}
              rows={2}
              placeholder="Ex.: Receita da família, ajustar sal na próxima batelada."
              className={`${inputCls} leading-relaxed`}
            />
          </div>

          </div>

          <div className="px-6 py-4 border-t border-[#E8D5CC] flex items-center justify-end gap-3 shrink-0">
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
              disabled={saving || validacaoVinculo.nivel === 'bloqueio'}
              title={
                validacaoVinculo.nivel === 'bloqueio'
                  ? 'Corrija ou remova o vínculo com o produto-padrão para salvar.'
                  : undefined
              }
              className="px-5 py-2 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Criar produto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
