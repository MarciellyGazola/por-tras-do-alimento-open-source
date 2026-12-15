import { useMemo, useState } from 'react';
import { AlertTriangle, ClipboardList, Download, Edit3, FileText, Plus, RefreshCw } from 'lucide-react';
import type { Anexo, Estab, MonitorNorma, Pac, PacStatus } from '../types/domain';
import { formatDateBR } from '../utils/date';
import {
  avaliarPacSimplificado,
  gerarTextoPacSimplificado,
} from '../services/filaPos87Logic';
import { GfsiPanel } from '../components/KpisGfsiPanels';
import { gerarTextoPac, tituloDocumentoPac } from '../services/pacLogic';
import {
  baixarDocx,
  buscarLogoDocx,
  gerarDocx,
  nomeArquivoDocx,
  substituirPlaceholders,
} from '../utils/docxGenerator';
import {
  derivarJurisdicao,
  linhasMarcacaoEmissao,
  montarRegistroEmissaoAsync,
  normasCitadasParaEmissao,
  registrarEmissaoPosDownload,
} from '../services/emissaoLogic';

interface PacsPageProps {
  pacs: Pac[];
  estabs: Estab[];
  /** §104 — monitor p/ a marcação de emissão do .docx do PAC. */
  normas?: MonitorNorma[];
  anexos: Anexo[];
  loading: boolean;
  tableMissing?: boolean;
  loadError?: string | null;
  onRetryLoad: () => void;
  onNewPac: () => void;
  onEditPac: (pac: Pac) => void;
  onOpenAnexo?: (anexo: Anexo) => void;
  /** Achado 5: o nome do cliente em cada PAC abre a ficha dele. */
  onOpenClient?: (
    estabId: string,
    initialTab?: 'anexos' | 'checklist' | 'visitas'
  ) => void;
}

type StatusFilter = 'todos' | PacStatus;

const STATUS_LABEL: Record<PacStatus, string> = {
  vigente: 'Vigente',
  em_revisao: 'Em revisão',
  desatualizado: 'Desatualizado',
};

const STATUS_CLASS: Record<PacStatus, string> = {
  vigente: 'bg-[#4A7A60] text-[#FAF7F1]',
  em_revisao: 'bg-[#F6ECE6] text-[#8A5641]',
  desatualizado: 'bg-[#F7E8E6] text-[#8F2D2D]',
};

