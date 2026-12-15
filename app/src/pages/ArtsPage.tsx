import { useMemo, useState } from 'react';
import { AlertTriangle, Edit3, FileBadge, FileText, Plus, RefreshCw } from 'lucide-react';
import {
  ART_TIPOS,
  ART_TIPO_LABEL,
  type Anexo,
  type Art,
  type ArtStatus,
  type ArtTipo,
  type Estab,
} from '../types/domain';
import { formatDateBR } from '../utils/date';

interface ArtsPageProps {
  arts: Art[];
  estabs: Estab[];
  anexos: Anexo[];
  loading: boolean;
  tableMissing?: boolean;
  loadError?: string | null;
  onRetryLoad: () => void;
  onNewArt: () => void;
  onEditArt: (art: Art) => void;
  onOpenAnexo?: (anexo: Anexo) => void;
  onRenewArt?: (art: Art) => void;
  /** Achado 5: o nome do tomador (quando é um cliente) abre a ficha dele. */
  onOpenClient?: (
    estabId: string,
    initialTab?: 'anexos' | 'checklist' | 'visitas'
  ) => void;
}

type StatusFilter = 'todos' | ArtStatus;
type TipoFilter = 'todos' | ArtTipo;

const STATUS_LABEL: Record<ArtStatus, string> = {
  rascunho: 'Rascunho',
  aguardando_homologacao: 'Aguardando homologação',
  emitida: 'Emitida',
  vencida: 'Vencida',
  baixada: 'Baixada',
  cancelada: 'Cancelada',
};

const STATUS_CLASS: Record<ArtStatus, string> = {
  rascunho: 'bg-[#F6ECE6] text-[#8A5641]',
  aguardando_homologacao: 'bg-[#F6ECE6] text-[#8A5641]',
  emitida: 'bg-[#4A7A60] text-[#FAF7F1]',
  vencida: 'bg-[#F7E8E6] text-[#8F2D2D]',
  baixada: 'bg-[#F7E8E6] text-[#8F2D2D]',
  cancelada: 'bg-[#F7E8E6] text-[#8F2D2D]',
};

