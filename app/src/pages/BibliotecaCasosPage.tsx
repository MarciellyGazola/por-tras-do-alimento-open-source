import { useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, Search, ShieldCheck } from 'lucide-react';
import {
  TIPO_DESVIO_LABEL,
  type Caso,
  type TipoDesvio,
  type VerificacaoEficacia,
} from '../types/domain';
import {
  EFICACIA_LABEL,
  buscarCasosAnonimizados,
  listarSegmentos,
  listarTipos,
  montarBibliotecaCasos,
  type ContextoAnonimizacao,
  type EficaciaCasoAnonimizado,
} from '../services/casosAnonimizadosLogic';

interface BibliotecaCasosPageProps {
  casos: Caso[];
  verificacoes?: VerificacaoEficacia[];
  /**
   * Segmento/nomes por id de caso (o Caso não guarda cliente por
   * regra — quem conhece o vínculo é o App). Sem contexto, só os
   * padrões estruturados (documento/telefone/e-mail/valor) saem.
   */
  contextoPorCaso?: Record<string, ContextoAnonimizacao>;
}

const EFICACIA_CLASS: Record<EficaciaCasoAnonimizado, string> = {
  eficaz: 'bg-[#4A7A60] text-[#FAF7F1]',
  ineficaz: 'bg-[#F6ECE6] text-[#8A5641]',
  reincidiu: 'bg-[#F7E8E6] text-[#8F2D2D]',
  nao_verificado: 'bg-[#EFE4D6] text-[#5C4F44]',
};

/**
 * Onda §79 (frente B) — Biblioteca de casos anonimizados: só casos
 * resolvidos, sem nome de cliente/pessoa (anonimização travada em
 * casosAnonimizadosLogic.ts; o que não anonimiza com segurança fica
 * fora e é contado, sem expor o conteúdo bloqueado).
 */
