import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileText, X } from 'lucide-react';
import type { Doc, DocInput, Estab, Modelo, MonitorNorma } from '../types/domain';
import {
  baixarDocx,
  buscarLogoDocx,
  gerarDocx,
  nomeArquivoDocx,
  substituirPlaceholders,
} from '../utils/docxGenerator';
import { DocumentoPreview } from './DocumentoPreview';
import { descreverModelo } from '../services/modeloLogic';
import { DocumentoGeradoViewerModal } from './DocumentoGeradoViewerModal';
import { useDocumentoGeradoViewer } from '../hooks/useDocumentoGeradoViewer';
import {
  linhasMarcacaoEmissao,
  montarRegistroEmissao,
  montarRegistroEmissaoAsync,
  normasCitadasParaEmissao,
  registrarEmissaoPosDownload,
} from '../services/emissaoLogic';

interface ModeloPreviewModalProps {
  open: boolean;
  modelo: Modelo | null;
  estabs: Estab[];
  /** §99 — monitor p/ a marcação de emissão (normas citadas/selo). */
  normas?: MonitorNorma[];
  onCreateDoc: (input: DocInput) => Promise<Doc>;
  onClose: () => void;
}

/**
 * Pré-visualização formatada do modelo (mesma estrutura do .docx gerado),
 * com os placeholders substituídos pelos dados do cliente selecionado, e
 * geração do documento: cria o Doc (via repositório, versao 1) e baixa o
 * .docx com os placeholders substituídos pelos dados do cliente + data.
 * Placeholders não resolvidos são listados ANTES do download — o arquivo
 * gerado mantém o placeholder como está, nunca apaga conteúdo em silêncio.
 */
