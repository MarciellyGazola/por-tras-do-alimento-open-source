import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Biohazard,
  Edit3,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  PERIGO_AREAS,
  PERIGO_AREA_LABEL,
  PERIGO_CATEGORIAS,
  PERIGO_CATEGORIA_LABEL,
  type Perigo,
  type PerigoArea,
  type PerigoCategoria,
  type PerigoLimite,
  type ProdutoPadrao,
} from '../types/domain';
import { formatarNomeNorma } from '../services/legislacaoLogic';
import {
  contarQualidadeFraude,
  perigoNaVisao,
  type PerigoVisao,
} from '../services/perigosLogic';
import { matchesAccentInsensitive } from '../utils/search';
import { urlSegura } from '../services/segurancaLogic';

interface PerigosPageProps {
  perigos: Perigo[];
  produtosPadrao?: ProdutoPadrao[];
  loading: boolean;
  tableMissing: boolean;
  loadError?: string | null;
  onRetryLoad: () => void;
  onNewPerigo: () => void;
  onEditPerigo: (perigo: Perigo) => void;
}

type CategoriaFilter = 'todas' | PerigoCategoria;
type AreaFilter = 'todas' | PerigoArea;

const CATEGORIA_CLASS: Record<PerigoCategoria, string> = {
  biologico: 'bg-[#4A7A60] text-[#FAF7F1]',
  quimico: 'bg-[#F6ECE6] text-[#8A5641]',
  fisico: 'bg-[#EFE4D6] text-[#5C4F44]',
  alergenico: 'bg-[#F7E8E6] text-[#8F2D2D]',
};

