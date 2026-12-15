import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Bot,
  CheckCircle2,
  FileText,
  Pencil,
  PenLine,
  Send,
  Archive,
  ExternalLink,
} from 'lucide-react';
import {
  EXIGENCIAS_ORIGENS,
  type Estab,
  type Exigencia,
  type ExigenciaOrigem,
  type Resposta,
} from '../types/domain';
import type { UpdateExigenciaMetaParams } from '../services/repository';
import { formatDateBR, formatDateTimeBR, maskDateBR, parseDateBRToISO } from '../utils/date';
import { canGerarMinuta, descreverDistanciaPrazo } from '../utils/exigencias';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  ExigenciaStatusBadge,
  RespostaStatusBadge,
} from '../components/ExigenciaBadges';

interface ExigenciaDetailPageProps {
  exigencia: Exigencia;
  estab: Estab | null;
  respostas: Resposta[];
  userEmail: string | null;
  simConfigured: boolean;
  generatingMinuta: boolean;
  onBack: () => void;
  onOpenFile: (exigencia: Exigencia) => void;
  onGerarMinuta: (exigencia: Exigencia) => void;
  onNewRespostaManual: (exigencia: Exigencia) => void;
  onEditResposta: (resposta: Resposta) => void;
  onAprovarResposta: (resposta: Resposta) => Promise<void>;
  onMarcarEnviada: (resposta: Resposta) => Promise<void>;
  onEncerrarExigencia: (exigencia: Exigencia) => Promise<void>;
  onUpdateMeta: (params: UpdateExigenciaMetaParams) => Promise<void>;
  /** Achado 5: o nome do cliente no cabeçalho abre a ficha dele. */
  onOpenClient?: (
    estabId: string,
    initialTab?: 'anexos' | 'checklist' | 'visitas'
  ) => void;
}