export function ArtsPage({
  arts,
  estabs,
  anexos,
  loading,
  tableMissing,
  loadError,
  onRetryLoad,
  onNewArt,
  onEditArt,
  onOpenAnexo,
  onRenewArt,
  onOpenClient,
}: ArtsPageProps) {
  const [clientFilter, setClientFilter] = useState('__todos__');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  const [tipoFilter, setTipoFilter] = useState<TipoFilter>('todos');

  const estabMap = useMemo(() => new Map(estabs.map((e) => [e.id, e])), [estabs]);
  const anexoMap = useMemo(() => new Map(anexos.map((a) => [a.id, a])), [anexos]);

  const filtered = useMemo(() => {
    return arts
      .filter((a) => {
        if (clientFilter !== '__todos__' && a.estabId !== clientFilter) return false;
        if (statusFilter !== 'todos' && a.status !== statusFilter) return false;
        if (tipoFilter !== 'todos' && a.tipoArt !== tipoFilter) return false;
        return true;
      })
      .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
  }, [arts, clientFilter, statusFilter, tipoFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Anotações de Responsabilidade Técnica · CRMV-RS 25.629
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">ARTs</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            Anotações de Responsabilidade Técnica por cliente — o número da ART é
            informado pela RT, o sistema não gera número.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewArt}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nova ART</span>
        </button>
      </div>

      {tableMissing && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#8A5641]"
        >
          <p className="font-semibold">Tabela de ARTs ainda não criada no Supabase</p>
          <p className="text-xs leading-relaxed mt-1">
            Execute as migrações{' '}
            <code className="font-mono">supabase/migrations/006_onda2b_documentos_casos_art.sql</code>{' '}
            e{' '}
            <code className="font-mono">supabase/migrations/008_onda2b_ajuste_campos_art_pac.sql</code>{' '}
            no SQL Editor do Supabase para começar a registrar ARTs.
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
              <p className="font-semibold">Erro ao carregar as ARTs</p>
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

      {/* Filtros */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label htmlFor="arts-cliente-filter" className="sr-only">
            Filtrar por cliente
          </label>
          <select
            id="arts-cliente-filter"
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
          <label htmlFor="arts-tipo-filter" className="sr-only">
            Filtrar por tipo de ART
          </label>
          <select
            id="arts-tipo-filter"
            value={tipoFilter}
            onChange={(e) => setTipoFilter(e.target.value as TipoFilter)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="todos">Todos os tipos</option>
            {ART_TIPOS.map((t) => (
              <option key={t} value={t}>
                {ART_TIPO_LABEL[t]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="arts-status-filter" className="sr-only">
            Filtrar por status
          </label>
          <select
            id="arts-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="todos">Todos os status</option>
            <option value="rascunho">Rascunho</option>
            <option value="aguardando_homologacao">Aguardando homologação</option>
            <option value="emitida">Emitida</option>
            <option value="vencida">Vencida</option>
            <option value="baixada">Baixada</option>
            <option value="cancelada">Cancelada</option>
          </select>
        </div>
      </div>

      {/* Lista */}
      <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
        {loading ? (
          <div className="p-8 text-sm text-[#8C7B6E]">Carregando ARTs...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FileBadge className="w-8 h-8 text-[#B07A63] mx-auto" />
            <p className="text-base font-medium text-[#1B3A2E]">
              Nenhuma ART encontrada.
            </p>
            <p className="text-xs text-[#8C7B6E]">
              Registre uma ART ou ajuste os filtros acima.
            </p>
            <button
              type="button"
              onClick={onNewArt}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nova ART</span>
            </button>
          </div>
        ) : (
          filtered.map((art) => {
            const estab = art.estabId ? estabMap.get(art.estabId) : undefined;
            const tomador = estab
              ? estab.nome
              : (art.tomadorNome ?? 'Tomador não informado');
            const anexo = art.anexoId ? anexoMap.get(art.anexoId) : undefined;
            const vigencia =
              art.tipoArt === 'emissao_documento'
                ? 'Sem vigência (art. 10, §2º)'
                : art.dataInicio || art.dataValidade
                  ? `${formatDateBR(art.dataInicio)} → ${formatDateBR(art.dataValidade)}`
                  : '—';
            return (
              <div
                key={art.id}
                className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-[#FAF7F1]/75 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold text-[#1B3A2E]">
                      {art.numero ?? 'ART sem número'}
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded font-medium ${STATUS_CLASS[art.status]}`}
                    >
                      {STATUS_LABEL[art.status]}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#EFE4D6] text-[#6E5E52]">
                      {ART_TIPO_LABEL[art.tipoArt]}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-[#1A1A18]">{art.atividade}</p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5E52]">
                    <span>
                      Tomador:{' '}
                      {estab && onOpenClient ? (
                        <button
                          type="button"
                          onClick={() => onOpenClient(estab.id, 'anexos')}
                          title={`Abrir ficha de ${estab.nome}`}
                          className="font-medium text-[#1A1A18] hover:text-[#1B3A2E] hover:underline"
                        >
                          {tomador}
                        </button>
                      ) : (
                        tomador
                      )}
                    </span>
                    {vigencia !== '—' && (
                      <span className="tabular-nums">Vigência: {vigencia}</span>
                    )}
                    {art.dataEmissao && (
                      <span className="tabular-nums">
                        Emissão: {formatDateBR(art.dataEmissao)}
                      </span>
                    )}
                    <span className="tabular-nums">
                      Atualizada em: {formatDateBR(art.atualizadoEm)}
                    </span>
                  </div>

                  {anexo && onOpenAnexo && (
                    <button
                      type="button"
                      onClick={() => onOpenAnexo(anexo)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B3A2E] underline underline-offset-2 hover:text-[#2F5240]"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Ver PDF homologado: {anexo.nome}</span>
                    </button>
                  )}

                  {art.obs && (
                    <p className="text-sm leading-relaxed text-[#1A1A18] whitespace-pre-wrap">
                      {art.obs}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {art.status === 'emitida' && onRenewArt && (
                    <button
                      type="button"
                      onClick={() => onRenewArt(art)}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Renovar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onEditArt(art)}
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
