// Onda §76 (frente B) — página de Auditorias: externa de esquema
// (granja avícola/Saudi G.A.P.), interna BPF e diagnóstico.
// Checklist reusa templates por segmento (§75) + avícola genérico;
// achado vira NC só por proposta + confirmação de 1 toque (§63);
// relatório gerável PT/EN imprimível, sem preço/CPF por construção.
import { useMemo, useState } from 'react';
import { AlertTriangle, ClipboardList, Plus, Printer, X } from 'lucide-react';
import {
  ACHADO_SEVERIDADES,
  ACHADO_SEVERIDADE_LABEL,
  AUDITORIA_STATUS,
  AUDITORIA_STATUS_LABEL,
  AUDITORIA_TIPOS,
  AUDITORIA_TIPO_LABEL,
  type AchadoAuditoria,
  type AchadoSeveridade,
  type Auditoria,
  type AuditoriaInput,
  type AuditoriaItemAvaliacao,
  type AuditoriaStatus,
  type AuditoriaTipo,
  type Estab,
} from '../types/domain';
import {
  alertasAuditorias,
  montarItensAuditoria,
  naturezaAuditoria,
  rotuloVersaoNorma,
  montarNcProposta,
  METODOLOGIA_AUDITORIA,
  montarRelatorioAuditoria,
  prazoPadraoPlanoAcao,
  resumoAchados,
  resumoChecklistAuditoria,
  TEMPLATES_AUDITORIA,
  type IdiomaRelatorio,
} from '../services/auditoriasLogic';
import { formatDateBR, toISODateLocal } from '../utils/date';

interface AuditoriasPageProps {
  auditorias: Auditoria[];
  estabs: Estab[];
  loading: boolean;
  tableMissing: boolean;
  onCreate: (input: AuditoriaInput) => Promise<void>;
  onUpdate: (id: string, patch: Partial<AuditoriaInput>) => Promise<void>;
  /** Confirmação da NC proposta: cria visita+NC do cliente e devolve os ids. */
  onConfirmarNc: (
    auditoria: Auditoria,
    achado: AchadoAuditoria
  ) => Promise<{ visitaId: string; ncId: string }>;
}

const AVALIACOES: Array<{ id: AuditoriaItemAvaliacao; rotulo: string }> = [
  { id: 'C', rotulo: 'Conforme' },
  { id: 'NC', rotulo: 'Não conforme' },
  { id: 'NA', rotulo: 'Não aplicável' },
  { id: 'OBS', rotulo: 'Observação' },
  { id: 'NE', rotulo: 'Não avaliado' },
];

const STATUS_ACHADO: Array<{ id: AchadoAuditoria['status']; rotulo: string }> = [
  { id: 'aberto', rotulo: 'Aberto' },
  { id: 'em-andamento', rotulo: 'Em andamento' },
  { id: 'aguardando-verificacao', rotulo: 'Aguardando verificação de eficácia' },
  { id: 'verificado-eficaz', rotulo: 'Verificado eficaz' },
  { id: 'nao-eficaz', rotulo: 'Não eficaz — reabrir plano' },
];

let seqLocal = 0;
const novoId = (prefixo: string) =>
  `${prefixo}-${Date.now().toString(36)}-${(++seqLocal).toString(36)}`;

const inputCls = 'mt-1 w-full rounded-lg border border-[#D8D2C4] px-2 py-1.5 text-sm';
const btnPrimario =
  'flex items-center gap-1 rounded-lg bg-[#1B3A2E] px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60';
const btnSecundario = 'rounded-lg border border-[#D8D2C4] px-3 py-1.5 text-sm';

