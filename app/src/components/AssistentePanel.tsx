import { useEffect, useId, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  FileUp,
  Paperclip,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import {
  PASTAS_ANEXOS,
  type AssistenteFonteRef,
  type AssistenteRecebido,
  type Estab,
} from '../types/domain';
import { CAT_DOCS, getCatDocByKey } from '../utils/catDocs';
import { formatDateBR } from '../utils/date';

// Onda §63 — Assistente v1 determinístico + "Anexe" universal (SEM IA).
// O painel só apresenta e coleta a decisão da RT: quem lê, classifica,
// grava e navega é o App (frente B/coordenador), pelos callbacks abaixo.
// Nada é arquivado sem o toque em "Confirmar e arquivar".

export interface AssistenteRespostaItem {
  texto: string;
  detalhe?: string;
  fonte: AssistenteFonteRef;
}
export interface AssistenteResposta {
  titulo: string;
  resumo: string;
  itens: AssistenteRespostaItem[];
}
export type AssistenteChip =
  | 'vencem_30_dias'
  | 'ncs_abertas'
  | 'pendencias_cliente';
export interface AssistenteConfirmacaoPlano {
  estabId: string;
  pasta: string;
  checklistKey: string | null;
  validade: string | null;
}
export interface AssistentePanelProps {
  aberto: boolean;
  focoInicial?: 'anexe' | 'perguntar';
  onFechar: () => void;
  estabs: Estab[];
  recebidos: AssistenteRecebido[];
  processando: boolean;
  onPerguntar: (chip: AssistenteChip, estabId?: string) => AssistenteResposta;
  onBuscar: (query: string) => AssistenteResposta;
  onAnexar: (file: File) => Promise<void>;
  onConfirmarPlano: (
    recebidoId: string,
    ajustes: AssistenteConfirmacaoPlano
  ) => Promise<void>;
  onDescartar: (recebidoId: string) => Promise<void>;
  onExpurgar: (recebidoId: string) => Promise<void>;
  onLimparDescartados: () => Promise<void>;
  onAbrirFonte: (fonte: AssistenteFonteRef) => void;
}

const classeCampo =
  'w-full px-3 py-2.5 text-sm rounded-md bg-[#FFFDF9] border border-[#CDA08C] text-[#1A1A18] focus:outline-none focus:border-[#1B3A2E] disabled:opacity-50';
const classeRotulo = 'block text-xs font-medium text-[#6E5E52] mb-1';

/** Motivo da fila em linguagem da RT — nunca o código interno. */
function motivoLegivel(motivo: string | null): string | null {
  if (!motivo) return null;
  const m = motivo.toLowerCase();
  if (m.includes('aso'))
    return 'Pode ser ASO, com dado de saúde. Confira com cuidado — ou expurgue.';
  if (m.includes('imagem') || m.includes('foto'))
    return 'Foto recebida. Ainda não leio foto por aqui — confira e confirme onde arquivar.';
  if (m.includes('word') || m.includes('docx'))
    return 'Documento do Word recebido. Ainda não leio esse formato por aqui — confira e confirme onde arquivar.';
  if (m.includes('ilegivel') || m.includes('ilegível'))
    return 'Não consegui ler o documento com segurança. Confira antes de arquivar.';
  if (m.includes('divergente'))
    return 'O CNPJ do documento não bate com o cliente sugerido. Confira o cliente.';
  if (m.includes('cnpj'))
    return 'Não encontrei CNPJ no documento para identificar o cliente.';
  if (m.includes('sem_item') || m.includes('correspondente'))
    return 'Não achei um item do checklist que corresponda. Você pode arquivar sem marcar no checklist.';
  if (m.includes('confianca') || m.includes('confiança'))
    return 'A leitura não ficou certa o bastante. Confira a sugestão antes de arquivar.';
  return 'Precisa da sua revisão para arquivar no lugar certo.';
}

function confiancaPct(confianca: number | null): number | null {
  if (confianca === null || Number.isNaN(confianca)) return null;
  const pct = confianca > 1 ? confianca : confianca * 100;
  return Math.round(Math.min(100, Math.max(0, pct)));
}

function pastaInicial(recebido: AssistenteRecebido): string {
  if (recebido.pastaSugerida) return recebido.pastaSugerida;
  const doc = recebido.classificacaoSugerida
    ? getCatDocByKey(recebido.classificacaoSugerida)
    : undefined;
  return doc?.pastaPadrao ?? '9 · Outros';
}

function checklistInicial(recebido: AssistenteRecebido): string {
  const chave = recebido.classificacaoSugerida;
  return chave && getCatDocByKey(chave) ? chave : '';
}

interface RecebidoCardProps {
  recebido: AssistenteRecebido;
  estabs: Estab[];
  onConfirmarPlano: AssistentePanelProps['onConfirmarPlano'];
  onDescartar: AssistentePanelProps['onDescartar'];
  onExpurgar: AssistentePanelProps['onExpurgar'];
}

/**
 * Cartão da fila com o plano editável. O estado dos ajustes vive aqui
 * (key por id no pai), então re-renderizar a lista não perde o que a RT
 * já ajustou. Campo ainda não tocado acompanha a sugestão quando ela
 * chega depois (recebido → a revisar); campo tocado nunca é sobrescrito.
 */
function RecebidoCard({
  recebido,
  estabs,
  onConfirmarPlano,
  onDescartar,
  onExpurgar,
}: RecebidoCardProps) {
  const uid = useId();
  const [estabId, setEstabId] = useState(recebido.estabId ?? '');
  const [pasta, setPasta] = useState(() => pastaInicial(recebido));
  const [checklistKey, setChecklistKey] = useState(() =>
    checklistInicial(recebido)
  );
  const [validade, setValidade] = useState(
    recebido.validadeSugerida?.slice(0, 10) ?? ''
  );
  const tocados = useRef({ estabId: false, pasta: false, checklist: false, validade: false });
  const [confirmandoExpurgo, setConfirmandoExpurgo] = useState(false);
  const [acaoEmCurso, setAcaoEmCurso] = useState<
    'confirmar' | 'descartar' | 'expurgar' | null
  >(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!tocados.current.estabId) setEstabId(recebido.estabId ?? '');
    if (!tocados.current.pasta) setPasta(pastaInicial(recebido));
    if (!tocados.current.checklist) setChecklistKey(checklistInicial(recebido));
    if (!tocados.current.validade)
      setValidade(recebido.validadeSugerida?.slice(0, 10) ?? '');
  }, [
    recebido.estabId,
    recebido.pastaSugerida,
    recebido.classificacaoSugerida,
    recebido.validadeSugerida,
  ]);

  const sugestao = recebido.classificacaoSugerida
    ? (getCatDocByKey(recebido.classificacaoSugerida)?.titulo ??
      recebido.classificacaoSugerida)
    : null;
  const pct = confiancaPct(recebido.confianca);
  const motivo = motivoLegivel(recebido.motivo);
  const ocupado = acaoEmCurso !== null;

  // Cliente sugerido arquivado/fora da lista ativa continua selecionável.
  const clientes = estabs
    .filter((e) => !e.arquivado || e.id === estabId)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const pastas: string[] = (PASTAS_ANEXOS as readonly string[]).includes(pasta)
    ? [...PASTAS_ANEXOS]
    : [pasta, ...PASTAS_ANEXOS];

  const executar = async (
    acao: 'confirmar' | 'descartar' | 'expurgar',
    fn: () => Promise<void>,
    mensagemErro: string
  ) => {
    setAcaoEmCurso(acao);
    setErro(null);
    try {
      await fn();
    } catch {
      setErro(mensagemErro);
    } finally {
      setAcaoEmCurso(null);
    }
  };

  return (
    <li className="rounded-lg bg-[#FFFDF9] border border-[#E8D5CC] p-4 space-y-3">
      <div className="flex flex-wrap items-start gap-2">
        <p className="flex-1 min-w-0 text-sm font-semibold text-[#1A1A18] break-words">
          {recebido.nome}
        </p>
        <span className="text-[11px] font-medium px-1.5 py-0.5 rounded shrink-0 bg-[#EFE4D6] text-[#1B3A2E]">
          {recebido.status === 'a_revisar' ? 'A revisar' : 'Recebido'}
        </span>
        {recebido.ehAso && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-1.5 py-0.5 rounded shrink-0 bg-[#F7E8E6] text-[#8F2D2D]">
            <ShieldAlert className="w-3.5 h-3.5" />
            Dado sensível (ASO)
          </span>
        )}
      </div>

      {recebido.ehAso && (
        <p className="text-xs leading-relaxed text-[#8F2D2D]">
          ASO tem dado de saúde de funcionário. Se não for para guardar,
          expurgue — o arquivo é apagado de vez.
        </p>
      )}

      {(sugestao || pct !== null || recebido.validadeSugerida || motivo) && (
        <div className="text-xs leading-relaxed text-[#6E5E52] space-y-0.5">
          {sugestao && (
            <p>
              Sugestão: <strong className="text-[#1A1A18]">{sugestao}</strong>
              {pct !== null && <> · confiança de {pct}%</>}
            </p>
          )}
          {!sugestao && pct !== null && <p>Confiança da leitura: {pct}%</p>}
          {recebido.validadeSugerida && (
            <p>
              Validade encontrada:{' '}
              <span className="tabular-nums">
                {formatDateBR(recebido.validadeSugerida)}
              </span>
            </p>
          )}
          {motivo && <p>{motivo}</p>}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3">
        <div>
          <label htmlFor={`${uid}-cliente`} className={classeRotulo}>
            Cliente
          </label>
          <select
            id={`${uid}-cliente`}
            value={estabId}
            disabled={ocupado}
            onChange={(e) => {
              tocados.current.estabId = true;
              setEstabId(e.target.value);
            }}
            className={classeCampo}
          >
            <option value="">Escolha o cliente…</option>
            {clientes.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
                {e.arquivado ? ' (arquivado)' : ''}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${uid}-pasta`} className={classeRotulo}>
            Pasta
          </label>
          <select
            id={`${uid}-pasta`}
            value={pasta}
            disabled={ocupado}
            onChange={(e) => {
              tocados.current.pasta = true;
              setPasta(e.target.value);
            }}
            className={classeCampo}
          >
            {pastas.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${uid}-checklist`} className={classeRotulo}>
            Item do checklist
          </label>
          <select
            id={`${uid}-checklist`}
            value={checklistKey}
            disabled={ocupado}
            onChange={(e) => {
              tocados.current.checklist = true;
              setChecklistKey(e.target.value);
            }}
            className={classeCampo}
          >
            <option value="">Não marcar no checklist</option>
            {CAT_DOCS.map((doc) => (
              <option key={doc.key} value={doc.key}>
                {doc.titulo}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${uid}-validade`} className={classeRotulo}>
            Validade (se tiver)
          </label>
          <input
            id={`${uid}-validade`}
            type="date"
            value={validade}
            disabled={ocupado}
            onChange={(e) => {
              tocados.current.validade = true;
              setValidade(e.target.value);
            }}
            className={classeCampo}
          />
        </div>
      </div>

      {!estabId && (
        <p className="text-xs text-[#8C7B6E]">
          Escolha o cliente para poder arquivar.
        </p>
      )}
      {erro && (
        <p role="alert" className="text-xs font-medium text-[#8F2D2D]">
          {erro}
        </p>
      )}

      {confirmandoExpurgo ? (
        <div className="rounded-md bg-[#F7E8E6] border border-[#E3B7B2] p-3 space-y-2">
          <p className="text-sm font-medium text-[#8F2D2D]">
            Expurgar apaga o arquivo de vez. Confirmar expurgo?
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={ocupado}
              onClick={() =>
                void executar(
                  'expurgar',
                  () => onExpurgar(recebido.id),
                  'Não consegui expurgar agora. Tente de novo.'
                )
              }
              className="px-4 py-2.5 text-sm font-medium rounded-md bg-[#8F2D2D] text-[#FAF7F1] hover:bg-[#752323] disabled:opacity-50"
            >
              {acaoEmCurso === 'expurgar' ? 'Expurgando…' : 'Confirmar expurgo'}
            </button>
            <button
              type="button"
              disabled={ocupado}
              onClick={() => setConfirmandoExpurgo(false)}
              className="px-4 py-2.5 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] disabled:opacity-50"
            >
              Voltar
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!estabId || ocupado}
            onClick={() =>
              void executar(
                'confirmar',
                () =>
                  onConfirmarPlano(recebido.id, {
                    estabId,
                    pasta,
                    checklistKey: checklistKey || null,
                    validade: validade || null,
                  }),
                'Não consegui arquivar agora. Tente de novo.'
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            {acaoEmCurso === 'confirmar'
              ? 'Arquivando…'
              : 'Confirmar e arquivar'}
          </button>
          <button
            type="button"
            disabled={ocupado}
            onClick={() =>
              void executar(
                'descartar',
                () => onDescartar(recebido.id),
                'Não consegui descartar agora. Tente de novo.'
              )
            }
            className="px-3 py-2.5 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] disabled:opacity-50"
          >
            {acaoEmCurso === 'descartar' ? 'Descartando…' : 'Descartar'}
          </button>
          <button
            type="button"
            disabled={ocupado}
            onClick={() => setConfirmandoExpurgo(true)}
            className={
              recebido.ehAso
                ? 'inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-md bg-[#8F2D2D] text-[#FAF7F1] hover:bg-[#752323] disabled:opacity-50'
                : 'inline-flex items-center gap-1.5 px-3 py-2.5 text-sm rounded-md border border-[#E3B7B2] text-[#8F2D2D] hover:bg-[#F7E8E6] disabled:opacity-50'
            }
          >
            <Trash2 className="w-4 h-4" />
            Expurgar
          </button>
        </div>
      )}
    </li>
  );
}

export function AssistentePanel({
  aberto,
  focoInicial,
  onFechar,
  estabs,
  recebidos,
  processando,
  onPerguntar,
  onBuscar,
  onAnexar,
  onConfirmarPlano,
  onDescartar,
  onExpurgar,
  onLimparDescartados,
  onAbrirFonte,
}: AssistentePanelProps) {
  const uid = useId();
  const [respostas, setRespostas] = useState<
    Array<{ id: number; resposta: AssistenteResposta }>
  >([]);
  const proximaResposta = useRef(1);
  const [busca, setBusca] = useState('');
  const [seletorClienteAberto, setSeletorClienteAberto] = useState(false);
  const [clientePendencias, setClientePendencias] = useState('');
  const [erroAnexo, setErroAnexo] = useState<string | null>(null);
  const [limpando, setLimpando] = useState(false);
  const [erroFila, setErroFila] = useState<string | null>(null);
  const fotoInputRef = useRef<HTMLInputElement>(null);
  const arquivoInputRef = useRef<HTMLInputElement>(null);
  const tirarFotoRef = useRef<HTMLButtonElement>(null);
  const buscaInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [aberto, onFechar]);

  useEffect(() => {
    if (!aberto) return;
    if (focoInicial === 'perguntar') buscaInputRef.current?.focus();
    else tirarFotoRef.current?.focus();
  }, [aberto, focoInicial]);

  if (!aberto) return null;

  const adicionarResposta = (resposta: AssistenteResposta) => {
    const id = proximaResposta.current++;
    // Mais recente no topo do fio.
    setRespostas((atual) => [{ id, resposta }, ...atual]);
  };

  const perguntar = (chip: AssistenteChip, estabId?: string) => {
    adicionarResposta(onPerguntar(chip, estabId));
  };

  const buscar = () => {
    const query = busca.trim();
    if (!query) return;
    adicionarResposta(onBuscar(query));
  };

  const aoEscolherArquivo = (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    setErroAnexo(null);
    void (async () => {
      try {
        await onAnexar(file);
      } catch {
        setErroAnexo(
          'Não consegui receber esse arquivo agora. Tente de novo.'
        );
      }
    })();
  };

  const fila = recebidos.filter(
    (r) => r.status === 'recebido' || r.status === 'a_revisar'
  );
  const arquivados = recebidos.filter((r) => r.status === 'arquivado').length;
  const descartados = recebidos.filter(
    (r) => r.status === 'descartado'
  ).length;
  const clientesAtivos = estabs
    .filter((e) => !e.arquivado)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

  const classeChip =
    'px-3.5 py-2.5 text-sm font-medium rounded-full border border-[#1B3A2E] text-[#1B3A2E] hover:bg-[#EFE4D6] transition-colors text-left';

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-stretch sm:justify-end">
      <div
        className="absolute inset-0 bg-[#1A1A18]/50"
        onClick={onFechar}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Assistente"
        className="relative w-full max-h-[92dvh] overflow-y-auto rounded-t-2xl bg-[#FAF7F1] shadow-xl sm:h-full sm:max-h-none sm:max-w-md sm:rounded-none"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 bg-[#1B3A2E] text-[#FAF7F1]">
          <h2 className="text-lg font-semibold tracking-wide">Assistente</h2>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar assistente"
            title="Fechar assistente"
            className="p-2 -mr-2 rounded-md hover:bg-[#2F5240]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-5 space-y-7">
          {/* Anexe universal */}
          <section aria-label="Anexe">
            <h3 className="flex items-center gap-2 text-base font-semibold text-[#1B3A2E]">
              <Paperclip className="w-4 h-4 text-[#B07A63]" />
              Anexe
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-[#6E5E52]">
              Foto ou documento: eu guardo, leio o que der e proponho onde
              arquivar. Nada é gravado sem você confirmar.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <button
                ref={tirarFotoRef}
                type="button"
                disabled={processando}
                onClick={() => fotoInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-2 px-4 py-5 text-sm font-semibold rounded-lg bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-50"
              >
                <Camera className="w-6 h-6" />
                {processando ? 'Recebendo…' : 'Tirar foto'}
              </button>
              <button
                type="button"
                disabled={processando}
                onClick={() => arquivoInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-2 px-4 py-5 text-sm font-semibold rounded-lg border-2 border-[#1B3A2E] text-[#1B3A2E] hover:bg-[#EFE4D6] disabled:opacity-50"
              >
                <FileUp className="w-6 h-6" />
                {processando ? 'Recebendo…' : 'Escolher arquivo'}
              </button>
            </div>
            <input
              ref={fotoInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              aria-label="Tirar foto para anexar"
              className="sr-only"
              onChange={(e) => aoEscolherArquivo(e.currentTarget)}
            />
            <input
              ref={arquivoInputRef}
              type="file"
              accept=".pdf,.docx,image/jpeg,image/png,image/webp"
              aria-label="Escolher arquivo para anexar"
              className="sr-only"
              onChange={(e) => aoEscolherArquivo(e.currentTarget)}
            />
            {processando && (
              <p className="mt-2 text-xs text-[#8C7B6E]" role="status">
                Recebendo o arquivo…
              </p>
            )}
            {erroAnexo && (
              <p role="alert" className="mt-2 text-xs font-medium text-[#8F2D2D]">
                {erroAnexo}
              </p>
            )}
          </section>

          {/* Perguntas prontas + busca nos registros (sem conversa livre) */}
          <section aria-label="Perguntar">
            <h3 className="text-base font-semibold text-[#1B3A2E]">Perguntar</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => perguntar('vencem_30_dias')}
                className={classeChip}
              >
                O que vence em 30 dias?
              </button>
              <button
                type="button"
                onClick={() => perguntar('ncs_abertas')}
                className={classeChip}
              >
                NCs abertas
              </button>
              <button
                type="button"
                aria-expanded={seletorClienteAberto}
                onClick={() => setSeletorClienteAberto((v) => !v)}
                className={classeChip}
              >
                Pendências do cliente…
              </button>
            </div>
            {seletorClienteAberto && (
              <div className="mt-3">
                <label htmlFor={`${uid}-pendencias`} className={classeRotulo}>
                  Cliente
                </label>
                <select
                  id={`${uid}-pendencias`}
                  value={clientePendencias}
                  onChange={(e) => {
                    setClientePendencias(e.target.value);
                    if (e.target.value)
                      perguntar('pendencias_cliente', e.target.value);
                  }}
                  className={classeCampo}
                >
                  <option value="">Escolha o cliente…</option>
                  {clientesAtivos.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nome}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <form
              className="mt-4 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                buscar();
              }}
            >
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[#B07A63] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <label htmlFor={`${uid}-busca`} className="sr-only">
                  Buscar nos registros
                </label>
                <input
                  ref={buscaInputRef}
                  id={`${uid}-busca`}
                  type="search"
                  value={busca}
                  autoComplete="off"
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar nos registros"
                  className={`${classeCampo} pl-9`}
                />
              </div>
              <button
                type="submit"
                disabled={!busca.trim()}
                className="px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-50 shrink-0"
              >
                Buscar
              </button>
            </form>
          </section>

          {/* Fio de respostas — mais recente no topo */}
          {respostas.length > 0 && (
            <section aria-label="Respostas" className="space-y-3">
              {respostas.map(({ id, resposta }) => (
                <article
                  key={id}
                  className="rounded-lg bg-[#FFFDF9] border border-[#E8D5CC] p-4"
                >
                  <h4 className="text-sm font-semibold text-[#1B3A2E]">
                    {resposta.titulo}
                  </h4>
                  <p className="mt-1 text-sm leading-relaxed text-[#4A433D]">
                    {resposta.resumo}
                  </p>
                  {resposta.itens.length > 0 && (
                    <ul className="mt-3 divide-y divide-[#E8D5CC]">
                      {resposta.itens.map((item, i) => (
                        <li key={`${item.fonte.tipo}-${item.fonte.id}-${i}`}>
                          <button
                            type="button"
                            onClick={() => onAbrirFonte(item.fonte)}
                            aria-label={`Abrir ${item.fonte.rotulo}`}
                            className="w-full text-left py-2.5 hover:bg-[#FAF7F1] rounded transition-colors"
                          >
                            <span className="block text-sm font-medium text-[#1A1A18]">
                              {item.texto}
                            </span>
                            {item.detalhe && (
                              <span className="block mt-0.5 text-xs text-[#8C7B6E]">
                                {item.detalhe}
                              </span>
                            )}
                            <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#1B3A2E] underline underline-offset-4">
                              Abrir · {item.fonte.rotulo}
                              <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </section>
          )}

          {/* Fila de recebidos aguardando a decisão da RT */}
          <section aria-label="Arquivos aguardando revisão">
            <h3 className="text-base font-semibold text-[#1B3A2E]">
              Aguardando sua revisão
              {fila.length > 0 && (
                <span className="ml-2 text-xs font-medium tabular-nums px-1.5 py-0.5 rounded bg-[#B07A63] text-[#FAF7F1]">
                  {fila.length}
                </span>
              )}
            </h3>
            {fila.length === 0 ? (
              <p className="mt-2 text-sm text-[#6E5E52]">
                Nenhum arquivo aguardando revisão.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {fila.map((recebido) => (
                  <RecebidoCard
                    key={recebido.id}
                    recebido={recebido}
                    estabs={estabs}
                    onConfirmarPlano={onConfirmarPlano}
                    onDescartar={onDescartar}
                    onExpurgar={onExpurgar}
                  />
                ))}
              </ul>
            )}

            {(arquivados > 0 || descartados > 0) && (
              <p className="mt-3 text-xs text-[#8C7B6E] tabular-nums">
                {arquivados} arquivado{arquivados === 1 ? '' : 's'} ·{' '}
                {descartados} descartado{descartados === 1 ? '' : 's'}
              </p>
            )}
            {descartados > 0 && (
              <button
                type="button"
                disabled={limpando}
                onClick={() => {
                  setLimpando(true);
                  setErroFila(null);
                  void (async () => {
                    try {
                      await onLimparDescartados();
                    } catch {
                      setErroFila(
                        'Não consegui limpar os descartados agora. Tente de novo.'
                      );
                    } finally {
                      setLimpando(false);
                    }
                  })();
                }}
                className="mt-2 px-3 py-2.5 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] disabled:opacity-50"
              >
                {limpando
                  ? 'Limpando…'
                  : `Limpar arquivos descartados (${descartados})`}
              </button>
            )}
            {erroFila && (
              <p role="alert" className="mt-2 text-xs font-medium text-[#8F2D2D]">
                {erroFila}
              </p>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}