export function BibliotecaCasosPage({
  casos,
  verificacoes = [],
  contextoPorCaso = {},
}: BibliotecaCasosPageProps) {
  const [busca, setBusca] = useState('');
  const [segmento, setSegmento] = useState('');
  const [tipo, setTipo] = useState<TipoDesvio | ''>('');
  const [eficacia, setEficacia] = useState<EficaciaCasoAnonimizado | ''>('');

  const biblioteca = useMemo(
    () => montarBibliotecaCasos(casos, verificacoes, contextoPorCaso),
    [casos, verificacoes, contextoPorCaso]
  );
  const segmentos = useMemo(() => listarSegmentos(biblioteca.casos), [biblioteca]);
  const tipos = useMemo(() => listarTipos(biblioteca.casos), [biblioteca]);
  const filtrados = useMemo(
    () =>
      buscarCasosAnonimizados(biblioteca.casos, {
        texto: busca,
        segmento: segmento || null,
        tipo: tipo || null,
        eficacia: eficacia || null,
      }),
    [biblioteca, busca, segmento, tipo, eficacia]
  );

  const selectClass =
    'w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]';

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-[#E8D5CC]">
        <p className="text-xs tracking-wide text-[#B07A63] font-medium">
          Aprendizado reaproveitável · Sem cliente, sem pessoa
        </p>
        <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">
          Biblioteca de casos
        </h1>
        <p className="mt-1 text-sm text-[#6E5E52]">
          Casos resolvidos anonimizados — segmento, tipo de desvio, causa,
          ação, eficácia e lição — para consultar diante de um problema
          parecido sem expor nenhum cliente.
        </p>
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#2F5240]">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>
            Documento, telefone, e-mail, endereço, valores e os nomes de
            cliente/pessoa conhecidos do sistema são removidos antes de
            entrar; se algo não puder ser removido com segurança, o caso
            fica fora da biblioteca.
          </span>
        </p>
      </div>

      {biblioteca.bloqueados.length > 0 && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#B07A63] text-sm text-[#7D4D39] flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <p>
            <strong>
              {biblioteca.bloqueados.length}{' '}
              {biblioteca.bloqueados.length === 1
                ? 'caso resolvido ficou'
                : 'casos resolvidos ficaram'}{' '}
              fora da biblioteca
            </strong>{' '}
            porque o texto ainda continha padrão de documento, telefone ou
            e-mail após anonimizar. Revise o caso original e retire o dado
            identificável para ele entrar.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative md:col-span-1">
          <label htmlFor="biblioteca-busca" className="sr-only">
            Buscar na biblioteca de casos
          </label>
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7B6E] pointer-events-none" />
          <input
            id="biblioteca-busca"
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar: ex. 'frio', 'pragas'…"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
          />
        </div>
        <div>
          <label htmlFor="biblioteca-segmento" className="sr-only">
            Filtrar por segmento
          </label>
          <select
            id="biblioteca-segmento"
            value={segmento}
            onChange={(e) => setSegmento(e.target.value)}
            className={selectClass}
          >
            <option value="">Todos os segmentos</option>
            {segmentos.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="biblioteca-tipo" className="sr-only">
            Filtrar por tipo de desvio
          </label>
          <select
            id="biblioteca-tipo"
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoDesvio | '')}
            className={selectClass}
          >
            <option value="">Todos os tipos</option>
            {tipos.map((t) => (
              <option key={t} value={t}>
                {TIPO_DESVIO_LABEL[t]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="biblioteca-eficacia" className="sr-only">
            Filtrar por eficácia
          </label>
          <select
            id="biblioteca-eficacia"
            value={eficacia}
            onChange={(e) =>
              setEficacia(e.target.value as EficaciaCasoAnonimizado | '')
            }
            className={selectClass}
          >
            <option value="">Toda eficácia</option>
            {(Object.keys(EFICACIA_LABEL) as EficaciaCasoAnonimizado[]).map(
              (e) => (
                <option key={e} value={e}>
                  {EFICACIA_LABEL[e]}
                </option>
              )
            )}
          </select>
        </div>
      </div>

      <p className="text-xs text-[#8C7B6E] tabular-nums">
        {filtrados.length} de {biblioteca.casos.length}{' '}
        {biblioteca.casos.length === 1 ? 'caso anonimizado' : 'casos anonimizados'}
        {biblioteca.naoResolvidos > 0 &&
          ` · ${biblioteca.naoResolvidos} ainda não resolvido${biblioteca.naoResolvidos === 1 ? '' : 's'} (fora da biblioteca)`}
      </p>

      <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
        {filtrados.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <BookOpen className="w-8 h-8 text-[#B07A63] mx-auto" />
            <p className="text-base font-medium text-[#1B3A2E]">
              {biblioteca.casos.length === 0
                ? 'Nenhum caso resolvido na biblioteca ainda.'
                : 'Nenhum caso para esses filtros.'}
            </p>
            <p className="text-xs text-[#8C7B6E]">
              {biblioteca.casos.length === 0
                ? 'Quando um caso técnico for resolvido, ele entra aqui anonimizado.'
                : 'Ajuste a busca ou limpe os filtros acima.'}
            </p>
          </div>
        ) : (
          filtrados.map((caso) => (
            <article key={`${caso.origem}-${caso.id}`} className="p-5 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-[#1B3A2E]">
                  {caso.problema}
                </h2>
                <span
                  className={`text-xs px-2 py-0.5 rounded font-medium ${EFICACIA_CLASS[caso.eficacia]}`}
                >
                  {EFICACIA_LABEL[caso.eficacia]}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5E52]">
                {caso.segmento && <span>Segmento: {caso.segmento}</span>}
                <span>Tipo: {caso.tipoLabel}</span>
                {caso.setor && <span>Setor: {caso.setor}</span>}
                {caso.ano && <span className="tabular-nums">{caso.ano}</span>}
              </div>
              {caso.causa && (
                <p className="text-sm leading-relaxed text-[#1A1A18] whitespace-pre-wrap">
                  <strong className="text-[#1B3A2E]">Causa: </strong>
                  {caso.causa}
                </p>
              )}
              {caso.acao && (
                <p className="text-sm leading-relaxed text-[#1A1A18] whitespace-pre-wrap">
                  <strong className="text-[#1B3A2E]">Ação: </strong>
                  {caso.acao}
                </p>
              )}
              <p className="text-sm leading-relaxed text-[#5C4F44] whitespace-pre-wrap">
                <strong className="text-[#1B3A2E]">Lição: </strong>
                {caso.licao}
              </p>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
