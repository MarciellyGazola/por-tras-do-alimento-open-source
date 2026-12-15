import { useMemo, useState } from 'react';
import { Search, Plus, Archive, RotateCcw, Edit3, FolderOpen } from 'lucide-react';
import {
  ESTAB_SITUACOES,
  type Anexo,
  type Estab,
  type EstabSituacao,
} from '../types/domain';
import { matchesAccentInsensitive } from '../utils/search';
import { formatDateBR, getValidadeStatus } from '../utils/date';
import { ArquivadoBadge, SituacaoLabel } from '../components/StatusText';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface ClientesPageProps {
  estabs: Estab[];
  anexos: Anexo[];
  loading: boolean;
  onNewClient: () => void;
  onEditClient: (client: Estab) => void;
  onOpenClient: (estabId: string) => void;
  onToggleArchive: (client: Estab, arquivado: boolean) => Promise<void>;
}

export function ClientesPage({
  estabs,
  anexos,
  loading,
  onNewClient,
  onEditClient,
  onOpenClient,
  onToggleArchive,
}: ClientesPageProps) {
  const [archiveTab, setArchiveTab] = useState<'ativos' | 'arquivados'>('ativos');
  const [situacaoFilter, setSituacaoFilter] = useState<'todas' | EstabSituacao>('todas');
  const [query, setQuery] = useState('');
  const [confirmTarget, setConfirmTarget] = useState<{
    client: Estab;
    nextArquivado: boolean;
  } | null>(null);
  const [archiving, setArchiving] = useState(false);

  const activeCount = useMemo(() => estabs.filter((e) => !e.arquivado).length, [estabs]);
  const archivedCount = useMemo(() => estabs.filter((e) => e.arquivado).length, [estabs]);

  const filteredClients = useMemo(() => {
    return estabs.filter((client) => {
      const matchesArchive =
        archiveTab === 'ativos' ? !client.arquivado : client.arquivado;
      if (!matchesArchive) return false;

      if (situacaoFilter !== 'todas' && client.situacao !== situacaoFilter) {
        return false;
      }

      return matchesAccentInsensitive(query, [
        client.nome,
        client.razao,
        client.cnpj,
        client.segmento,
        client.cidade,
        client.responsavel,
        client.situacao,
      ]);
    });
  }, [estabs, archiveTab, situacaoFilter, query]);

  const handleConfirmArchive = async () => {
    if (!confirmTarget || archiving) return;
    setArchiving(true);
    try {
      await onToggleArchive(confirmTarget.client, confirmTarget.nextArquivado);
      setConfirmTarget(null);
    } finally {
      setArchiving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Carteira de Estabelecimentos
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">Clientes</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            Cadastro de agroindústrias e serviços de alimentação com busca sem acento e
            histórico preservado por arquivamento.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewClient}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Novo cliente</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Segmented Ativos / Arquivados */}
        <div
          role="tablist"
          aria-label="Filtro de arquivamento"
          className="inline-flex items-center p-1 rounded-md bg-[#EFE4D6] border border-[#E8D5CC] self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={archiveTab === 'ativos'}
            onClick={() => setArchiveTab('ativos')}
            className={`px-3.5 py-1.5 text-sm rounded transition-colors whitespace-nowrap tabular-nums ${
              archiveTab === 'ativos'
                ? 'bg-[#1B3A2E] text-[#FAF7F1] font-medium'
                : 'text-[#5C4F44] hover:text-[#1A1A18]'
            }`}
          >
            Ativos ({activeCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={archiveTab === 'arquivados'}
            onClick={() => setArchiveTab('arquivados')}
            className={`px-3.5 py-1.5 text-sm rounded transition-colors whitespace-nowrap tabular-nums ${
              archiveTab === 'arquivados'
                ? 'bg-[#1B3A2E] text-[#FAF7F1] font-medium'
                : 'text-[#5C4F44] hover:text-[#1A1A18]'
            }`}
          >
            Arquivados ({archivedCount})
          </button>
        </div>

        {/* Search & Stage Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 md:max-w-xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8C7B6E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="clientes-search" className="sr-only">
              Buscar clientes por nome, razão social, CNPJ, cidade ou segmento
            </label>
            <input
              id="clientes-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome, CNPJ, cidade ou segmento..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/75"
            />
          </div>

          <div className="shrink-0">
            <label htmlFor="clientes-situacao-filter" className="sr-only">
              Filtrar por estágio do trabalho
            </label>
            <select
              id="clientes-situacao-filter"
              value={situacaoFilter}
              onChange={(e) =>
                setSituacaoFilter(e.target.value as 'todas' | EstabSituacao)
              }
              className="w-full sm:w-44 px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
            >
              <option value="todas">Todos os estágios</option>
              {ESTAB_SITUACOES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Client List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-24 rounded-lg bg-[#EFE4D6]/50 border border-[#E8D5CC] animate-pulse"
            />
          ))}
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-10 text-center space-y-3">
          <p className="text-base font-medium text-[#1B3A2E]">
            {query || situacaoFilter !== 'todas'
              ? 'Nenhum cliente encontrado para os filtros aplicados.'
              : archiveTab === 'ativos'
                ? 'Nenhum cliente ativo cadastrado.'
                : 'Nenhum cliente arquivado no momento.'}
          </p>
          <p className="text-xs text-[#8C7B6E] max-w-md mx-auto">
            {archiveTab === 'arquivados'
              ? 'Ao arquivar um cliente, o estágio do trabalho e todos os anexos permanecem preservados aqui.'
              : 'Você pode cadastrar um novo estabelecimento ou importar um backup JSON da v17.'}
          </p>
          {archiveTab === 'ativos' && !query && situacaoFilter === 'todas' && (
            <button
              type="button"
              onClick={onNewClient}
              className="mt-2 px-4 py-2 text-sm rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
            >
              Cadastrar cliente
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
          {filteredClients.map((client) => {
            const clientAnexos = anexos.filter((a) => a.estabId === client.id);
            const expiredCount = clientAnexos.filter(
              (a) => getValidadeStatus(a.validade) === 'vencido'
            ).length;
            const expiringCount = clientAnexos.filter(
              (a) => getValidadeStatus(a.validade) === 'vencendo'
            ).length;

            return (
              <article
                key={client.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAF7F1]/70 transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenClient(client.id)}
                      className="text-left text-lg font-semibold text-[#1B3A2E] hover:text-[#B07A63] transition-colors"
                    >
                      {client.nome}
                    </button>
                    {client.arquivado && <ArquivadoBadge />}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6E5E52]">
                    <span className="font-medium text-[#1A1A18]">
                      Estágio: <SituacaoLabel situacao={client.situacao} />
                    </span>
                    {client.cnpj && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">CNPJ {client.cnpj}</span>
                      </>
                    )}
                    {client.segmento && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{client.segmento}</span>
                      </>
                    )}
                    {client.cidade && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{client.cidade}</span>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#8C7B6E] tabular-nums">
                    <span>
                      {clientAnexos.length} anexo{clientAnexos.length === 1 ? '' : 's'}
                    </span>
                    {expiredCount > 0 && (
                      <span className="text-[#8F2D2D] font-medium">
                        {expiredCount} vencido{expiredCount === 1 ? '' : 's'}
                      </span>
                    )}
                    {expiringCount > 0 && (
                      <span className="text-[#8A5641] font-medium">
                        {expiringCount} vencendo em até 60 dias
                      </span>
                    )}
                    {client.arquivado && client.arquivadoEm && (
                      <span>Arquivado em {formatDateBR(client.arquivadoEm)}</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenClient(client.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Abrir ficha</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onEditClient(client)}
                    aria-label={`Editar ${client.nome}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Editar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setConfirmTarget({
                        client,
                        nextArquivado: !client.arquivado,
                      })
                    }
                    aria-label={
                      client.arquivado
                        ? `Reativar ${client.nome}`
                        : `Arquivar ${client.nome}`
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border border-[#CDA08C] text-[#5C4F44] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap"
                  >
                    {client.arquivado ? (
                      <>
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reativar</span>
                      </>
                    ) : (
                      <>
                        <Archive className="w-3.5 h-3.5" />
                        <span>Arquivar</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={
          confirmTarget?.nextArquivado
            ? `Arquivar "${confirmTarget.client.nome}"?`
            : `Reativar "${confirmTarget?.client.nome}"?`
        }
        description={
          confirmTarget?.nextArquivado
            ? `O cliente será movido para a lista de Arquivados com a data de hoje, mantendo o estágio "${confirmTarget.client.situacao}" e todos os anexos vinculados intactos.`
            : `O cliente voltará para a lista de Ativos, mantendo o estágio "${confirmTarget?.client.situacao}" e todos os documentos vinculados.`
        }
        confirmLabel={confirmTarget?.nextArquivado ? 'Confirmar arquivamento' : 'Reativar cliente'}
        loading={archiving}
        onConfirm={handleConfirmArchive}
        onCancel={() => !archiving && setConfirmTarget(null)}
      />
    </div>
  );
}