function LimitesLista({
  titulo,
  limites,
  vazio,
}: {
  titulo: string;
  limites: PerigoLimite[];
  vazio: string;
}) {
  return (
    <div>
      <p className="text-xs font-medium text-[#1B3A2E]">{titulo}</p>
      {limites.length === 0 ? (
        <p className="mt-0.5 text-sm text-[#8C7B6E]">{vazio}</p>
      ) : (
        <ul className="mt-1 space-y-1.5">
          {limites.map((l, i) => (
            <li key={i} className="text-sm text-[#1A1A18] leading-relaxed">
              <strong>{l.parametro}</strong> — {l.limite}
              {l.unidade ? ` (${l.unidade})` : ''}
              {(l.norma || l.normaSlug || l.artigo) && (
                <span className="text-[#6E5E52]">
                  {' · '}
                  {[l.norma ?? (l.normaSlug ? formatarNomeNorma(l.normaSlug) : null), l.artigo]
                    .filter(Boolean)
                    .join(', ')}
                </span>
              )}
              {l.fonteUrl && (
                <>
                  {' '}
                  <a
                    href={urlSegura(l.fonteUrl) ?? '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 text-xs font-medium text-[#2F5240] underline underline-offset-2"
                  >
                    fonte oficial
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </>
              )}
              {l.genealogia && (
                <span className="block text-xs text-[#8C7B6E]">{l.genealogia}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Biblioteca de perigos (ondas §59 + §64) — consulta rápida no campo.
 * A §64 semeou fichas com evidência científica e fontes oficiais
 * verificáveis; limite legal só aparece com norma/artigo/fonte
 * conferidos. Sem limite verificado, a ficha diz isso — nunca inventa.
 */
export function PerigosPage({
  perigos,
  produtosPadrao = [],
  loading,
  tableMissing,
  loadError,
  onRetryLoad,
  onNewPerigo,
  onEditPerigo,
}: PerigosPageProps) {
  const [busca, setBusca] = useState('');
  const [categoriaFilter, setCategoriaFilter] = useState<CategoriaFilter>('todas');
  const [areaFilter, setAreaFilter] = useState<AreaFilter>('todas');
  const [visao, setVisao] = useState<PerigoVisao>('todas');
  const totalQualidadeFraude = useMemo(
    () => contarQualidadeFraude(perigos),
    [perigos]
  );

  const produtoNome = useMemo(() => {
    const map = new Map(produtosPadrao.map((p) => [p.id, p.nomePadrao]));
    return (id: string) => map.get(id) ?? id;
  }, [produtosPadrao]);

  const filtered = useMemo(() => {
    return perigos
      .filter((p) => {
        if (!perigoNaVisao(p, visao)) return false;
        if (categoriaFilter !== 'todas' && p.categoria !== categoriaFilter) return false;
        if (areaFilter !== 'todas' && !(p.areas ?? []).includes(areaFilter)) {
          return false;
        }
        if (busca.trim()) {
          const textos: Array<string | null | undefined> = [
            p.nome,
            p.ondeAparece,
            p.controles,
            p.observacao,
            p.qualidadeFraude ? 'qualidade fraude marcador' : null,
            ...p.setores,
            ...(p.areas ?? []).map((a) => PERIGO_AREA_LABEL[a]),
            ...(p.pacTemas ?? []),
            ...(p.produtosPadraoIds ?? []).map((id) => produtoNome(id)),
            ...p.referenciasCientificas.flatMap((r) => [
              r.autores,
              r.titulo,
              r.fonte,
              r.achadoResumo,
            ]),
            ...p.fontesOficiais.flatMap((f) => [f.titulo, f.orgao, f.uso]),
            ...p.limitesLegais.flatMap((l) => [l.parametro, l.limite, l.norma]),
          ];
          if (!matchesAccentInsensitive(busca, textos)) return false;
        }
        return true;
      })
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [perigos, busca, categoriaFilter, areaFilter, visao, produtoNome]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8D5CC]">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Biblioteca técnica da RT · Consulta rápida no campo
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">Perigos</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            {perigos.length} perigos biológicos, químicos, físicos e alergênicos, com
            evidência científica, fontes oficiais e limite legal quando verificado.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewPerigo}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Novo perigo</span>
        </button>
      </div>

      <div className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#7D4D39]">
        <strong>Como ler:</strong> cada ficha mostra a referência que sustenta o achado.
        Limite legal só entra com norma e fonte oficial conferidas; quando não há
        limite verificado, a ficha declara “sem limite legal estabelecido” em vez de
        estimar um número.
      </div>

      {tableMissing && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]"
        >
          A tabela de perigos ainda não foi criada no Supabase. Aplique as migrações 027
          (027_rnc_inteligente.sql), 030 (030_perigos_biblioteca.sql) e 031
          (031_perigos_qualidade_fraude.sql) para usar a
          biblioteca.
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
              <p className="font-semibold">Erro ao carregar os perigos</p>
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

      <div
        className="flex flex-wrap gap-2"
        role="tablist"
        aria-label="Visão da biblioteca de perigos"
      >
        <button
          type="button"
          role="tab"
          aria-selected={visao === 'todas'}
          onClick={() => setVisao('todas')}
          className={`px-3.5 py-2 text-sm font-medium rounded-md border transition-colors ${
            visao === 'todas'
              ? 'bg-[#1B3A2E] text-[#FAF7F1] border-[#1B3A2E]'
              : 'bg-[#FAF7F1] text-[#5C4F44] border-[#CDA08C] hover:bg-[#EFE4D6]'
          }`}
        >
          Biblioteca completa ({perigos.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={visao === 'qualidade_fraude'}
          onClick={() => setVisao('qualidade_fraude')}
          className={`px-3.5 py-2 text-sm font-medium rounded-md border transition-colors ${
            visao === 'qualidade_fraude'
              ? 'bg-[#8A5641] text-[#FAF7F1] border-[#8A5641]'
              : 'bg-[#FAF7F1] text-[#5C4F44] border-[#CDA08C] hover:bg-[#EFE4D6]'
          }`}
        >
          Qualidade e fraude ({totalQualidadeFraude})
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <label htmlFor="perigos-busca" className="sr-only">
            Buscar perigo por nome, área, produto, controle ou referência
          </label>
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7B6E] pointer-events-none" />
          <input
            id="perigos-busca"
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome, área, produto, controle..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
          />
        </div>

        <div>
          <label htmlFor="perigos-area-filter" className="sr-only">
            Filtrar por área de alimento
          </label>
          <select
            id="perigos-area-filter"
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value as AreaFilter)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="todas">Todas as áreas</option>
            {PERIGO_AREAS.map((a) => (
              <option key={a} value={a}>
                {PERIGO_AREA_LABEL[a]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="perigos-categoria-filter" className="sr-only">
            Filtrar por categoria
          </label>
          <select
            id="perigos-categoria-filter"
            value={categoriaFilter}
            onChange={(e) => setCategoriaFilter(e.target.value as CategoriaFilter)}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
          >
            <option value="todas">Todas as categorias</option>
            {PERIGO_CATEGORIAS.map((c) => (
              <option key={c} value={c}>
                {PERIGO_CATEGORIA_LABEL[c]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {loading ? (
          <div className="p-8 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] text-sm text-[#8C7B6E]">
            Carregando perigos...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] text-center space-y-3">
            <Biohazard className="w-8 h-8 text-[#B07A63] mx-auto" />
            <p className="text-base font-medium text-[#1B3A2E]">
              {perigos.length === 0
                ? 'Nenhum perigo registrado ainda.'
                : 'Nenhum perigo encontrado.'}
            </p>
            <p className="text-xs text-[#8C7B6E]">
              {perigos.length === 0
                ? 'Registre o primeiro perigo ou aplique a migração 030 para carregar a biblioteca.'
                : 'Ajuste a busca ou os filtros acima.'}
            </p>
            <button
              type="button"
              onClick={onNewPerigo}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Novo perigo</span>
            </button>
          </div>
        ) : (
          filtered.map((perigo) => (
            <article
              key={perigo.id}
              className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-[#1B3A2E]">{perigo.nome}</h2>
                    <span
                      className={`text-xs px-2 py-0.5 rounded font-medium ${CATEGORIA_CLASS[perigo.categoria]}`}
                    >
                      {PERIGO_CATEGORIA_LABEL[perigo.categoria]}
                    </span>
                    {perigo.qualidadeFraude && (
                      <span className="text-xs px-2 py-0.5 rounded bg-[#8A5641] text-[#FAF7F1] font-medium">
                        Qualidade/fraude
                      </span>
                    )}
                    {(perigo.areas ?? []).map((area) => (
                      <span
                        key={area}
                        className="text-xs px-2 py-0.5 rounded bg-[#EFE4D6] text-[#5C4F44]"
                      >
                        {PERIGO_AREA_LABEL[area]}
                      </span>
                    ))}
                  </div>
                  {perigo.ondeAparece && (
                    <p className="text-sm text-[#6E5E52]">{perigo.ondeAparece}</p>
                  )}
                  {perigo.setores.length > 0 && (
                    <p className="text-xs text-[#8C7B6E]">
                      Setores: {perigo.setores.join(' · ')}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onEditPerigo(perigo)}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Editar</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <LimitesLista
                  titulo="Limite legal"
                  limites={perigo.limitesLegais}
                  vazio="Sem limite legal estabelecido"
                />
                <LimitesLista
                  titulo="Parâmetros de laudo"
                  limites={perigo.parametrosLaudo}
                  vazio="A conferir pela RT"
                />
              </div>

              {perigo.controles && (
                <p className="text-sm text-[#1A1A18] leading-relaxed">
                  <strong className="text-[#1B3A2E]">Controles / ideias de ação: </strong>
                  {perigo.controles}
                </p>
              )}

              {((perigo.produtosPadraoIds?.length ?? 0) > 0 ||
                (perigo.pacTemas?.length ?? 0) > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(perigo.produtosPadraoIds?.length ?? 0) > 0 && (
                    <div>
                      <p className="text-xs font-medium text-[#1B3A2E]">
                        Produtos do catálogo ligados
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {perigo.produtosPadraoIds!.map((id) => (
                          <span
                            key={id}
                            className="text-xs px-2 py-0.5 rounded bg-[#E7EFE9] text-[#2F5240]"
                          >
                            {produtoNome(id)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {(perigo.pacTemas?.length ?? 0) > 0 && (
                    <div>
                      <p className="text-xs font-medium text-[#1B3A2E]">PACs relacionados</p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {perigo.pacTemas!.map((tema) => (
                          <span
                            key={tema}
                            className="text-xs px-2 py-0.5 rounded bg-[#F6ECE6] text-[#8A5641]"
                          >
                            {tema}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {perigo.referenciasCientificas.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-[#1B3A2E]">
                    Referências científicas
                  </p>
                  <ul className="mt-1 space-y-2">
                    {perigo.referenciasCientificas.map((ref, i) => (
                      <li key={i} className="text-xs text-[#5C4F44] leading-relaxed">
                        {ref.autores && <span>{ref.autores} </span>}
                        {ref.ano && <span>({ref.ano}). </span>}
                        {ref.url ? (
                          <a
                            href={urlSegura(ref.url) ?? '#'}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium text-[#2F5240] underline underline-offset-2"
                          >
                            {ref.titulo}
                          </a>
                        ) : (
                          <span className="font-medium">{ref.titulo}</span>
                        )}
                        {ref.fonte && <span> — {ref.fonte}</span>}
                        {ref.achadoResumo && (
                          <span className="block text-[#8C7B6E]">{ref.achadoResumo}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {perigo.fontesOficiais.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-[#1B3A2E]">Fontes oficiais</p>
                  <ul className="mt-1 space-y-1">
                    {perigo.fontesOficiais.map((fonte, i) => (
                      <li key={i} className="text-xs text-[#5C4F44] leading-relaxed">
                        {fonte.url ? (
                          <a
                            href={urlSegura(fonte.url) ?? '#'}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 font-medium text-[#2F5240] underline underline-offset-2"
                          >
                            {fonte.titulo}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="font-medium">{fonte.titulo}</span>
                        )}
                        {[fonte.orgao, fonte.ano].filter(Boolean).length > 0 && (
                          <span>
                            {' '}
                            — {[fonte.orgao, fonte.ano].filter(Boolean).join(', ')}
                          </span>
                        )}
                        {fonte.uso && (
                          <span className="block text-[#8C7B6E]">{fonte.uso}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {perigo.observacao && (
                <p className="text-xs text-[#8C7B6E] leading-relaxed">
                  <strong>Observação: </strong>
                  {perigo.observacao}
                </p>
              )}
            </article>
          ))
        )}
      </div>
    </div>
  );
}