export function PacsPage({
  pacs,
  estabs,
  normas,
  anexos,
  loading,
  tableMissing,
  loadError,
  onRetryLoad,
  onNewPac,
  onEditPac,
  onOpenAnexo,
  onOpenClient,
}: PacsPageProps) {
  const [clientFilter, setClientFilter] = useState('__todos__');
  const [simplificado, setSimplificado] = useState(false);
  const [textoSimplificado, setTextoSimplificado] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  const [baixandoPac, setBaixandoPac] = useState<string | null>(null);
  const [erroDownload, setErroDownload] = useState<string | null>(null);

  // §104: PAC gera .docx com os campos reais + marcação de emissão
  // (jurisdição do cliente, selo quando há [preencher]); o registro
  // de emissão só nasce depois do download, com o hash do arquivo.
  const baixarPacDocx = async (
    chave: string,
    titulo: string,
    corpo: string,
    estab: Estab,
  ) => {
    if (baixandoPac) return;
    setBaixandoPac(chave);
    setErroDownload(null);
    try {
      const hoje = new Date();
      const textoFinal = substituirPlaceholders(corpo, estab, hoje).texto;
      const registro = await montarRegistroEmissaoAsync({
        titulo,
        textoFinal,
        clienteNome: estab.nome,
        inspecaoTipo: estab.inspecaoTipo,
        normasCitadas: normasCitadasParaEmissao(textoFinal, normas ?? []),
        emitidoEm: hoje.toISOString(),
      });
      const blob = await gerarDocx({
        titulo,
        corpo,
        estab,
        data: hoje,
        logo: await buscarLogoDocx(),
        marcacaoEmissao: linhasMarcacaoEmissao(registro),
      });
      await registrarEmissaoPosDownload({
        blob,
        nomeArquivo: nomeArquivoDocx(titulo, estab.nome, hoje),
        registro,
        baixar: baixarDocx,
      });
    } catch (err) {
      setErroDownload(
        err instanceof Error ? err.message : 'Não foi possível gerar o .docx do PAC.',
      );
    } finally {
      setBaixandoPac(null);
    }
  };

  const estabMap = useMemo(() => new Map(estabs.map((e) => [e.id, e])), [estabs]);
  const anexoMap = useMemo(() => new Map(anexos.map((a) => [a.id, a])), [anexos]);

  const filtered = useMemo(() => {
    return pacs
      .filter((p) => {
        if (clientFilter !== '__todos__' && p.estabId !== clientFilter) return false;
        if (statusFilter !== 'todos' && p.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => a.numero.localeCompare(b.numero, 'pt-BR'));
  }, [pacs, clientFilter, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Procedimentos de Autocontrole · BPF e POPs
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">PACs</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            Procedimentos de Autocontrole por cliente — número interno do
            procedimento (ex.: PAC 01), título, versão e revisão.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewPac}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Novo PAC</span>
        </button>
      </div>

      {tableMissing && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#8A5641]"
        >
          <p className="font-semibold">Tabela de PACs ainda não criada no Supabase</p>
          <p className="text-xs leading-relaxed mt-1">
            Execute as migrações{' '}
            <code className="font-mono">supabase/migrations/006_onda2b_documentos_casos_art.sql</code>{' '}
            e{' '}
            <code className="font-mono">supabase/migrations/008_onda2b_ajuste_campos_art_pac.sql</code>{' '}
            no SQL Editor do Supabase para começar a registrar PACs.
          </p>
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Erro ao carregar os PACs</p>
              <p className="text-xs leading-relaxed">{loadError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetryLoad}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#8F2D2D] text-[#FAF7F1] hover:bg-[#752323] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Recarregando...' : 'Tentar novamente'}</span>
          </button>
        </div>
      )}

      {erroDownload && (
        <div role="alert" className="p-4 rounded-lg bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]">
          {erroDownload}
        </div>
      )}

      {/* Filtros */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label htmlFor="pacs-cliente-filter" className="sr-only">
            Filtrar por cliente
          </label>
          <select
            id="pacs-cliente-filter"
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="__todos__">Todos os clientes</option>
            {estabs.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="pacs-status-filter" className="sr-only">
            Filtrar por status
          </label>
          <select
            id="pacs-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="todos">Todos os status</option>
            <option value="vigente">Vigente</option>
            <option value="em_revisao">Em revisão</option>
            <option value="desatualizado">Desatualizado</option>
          </select>
        </div>
      </div>

      {/* §87: modo PAC simplificado (pequeno porte) por cliente */}
      <section className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-4">
        <label className="flex items-center gap-2 text-sm font-medium text-[#1B3A2E]">
          <input
            type="checkbox"
            checked={simplificado}
            onChange={(e) => setSimplificado(e.target.checked)}
          />
          Modo PAC simplificado (pequeno porte) — 8 blocos essenciais
        </label>
        {simplificado && (
          <div className="mt-3 space-y-3">
            {clientFilter === '__todos__' ? (
              <p className="text-sm text-[#6E5E52]">
                Selecione um cliente no filtro acima para ver a cobertura dos
                8 blocos e gerar o documento único enxuto.
              </p>
            ) : (
              <>
                {(() => {
                  const doCliente = pacs.filter((p) => p.estabId === clientFilter);
                  const av = avaliarPacSimplificado(doCliente);
                  const cliente = estabMap.get(clientFilter);
                  return (
                    <>
                      <p className="text-sm text-[#1A1A18]">
                        <strong>{cliente?.nome ?? 'Cliente'}</strong>: {av.cobertos}/{av.total}{' '}
                        blocos cobertos ({av.pct}%)
                        {av.faltando.length > 0 && <> — faltando: {av.faltando.join(', ')}</>}
                      </p>
                      <ul className="grid gap-2 sm:grid-cols-2">
                        {av.blocos.map(({ bloco, pacs: doBloco, coberto }) => (
                          <li key={bloco.id} className="rounded-md border border-[#E8D5CC] bg-white p-2 text-sm">
                            <strong className="text-[#1B3A2E]">{bloco.titulo}</strong>{' '}
                            <span className={coberto ? 'text-[#4A7A60]' : 'text-[#8F2D2D]'}>
                              {coberto ? `coberto (${doBloco.map((p) => p.numero).join(', ')})` : 'sem PAC vigente'}
                            </span>
                            <br />{bloco.pergunta}
                            <br /><span className="text-xs text-[#6E5E52]">Registro simples: {bloco.registroSimples}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setTextoSimplificado(
                              gerarTextoPacSimplificado(
                                cliente?.nome ?? '',
                                doCliente,
                                // §104: jurisdição derivada do cadastro
                                // do cliente — nunca vazia/presumida.
                                cliente
                                  ? derivarJurisdicao(cliente.inspecaoTipo).rotulo
                                  : '',
                              ),
                            )
                          }
                          className="rounded-lg bg-[#1B3A2E] px-3 py-2 text-sm font-medium text-white"
                        >
                          Gerar documento único (rascunho)
                        </button>
                        {cliente && (
                          <button
                            type="button"
                            disabled={baixandoPac !== null}
                            onClick={() =>
                              void baixarPacDocx(
                                'simplificado',
                                `PAC simplificado — ${cliente.nome}`,
                                gerarTextoPacSimplificado(
                                  cliente.nome,
                                  doCliente,
                                  derivarJurisdicao(cliente.inspecaoTipo).rotulo,
                                ),
                                cliente,
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CDA08C] px-3 py-2 text-sm font-medium text-[#1A1A18] hover:bg-[#EFE4D6] disabled:opacity-60"
                          >
                            <Download className="w-4 h-4" />
                            {baixandoPac === 'simplificado' ? 'Gerando...' : 'Baixar .docx'}
                          </button>
                        )}
                      </div>
                      {textoSimplificado && (
                        <textarea
                          readOnly
                          rows={18}
                          value={textoSimplificado}
                          className="w-full rounded-lg border border-[#CDA08C] bg-white p-3 font-mono text-xs"
                          aria-label="PAC simplificado gerado"
                        />
                      )}
                    </>
                  );
                })()}
              </>
            )}
          </div>
        )}
      </section>

      {/* §92 camada GFSI: temas × PACs do cliente filtrado */}
      {!loading && (
        <GfsiPanel
          pacs={pacs}
          estabId={clientFilter === '__todos__' ? undefined : clientFilter}
        />
      )}

      {/* Lista */}
      <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
        {loading ? (
          <div className="p-8 text-sm text-[#8C7B6E]">Carregando PACs...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <ClipboardList className="w-8 h-8 text-[#B07A63] mx-auto" />
            <p className="text-base font-medium text-[#1B3A2E]">
              Nenhum PAC encontrado.
            </p>
            <p className="text-xs text-[#8C7B6E]">
              Registre um PAC ou ajuste os filtros acima.
            </p>
            <button
              type="button"
              onClick={onNewPac}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Novo PAC</span>
            </button>
          </div>
        ) : (
          filtered.map((pac) => {
            const estab = estabMap.get(pac.estabId);
            const anexo = pac.anexoId ? anexoMap.get(pac.anexoId) : undefined;
            return (
              <div
                key={pac.id}
                className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-[#FAF7F1]/75 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold text-[#1B3A2E]">
                      {pac.numero} — {pac.titulo}
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_CLASS[pac.status]}`}
                    >
                      {STATUS_LABEL[pac.status]}
                    </span>
                  </div>

                  {pac.descricao && (
                    <p className="text-sm leading-relaxed text-[#1A1A18] whitespace-pre-wrap">
                      {pac.descricao}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5E52]">
                    <span>
                      Cliente:{' '}
                      {estab && onOpenClient ? (
                        <button
                          type="button"
                          onClick={() => onOpenClient(estab.id, 'anexos')}
                          title={`Abrir ficha de ${estab.nome}`}
                          className="font-medium text-[#1A1A18] hover:text-[#1B3A2E] hover:underline"
                        >
                          {estab.nome}
                        </button>
                      ) : (
                        (estab?.nome ?? 'Cliente não localizado')
                      )}
                    </span>
                    {pac.versao && <span>Revisão: {pac.versao}</span>}
                    <span className="tabular-nums">
                      Elaborado em: {formatDateBR(pac.dataElaboracao)}
                    </span>
                    {pac.frequenciaMonitoramento && (
                      <span>Monitoramento: {pac.frequenciaMonitoramento}</span>
                    )}
                    <span className="tabular-nums">
                      Revisão em: {formatDateBR(pac.dataRevisao)}
                    </span>
                  </div>

                  {anexo && onOpenAnexo && (
                    <button
                      type="button"
                      onClick={() => onOpenAnexo(anexo)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B3A2E] underline underline-offset-2 hover:text-[#2F5240]"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Abrir documento: {anexo.nome}</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {estab && (
                    <button
                      type="button"
                      disabled={baixandoPac !== null}
                      onClick={() =>
                        void baixarPacDocx(
                          pac.id,
                          tituloDocumentoPac(pac),
                          gerarTextoPac(pac, estab.nome),
                          estab,
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap disabled:opacity-60"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{baixandoPac === pac.id ? 'Gerando...' : 'Baixar .docx'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onEditPac(pac)}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Editar</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
