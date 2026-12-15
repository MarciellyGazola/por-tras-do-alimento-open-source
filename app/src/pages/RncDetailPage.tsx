import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Biohazard,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  FileText,
  Lightbulb,
  RotateCcw,
  Scale,
  Search,
} from 'lucide-react';
import {
  CRITICIDADES,
  CRITICIDADE_LABEL,
  TIPO_DESVIO_LABEL,
  type Caso,
  type CasoInput,
  type Criticidade,
  type Estab,
  type MonitorNorma,
  type Pac,
  type VerificacaoEficacia,
  type VerificacaoEficaciaInput,
  type Visita,
  type VisitaNc,
} from '../types/domain';
import { formatDateBR, toISODateLocal } from '../utils/date';
import { formatarNomeNorma } from '../services/legislacaoLogic';
import {
  STATUS_EFICACIA_LABEL,
  buscarCasosSimilares,
  diasAtePrazo,
  prazoVerificacaoNc,
  resumoEficaciaPorCaso,
  statusEficaciaNc,
  type StatusEficaciaRnc,
} from '../services/similaridadeRnc';
import { CausaRaizModal, type CausaRaizResultado } from '../components/CausaRaizModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PlanoAcaoPanel } from '../components/PlanoAcaoPanel';
import {
  aplicar5w2hAutomatico,
  linhas5w2h,
  pendencias5w2h,
  sincronizarEspelhos5w2h,
} from '../services/nc5w2hAssinaturaLogic';

interface RncDetailPageProps {
  visita: Visita;
  nc: VisitaNc;
  estab: Estab;
  casos: Caso[];
  verificacoesEficacia: VerificacaoEficacia[];
  pacs: Pac[];
  normas: MonitorNorma[];
  ncAbertasCliente: number;
  pacsDesatualizadosCliente: number;
  verificadoPor: string | null;
  onBack: () => void;
  onUpdateNc: (nc: VisitaNc) => Promise<void>;
  onRegistrarVerificacao: (input: VerificacaoEficaciaInput) => Promise<void>;
  onUpdateCaso: (id: string, patch: Partial<CasoInput>) => Promise<void>;
  onRegistrarCasoTecnico: (prefill: CasoInput) => void;
  onEditCaso: (caso: Caso) => void;
  onNavigatePacs: () => void;
  onNavigateLegislacao: () => void;
  onNavigatePerigos: () => void;
}

const CRITICIDADE_CLASS: Record<Criticidade, string> = {
  baixa: 'bg-[#EFE4D6] text-[#5C4F44]',
  media: 'bg-[#F6ECE6] text-[#8A5641]',
  alta: 'bg-[#F7E8E6] text-[#8F2D2D]',
  critica: 'bg-[#8F2D2D] text-[#FAF7F1]',
};

function rotuloStatusRnc(
  status: StatusEficaciaRnc,
  caso: Caso | null
): { rotulo: string; classe: string } {
  switch (status) {
    case 'eficaz':
      return { rotulo: 'Eficaz', classe: 'bg-[#4A7A60] text-[#FAF7F1]' };
    case 'reincidiu':
      return { rotulo: 'Reincidiu', classe: 'bg-[#B07A63] text-[#FAF7F1]' };
    case 'ineficaz':
      return { rotulo: 'Ineficaz', classe: 'bg-[#F6ECE6] text-[#8A5641]' };
    case 'pendente_atrasada':
      return { rotulo: 'Verificação vencida', classe: 'bg-[#8F2D2D] text-[#FAF7F1]' };
    case 'pendente':
      return { rotulo: 'Aguardando verificação', classe: 'bg-[#F6ECE6] text-[#8A5641]' };
    case 'sem_prazo':
      return caso?.status === 'em_andamento'
        ? { rotulo: 'Em correção', classe: 'bg-[#F6ECE6] text-[#8A5641]' }
        : { rotulo: 'Aberta', classe: 'bg-[#F7E8E6] text-[#8F2D2D]' };
    case 'sem_caso':
    default:
      return caso?.status === 'em_andamento'
        ? { rotulo: 'Em correção', classe: 'bg-[#F6ECE6] text-[#8A5641]' }
        : { rotulo: 'Aberta', classe: 'bg-[#F7E8E6] text-[#8F2D2D]' };
  }
}

function somarDias(dataIso: string, dias: number): string {
  return toISODateLocal(new Date(Date.parse(`${dataIso}T00:00:00.000Z`) + dias * 86_400_000));
}

/**
 * Detalhe da RNC (onda §59) — a NC de um cliente, com ciclo de vida.
 * Rota interna, sem item de menu: chega-se por cliente → visita → NC
 * e por links da Início. A RNC mora no contexto do cliente/visita;
 * só a base de casos semelhantes é global (sem nome de cliente).
 */