export function ExigenciaDetailPage({
  exigencia,
  estab,
  respostas,
  userEmail,
  simConfigured,
  generatingMinuta,
  onBack,
  onOpenFile,
  onGerarMinuta,
  onNewRespostaManual,
  onEditResposta,
  onAprovarResposta,
  onMarcarEnviada,
  onEncerrarExigencia,
  onUpdateMeta,
  onOpenClient,
}: ExigenciaDetailPageProps) {
  const [confirmAprovar, setConfirmAprovar] = useState<Resposta | null>(null);
  const [confirmEnvio, setConfirmEnvio] = useState<Resposta | null>(null);
  const [confirmEncerrar, setConfirmEncerrar] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [editingMeta, setEditingMeta] = useState(false);
  const [metaOrigem, setMetaOrigem] = useState<ExigenciaOrigem>(exigencia.origem);
  const [metaNumero, setMetaNumero] = useState(exigencia.numero ?? '');
  const [metaTitulo, setMetaTitulo] = useState(exigencia.titulo ?? '');
  const [metaPrazo, setMetaPrazo] = useState(
    exigencia.prazo ? formatDateBR(exigencia.prazo) : ''
  );
  const [metaRecebimento, setMetaRecebimento] = useState(
    exigencia.dataRecebimento ? formatDateBR(exigencia.dataRecebimento) : ''
  );
  const [metaObs, setMetaObs] = useState(exigencia.obs ?? '');
  const [metaError, setMetaError] = useState<string | null>(null);

  const aprovadoPorLabel = userEmail ?? 'RT (modo demonstração)';
  const isEncerrada = exigencia.status === 'encerrada';
  const isRespondida = exigencia.status === 'respondida';
  const canGenerate = canGerarMinuta(exigencia.status);

  // Ao (re)abrir o editor, sincroniza os campos com os dados atuais da
  // exigência — sem isso, uma edição salva continuaria mostrando os valores
  // antigos na próxima abertura (o useState inicial só roda na montagem).
  const openMetaEditor = () => {
    setMetaOrigem(exigencia.origem);
    setMetaNumero(exigencia.numero ?? '');
    setMetaTitulo(exigencia.titulo ?? '');
    setMetaPrazo(exigencia.prazo ? formatDateBR(exigencia.prazo) : '');
    setMetaRecebimento(
      exigencia.dataRecebimento ? formatDateBR(exigencia.dataRecebimento) : ''
    );
    setMetaObs(exigencia.obs ?? '');
    setMetaError(null);
    setEditingMeta(true);
  };

  const runAction = async (key: string, fn: () => Promise<void>) => {
    if (busyAction) return;
    setBusyAction(key);
    setActionError(null);
    try {
      await fn();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erro ao executar a ação.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveMeta = async (e: FormEvent) => {
    e.preventDefault();
    if (busyAction) return;
    setMetaError(null);
    const parsedPrazo = parseDateBRToISO(metaPrazo);
    if (parsedPrazo.error) {
      setMetaError(`Prazo inválido: ${parsedPrazo.error}`);
      return;
    }
    const parsedRecebimento = parseDateBRToISO(metaRecebimento);
    if (parsedRecebimento.error) {
      setMetaError(`Data de recebimento inválida: ${parsedRecebimento.error}`);
      return;
    }
    await runAction('meta', async () => {
      await onUpdateMeta({
        id: exigencia.id,
        origem: metaOrigem,
        numero: metaNumero.trim() || null,
        titulo: metaTitulo.trim() || null,
        prazo: parsedPrazo.iso,
        dataRecebimento: parsedRecebimento.iso,
        obs: metaObs.trim() || null,
      });
      setEditingMeta(false);
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-6 border-b border-[#E8D5CC]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm text-[#1B3A2E] hover:text-[#B07A63] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar para exigências</span>
        </button>

        <div className="mt-3 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs tracking-wide text-[#B07A63] font-medium">
              {exigencia.origem}
              {exigencia.numero ? ` · ${exigencia.numero}` : ''}
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-semibold text-[#1B3A2E] leading-snug">
              {exigencia.titulo ?? 'Exigência sem título'}
            </h1>
            <p className="mt-1 text-sm text-[#6E5E52]">
              {estab && onOpenClient ? (
                <button
                  type="button"
                  onClick={() => onOpenClient(estab.id, 'anexos')}
                  title={`Abrir ficha de ${estab.nome}`}
                  className="font-medium text-[#1B3A2E] hover:underline"
                >
                  {estab.nome}
                </button>
              ) : (
                estab?.nome ?? 'Estabelecimento não localizado'
              )}
              {estab?.cidade ? ` · ${estab.cidade}` : ''}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <ExigenciaStatusBadge status={exigencia.status} />
              {/* Auditoria de UX, #18: prazo numa linha só, igual à lista —
                  o selo "Prazo vence em 5 dias" + "Prazo 15/12/2026" em
                  separado duplicava a informação. */}
              {exigencia.prazo ? (
                <span className="text-xs text-[#8C7B6E] tabular-nums">
                  Prazo: {formatDateBR(exigencia.prazo)} (
                  {descreverDistanciaPrazo(exigencia.prazo)})
                </span>
              ) : (
                <span className="text-xs text-[#8C7B6E]">Sem prazo</span>
              )}
              <span className="text-xs text-[#8C7B6E] tabular-nums">
                Recebida em {formatDateBR(exigencia.dataRecebimento)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            {!isEncerrada && (
              <>
                <button
                  type="button"
                  onClick={() => (editingMeta ? setEditingMeta(false) : openMetaEditor())}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>{editingMeta ? 'Cancelar edição' : 'Editar dados'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmEncerrar(true)}
                  disabled={busyAction !== null}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#5C4F44] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>Encerrar exigência</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]"
        >
          {actionError}
        </div>
      )}

      {/* Edição de metadados */}
      {editingMeta && !isEncerrada && (
        <form
          onSubmit={handleSaveMeta}
          className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-5 space-y-4"
        >
          <h2 className="text-xl font-semibold text-[#1B3A2E]">Editar dados da exigência</h2>
          {metaError && (
            <div
              role="alert"
              className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]"
            >
              {metaError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="exigencia-meta-origem" className="block text-sm font-medium text-[#1B3A2E] mb-1">
                Órgão de origem
              </label>
              <select
                id="exigencia-meta-origem"
                value={metaOrigem}
                onChange={(e) => setMetaOrigem(e.target.value as ExigenciaOrigem)}
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
              >
                {EXIGENCIAS_ORIGENS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="exigencia-meta-numero" className="block text-sm font-medium text-[#1B3A2E] mb-1">
                Número do documento
              </label>
              <input
                id="exigencia-meta-numero"
                type="text"
                value={metaNumero}
                onChange={(e) => setMetaNumero(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="exigencia-meta-titulo" className="block text-sm font-medium text-[#1B3A2E] mb-1">
                Título / assunto
              </label>
              <input
                id="exigencia-meta-titulo"
                type="text"
                value={metaTitulo}
                onChange={(e) => setMetaTitulo(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
              />
            </div>
            <div>
              <label htmlFor="exigencia-meta-prazo" className="block text-sm font-medium text-[#1B3A2E] mb-1">
                Prazo de resposta
              </label>
              <input
                id="exigencia-meta-prazo"
                type="text"
                inputMode="numeric"
                value={metaPrazo}
                onChange={(e) => setMetaPrazo(maskDateBR(e.target.value))}
                placeholder="DD/MM/AAAA"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] tabular-nums text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>
            <div>
              <label htmlFor="exigencia-meta-recebimento" className="block text-sm font-medium text-[#1B3A2E] mb-1">
                Data de recebimento
              </label>
              <input
                id="exigencia-meta-recebimento"
                type="text"
                inputMode="numeric"
                value={metaRecebimento}
                onChange={(e) => setMetaRecebimento(maskDateBR(e.target.value))}
                placeholder="DD/MM/AAAA"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] tabular-nums text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="exigencia-meta-obs" className="block text-sm font-medium text-[#1B3A2E] mb-1">
                Observação
              </label>
              <textarea
                id="exigencia-meta-obs"
                rows={2}
                value={metaObs}
                onChange={(e) => setMetaObs(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditingMeta(false)}
              disabled={busyAction !== null}
              className="px-4 py-2 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={busyAction !== null}
              className="px-5 py-2 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors disabled:opacity-50"
            >
              {busyAction === 'meta' ? 'Salvando...' : 'Salvar dados'}
            </button>
          </div>
        </form>
      )}

      {/* Arquivo + texto extraído */}
      <section className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-[#1B3A2E]">Documento recebido</h2>
          {exigencia.arquivoNome && (
            <button
              type="button"
              onClick={() => onOpenFile(exigencia)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Abrir arquivo original</span>
            </button>
          )}
        </div>
        {exigencia.arquivoNome ? (
          <p className="text-sm text-[#6E5E52] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#B07A63] shrink-0" />
            <span className="truncate">{exigencia.arquivoNome}</span>
          </p>
        ) : (
          <p className="text-sm text-[#8C7B6E]">Nenhum arquivo vinculado a esta exigência.</p>
        )}
        {exigencia.textoExtraido ? (
          <div>
            <h3 className="text-lg font-semibold text-[#1B3A2E] mb-1.5">
              Texto extraído do documento
            </h3>
            <pre className="font-serif-editorial whitespace-pre-wrap break-words text-sm leading-relaxed text-[#1A1A18] bg-[#FAF7F1] border border-[#E8D5CC] rounded-md p-4 max-h-72 overflow-y-auto">
              {exigencia.textoExtraido}
            </pre>
          </div>
        ) : (
          <p className="text-sm text-[#8C7B6E]">
            O texto do documento ainda não foi extraído. Gere a minuta com o módulo SIM
            para extrair o texto e redigir o rascunho.
          </p>
        )}
        {exigencia.obs && (
          <p className="text-sm text-[#6E5E52]">
            <span className="font-medium text-[#1B3A2E]">Observação: </span>
            {exigencia.obs}
          </p>
        )}
      </section>

      {/* Minutas / respostas */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[#1B3A2E]">Minutas e respostas</h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              Rascunho → aprovado → enviado. Só a RT aprova; o envio ao órgão é manual,
              fora do sistema.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {simConfigured && (
              <button
                type="button"
                onClick={() => onGerarMinuta(exigencia)}
                disabled={!canGenerate || generatingMinuta || busyAction !== null}
                title={
                  !canGenerate
                    ? 'A minuta só pode ser gerada antes da resposta ao órgão'
                    : 'Extrai o texto e gera a minuta em rascunho'
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap disabled:opacity-50"
              >
                <Bot className="w-4 h-4" />
                <span>{generatingMinuta ? 'Gerando minuta...' : 'Gerar minuta com IA'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNewRespostaManual(exigencia)}
              disabled={isEncerrada || isRespondida || busyAction !== null}
              title={
                isRespondida
                  ? 'Exigência já respondida — se o órgão pedir complementação, registre uma nova exigência'
                  : 'Escrever a minuta manualmente, sem o módulo SIM'
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md border border-[#1B3A2E] text-[#1B3A2E] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap disabled:opacity-50"
            >
              <PenLine className="w-4 h-4" />
              <span>Nova minuta manual</span>
            </button>
          </div>
        </div>

        {!simConfigured && (
          <p className="text-xs text-[#8C7B6E]">
            A geração automática chega quando o módulo SIM for ligado — por
            enquanto, escreva a minuta manualmente; o fluxo de aprovação e
            envio funciona do mesmo jeito.
          </p>
        )}

        {generatingMinuta && (
          <div
            role="status"
            className="p-4 rounded-md bg-[#4A7A60] border border-[#4A7A60] text-sm text-[#FAF7F1]"
          >
            Gerando minuta no módulo SIM — a extração do texto e a redação podem levar
            alguns minutos. Não feche esta tela.
          </div>
        )}

        {respostas.length === 0 ? (
          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-8 text-center">
            <p className="text-base font-medium text-[#1B3A2E]">Nenhuma minuta ainda.</p>
            <p className="mt-1 text-xs text-[#8C7B6E] max-w-md mx-auto">
              {simConfigured
                ? 'Gere a minuta com o módulo SIM ou escreva uma minuta manual para começar a resposta.'
                : 'Escreva uma minuta manual para começar a resposta.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {respostas.map((resposta, index) => (
              <article
                key={resposta.id}
                className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-[#1B3A2E]">
                      Minuta {respostas.length - index}
                      {resposta.geradaPor === 'gemini'
                        ? simConfigured
                          ? ' · gerada pelo módulo SIM'
                          : ' · escrita manualmente'
                        : ' · manual'}
                    </h3>
                    <RespostaStatusBadge status={resposta.status} />
                  </div>
                  <span className="text-xs text-[#8C7B6E] tabular-nums">
                    Criada em {formatDateTimeBR(resposta.criadoEm)}
                  </span>
                </div>

                <pre className="font-serif-editorial whitespace-pre-wrap break-words text-sm leading-relaxed text-[#1A1A18] bg-[#FAF7F1] border border-[#E8D5CC] rounded-md p-4 max-h-96 overflow-y-auto">
                  {resposta.minuta}
                </pre>

                {(resposta.normasCitadas || resposta.planoAcao) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    {resposta.normasCitadas && (
                      <div className="bg-[#FAF7F1] border border-[#E8D5CC] rounded-md p-3">
                        <p className="font-medium text-[#1B3A2E] text-xs mb-1">
                          Normas citadas
                        </p>
                        <p className="text-[#1A1A18] whitespace-pre-wrap break-words">
                          {resposta.normasCitadas}
                        </p>
                      </div>
                    )}
                    {resposta.planoAcao && (
                      <div className="bg-[#FAF7F1] border border-[#E8D5CC] rounded-md p-3">
                        <p className="font-medium text-[#1B3A2E] text-xs mb-1">
                          Plano de ação
                        </p>
                        <p className="text-[#1A1A18] whitespace-pre-wrap break-words">
                          {resposta.planoAcao}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#8C7B6E]">
                  {resposta.aprovadoPor && (
                    <span>
                      Aprovada por {resposta.aprovadoPor}
                      {resposta.aprovadoEm ? ` em ${formatDateTimeBR(resposta.aprovadoEm)}` : ''}
                    </span>
                  )}
                  {resposta.status === 'aprovado' && resposta.aprovadoEm && (
                    <span className="text-[#4A7A60] font-medium">
                      Aprovada por RT em {formatDateBR(resposta.aprovadoEm)} — pronta para envio
                    </span>
                  )}
                  {resposta.enviadoEm && (
                    <span className="text-[#4A7A60] font-medium">
                      Enviada em {formatDateTimeBR(resposta.enviadoEm)}
                    </span>
                  )}
                  {resposta.status === 'rascunho' && resposta.obs && (
                    <span>Obs.: {resposta.obs}</span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {resposta.status === 'rascunho' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onEditResposta(resposta)}
                        disabled={busyAction !== null}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] transition-colors disabled:opacity-50"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Editar rascunho</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAprovar(resposta)}
                        disabled={busyAction !== null}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Aprovar minuta</span>
                      </button>
                    </>
                  )}
                  {resposta.status === 'aprovado' && (
                    <button
                      type="button"
                      onClick={() => setConfirmEnvio(resposta)}
                      disabled={busyAction !== null}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Marcar como enviada</span>
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirmAprovar)}
        title="Aprovar esta minuta?"
        description={`A minuta será marcada como aprovada, com o registro "aprovado por ${aprovadoPorLabel}". A aprovação não envia nada ao órgão — o envio continua manual, pela RT.`}
        confirmLabel="Aprovar minuta"
        loading={busyAction === `aprovar-${confirmAprovar?.id ?? ''}`}
        onConfirm={() => {
          if (!confirmAprovar) return;
          const resposta = confirmAprovar;
          setConfirmAprovar(null);
          void runAction(`aprovar-${resposta.id}`, () => onAprovarResposta(resposta));
        }}
        onCancel={() => setConfirmAprovar(null)}
      />

      <ConfirmDialog
        open={Boolean(confirmEnvio)}
        title="Marcar minuta como enviada?"
        description="Confirme apenas depois de enviar a resposta ao órgão pelo canal oficial (protocolo, e-mail ou entrega). O sistema não envia nada sozinho — este registro apenas marca a minuta como enviada e a exigência como respondida."
        confirmLabel="Confirmar envio manual"
        loading={busyAction === `enviar-${confirmEnvio?.id ?? ''}`}
        onConfirm={() => {
          if (!confirmEnvio) return;
          const resposta = confirmEnvio;
          setConfirmEnvio(null);
          void runAction(`enviar-${resposta.id}`, () => onMarcarEnviada(resposta));
        }}
        onCancel={() => setConfirmEnvio(null)}
      />

      <ConfirmDialog
        open={confirmEncerrar}
        title={`Encerrar "${exigencia.titulo ?? exigencia.numero ?? 'esta exigência'}"?`}
        description="A exigência encerrada sai da lista de pendências, mas o histórico (documento, texto extraído e minutas) é preservado. Não é possível reabrir nem editar uma exigência encerrada."
        confirmLabel="Encerrar exigência"
        loading={busyAction === 'encerrar'}
        onConfirm={() => {
          setConfirmEncerrar(false);
          void runAction('encerrar', () => onEncerrarExigencia(exigencia));
        }}
        onCancel={() => setConfirmEncerrar(false)}
      />
    </div>
  );
}