export function ModeloPreviewModal({
  open,
  modelo,
  estabs,
  normas,
  onCreateDoc,
  onClose,
}: ModeloPreviewModalProps) {
  const estabsAtivos = estabs.filter((e) => !e.arquivado);

  const [estabId, setEstabId] = useState('');
  const [naoResolvidos, setNaoResolvidos] = useState<string[] | null>(null);
  // Auditoria de UX (F11): modelo esqueleto exige confirmação antes de
  // gerar — o documento sai quase vazio.
  const [esqueletoConfirmado, setEsqueletoConfirmado] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Onda do visualizador: o .docx gerado, além de baixar, abre bonito
  // no próprio sistema (DocumentoGeradoViewerModal) — mesmo blob, sem
  // gerar nem baixar duas vezes; a URL é revogada ao fechar.
  const { viewer, abrirViewer, fecharViewer } = useDocumentoGeradoViewer();

  // Inicializa apenas ao abrir ou trocar o modelo — nunca sobrescreve a
  // escolha da RT enquanto o modal está aberto.
  const modeloId = modelo?.id ?? 'none';
  useEffect(() => {
    if (!open) return;
    setEstabId(''); // Auditoria de UX (A5): vazio por padrão — o botão "Gerar documento" fica desabilitado sem cliente.
    setNaoResolvidos(null);
    setEsqueletoConfirmado(false);
    setGenerating(false);
    setDone(false);
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, modeloId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !generating) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, generating]);

  if (!open || !modelo) return null;

  const descricaoModelo = descreverModelo(modelo.corpo);
  const estabSelecionado = estabsAtivos.find((e) => e.id === estabId) ?? null;

  // Pré-visualização com os placeholders substituídos pelos dados do
  // cliente selecionado — é o texto que vai sair no .docx. Sem cliente
  // selecionado, os campos do cliente saem vazios (e as linhas que perdem
  // campos são limpas): a prévia nunca mostra {{...}} cru na folha.
  const textoPreview = substituirPlaceholders(
    modelo.corpo ?? '',
    estabSelecionado ?? { nome: '' },
    new Date(),
  ).texto;

  // §99: com cliente escolhido, a prévia mostra a mesma marcação de
  // emissão que vai impressa no .docx (selo/jurisdição/normas/hash).
  const marcacaoPreview = estabSelecionado
    ? linhasMarcacaoEmissao(
        montarRegistroEmissao({
          titulo: modelo.titulo,
          textoFinal: textoPreview,
          clienteNome: estabSelecionado.nome,
          inspecaoTipo: estabSelecionado.inspecaoTipo,
          normasCitadas: normasCitadasParaEmissao(textoPreview, normas ?? []),
        }),
      )
    : undefined;

  const handleGerar = async () => {
    if (generating || done) return;
    if (!estabSelecionado) {
      setError('Selecione o cliente para gerar o documento.');
      return;
    }

    // Primeiro clique num modelo esqueleto: avisar e pedir confirmação
    // (o documento vai sair quase vazio). Segundo clique: gerar.
    if (descricaoModelo.soTitulos && !esqueletoConfirmado) {
      setEsqueletoConfirmado(true);
      return;
    }

    // Primeiro clique: conferir placeholders não resolvidos e avisar
    // (lista) ANTES de baixar. Segundo clique: baixar mesmo assim.
    if (naoResolvidos === null) {
      const { naoResolvidos: pendentes } = substituirPlaceholders(
        modelo.corpo ?? '',
        estabSelecionado,
        new Date()
      );
      if (pendentes.length > 0) {
        setNaoResolvidos(pendentes);
        return;
      }
    }

    setGenerating(true);
    setError(null);
    try {
      const hoje = new Date();
      await onCreateDoc({
        estabId: estabSelecionado.id,
        modeloId: modelo.id,
        titulo: modelo.titulo,
        corpo: modelo.corpo,
        status: 'rascunho',
      });
      // §99 — registro de emissão (hash/versão do conhecimento/
      // jurisdição/selo) impresso no .docx e salvo no aparelho.
      const textoFinal = substituirPlaceholders(
        modelo.corpo ?? '',
        estabSelecionado,
        hoje,
      ).texto;
      const registro = await montarRegistroEmissaoAsync({
        titulo: modelo.titulo,
        textoFinal,
        clienteNome: estabSelecionado.nome,
        inspecaoTipo: estabSelecionado.inspecaoTipo,
        normasCitadas: normasCitadasParaEmissao(textoFinal, normas ?? []),
        emitidoEm: hoje.toISOString(),
      });
      const blob = await gerarDocx({
        titulo: modelo.titulo,
        corpo: modelo.corpo ?? '',
        estab: estabSelecionado,
        data: hoje,
        marcacaoEmissao: linhasMarcacaoEmissao(registro),
        // Logo reduzido no cabeçalho; sem logo (fetch falhou) o documento
        // sai só com a marca em texto, sem erro para a usuária.
        logo: await buscarLogoDocx(),
      });
      const fileName = nomeArquivoDocx(modelo.titulo, estabSelecionado.nome, hoje);
      // §104: registro de emissão só depois do download, com o hash
      // do arquivo baixado (antes persistia antes de gerar/baixar).
      await registrarEmissaoPosDownload({
        blob,
        nomeArquivo: fileName,
        registro,
        baixar: baixarDocx,
      });
      setDone(true);
      // Passo a mais, não substituição: a pré-visualização formatada e o
      // download continuam como estão; o documento gerado abre também no
      // visualizador, no próprio sistema.
      abrirViewer(blob, fileName, modelo.titulo, 'docx');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Não foi possível gerar o documento.'
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A18]/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modelo-preview-title"
    >
      <div className="w-full max-w-3xl rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8D5CC]">
          <div className="min-w-0">
            <h2
              id="modelo-preview-title"
              className="text-xl font-semibold text-[#1B3A2E] truncate"
            >
              {modelo.titulo}
            </h2>
            <p className="text-xs text-[#8C7B6E] mt-0.5">
              {modelo.categoria ?? 'Sem categoria'}
              {modelo.pastaPadrao ? ` · Vai para a pasta: ${modelo.pastaPadrao}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={generating}
            aria-label="Fechar pré-visualização do modelo"
            className="p-2 text-[#8C7B6E] hover:text-[#1A1A18] rounded-md transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]"
            >
              {error}
            </div>
          )}

          {done && (
            <div
              role="status"
              className="p-3 rounded-md bg-[#4A7A60] border border-[#4A7A60] text-sm text-[#FAF7F1] flex items-start gap-2"
            >
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <p>
                Documento salvo em <strong>Documentos</strong> (versão 1, rascunho) e
                arquivo .docx baixado.
              </p>
            </div>
          )}

          {naoResolvidos !== null && naoResolvidos.length > 0 && !done && (
            <div
              role="alert"
              className="p-4 rounded-md bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#7D4D39] flex items-start gap-3"
            >
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#B07A63]" />
              <div className="space-y-1">
                <p className="font-semibold text-[#1B3A2E]">
                  Campos sem dado para preencher — vão sair no .docx como estão
                </p>
                <p className="text-xs leading-relaxed">
                  O cliente não tem esses dados preenchidos (ou o modelo usa um
                  campo desconhecido). Confira e, se quiser, baixe mesmo assim:
                </p>
                <ul className="text-xs list-disc list-inside tabular-nums">
                  {naoResolvidos.map((p) => (
                    <li key={p}>
                      <code className="px-1 py-0.5 rounded bg-[#FAF7F1] text-[#1B3A2E]">
                        {p}
                      </code>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {descricaoModelo.soTitulos && (
            <div
              role="alert"
              className="p-3 rounded-md bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#7D4D39] flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#B07A63]" />
              <p>
                <strong>Modelo sem texto — só títulos de seção.</strong>{' '}
                O documento gerado vai sair quase vazio; complete o texto do
                modelo antes de enviar ao cliente.
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="modelo-preview-estab"
              className="block text-sm font-medium text-[#1B3A2E] mb-1"
            >
              Cliente <span className="text-[#8F2D2D]">*</span>
            </label>
            <select
              id="modelo-preview-estab"
              value={estabId}
              onChange={(e) => {
                setEstabId(e.target.value);
                setNaoResolvidos(null);
                setDone(false);
              }}
              disabled={generating || done}
              className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] disabled:opacity-60"
            >
              {estabsAtivos.length === 0 ? (
                <option value="">Nenhum cliente ativo cadastrado</option>
              ) : (
                <option value="">Selecione o cliente</option>
              )}
              {estabsAtivos.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-sm font-medium text-[#1B3A2E] mb-1 flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#B07A63]" />
              Pré-visualização — como vai sair no .docx
              {estabSelecionado
                ? ` (${estabSelecionado.nome})`
                : ' (escolha o cliente para ver com os dados dele)'}
            </p>
            <DocumentoPreview titulo={modelo.titulo} texto={textoPreview} marcacaoEmissao={marcacaoPreview} />
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#E8D5CC] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={generating}
            className="px-4 py-2 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            Fechar
          </button>
          {!done && (
            <button
              type="button"
              onClick={() => void handleGerar()}
              disabled={generating || !estabSelecionado}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              {generating
                ? 'Gerando...'
                : descricaoModelo.soTitulos && esqueletoConfirmado
                  ? 'Gerar mesmo assim'
                  : naoResolvidos !== null && naoResolvidos.length > 0
                    ? 'Baixar mesmo assim'
                    : 'Gerar documento'}
            </button>
          )}
        </div>
      </div>

      <DocumentoGeradoViewerModal
        open={viewer !== null}
        titulo={viewer?.titulo ?? modelo.titulo}
        blobUrl={viewer?.blobUrl ?? null}
        fileName={viewer?.fileName ?? ''}
        tipo="docx"
        onClose={fecharViewer}
      />
    </div>
  );
}