export function RncDetailPage({
  visita,
  nc,
  estab,
  casos,
  verificacoesEficacia,
  pacs,
  normas,
  ncAbertasCliente,
  pacsDesatualizadosCliente,
  verificadoPor,
  onBack,
  onUpdateNc,
  onRegistrarVerificacao,
  onUpdateCaso,
  onRegistrarCasoTecnico,
  onEditCaso,
  onNavigatePacs,
  onNavigateLegislacao,
  onNavigatePerigos,
}: RncDetailPageProps) {
  const hoje = toISODateLocal(new Date());
  const caso = nc.casoId ? (casos.find((c) => c.id === nc.casoId) ?? null) : null;
  const status = statusEficaciaNc(nc, visita.data, verificacoesEficacia, hoje);
  const statusInfo = rotuloStatusRnc(status, caso);
  const prazo = prazoVerificacaoNc(nc, visita.data);
  const diasRestantes = prazo !== null ? diasAtePrazo(prazo, hoje) : null;
  const mostrarFaixaPrazo =
    caso !== null &&
    prazo !== null &&
    (status === 'pendente' || status === 'pendente_atrasada') &&
    diasRestantes !== null &&
    diasRestantes <= 3;
  const verificacaoPendente =
    status === 'pendente' || status === 'pendente_atrasada';

  const [acaoDraft, setAcaoDraft] = useState(nc.acaoCorretiva);
  const [origemDraft, setOrigemDraft] = useState<string | null>(nc.origemAcao ?? null);
  const [salvandoAcao, setSalvandoAcao] = useState(false);
  const [acaoMsg, setAcaoMsg] = useState<string | null>(null);
  const [causaRaizOpen, setCausaRaizOpen] = useState(false);
  const [registrarConfirmOpen, setRegistrarConfirmOpen] = useState(false);
  const [obsVerificacao, setObsVerificacao] = useState('');
  const [registrandoVerificacao, setRegistrandoVerificacao] = useState(false);
  const [verificacaoMsg, setVerificacaoMsg] = useState<string | null>(null);
  const [salvandoGeral, setSalvandoGeral] = useState(false);
  const [geralMsg, setGeralMsg] = useState<string | null>(null);

  // Casos semelhantes: a consulta usa a NC + os campos do caso
  // vinculado (tipo de desvio, PAC, produto, norma). Sem caso
  // vinculado não há sinal duro — a seção mostra o estado vazio com o
  // caminho (registrar como caso técnico). O próprio caso vinculado
  // nunca é sugerido a si mesmo.
  const semelhantes = useMemo(() => {
    const consulta = {
      problema: nc.descricao,
      setor: nc.setor,
      tipoDesvio: caso?.tipoDesvio ?? null,
      pacNumero: caso?.pacNumero ?? null,
      produto: caso?.produto ?? null,
      normaSlug: caso?.normaSlug ?? null,
    };
    return buscarCasosSimilares(consulta, casos, verificacoesEficacia, {
      limite: 3,
    }).filter((s) => s.caso.id !== caso?.id);
  }, [nc.descricao, nc.setor, caso, casos, verificacoesEficacia]);

  // Vínculos (§5): PAC por (estabId, numero) no contexto do cliente;
  // norma por slug no monitor, com o selo do status da fonte.
  const pacVinculado = useMemo(() => {
    if (!caso?.pacNumero) return null;
    return (
      pacs.find(
        (p) =>
          p.estabId === estab.id &&
          p.numero.trim().toLowerCase() === caso.pacNumero?.trim().toLowerCase()
      ) ?? null
    );
  }, [caso?.pacNumero, pacs, estab.id]);
  const normaVinculada = useMemo(() => {
    if (!caso?.normaSlug) return null;
    return normas.find((n) => n.norma === caso.normaSlug) ?? null;
  }, [caso?.normaSlug, normas]);

  const salvarAcao = async () => {
    if (salvandoAcao) return;
    setSalvandoAcao(true);
    setAcaoMsg(null);
    try {
      // Espelho do 5W2H: o quê acompanha a ação corretiva salva.
      await onUpdateNc(
        sincronizarEspelhos5w2h({
          ...nc,
          acaoCorretiva: acaoDraft.trim(),
          origemAcao: origemDraft,
        })
      );
      setAcaoMsg('Ação corretiva salva.');
    } catch (err) {
      setAcaoMsg(err instanceof Error ? err.message : 'Erro ao salvar a ação corretiva.');
    } finally {
      setSalvandoAcao(false);
    }
  };

  const usarAcao = (casoSimilar: Caso) => {
    if (!casoSimilar.solucao) return;
    setAcaoDraft(casoSimilar.solucao);
    setOrigemDraft(`baseado no caso: ${casoSimilar.problema}`);
    setAcaoMsg(
      'Ação copiada do caso semelhante como rascunho — revise e salve. Nada foi aplicado automaticamente.'
    );
  };

  const salvarCausaRaiz = async (resultado: CausaRaizResultado) => {
    setSalvandoGeral(true);
    setGeralMsg(null);
    try {
      await onUpdateNc({
        ...nc,
        porques: resultado.porques,
        causaRaiz: resultado.causaRaiz || null,
        evidenciaCausaRaiz: resultado.evidencia,
        causaRaizParcial: resultado.parcial,
      });
      // NC vinculada: a investigação alimenta a base global também.
      if (caso) {
        await onUpdateCaso(caso.id, {
          porques: resultado.porques,
          causaRaiz: resultado.causaRaiz || null,
        });
      }
      setGeralMsg('Causa raiz salva.');
    } catch (err) {
      setGeralMsg(err instanceof Error ? err.message : 'Erro ao salvar a causa raiz.');
      throw err;
    } finally {
      setSalvandoGeral(false);
    }
  };

  const registrarVerificacao = async (
    resultado: 'eficaz' | 'ineficaz' | 'reincidiu'
  ) => {
    if (!caso || registrandoVerificacao) return;
    setRegistrandoVerificacao(true);
    setVerificacaoMsg(null);
    try {
      await onRegistrarVerificacao({
        casoId: caso.id,
        verificadoEm: hoje,
        resultado,
        obs: obsVerificacao.trim() || null,
        por: verificadoPor,
      });
      setObsVerificacao('');
      setVerificacaoMsg(
        resultado === 'eficaz'
          ? 'Verificação registrada: eficaz.'
          : resultado === 'reincidiu'
            ? 'Verificação registrada: reincidiu.'
            : 'Verificação registrada: ineficaz.'
      );
    } catch (err) {
      setVerificacaoMsg(
        err instanceof Error ? err.message : 'Erro ao registrar a verificação.'
      );
    } finally {
      setRegistrandoVerificacao(false);
    }
  };

  const reagendar = async () => {
    if (!prazo || salvandoGeral) return;
    setSalvandoGeral(true);
    setGeralMsg(null);
    try {
      await onUpdateNc({ ...nc, prazoVerificacao: somarDias(prazo, 7) });
      setGeralMsg('Verificação reagendada (+7 dias).');
    } catch (err) {
      setGeralMsg(err instanceof Error ? err.message : 'Erro ao reagendar.');
    } finally {
      setSalvandoGeral(false);
    }
  };

  // Onda §62: alternar "NC simples" × "RNC formal aberta" (exigeRnc,
  // no JSONB visitas.ncs, via onUpdateNc existente).
  const alternarExigeRnc = async () => {
    if (salvandoGeral) return;
    setSalvandoGeral(true);
    setGeralMsg(null);
    try {
      await onUpdateNc({ ...nc, exigeRnc: nc.exigeRnc !== true });
      setGeralMsg(
        nc.exigeRnc === true
          ? 'Marcada como NC simples.'
          : 'RNC formal aberta para esta NC.'
      );
    } catch (err) {
      setGeralMsg(err instanceof Error ? err.message : 'Erro ao alterar o tipo da NC.');
    } finally {
      setSalvandoGeral(false);
    }
  };

  const marcarResolvida = async () => {
    if (!caso || salvandoGeral) return;
    setSalvandoGeral(true);
    setGeralMsg(null);
    try {
      await onUpdateCaso(caso.id, { status: 'resolvido' });
      setGeralMsg('Caso técnico marcado como resolvido.');
    } catch (err) {
      setGeralMsg(err instanceof Error ? err.message : 'Erro ao marcar como resolvido.');
    } finally {
      setSalvandoGeral(false);
    }
  };

  const vincularPac = async (numero: string) => {
    if (!caso || salvandoGeral) return;
    const pac = pacs.find((p) => p.numero === numero);
    setSalvandoGeral(true);
    try {
      await onUpdateCaso(caso.id, {
        pacNumero: numero || null,
        pacTitulo: pac?.titulo ?? null,
      });
    } catch (err) {
      setGeralMsg(err instanceof Error ? err.message : 'Erro ao vincular o PAC.');
    } finally {
      setSalvandoGeral(false);
    }
  };

  const vincularNorma = async (slug: string) => {
    if (!caso || salvandoGeral) return;
    setSalvandoGeral(true);
    try {
      await onUpdateCaso(caso.id, { normaSlug: slug || null });
    } catch (err) {
      setGeralMsg(err instanceof Error ? err.message : 'Erro ao vincular a norma.');
    } finally {
      setSalvandoGeral(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="pb-6 border-b border-[#E8D5CC] space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C7B6E] hover:text-[#1B3A2E] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Voltar</span>
        </button>
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Não conformidade · {estab.nome} · Visita de {formatDateBR(visita.data)}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-[#1B3A2E]">{nc.descricao}</h1>
          <p className="mt-1 text-sm text-[#6E5E52]">Setor: {nc.setor}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-xs px-2 py-1 rounded font-medium ${statusInfo.classe}`}>
            {statusInfo.rotulo}
          </span>
          <span className={`text-xs px-2 py-1 rounded font-medium ${CRITICIDADE_CLASS[nc.criticidade ?? 'media']}`}>
            Criticidade: {CRITICIDADE_LABEL[nc.criticidade ?? 'media']}
          </span>
          {/* Onda §62: NC simples × RNC formal aberta + alternância. */}
          <span
            className={`text-xs px-2 py-1 rounded font-medium ${
              nc.exigeRnc
                ? 'bg-[#8F2D2D] text-[#FAF7F1]'
                : 'bg-[#EFE4D6] text-[#5C4F44]'
            }`}
          >
            {nc.exigeRnc ? 'RNC formal aberta' : 'NC simples'}
          </span>
          <button
            type="button"
            onClick={() => void alternarExigeRnc()}
            disabled={salvandoGeral}
            aria-pressed={nc.exigeRnc === true}
            className="text-xs px-2 py-1 rounded font-medium border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] disabled:opacity-50"
          >
            {nc.exigeRnc ? 'Voltar para NC simples' : 'Abrir RNC formal'}
          </button>
          {prazo && (
            <span
              className={`text-xs px-2 py-1 rounded font-medium tabular-nums ${
                diasRestantes !== null && diasRestantes < 0
                  ? 'bg-[#8F2D2D] text-[#FAF7F1]'
                  : 'bg-[#EFE4D6] text-[#1B3A2E]'
              }`}
            >
              Verificação até {formatDateBR(prazo)}
              {diasRestantes !== null &&
                (diasRestantes < 0
                  ? ` · vencida há ${Math.abs(diasRestantes)} dia${Math.abs(diasRestantes) === 1 ? '' : 's'}`
                  : diasRestantes === 0
                    ? ' · vence hoje'
                    : ` · vence em ${diasRestantes} dia${diasRestantes === 1 ? '' : 's'}`)}
            </span>
          )}
          {caso && (
            <span className="text-xs px-2 py-1 rounded font-medium bg-[#4A7A60] text-[#FAF7F1]">
              Caso técnico vinculado
              {caso.tipoDesvio ? ` · ${TIPO_DESVIO_LABEL[caso.tipoDesvio]}` : ''}
            </span>
          )}
        </div>
        {geralMsg && <p className="text-xs text-[#6E5E52]">{geralMsg}</p>}
      </div>

      {/* Onda §62: sem caso técnico vinculado, a sugestão de registrar
          fica em destaque no topo, em 1 toque (mesmo ConfirmDialog e
          fluxo existentes) — sem vínculo, a NC fica fora das Lições. */}
      {!nc.casoId && (
        <div className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Lightbulb className="w-5 h-5 shrink-0 mt-0.5 text-[#8A5641]" />
            <p className="text-sm text-[#7D4D39]">
              <strong>Esta NC ainda não é um caso técnico.</strong> Registrar
              como caso técnico (anonimizado, sem nome de cliente) coloca a
              solução na base de casos semelhantes e nas Lições aprendidas.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRegistrarConfirmOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] shrink-0 whitespace-nowrap"
          >
            <Lightbulb className="w-4 h-4" />
            <span>Registrar como caso técnico</span>
          </button>
        </div>
      )}

      {/* Faixa de aviso — verificação vencendo */}
      {mostrarFaixaPrazo && (
        <div
          role="alert"
          className={`p-4 rounded-lg border text-sm flex items-start gap-3 ${
            diasRestantes !== null && diasRestantes < 0
              ? 'bg-[#F7E8E6] border-[#D8B4B0] text-[#8F2D2D]'
              : 'bg-[#F6ECE6] border-[#CDA08C] text-[#7D4D39]'
          }`}
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <p>
            {diasRestantes !== null && diasRestantes < 0 ? (
              <>
                <strong>Verificação vencida há {Math.abs(diasRestantes)} dia{Math.abs(diasRestantes) === 1 ? '' : 's'}.</strong>{' '}
                Registre o resultado abaixo ou reagende a verificação.
              </>
            ) : (
              <>
                <strong>Verificação vence em {diasRestantes} dia{diasRestantes === 1 ? '' : 's'} ({formatDateBR(prazo ?? '')}).</strong>{' '}
                Registre o resultado abaixo.
              </>
            )}
          </p>
        </div>
      )}

      {/* Ação corretiva em destaque */}
      <section className="p-5 rounded-lg bg-[#FAF7F1] border border-[#CDA08C] space-y-3">
        <h2 className="text-lg font-semibold text-[#1B3A2E]">Ação corretiva</h2>
        <div>
          <label htmlFor="rnc-acao" className="sr-only">
            Ação corretiva
          </label>
          <textarea
            id="rnc-acao"
            value={acaoDraft}
            onChange={(e) => setAcaoDraft(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] leading-relaxed"
          />
        </div>
        {(origemDraft ?? nc.origemAcao) && (
          <p className="text-xs text-[#8C7B6E]">
            Origem: {origemDraft ?? nc.origemAcao}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6E5E52]">
          <span>
            Prazo da ação:{' '}
            <strong className="tabular-nums">{formatDateBR(nc.prazo)}</strong>
          </span>
          {nc.responsavel && (
            <span>
              Responsável: <strong>{nc.responsavel}</strong>
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void salvarAcao()}
            disabled={salvandoAcao || acaoDraft.trim() === nc.acaoCorretiva}
            className="px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-50"
          >
            {salvandoAcao ? 'Salvando...' : 'Salvar ação corretiva'}
          </button>
          {acaoMsg && <p className="text-xs text-[#6E5E52]">{acaoMsg}</p>}
        </div>

        {/* Criticidade — 4 chips, 1 toque */}
        <div className="pt-3 border-t border-[#E8D5CC]">
          <p className="text-xs font-medium text-[#1B3A2E] mb-2">Criticidade</p>
          <div className="flex flex-wrap gap-2">
            {CRITICIDADES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => void onUpdateNc({ ...nc, criticidade: c })}
                aria-pressed={(nc.criticidade ?? 'media') === c}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                  (nc.criticidade ?? 'media') === c
                    ? 'border-[#1B3A2E] bg-[#1B3A2E] text-[#FAF7F1]'
                    : 'border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]'
                }`}
              >
                {CRITICIDADE_LABEL[c]}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-[#8C7B6E]">
            O prazo de verificação conta da ação corretiva: crítica 7 dias, alta 15, média
            e baixa 30.
          </p>
        </div>
      </section>

      {/* NC 5W2H automática: plano estruturado gerado ao nascer a NC;
          edição dos campos fica no card da visita. */}
      <section className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold text-[#1B3A2E]">Plano 5W2H</h2>
          {nc.plano5w2h?.origem === 'automatico' && (
            <span className="px-1.5 py-0.5 rounded font-medium text-[10px] bg-[#EFE4D6] text-[#5C4F44]">
              Gerado automaticamente — revisar
            </span>
          )}
          {pendencias5w2h(nc.plano5w2h).length > 0 && (
            <span className="text-xs text-[#8A5641]">
              Falta: {pendencias5w2h(nc.plano5w2h).join(', ')}
            </span>
          )}
          <button
            type="button"
            disabled={salvandoGeral}
            onClick={async () => {
              setSalvandoGeral(true);
              setGeralMsg(null);
              try {
                await onUpdateNc(
                  aplicar5w2hAutomatico(nc, {
                    visitaData: visita.data,
                    estabNome: estab.nome,
                  })
                );
              } catch (err) {
                setGeralMsg(
                  err instanceof Error ? err.message : 'Erro ao gerar o plano 5W2H.'
                );
              } finally {
                setSalvandoGeral(false);
              }
            }}
            className="ml-auto px-3 py-1.5 text-xs font-medium rounded-md border border-[#1B3A2E] text-[#1B3A2E] hover:bg-[#EFE4D6] disabled:opacity-50"
          >
            {nc.plano5w2h ? 'Completar automático' : 'Gerar 5W2H automático'}
          </button>
        </div>
        {linhas5w2h(nc.plano5w2h).length > 0 ? (
          <ul className="text-sm text-[#1A1A18] space-y-1">
            {linhas5w2h(nc.plano5w2h).map((linha) => (
              <li key={linha}>{linha}</li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-[#6E5E52]">
            NC antiga sem plano 5W2H — gere o automático a partir da
            descrição, setor, ação, prazo e criticidade. Como e quanto
            custa ficam pendentes até preencher no card da visita.
          </p>
        )}
      </section>

      {/* Onda 3 — ciclo de evidência do plano de ação: vale p/ toda NC,
          com ou sem caso técnico (status/evidência/prazo/verificado). */}
      <section className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-3">
        <h2 className="text-lg font-semibold text-[#1B3A2E]">
          Evidência e verificação do plano
        </h2>
        <p className="text-xs text-[#6E5E52]">
          Registre a evidência da correção e verifique: sem evidência, o plano não
          fecha como verificado eficaz. O prazo cobrado muda com o status (ação →
          verificação).
        </p>
        <PlanoAcaoPanel
          nc={nc}
          visitaData={visita.data}
          verificadoPorPadrao={verificadoPor}
          commitTexto="blur"
          salvando={salvandoGeral}
          onChange={async (atualizada) => {
            setSalvandoGeral(true);
            setGeralMsg(null);
            try {
              await onUpdateNc(atualizada);
            } catch (err) {
              setGeralMsg(
                err instanceof Error ? err.message : 'Erro ao salvar o plano de ação.'
              );
            } finally {
              setSalvandoGeral(false);
            }
          }}
        />
      </section>

      {/* Causa raiz */}
      <section className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-[#1B3A2E]">Causa raiz</h2>
          <button
            type="button"
            onClick={() => setCausaRaizOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#1B3A2E] text-[#1B3A2E] hover:bg-[#EFE4D6]"
          >
            <Search className="w-3.5 h-3.5" />
            <span>{nc.causaRaiz ? 'Editar investigação' : 'Investigar causa raiz'}</span>
          </button>
        </div>
        {!nc.causaRaiz && (nc.porques ?? []).length === 0 ? (
          <p className="text-sm text-[#8C7B6E]">
            Causa raiz ainda não investigada. Pode ser feita depois da ação corretiva — nada
            aqui trava a RNC.
          </p>
        ) : (
          <div className="space-y-2">
            {(nc.porques ?? []).length > 0 && (
              <ol className="list-decimal list-inside text-sm text-[#4A433D] space-y-0.5">
                {(nc.porques ?? []).map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ol>
            )}
            {nc.causaRaiz && (
              <p className="text-sm text-[#1A1A18]">
                <strong className="text-[#1B3A2E]">Causa raiz: </strong>
                {nc.causaRaiz}
                {nc.causaRaizParcial && (
                  <span className="ml-2 text-xs px-2 py-0.5 rounded font-medium bg-[#F6ECE6] text-[#8A5641]">
                    Causa raiz parcial
                  </span>
                )}
              </p>
            )}
            {nc.evidenciaCausaRaiz && (
              <p className="text-xs text-[#6E5E52]">
                Evidência: {nc.evidenciaCausaRaiz}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Casos semelhantes */}
      <section className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-[#1B3A2E]">
            Casos semelhantes ({semelhantes.length})
          </h2>
          <span className="text-xs font-medium text-[#8A5641]">
            Sugestão — confira antes de aplicar
          </span>
        </div>
        {semelhantes.length === 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-[#8C7B6E]">
              {caso
                ? 'Nenhum caso semelhante encontrado na base com os sinais desta RNC (tipo de desvio, PAC ou norma).'
                : 'Esta NC ainda não está vinculada a um caso técnico — as sugestões usam tipo de desvio, PAC e norma do caso vinculado.'}
            </p>
            {!caso && (
              <button
                type="button"
                onClick={() => setRegistrarConfirmOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>Registrar como caso técnico</span>
              </button>
            )}
          </div>
        ) : (
          <ul className="space-y-3">
            {semelhantes.map(({ caso: similar, motivos }) => {
              const resumo = resumoEficaciaPorCaso(similar, verificacoesEficacia, hoje);
              const ultima = resumo.ultimaVerificacao;
              return (
                <li
                  key={similar.id}
                  className="p-4 rounded-md border border-[#E8D5CC] bg-[#FFFDF9] space-y-2"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#1B3A2E]">{similar.problema}</span>
                    {similar.setor && (
                      <span className="text-xs text-[#6E5E52]">· {similar.setor}</span>
                    )}
                  </div>
                  {similar.solucao && (
                    <p className="text-sm text-[#1A1A18] leading-relaxed">
                      <strong className="text-[#1B3A2E]">Ação usada: </strong>
                      {similar.solucao}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    {ultima?.resultado === 'eficaz' ? (
                      <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#4A7A60] text-[#FAF7F1]">
                        Resolveu ✓
                      </span>
                    ) : ultima?.resultado === 'reincidiu' ? (
                      <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#B07A63] text-[#FAF7F1]">
                        Reincidiu ↻ — não funcionou aqui
                      </span>
                    ) : ultima?.resultado === 'ineficaz' ? (
                      <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#F6ECE6] text-[#8A5641]">
                        Não funcionou
                      </span>
                    ) : (
                      <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#EFE4D6] text-[#5C4F44]">
                        Sem retorno registrado
                      </span>
                    )}
                    <span className="text-xs text-[#8C7B6E]">
                      {motivos.map((m) => m.detalhe).join(' · ')}
                    </span>
                  </div>
                  {similar.solucao && (
                    <button
                      type="button"
                      onClick={() => usarAcao(similar)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#1B3A2E] text-[#1B3A2E] hover:bg-[#EFE4D6]"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Usar esta ação</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Verificação de eficácia */}
      <section className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-3">
        <h2 className="text-lg font-semibold text-[#1B3A2E]">Verificação de eficácia</h2>
        {!caso ? (
          <p className="text-sm text-[#8C7B6E]">
            Vincule esta NC a um caso técnico para registrar a verificação de eficácia.
          </p>
        ) : (
          <>
            <p className="text-sm text-[#1A1A18]">
              Estado: <strong>{STATUS_EFICACIA_LABEL[status === 'sem_caso' ? 'sem_prazo' : status]}</strong>
              {prazo && (
                <>
                  {' '}· prazo até <strong className="tabular-nums">{formatDateBR(prazo)}</strong>
                </>
              )}
            </p>
            {(() => {
              const resumo = resumoEficaciaPorCaso(caso, verificacoesEficacia, hoje);
              if (resumo.total === 0) {
                return (
                  <p className="text-xs text-[#8C7B6E]">
                    Nenhuma verificação registrada para este caso ainda.
                  </p>
                );
              }
              return (
                <p className="text-xs text-[#6E5E52] tabular-nums">
                  {resumo.total} verificação{resumo.total === 1 ? '' : 'ções'} ·{' '}
                  {resumo.eficazes} eficaz{resumo.eficazes === 1 ? '' : 'es'} ·{' '}
                  {resumo.reincidencias} reincidência{resumo.reincidencias === 1 ? '' : 's'}
                  {resumo.ultimaVerificacao &&
                    ` · última em ${formatDateBR(resumo.ultimaVerificacao.verificadoEm)}`}
                </p>
              );
            })()}
            <div>
              <label
                htmlFor="rnc-obs-verificacao"
                className="block text-xs font-medium text-[#1B3A2E] mb-1"
              >
                Observação (opcional)
              </label>
              <input
                id="rnc-obs-verificacao"
                type="text"
                value={obsVerificacao}
                onChange={(e) => setObsVerificacao(e.target.value)}
                placeholder="Ex.: temperatura estável há 2 semanas"
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => void registrarVerificacao('eficaz')}
                disabled={registrandoVerificacao}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium rounded-md bg-[#4A7A60] text-[#FAF7F1] hover:bg-[#3E6A52] disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Eficaz ✓</span>
              </button>
              <button
                type="button"
                onClick={() => void registrarVerificacao('reincidiu')}
                disabled={registrandoVerificacao}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium rounded-md bg-[#B07A63] text-[#FAF7F1] hover:bg-[#9A6A56] disabled:opacity-60"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reincidiu ↻</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => void registrarVerificacao('ineficaz')}
              disabled={registrandoVerificacao}
              className="text-xs font-medium text-[#8A5641] hover:text-[#1B3A2E] underline underline-offset-4"
            >
              Ineficaz (não funcionou, sem reincidência)
            </button>
            {verificacaoMsg && <p className="text-xs text-[#6E5E52]">{verificacaoMsg}</p>}
            <p className="text-xs text-[#8C7B6E]">
              Data da verificação: hoje ({formatDateBR(hoje)}). Nada fecha sozinho e nada é
              marcado ineficaz automaticamente.
            </p>
            {verificacaoPendente ? (
              <div className="pt-3 border-t border-[#E8D5CC] flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void reagendar()}
                  disabled={salvandoGeral || !prazo}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reagendar verificação (+7 dias)</span>
                </button>
                <p className="text-xs text-[#8C7B6E]">
                  A RNC não pode ser marcada como resolvida enquanto a verificação estiver
                  pendente — registre o resultado acima.
                </p>
              </div>
            ) : (
              caso.status !== 'resolvido' && (
                <div className="pt-3 border-t border-[#E8D5CC]">
                  <button
                    type="button"
                    onClick={() => void marcarResolvida()}
                    disabled={salvandoGeral}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-60"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Marcar caso como resolvido</span>
                  </button>
                </div>
              )
            )}
          </>
        )}
      </section>

      {/* Vínculos */}
      <section className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-4">
        <h2 className="text-lg font-semibold text-[#1B3A2E]">Vínculos</h2>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#1B3A2E]">PAC relacionado</p>
          {pacVinculado ? (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <ClipboardList className="w-4 h-4 text-[#B07A63]" />
              <span className="font-medium text-[#1A1A18]">
                {pacVinculado.numero} — {pacVinculado.titulo}
              </span>
              <span
                className={`text-xs px-2 py-0.5 rounded font-medium ${
                  pacVinculado.status === 'vigente'
                    ? 'bg-[#4A7A60] text-[#FAF7F1]'
                    : pacVinculado.status === 'em_revisao'
                      ? 'bg-[#F6ECE6] text-[#8A5641]'
                      : 'bg-[#F7E8E6] text-[#8F2D2D]'
                }`}
              >
                {pacVinculado.status === 'vigente'
                  ? 'Vigente'
                  : pacVinculado.status === 'em_revisao'
                    ? 'Em revisão'
                    : 'Desatualizado'}
              </span>
              <button
                type="button"
                onClick={onNavigatePacs}
                className="text-xs font-medium text-[#1B3A2E] hover:text-[#B07A63] underline underline-offset-4"
              >
                Ver PACs do cliente
              </button>
            </div>
          ) : (
            <p className="text-sm text-[#8C7B6E]">
              {caso?.pacNumero
                ? `PAC ${caso.pacNumero} informado no caso, sem PAC correspondente neste cliente.`
                : 'Sem PAC vinculado'}
              {caso && (
                <>
                  {' — '}
                  <select
                    aria-label="Vincular PAC"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) void vincularPac(e.target.value);
                    }}
                    className="text-xs px-2 py-1 rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
                  >
                    <option value="">Vincular…</option>
                    {pacs
                      .filter((p) => p.estabId === estab.id)
                      .map((p) => (
                        <option key={p.id} value={p.numero}>
                          {p.numero} — {p.titulo}
                        </option>
                      ))}
                  </select>
                </>
              )}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#1B3A2E]">Norma que exige</p>
          {normaVinculada ? (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Scale className="w-4 h-4 text-[#B07A63]" />
              <span className="font-medium text-[#1A1A18]">
                {formatarNomeNorma(normaVinculada.norma)}
              </span>
              <span
                className={`text-xs px-2 py-0.5 rounded font-medium ${
                  normaVinculada.statusFonte === 'em_dia'
                    ? 'bg-[#4A7A60] text-[#FAF7F1]'
                    : 'bg-[#F6ECE6] text-[#8A5641]'
                }`}
              >
                Fonte: {normaVinculada.statusFonte === 'em_dia' ? 'em dia' : 'a conferir'}
              </span>
              <button
                type="button"
                onClick={onNavigateLegislacao}
                className="text-xs font-medium text-[#1B3A2E] hover:text-[#B07A63] underline underline-offset-4"
              >
                Ver legislação
              </button>
            </div>
          ) : (
            <p className="text-sm text-[#8C7B6E]">
              {caso?.normaSlug
                ? `${formatarNomeNorma(caso.normaSlug)} — norma não cadastrada no monitor.`
                : 'Sem norma vinculada'}
              {caso && (
                <>
                  {' — '}
                  <select
                    aria-label="Vincular norma"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) void vincularNorma(e.target.value);
                    }}
                    className="text-xs px-2 py-1 rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
                  >
                    <option value="">Vincular…</option>
                    {normas.map((n) => (
                      <option key={n.id} value={n.norma}>
                        {formatarNomeNorma(n.norma)}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#1B3A2E]">KPI afetado</p>
          <p className="text-sm text-[#1A1A18] tabular-nums">
            NCs abertas neste cliente: <strong>{ncAbertasCliente}</strong> · PACs
            desatualizados: <strong>{pacsDesatualizadosCliente}</strong>
          </p>
        </div>

        <div className="pt-3 border-t border-[#E8D5CC] flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onNavigatePerigos}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
          >
            <Biohazard className="w-3.5 h-3.5" />
            <span>Ver perigos deste setor</span>
          </button>
          {caso ? (
            <button
              type="button"
              onClick={() => onEditCaso(caso)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Editar caso técnico vinculado</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setRegistrarConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Registrar como caso técnico</span>
            </button>
          )}
        </div>
      </section>

      <CausaRaizModal
        open={causaRaizOpen}
        problema={nc.descricao}
        porquesIniciais={nc.porques ?? []}
        causaRaizInicial={nc.causaRaiz}
        evidenciaInicial={nc.evidenciaCausaRaiz}
        onSave={salvarCausaRaiz}
        onClose={() => setCausaRaizOpen(false)}
      />

      <ConfirmDialog
        open={registrarConfirmOpen}
        title="Registrar como caso técnico?"
        description="Uma cópia anonimizada desta NC vai para a base global de casos técnicos — sem nome de cliente, sem identificação do estabelecimento. A cópia serve para reaproveitar a solução em outros atendimentos."
        confirmLabel="Registrar sem nome de cliente"
        onConfirm={() => {
          setRegistrarConfirmOpen(false);
          onRegistrarCasoTecnico({
            problema: nc.descricao,
            setor: nc.setor,
            solucao: nc.acaoCorretiva.trim() || null,
            status: 'aberto',
            tipoDesvio: null,
            criticidade: nc.criticidade ?? 'media',
            produto: null,
            pacNumero: null,
            pacTitulo: null,
            normaSlug: null,
            porques: nc.porques ?? [],
            causaRaiz: nc.causaRaiz,
          });
        }}
        onCancel={() => setRegistrarConfirmOpen(false)}
      />
    </div>
  );
}