export function AuditoriasPage({
  auditorias,
  estabs,
  loading,
  tableMissing,
  onCreate,
  onUpdate,
  onConfirmarNc,
}: AuditoriasPageProps) {
  const [filtroStatus, setFiltroStatus] = useState('');
  const [filtroEsquema, setFiltroEsquema] = useState('');
  const [selecionadaId, setSelecionadaId] = useState<string | null>(null);
  const [formAberto, setFormAberto] = useState(false);
  const [editando, setEditando] = useState<Auditoria | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [relatorioIdioma, setRelatorioIdioma] = useState<IdiomaRelatorio | null>(null);
  const [novoItem, setNovoItem] = useState('');
  const [achadoItemId, setAchadoItemId] = useState<string | null>(null);
  const [achadoForm, setAchadoForm] = useState<{
    descricao: string; severidade: AchadoSeveridade; evidencia: string;
    acaoCorretiva: string; responsavel: string; prazoPlanoAcao: string;
  } | null>(null);

  // Formulário de cadastro/edição
  const [f, setF] = useState({
    auditadoNome: '', estabId: '', tipo: 'externa-esquema' as AuditoriaTipo,
    esquema: '', versaoNorma: '', auditoraNome: 'Marcielly Borba Gazola', auditoraRegistro: 'CRMV-RS 25629', metodologiaMarcada: [] as string[], templateId: 'avicola', dataCampo: '', dataRelatorio: '',
    local: '', cidade: '', contato: '', escopo: '',
    status: 'agendada' as AuditoriaStatus,
  });

  const hoje = toISODateLocal(new Date());
  const esquemas = useMemo(
    () => [...new Set(auditorias.map((a) => a.esquema))].sort(),
    [auditorias]
  );
  const lista = useMemo(
    () =>
      auditorias.filter(
        (a) =>
          a.ativo &&
          (!filtroStatus || a.status === filtroStatus) &&
          (!filtroEsquema || a.esquema === filtroEsquema)
      ),
    [auditorias, filtroStatus, filtroEsquema]
  );
  const selecionada = auditorias.find((a) => a.id === selecionadaId) ?? null;
  const alertas = useMemo(() => alertasAuditorias(auditorias, hoje), [auditorias, hoje]);

  const abrirNova = () => {
    setEditando(null);
    setF({
      auditadoNome: '', estabId: '', tipo: 'externa-esquema', esquema: '', versaoNorma: '', auditoraNome: 'Marcielly Borba Gazola', auditoraRegistro: 'CRMV-RS 25629', metodologiaMarcada: [],
      templateId: 'avicola', dataCampo: '', dataRelatorio: '', local: '',
      cidade: '', contato: '', escopo: '', status: 'agendada',
    });
    setErro(null);
    setFormAberto(true);
  };

  const abrirEdicao = (a: Auditoria) => {
    setEditando(a);
    setF({
      auditadoNome: a.auditadoNome, estabId: a.estabId ?? '', tipo: a.tipo,
      esquema: a.esquema, versaoNorma: a.versaoNorma ?? '', auditoraNome: a.auditoraNome ?? 'Marcielly Borba Gazola', auditoraRegistro: a.auditoraRegistro ?? 'CRMV-RS 25629', metodologiaMarcada: a.metodologiaMarcada ?? [], templateId: a.templateId,
      dataCampo: a.dataCampo ?? '', dataRelatorio: a.dataRelatorio ?? '',
      local: a.local ?? '', cidade: a.cidade ?? '', contato: a.contato ?? '',
      escopo: a.escopo ?? '', status: a.status,
    });
    setErro(null);
    setFormAberto(true);
  };

  const salvar = async () => {
    setSalvando(true);
    setErro(null);
    try {
      const base = {
        estabId: f.estabId || null,
        auditadoNome: f.auditadoNome,
        tipo: f.tipo,
        esquema: f.esquema,
        versaoNorma: f.versaoNorma.trim() || null,
        auditoraNome: f.auditoraNome.trim() || null,
        auditoraRegistro: f.auditoraRegistro.trim() || null,
        metodologiaMarcada: f.metodologiaMarcada,
        templateId: f.templateId,
        dataCampo: f.dataCampo || null,
        // 2 dias/auditoria: relatório no dia seguinte ao campo, se vazio.
        dataRelatorio:
          f.dataRelatorio ||
          (f.dataCampo
            ? new Date(Date.parse(`${f.dataCampo}T00:00:00Z`) + 86_400_000)
                .toISOString()
                .slice(0, 10)
            : null),
        local: f.local || null,
        cidade: f.cidade || null,
        contato: f.contato || null,
        escopo: f.escopo || null,
        status: f.status,
      };
      if (editando) {
        await onUpdate(editando.id, base);
      } else {
        await onCreate({
          ...base,
          itens: montarItensAuditoria(f.templateId, () => novoId('aud-item')),
          achados: [],
        });
      }
      setFormAberto(false);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível salvar.');
    } finally {
      setSalvando(false);
    }
  };

  const atualizar = async (a: Auditoria, patch: Partial<AuditoriaInput>) => {
    setErro(null);
    try {
      await onUpdate(a.id, patch);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível atualizar.');
    }
  };

  const avaliarItem = (a: Auditoria, itemId: string, avaliacao: AuditoriaItemAvaliacao) =>
    void atualizar(a, {
      itens: a.itens.map((i) => (i.id === itemId ? { ...i, avaliacao } : i)),
    });

  const evidenciaItem = (a: Auditoria, itemId: string, evidencia: string) =>
    void atualizar(a, {
      itens: a.itens.map((i) =>
        i.id === itemId ? { ...i, evidencia: evidencia.trim() || null } : i
      ),
    });

  const adicionarItemProprio = (a: Auditoria) => {
    if (!novoItem.trim()) return;
    void atualizar(a, {
      itens: [
        ...a.itens,
        {
          id: novoId('aud-item'), setor: 'Itens próprios',
          descricao: novoItem.trim(), avaliacao: 'NE', evidencia: null, proprio: true,
        },
      ],
    });
    setNovoItem('');
  };

  const abrirAchado = (a: Auditoria, itemId?: string) => {
    const item = itemId ? a.itens.find((i) => i.id === itemId) : undefined;
    setAchadoForm({
      descricao: item?.descricao ?? '',
      severidade: item?.avaliacao === 'OBS' ? 'observacao' : 'menor',
      evidencia: item?.evidencia ?? '',
      acaoCorretiva: '',
      responsavel: '',
      prazoPlanoAcao: prazoPadraoPlanoAcao(
        item?.avaliacao === 'OBS' ? 'observacao' : 'menor',
        a.dataCampo ?? hoje
      ),
    });
    setAchadoItemId(itemId ?? null);
  };

  const salvarAchado = async (a: Auditoria) => {
    if (!achadoForm?.descricao.trim()) return;
    const achado: AchadoAuditoria = {
      id: novoId('aud-achado'),
      itemId: achadoItemId,
      descricao: achadoForm.descricao.trim(),
      evidencia: achadoForm.evidencia.trim() || null,
      severidade: achadoForm.severidade,
      acaoCorretiva: achadoForm.acaoCorretiva.trim() || null,
      responsavel: achadoForm.responsavel.trim() || null,
      prazoPlanoAcao: achadoForm.prazoPlanoAcao || null,
      status: 'aberto',
      verificacaoEficacia: null,
      ncProposta: null,
    };
    await atualizar(a, { achados: [...a.achados, achado] });
    setAchadoForm(null);
    setAchadoItemId(null);
  };

  const patchAchado = (a: Auditoria, achadoId: string, patch: Partial<AchadoAuditoria>) =>
    void atualizar(a, {
      achados: a.achados.map((x) => (x.id === achadoId ? { ...x, ...patch } : x)),
    });

  const confirmarNc = async (a: Auditoria, achado: AchadoAuditoria) => {
    setErro(null);
    try {
      const { visitaId, ncId } = await onConfirmarNc(a, achado);
      await atualizar(a, {
        achados: a.achados.map((x) =>
          x.id === achado.id
            ? { ...x, ncProposta: { status: 'confirmada' as const, visitaId, ncId } }
            : x
        ),
      });
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível criar a NC.');
    }
  };

  const relatorio =
    selecionada && relatorioIdioma
      ? montarRelatorioAuditoria(selecionada, relatorioIdioma)
      : null;

  return (
    <div className="space-y-4">
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-[#1B3A2E]">
          <ClipboardList size={24} /> Auditorias
        </h1>
        <p className="text-sm text-[#5C554D]">
          Externa de esquema (granja avícola; Saudi G.A.P. é produção
          primária, fluxo isolado do industrial), interna BPF e diagnóstico
          (preparação/autoavaliação — nunca certificação) — checklist,
          achados com plano de ação, verificação de eficácia e relatório
          PT/EN com revisão humana antes de sair. O esquema é texto
          configurável: nenhum texto de esquema privado entra no sistema, e
          nenhum relatório imita logo/cabeçalho de certificadora.
        </p>
      </header>

      {tableMissing && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          A tabela de auditorias ainda não foi criada no Supabase (migração 038).
          As auditorias aparecem quando ela for aplicada.
        </div>
      )}
      {erro && !formAberto && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">{erro}</div>
      )}

      {alertas.length > 0 && (
        <section className="rounded-lg border border-red-200 bg-red-50 p-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-red-900">
            <AlertTriangle size={16} /> Prazos de auditoria ({alertas.length})
          </h2>
          <ul className="mt-2 space-y-1 text-sm text-red-900">
            {alertas.slice(0, 10).map((al, i) => (
              <li key={`${al.auditoriaId}-${i}`}>
                {al.item} — {al.auditadoNome}:{' '}
                {al.estado === 'vencido'
                  ? `vencido há ${Math.abs(al.dias)} dia(s)`
                  : al.dias === 0
                    ? 'vence hoje'
                    : `vence em ${al.dias} dia(s)`}{' '}
                ({formatDateBR(al.data)})
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <select value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)}
          className="rounded-lg border border-[#D8D2C4] bg-white px-2 py-1.5 text-sm" aria-label="Filtrar por status">
          <option value="">Todos os status</option>
          {AUDITORIA_STATUS.map((s) => (
            <option key={s} value={s}>{AUDITORIA_STATUS_LABEL[s]}</option>
          ))}
        </select>
        <select value={filtroEsquema} onChange={(e) => setFiltroEsquema(e.target.value)}
          className="rounded-lg border border-[#D8D2C4] bg-white px-2 py-1.5 text-sm" aria-label="Filtrar por esquema">
          <option value="">Todos os esquemas</option>
          {esquemas.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <button type="button" onClick={abrirNova} className={`${btnPrimario} ml-auto`}>
          <Plus size={16} /> Nova auditoria
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-[#5C554D]">Carregando…</p>
      ) : lista.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[#D8D2C4] bg-white p-4 text-sm text-[#5C554D]">
          Nenhuma auditoria neste filtro. Cadastre a primeira em “Nova auditoria”.
        </p>
      ) : (
        <ul className="space-y-2">
          {lista.map((a) => {
            const resumo = resumoAchados(a.achados);
            const checklist = resumoChecklistAuditoria(a.itens);
            return (
              <li key={a.id} className="rounded-lg border border-[#E3DCCB] bg-white p-3">
                <div className="flex flex-wrap items-baseline gap-2">
                  <strong className="text-[#1B3A2E]">{a.auditadoNome}</strong>
                  <span className="rounded bg-[#EEF3EE] px-1.5 py-0.5 text-[11px] font-medium text-[#1B3A2E]">
                    {AUDITORIA_STATUS_LABEL[a.status]}
                  </span>
                  <span className="text-xs text-[#5C554D]">
                    {AUDITORIA_TIPO_LABEL[a.tipo]} · {a.esquema}
                    {a.cidade ? ` · ${a.cidade}` : ''}
                    {a.dataCampo ? ` · campo ${formatDateBR(a.dataCampo)}` : ''}
                    {a.dataRelatorio ? ` · relatório ${formatDateBR(a.dataRelatorio)}` : ''}
                  </span>
                  <span className="ml-auto flex gap-2">
                    <button type="button" className="text-sm font-medium text-[#1B3A2E] underline"
                      onClick={() => setSelecionadaId(selecionadaId === a.id ? null : a.id)}>
                      {selecionadaId === a.id ? 'Fechar' : 'Abrir'}
                    </button>
                    <button type="button" className="text-sm font-medium text-[#1B3A2E] underline"
                      onClick={() => abrirEdicao(a)}>
                      Editar
                    </button>
                    <button type="button" className="text-sm font-medium text-[#5C554D] underline"
                      onClick={() => void atualizar(a, { ativo: false })}>
                      Arquivar
                    </button>
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#5C554D]">
                  <strong>{naturezaAuditoria(a).rotulo}</strong> · Versão da
                  norma: {rotuloVersaoNorma(a)}
                </p>
                <p className="mt-1 text-xs text-[#5C554D]">
                  Checklist: {checklist.rotulo} · Achados: {resumo.total} ({resumo.abertos} em aberto —
                  crítica {resumo.critica}, maior {resumo.maior}, menor {resumo.menor}, observação {resumo.observacao})
                </p>
              </li>
            );
          })}
        </ul>
      )}

      {selecionada && (
        <section className="space-y-4 rounded-lg border border-[#E3DCCB] bg-white p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-[#1B3A2E]">{selecionada.auditadoNome}</h2>
            <select value={selecionada.status} aria-label="Status da auditoria"
              onChange={(e) => void atualizar(selecionada, { status: e.target.value as AuditoriaStatus })}
              className="rounded-lg border border-[#D8D2C4] px-2 py-1 text-sm">
              {AUDITORIA_STATUS.map((s) => (
                <option key={s} value={s}>{AUDITORIA_STATUS_LABEL[s]}</option>
              ))}
            </select>
            <span className="ml-auto flex gap-2">
              <button type="button" className={btnSecundario} onClick={() => setRelatorioIdioma('pt')}>
                Relatório PT
              </button>
              <button type="button" className={btnSecundario} onClick={() => setRelatorioIdioma('en')}>
                Report EN
              </button>
            </span>
          </div>

          <div>
            <h3 className="font-semibold text-[#1B3A2E]">
              Checklist — {resumoChecklistAuditoria(selecionada.itens).rotulo}
            </h3>
            <ul className="mt-2 space-y-2">
              {selecionada.itens.map((item) => (
                <li key={item.id} className="rounded-lg border border-[#EDE6D6] p-2">
                  <p className="text-sm">
                    <span className="text-xs font-medium text-[#8C7B6E]">{item.setor} · </span>
                    {item.descricao}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    {AVALIACOES.map((av) => (
                      <button key={av.id} type="button"
                        onClick={() => avaliarItem(selecionada, item.id, av.id)}
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          item.avaliacao === av.id
                            ? 'bg-[#1B3A2E] text-white'
                            : 'border border-[#D8D2C4] bg-white text-[#1B3A2E]'
                        }`}>
                        {av.rotulo}
                      </button>
                    ))}
                    {(item.avaliacao === 'NC' || item.avaliacao === 'OBS') && (
                      <button type="button" className="ml-2 text-xs font-medium text-[#8F2D2D] underline"
                        onClick={() => abrirAchado(selecionada, item.id)}>
                        Registrar achado deste item
                      </button>
                    )}
                  </div>
                  <input defaultValue={item.evidencia ?? ''} placeholder="Evidência observada (texto)"
                    aria-label={`Evidência: ${item.descricao}`}
                    onBlur={(e) => {
                      if ((e.target.value.trim() || null) !== item.evidencia) {
                        evidenciaItem(selecionada, item.id, e.target.value);
                      }
                    }}
                    className="mt-1 w-full rounded-lg border border-[#D8D2C4] px-2 py-1 text-sm" />
                </li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              <input value={novoItem} onChange={(e) => setNovoItem(e.target.value)}
                placeholder="Item próprio editável (ex.: requisito do contrato/esquema, em suas palavras)"
                className="flex-1 rounded-lg border border-[#D8D2C4] px-2 py-1.5 text-sm" />
              <button type="button" className={btnSecundario} onClick={() => adicionarItemProprio(selecionada)}>
                Adicionar item
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-[#1B3A2E]">Achados e plano de ação</h3>
              <button type="button" className={`${btnSecundario} ml-auto`}
                onClick={() => abrirAchado(selecionada)}>
                <Plus size={14} className="inline" /> Novo achado
              </button>
            </div>
            {selecionada.achados.length === 0 ? (
              <p className="mt-1 text-sm text-[#5C554D]">Nenhum achado registrado.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {selecionada.achados.map((achado) => (
                  <li key={achado.id} className="rounded-lg border border-[#EDE6D6] p-2 text-sm">
                    <p>
                      <span className="rounded bg-[#F6ECE6] px-1.5 py-0.5 text-[11px] font-medium text-[#8A5641]">
                        {ACHADO_SEVERIDADE_LABEL[achado.severidade]}
                      </span>{' '}
                      <strong>{achado.descricao}</strong>
                    </p>
                    {achado.evidencia && <p className="text-[#5C554D]">Evidência: {achado.evidencia}</p>}
                    {achado.acaoCorretiva && <p>Ação corretiva: {achado.acaoCorretiva}</p>}
                    <p className="text-xs text-[#5C554D]">
                      {achado.responsavel ? `Responsável: ${achado.responsavel} · ` : ''}
                      {achado.prazoPlanoAcao ? `Prazo: ${formatDateBR(achado.prazoPlanoAcao)} · ` : ''}
                      {achado.verificacaoEficacia
                        ? `Verificação: ${achado.verificacaoEficacia.resultado === 'eficaz' ? 'eficaz' : 'não eficaz'} em ${formatDateBR(achado.verificacaoEficacia.data)}`
                        : 'Sem verificação de eficácia'}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <select value={achado.status} aria-label="Status do achado"
                        onChange={(e) => {
                          const status = e.target.value as AchadoAuditoria['status'];
                          patchAchado(selecionada, achado.id, {
                            status,
                            verificacaoEficacia:
                              status === 'verificado-eficaz'
                                ? { data: hoje, resultado: 'eficaz', obs: achado.verificacaoEficacia?.obs ?? null }
                                : status === 'nao-eficaz'
                                  ? { data: hoje, resultado: 'nao-eficaz', obs: achado.verificacaoEficacia?.obs ?? null }
                                  : achado.verificacaoEficacia,
                          });
                        }}
                        className="rounded-lg border border-[#D8D2C4] px-2 py-1 text-xs">
                        {STATUS_ACHADO.map((s) => (
                          <option key={s.id} value={s.id}>{s.rotulo}</option>
                        ))}
                      </select>
                      {selecionada.estabId && !achado.ncProposta && (
                        <button type="button" className="text-xs font-medium text-[#1B3A2E] underline"
                          onClick={() =>
                            patchAchado(selecionada, achado.id, {
                              ncProposta: { status: 'proposta', visitaId: null, ncId: null },
                            })
                          }>
                          Propor NC/RNC no cliente
                        </button>
                      )}
                      {achado.ncProposta?.status === 'proposta' && (
                        <>
                          <span className="text-xs text-[#8A5641]">
                            NC proposta: {montarNcProposta(selecionada, achado, () => 'preview')?.descricao}
                          </span>
                          <button type="button" className={btnPrimario}
                            onClick={() => void confirmarNc(selecionada, achado)}>
                            Confirmar NC (1 toque)
                          </button>
                          <button type="button" className="text-xs underline"
                            onClick={() =>
                              patchAchado(selecionada, achado.id, {
                                ncProposta: { status: 'recusada', visitaId: null, ncId: null },
                              })
                            }>
                            Recusar
                          </button>
                        </>
                      )}
                      {achado.ncProposta?.status === 'confirmada' && (
                        <span className="text-xs font-medium text-[#1B3A2E]">
                          NC/RNC criada no cliente (visita vinculada).
                        </span>
                      )}
                      {!selecionada.estabId && (
                        <span className="text-xs text-[#8C7B6E]">
                          Sem cliente RT: o achado é o registro (esquema externo).
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {achadoForm && (
              <div className="mt-3 space-y-2 rounded-lg border border-[#D8D2C4] p-3">
                <h4 className="text-sm font-semibold text-[#1B3A2E]">Novo achado</h4>
                <label className="block text-sm">Descrição do achado
                  <input value={achadoForm.descricao} className={inputCls}
                    onChange={(e) => setAchadoForm({ ...achadoForm, descricao: e.target.value })} />
                </label>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="block text-sm">Severidade
                    <select value={achadoForm.severidade} className={inputCls}
                      onChange={(e) => {
                        const severidade = e.target.value as AchadoSeveridade;
                        setAchadoForm({
                          ...achadoForm, severidade,
                          prazoPlanoAcao: prazoPadraoPlanoAcao(severidade, selecionada.dataCampo ?? hoje),
                        });
                      }}>
                      {ACHADO_SEVERIDADES.map((s) => (
                        <option key={s} value={s}>{ACHADO_SEVERIDADE_LABEL[s]}</option>
                      ))}
                    </select>
                    <span className="text-xs text-[#5C554D]">Prazo padrão §59: crítica 7d, maior 15d, menor/observação 30d (editável).</span>
                  </label>
                  <label className="block text-sm">Prazo do plano de ação
                    <input type="date" value={achadoForm.prazoPlanoAcao} className={inputCls}
                      onChange={(e) => setAchadoForm({ ...achadoForm, prazoPlanoAcao: e.target.value })} />
                  </label>
                </div>
                <label className="block text-sm">Evidência
                  <input value={achadoForm.evidencia} className={inputCls}
                    onChange={(e) => setAchadoForm({ ...achadoForm, evidencia: e.target.value })} />
                </label>
                <label className="block text-sm">Ação corretiva / plano de ação
                  <input value={achadoForm.acaoCorretiva} className={inputCls}
                    onChange={(e) => setAchadoForm({ ...achadoForm, acaoCorretiva: e.target.value })} />
                </label>
                <label className="block text-sm">Responsável
                  <input value={achadoForm.responsavel} className={inputCls}
                    onChange={(e) => setAchadoForm({ ...achadoForm, responsavel: e.target.value })} />
                </label>
                <div className="flex justify-end gap-2">
                  <button type="button" className={btnSecundario} onClick={() => setAchadoForm(null)}>Cancelar</button>
                  <button type="button" className={btnPrimario} onClick={() => void salvarAchado(selecionada)}>
                    Salvar achado
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {formAberto && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-4 sm:rounded-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#1B3A2E]">
                {editando ? 'Editar auditoria' : 'Nova auditoria'}
              </h2>
              <button type="button" onClick={() => setFormAberto(false)} aria-label="Fechar"><X size={20} /></button>
            </div>
            <div className="mt-3 space-y-3">
              <label className="block text-sm">Estabelecimento/granja auditada
                <input value={f.auditadoNome} className={inputCls}
                  onChange={(e) => setF({ ...f, auditadoNome: e.target.value })} />
              </label>
              <label className="block text-sm">Cliente RT vinculado (opcional)
                <select value={f.estabId} className={inputCls}
                  onChange={(e) => {
                    const estab = estabs.find((x) => x.id === e.target.value);
                    setF({ ...f, estabId: e.target.value, auditadoNome: f.auditadoNome || estab?.nome || '' });
                  }}>
                  <option value="">Sem cliente (auditado externo — nome livre)</option>
                  {estabs.filter((e) => !e.arquivado).map((e) => (
                    <option key={e.id} value={e.id}>{e.nome}</option>
                  ))}
                </select>
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="block text-sm">Tipo
                  <select value={f.tipo} className={inputCls}
                    onChange={(e) => setF({ ...f, tipo: e.target.value as AuditoriaTipo })}>
                    {AUDITORIA_TIPOS.map((t) => (
                      <option key={t} value={t}>{AUDITORIA_TIPO_LABEL[t]}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">Status
                  <select value={f.status} className={inputCls}
                    onChange={(e) => setF({ ...f, status: e.target.value as AuditoriaStatus })}>
                    {AUDITORIA_STATUS.map((s) => (
                      <option key={s} value={s}>{AUDITORIA_STATUS_LABEL[s]}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block text-sm">Esquema / referência (texto configurável)
                <input value={f.esquema} className={inputCls}
                  placeholder="Ex.: esquema de certificação do cliente · auditoria interna BPF"
                  onChange={(e) => setF({ ...f, esquema: e.target.value })} />
              </label>
              <label className="block text-sm">Versão da norma/esquema (fixada p/ esta auditoria)
                <input value={f.versaoNorma} className={inputCls}
                  placeholder="Ex.: versão/edição vigente na data de campo — fica exibida no relatório"
                  onChange={(e) => setF({ ...f, versaoNorma: e.target.value })} />
              </label>
              {!editando && (
                <label className="block text-sm">Template de checklist
                  <select value={f.templateId} className={inputCls}
                    onChange={(e) => setF({ ...f, templateId: e.target.value })}>
                    {TEMPLATES_AUDITORIA.map((t) => (
                      <option key={t.id} value={t.id}>{t.rotulo}</option>
                    ))}
                  </select>
                </label>
              )}
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="block text-sm">Data de campo
                  <input type="date" value={f.dataCampo} className={inputCls}
                    onChange={(e) => setF({ ...f, dataCampo: e.target.value })} />
                </label>
                <label className="block text-sm">Data do relatório
                  <input type="date" value={f.dataRelatorio} className={inputCls}
                    onChange={(e) => setF({ ...f, dataRelatorio: e.target.value })} />
                  <span className="text-xs text-[#5C554D]">Vazio = dia seguinte ao campo (2 dias/auditoria).</span>
                </label>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="block text-sm">Local
                  <input value={f.local} className={inputCls}
                    onChange={(e) => setF({ ...f, local: e.target.value })} />
                </label>
                <label className="block text-sm">Cidade
                  <input value={f.cidade} className={inputCls}
                    onChange={(e) => setF({ ...f, cidade: e.target.value })} />
                </label>
              </div>
              <label className="block text-sm">Contato (nome/função — sem CPF)
                <input value={f.contato} className={inputCls}
                  onChange={(e) => setF({ ...f, contato: e.target.value })} />
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="block text-sm">Auditora (nome)
                  <input value={f.auditoraNome} className={inputCls} onChange={(e) => setF({ ...f, auditoraNome: e.target.value })} />
                </label>
                <label className="block text-sm">Registro profissional (CRMV)
                  <input value={f.auditoraRegistro} className={inputCls} onChange={(e) => setF({ ...f, auditoraRegistro: e.target.value })} />
                </label>
              </div>
              <fieldset className="block text-sm"><legend>Metodologia efetivamente realizada (marcar)</legend>
                <div className="mt-1 flex flex-wrap gap-2">{METODOLOGIA_AUDITORIA.map((m) => (
                  <label key={m.id} className="flex items-center gap-1 text-xs"><input type="checkbox" checked={f.metodologiaMarcada.includes(m.id)} onChange={(e) => setF({ ...f, metodologiaMarcada: e.target.checked ? [...f.metodologiaMarcada, m.id] : f.metodologiaMarcada.filter((x) => x !== m.id) })} />{m.pt}</label>
                ))}</div>
              </fieldset>
              <label className="block text-sm">Escopo
                <textarea value={f.escopo} className={inputCls} rows={3}
                  onChange={(e) => setF({ ...f, escopo: e.target.value })} />
              </label>
              {erro && <p className="text-sm text-red-700">{erro}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" className={btnSecundario} onClick={() => setFormAberto(false)}>Cancelar</button>
                <button type="button" disabled={salvando} className={btnPrimario} onClick={() => void salvar()}>
                  {salvando ? 'Salvando…' : 'Salvar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {relatorio && selecionada && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
          <div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-t-2xl bg-white p-4 sm:rounded-2xl">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <div className="flex gap-1" role="group" aria-label="Idioma do relatório">
                <button type="button" onClick={() => setRelatorioIdioma('pt')}
                  className={`rounded-full px-3 py-1 text-sm font-medium ${relatorioIdioma === 'pt' ? 'bg-[#1B3A2E] text-white' : 'border border-[#D8D2C4]'}`}>
                  PT
                </button>
                <button type="button" onClick={() => setRelatorioIdioma('en')}
                  className={`rounded-full px-3 py-1 text-sm font-medium ${relatorioIdioma === 'en' ? 'bg-[#1B3A2E] text-white' : 'border border-[#D8D2C4]'}`}>
                  EN
                </button>
              </div>
              <button type="button" className={btnSecundario}
                onClick={() => void navigator.clipboard?.writeText(relatorio.texto)}>
                Copiar texto
              </button>
              <button type="button" className={btnPrimario} onClick={() => window.print()}>
                <Printer size={16} /> Imprimir / PDF
              </button>
              <button type="button" className="ml-auto" onClick={() => setRelatorioIdioma(null)} aria-label="Fechar relatório">
                <X size={20} />
              </button>
            </div>

            <article id="auditoria-relatorio" className="rounded-lg border border-[#E3DCCB] bg-white p-6 text-[#1A1A18]">
              <h2 className="text-2xl font-semibold text-[#1B3A2E]">{relatorio.titulo}</h2>
              <dl className="mt-4 space-y-1 text-sm">
                {relatorio.capa.map(([k, v]) => (
                  <div key={k} className="flex gap-2">
                    <dt className="w-44 shrink-0 font-medium text-[#5C554D]">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <h3 className="mt-5 font-semibold text-[#1B3A2E]">{relatorio.rotulos.escopo}</h3>
              <p className="text-sm">{relatorio.escopo}</p>
              <h3 className="mt-4 font-semibold text-[#1B3A2E]">{relatorio.rotulos.metodologia}</h3>
              <p className="text-sm">{relatorio.metodologia}</p>
              <h3 className="mt-4 font-semibold text-[#1B3A2E]">{relatorio.rotulos.resumo}</h3>
              <p className="text-sm">{relatorio.resumoLinhas.join(' · ')}</p>
              <p className="text-sm text-[#5C554D]">
                {relatorio.rotulos.checklist}: {relatorio.checklistRotulo}
              </p>
              <h3 className="mt-4 font-semibold text-[#1B3A2E]">{relatorio.rotulos.achados}</h3>
              {relatorio.achados.length === 0 ? (
                <p className="text-sm">{relatorio.semAchados}</p>
              ) : (
                <table className="mt-2 w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#D8D2C4]">
                      <th className="p-1">{relatorio.rotulos.colSeveridade}</th>
                      <th className="p-1">{relatorio.rotulos.colDescricao}</th>
                      <th className="p-1">{relatorio.rotulos.colAcao}</th>
                      <th className="p-1">{relatorio.rotulos.colResponsavel}</th>
                      <th className="p-1">{relatorio.rotulos.colPrazo}</th>
                      <th className="p-1">{relatorio.rotulos.colStatus}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {relatorio.achados.map((a, i) => (
                      <tr key={i} className="border-b border-[#EDE6D6] align-top">
                        <td className="p-1 font-medium">{a.severidade}</td>
                        <td className="p-1">{a.descricao}</td>
                        <td className="p-1">{a.acao}</td>
                        <td className="p-1">{a.responsavel}</td>
                        <td className="p-1 whitespace-nowrap">{a.prazo}</td>
                        <td className="p-1">{a.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <h3 className="mt-4 font-semibold text-[#1B3A2E]">{relatorio.rotulos.conclusao}</h3>
              <p className="text-sm">{relatorio.conclusao}</p>
            </article>
          </div>
        </div>
      )}
    </div>
  );
}
