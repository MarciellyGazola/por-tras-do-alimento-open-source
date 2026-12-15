import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Plus, Trash2, X, Thermometer, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  CRITICIDADES,
  CRITICIDADE_LABEL,
  VISITA_ASSINATURA_LABEL,
  VISITA_ASSINATURA_SITUACOES,
  VISITA_STATUSES,
  VISITA_TIPOS,
  type Criticidade,
  type Estab,
  type NcPlano5w2h,
  type TempOperador,
  type TempReferenciaLocal,
  type Visita,
  type VisitaAssinatura,
  type VisitaAssinaturaSituacao,
  type VisitaInput,
  type VisitaItem,
  type VisitaItemSituacao,
  type VisitaNc,
  type VisitaStatus,
  type VisitaTemp,
} from '../types/domain';
import { formatDateBR, maskDateBR, parseDateBRToISO, toISODateLocal } from '../utils/date';
import {
  calculateVisitaMetrics,
  contarExcecoesChecklist,
  contarMedicoesForaDoLimite,
  contarNcs,
  evaluateTemperatureConformity,
  formatTemperatureBR,
  formatTempReference,
  formatTempStatusLabel,
  getVisitaTempStatus,
  hasCompleteTempRefValues,
  hasDuplicateTempMeasurement,
  isTempRefConfirmed,
  isTempRefPendingReview,
  marcarNaoAvaliadosComo,
  parseNumericValue,
  removerRascunhoIntocadoDoItem,
  sincronizarNcsDoChecklist,
  TEMP_A_CONFERIR_LABEL,
  TEMP_REFERENCIAS_PADRAO,
  VISITA_ITENS_TEMPLATE,
  VISITA_SETORES_PADRAO,
} from '../utils/visitaRules';
import { editarValorMedido } from '../services/interacaoPlanilhas';
import {
  SEGMENTOS_VISITA,
  inferirSegmentoVisita,
  montarItensVisita,
  resumoAvaliacaoChecklist,
  setoresDoTemplate,
  SETORES_VISITA_EXTENDIDOS,
  type SegmentoVisitaId,
} from '../services/checklistSegmento';
import { ConfirmDialog } from './ConfirmDialog';
import { PlanoAcaoPanel } from './PlanoAcaoPanel';
import {
  expurgarFilaGravada,
  gravarRascunhoOffline,
} from '../services/filaOfflineLogic';
import {
  aplicar5w2hAutomatico,
  atualizarCampo5w2h,
  avisosAssinaturaVisita,
  parseValorBRL,
  pendencias5w2h,
  sincronizarEspelhos5w2h,
  validarAssinaturaVisita,
  type Contexto5w2h,
} from '../services/nc5w2hAssinaturaLogic';

interface VisitaFormModalProps {
  open: boolean;
  estabs: Estab[];
  defaultEstabId?: string | null;
  /** Cliente fixo (aberto a partir do detalhe do cliente): campo
   *  desabilitado com o nome do cliente, estabId pré-preenchido
   *  (onda §62; antes a prop era ignorada na renderização). */
  clienteFixo?: boolean;
  editingVisita: Visita | null;
  referenciasTemperatura: TempReferenciaLocal[];
  referenciasTableMissing?: boolean;
  onSaveReferencia: (ref: TempReferenciaLocal) => Promise<TempReferenciaLocal>;
  onRetryLoad?: () => void;
  /** Onda §59/§62 — abre o detalhe da RNC. "Ver RNC" salva a visita
   *  antes (rascunho inclusive) e abre com o id real: um clique só. */
  onOpenRnc?: (visita: Visita, nc: VisitaNc) => void;
  /** Retorna a visita salva (onda §62, bug 3: salvar-e-abrir). */
  onSave: (
    input: VisitaInput,
    editingId?: string,
    opcoes?: { suprimirOfertaPdf?: boolean }
  ) => Promise<Visita>;
  onClose: () => void;
}

function makeTempId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function VisitaFormModal({
  open,
  estabs,
  defaultEstabId,
  clienteFixo = false,
  editingVisita,
  referenciasTemperatura,
  referenciasTableMissing,
  onSaveReferencia,
  onRetryLoad,
  onOpenRnc,
  onSave,
  onClose,
}: VisitaFormModalProps) {
  const activeEstabs = useMemo(
    () => estabs.filter((e) => !e.arquivado || e.id === editingVisita?.estabId),
    [estabs, editingVisita]
  );

  const allRefs = useMemo(
    () =>
      referenciasTemperatura.length > 0
        ? referenciasTemperatura
        : TEMP_REFERENCIAS_PADRAO.map((r) => ({ ...r })),
    [referenciasTemperatura]
  );

  const [estabId, setEstabId] = useState('');
  const [dataText, setDataText] = useState('');
  const [tipo, setTipo] = useState<string>(VISITA_TIPOS[0]);
  const [status, setStatus] = useState<VisitaStatus>('Rascunho');
  const [setores, setSetores] = useState<string[]>([]);
  const [itens, setItens] = useState<VisitaItem[]>([]);
  // Onda §75 (A4): checklist por segmento — template inferido do
  // cliente, trocável enquanto nenhum item foi avaliado.
  const [segmentoVisita, setSegmentoVisita] = useState<SegmentoVisitaId>('geral');
  const [ncs, setNcs] = useState<VisitaNc[]>([]);
  const [temps, setTemps] = useState<VisitaTemp[]>([]);
  const [obs, setObs] = useState('');

  // Single-value temperature entry form (NO min/max fields!)
  const [selectedRefId, setSelectedRefId] = useState<string>('');
  const [tempValorText, setTempValorText] = useState('');
  const [tempObsText, setTempObsText] = useState('');
  const [tempError, setTempError] = useState<string | null>(null);
  const valorInputRef = useRef<HTMLInputElement | null>(null);
  // Onda "planilhas como aplicativo": edição inline do valor medido
  // de uma medição já adicionada (Enter/blur confirma, Esc cancela).
  const [editandoTempId, setEditandoTempId] = useState<string | null>(null);
  const [editTempTexto, setEditTempTexto] = useState('');
  const [refEditorMode, setRefEditorMode] = useState<'closed' | 'create' | 'edit'>('closed');
  const [refFormLocal, setRefFormLocal] = useState('');
  const [refFormOperador, setRefFormOperador] = useState<TempOperador>('<=');
  const [refFormLimiteText, setRefFormLimiteText] = useState('');
  const [refFormNorma, setRefFormNorma] = useState('');
  const [refFormConfirmada, setRefFormConfirmada] = useState(false);
  const [savingRef, setSavingRef] = useState(false);

  // New BPF item inline state
  const [newItemSetor, setNewItemSetor] = useState<string>(VISITA_SETORES_PADRAO[0]);
  const [newItemDesc, setNewItemDesc] = useState('');

  // New NC inline state
  const [newNcSetor, setNewNcSetor] = useState<string>(VISITA_SETORES_PADRAO[0]);
  const [newNcDesc, setNewNcDesc] = useState('');
  const [newNcAcao, setNewNcAcao] = useState('');
  const [newNcPrazoText, setNewNcPrazoText] = useState('');
  const [newNcResp, setNewNcResp] = useState('');
  // Onda §59 — criticidade da NC (4 chips, padrão média, 1 toque).
  const [newNcCriticidade, setNewNcCriticidade] = useState<Criticidade>('media');
  const [ncError, setNcError] = useState<string | null>(null);

  const [dirty, setDirty] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  // Onda §62: campo obrigatório faltando ao salvar / abrir a RNC —
  // destaque com anel vermelho + aria-invalid + foco, nunca botão mudo.
  const [campoErro, setCampoErro] = useState<'estab' | 'data' | null>(null);
  const estabSelectRef = useRef<HTMLSelectElement | null>(null);
  const dataInputRef = useRef<HTMLInputElement | null>(null);
  // "Ver RNC" salvando-e-abrindo: qual NC está no estado "Salvando…".
  const [salvandoRncId, setSalvandoRncId] = useState<string | null>(null);
  // Edição inline do prazo nos cards de NC (texto DD/MM/AAAA em
  // digitação; o nc.prazo só muda com data completa e válida).
  const [ncPrazoTextos, setNcPrazoTextos] = useState<Record<string, string>>({});
  // Quanto custa do 5W2H em digitação (texto R$; o número só muda
  // com valor válido — inválido avisa e reverte no blur).
  const [ncCustoTextos, setNcCustoTextos] = useState<Record<string, string>>({});
  // Assinatura/recusa/ausência da visita (ciência do estabelecimento).
  const [assinaturaSituacao, setAssinaturaSituacao] = useState<
    VisitaAssinaturaSituacao | 'nao-registrada'
  >('nao-registrada');
  const [assinaturaNome, setAssinaturaNome] = useState('');
  const [assinaturaCargo, setAssinaturaCargo] = useState('');
  const [assinaturaEmText, setAssinaturaEmText] = useState('');
  const [assinaturaMotivo, setAssinaturaMotivo] = useState('');
  const [assinaturaTestemunha, setAssinaturaTestemunha] = useState('');
  const [assinaturaError, setAssinaturaError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    if (editingVisita) {
      setEstabId(editingVisita.estabId);
      setDataText(formatDateBR(editingVisita.data));
      setTipo(editingVisita.tipo);
      setStatus(editingVisita.status);
      setSetores([...editingVisita.setores]);
      const itensEditando = editingVisita.itens.map((it) => ({ ...it }));
      setItens(itensEditando);
      // Onda §62: materializar rascunhos dos itens NC legados sem NC
      // vinculada — sem marcar dirty só por isso (setDirty(false)
      // abaixo); a conta de NCs não muda.
      setNcs(
        sincronizarNcsDoChecklist(
          itensEditando,
          editingVisita.ncs.map((nc) => ({ ...nc })),
          () => makeTempId('nc'),
          {
            visitaData: editingVisita.data,
            estabNome: activeEstabs.find((e) => e.id === editingVisita.estabId)?.nome,
          }
        )
      );
      setTemps(editingVisita.temps.map((t) => ({ ...t })));
      setObs(editingVisita.obs ?? '');
      const assinatura = editingVisita.assinatura ?? null;
      setAssinaturaSituacao(assinatura?.situacao ?? 'nao-registrada');
      setAssinaturaNome(assinatura?.nome ?? '');
      setAssinaturaCargo(assinatura?.cargo ?? '');
      setAssinaturaEmText(
        formatDateBR(assinatura?.em ?? editingVisita.data)
      );
      setAssinaturaMotivo(assinatura?.motivo ?? '');
      setAssinaturaTestemunha(assinatura?.testemunha ?? '');
    } else {
      const initialEstab = defaultEstabId || ''; // Auditoria de UX (A5): vazio por padrão, nunca o 1º cliente.
      setEstabId(initialEstab);
      setDataText(formatDateBR(toISODateLocal(new Date())));
      setTipo(VISITA_TIPOS[0]);
      setStatus('Rascunho');
      const clienteInicial = activeEstabs.find((e) => e.id === initialEstab);
      const segmentoInicial = inferirSegmentoVisita(
        clienteInicial?.segmento,
        clienteInicial?.nome
      );
      setSegmentoVisita(segmentoInicial);
      setSetores(setoresDoTemplate(segmentoInicial));
      // Item novo nasce "Não avaliado" (A11) — visita em branco nunca
      // marca 100%.
      setItens(montarItensVisita(segmentoInicial, () => makeTempId('tpl')));
      setNcs([]);
      setTemps([]);
      setObs('');
      setAssinaturaSituacao('nao-registrada');
      setAssinaturaNome('');
      setAssinaturaCargo('');
      setAssinaturaEmText(formatDateBR(toISODateLocal(new Date())));
      setAssinaturaMotivo('');
      setAssinaturaTestemunha('');
    }

    setSelectedRefId(allRefs[0]?.id ?? '');
    setTempValorText('');
    setTempObsText('');
    setTempError(null);
    setEditandoTempId(null);
    setEditTempTexto('');
    setRefEditorMode('closed');
    setRefFormConfirmada(false);
    setNewItemDesc('');
    setNewNcDesc('');
    setNewNcAcao('');
    setNewNcPrazoText('');
    setNewNcResp('');
    setNcError(null);
    setFormError(null);
    setCampoErro(null);
    setSalvandoRncId(null);
    setNcPrazoTextos({});
    setNcCustoTextos({});
    setAssinaturaError(null);
    setDirty(false);
    setConfirmDiscard(false);
  }, [open, editingVisita, defaultEstabId, activeEstabs]);

  // Registro de ciência montado do formulário (null = não registrada).
  const buildAssinatura = (): VisitaAssinatura | null => {
    if (assinaturaSituacao === 'nao-registrada') return null;
    return {
      situacao: assinaturaSituacao,
      nome: assinaturaNome.trim() || null,
      cargo: assinaturaCargo.trim() || null,
      em: parseDateBRToISO(assinaturaEmText).iso ?? '',
      motivo: assinaturaMotivo.trim() || null,
      testemunha: assinaturaTestemunha.trim() || null,
      registradoPor: editingVisita?.assinatura?.registradoPor ?? null,
    };
  };

  // Contexto do 5W2H automático (data da visita + cliente p/ o `onde`).
  const contexto5w2hAtual = (): Contexto5w2h => ({
    visitaData: parseDateBRToISO(dataText).iso,
    estabNome: activeEstabs.find((e) => e.id === estabId)?.nome ?? null,
  });

  // §100 onda 5 — rascunho de visita/checklist/temperaturas/RNC na fila
  // offline criptografada (só rascunho, expurgo 24h/sync/logout). Grava
  // com debounce enquanto edita; salvar (sincronizar) expurga o item.
  const idRascunhoOffline = editingVisita
    ? `visita-${editingVisita.id}`
    : `visita-nova-${estabId || 'sem-cliente'}`;
  useEffect(() => {
    if (!open) return;
    expurgarFilaGravada('rotina');
  }, [open]);
  useEffect(() => {
    if (!open || !dirty) return;
    const timer = setTimeout(() => {
      void gravarRascunhoOffline({
        id: idRascunhoOffline,
        tipo: 'visita',
        estabId: estabId || null,
        conteudo: {
          estabId, dataText, tipo, status, setores, itens, ncs, temps, obs,
          assinatura: buildAssinatura(),
        },
      }).catch(() => undefined); // sem WebCrypto não grava em claro; edição segue
    }, 800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dirty, idRascunhoOffline, estabId, dataText, tipo, status, setores, itens, ncs, temps, obs, assinaturaSituacao, assinaturaNome, assinaturaCargo, assinaturaEmText, assinaturaMotivo, assinaturaTestemunha]);

  const metrics = useMemo(() => calculateVisitaMetrics(itens, ncs), [itens, ncs]);
  // Onda "planilhas como aplicativo": progresso dos pontos de
  // temperatura desta visita (pontos distintos medidos / referências).
  const progressoPontos = useMemo(() => {
    const medidos = new Set(temps.map((t) => t.local.trim().toLowerCase())).size;
    const total = allRefs.length;
    return {
      medidos,
      total,
      pct: total > 0 ? Math.round((medidos / total) * 100) : 0,
      rotulo: total > 0 ? `${medidos} de ${total} pontos medidos` : `${temps.length} medições`,
    };
  }, [temps, allRefs]);
  // Onda §62: unidade única "NC registrada" — cabeçalho, título da
  // seção de NCs, cartão da visita e PDF concordam (bug 2×1×1).
  const ncCount = useMemo(() => contarNcs({ itens, ncs }), [itens, ncs]);
  const medicoesForaDoLimite = useMemo(
    () => contarMedicoesForaDoLimite(temps),
    [temps]
  );
  // Exceções do checklist visível (setores selecionados).
  const excecoesVisiveis = useMemo(
    () => contarExcecoesChecklist(itens.filter((i) => setores.includes(i.setor))),
    [itens, setores]
  );
  const resumoChecklist = useMemo(
    () => resumoAvaliacaoChecklist(itens),
    [itens]
  );
  const algumItemAvaliado = itens.some((i) => i.situacao !== 'NE');
  const handleTrocarSegmento = (segmento: SegmentoVisitaId) => {
    if (algumItemAvaliado) return;
    setSegmentoVisita(segmento);
    setSetores(setoresDoTemplate(segmento));
    setItens(montarItensVisita(segmento, () => makeTempId('tpl')));
    setDirty(true);
  };
  const clienteFixoNome =
    estabs.find((e) => e.id === (defaultEstabId || estabId))?.nome ?? '';
  const selectedRef = useMemo(
    () => allRefs.find((r) => r.id === selectedRefId) ?? allRefs[0],
    [allRefs, selectedRefId]
  );

  if (!open) return null;

  const requestClose = () => {
    if (saving) return;
    if (dirty) {
      setConfirmDiscard(true);
    } else {
      onClose();
    }
  };

  const toggleSetor = (setor: string) => {
    setDirty(true);
    setSetores((prev) =>
      prev.includes(setor) ? prev.filter((s) => s !== setor) : [...prev, setor]
    );
  };

  const handleUpdateItemSituacao = (id: string, situacao: VisitaItemSituacao) => {
    setDirty(true);
    const itemAntes = itens.find((it) => it.id === id);
    const proximosItens = itens.map((it) =>
      it.id === id ? { ...it, situacao } : it
    );
    setItens(proximosItens);
    if (situacao === 'NC') {
      // Onda §62: NC digitada uma vez só — o rascunho de NC nasce do
      // item reprovado, já preenchido, na seção de NCs (com o plano
      // 5W2H gerado automaticamente p/ revisar no card).
      setNcs((prev) =>
        sincronizarNcsDoChecklist(
          proximosItens,
          prev,
          () => makeTempId('nc'),
          contexto5w2hAtual()
        )
      );
    } else if (itemAntes?.situacao === 'NC') {
      // Desmarcar NÃO apaga NC já trabalhada; só o rascunho intocado.
      setNcs((prev) => removerRascunhoIntocadoDoItem(prev, itemAntes));
    }
  };

  // Checklist em lote (onda §62): só os não avaliados VISÍVEIS
  // (setores selecionados) — item oculto não é avaliado sem ser visto.
  const handleMarcarNaoAvaliados = (destino: 'C' | 'NA') => {
    setDirty(true);
    setItens((prev) => {
      const visiveis = prev.filter((i) => setores.includes(i.setor));
      const marcados = new Map(
        marcarNaoAvaliadosComo(visiveis, destino).map((i) => [i.id, i])
      );
      return prev.map((i) => marcados.get(i.id) ?? i);
    });
  };

  const handleUpdateNc = (id: string, patch: Partial<VisitaNc>) => {
    setDirty(true);
    setNcs((prev) =>
      prev.map((nc) => {
        if (nc.id !== id) return nc;
        const atualizada = { ...nc, ...patch };
        // Espelhos do 5W2H: ação/prazo/responsável editados no card
        // refletem em o quê/quando/quem (origem vira manual).
        return 'acaoCorretiva' in patch || 'prazo' in patch || 'responsavel' in patch
          ? sincronizarEspelhos5w2h(atualizada)
          : atualizada;
      })
    );
  };

  // Edição manual de campo do 5W2H (reflete nos espelhos da NC).
  const handleUpdate5w2h = (id: string, patch: Partial<NcPlano5w2h>) => {
    setDirty(true);
    setNcs((prev) =>
      prev.map((nc) => (nc.id === id ? atualizarCampo5w2h(nc, patch) : nc))
    );
  };

  // Gera/completa o 5W2H automático sem sobrescrever campo manual.
  const handleGerar5w2h = (id: string) => {
    setDirty(true);
    setNcError(null);
    setNcs((prev) =>
      prev.map((nc) =>
        nc.id === id ? aplicar5w2hAutomatico(nc, contexto5w2hAtual()) : nc
      )
    );
  };

  // Prazo em digitação (card e `quando` do 5W2H compartilham o texto).
  const handleNcPrazoTexto = (nc: VisitaNc, textoBruto: string) => {
    const texto = maskDateBR(textoBruto);
    setNcPrazoTextos((prev) => ({ ...prev, [nc.id]: texto }));
    setNcError(null);
    if (!texto.trim()) {
      handleUpdateNc(nc.id, { prazo: null });
    } else {
      const parsed = parseDateBRToISO(texto);
      if (parsed.iso) {
        handleUpdateNc(nc.id, { prazo: parsed.iso });
      }
    }
  };

  const handleNcPrazoBlur = (nc: VisitaNc, prazoTexto: string) => {
    if (prazoTexto.trim() && !parseDateBRToISO(prazoTexto).iso) {
      setNcError(
        `Prazo inválido na NC "${nc.descricao}" — use DD/MM/AAAA ou deixe vazio.`
      );
      setNcPrazoTextos((prev) => ({
        ...prev,
        [nc.id]: nc.prazo ? formatDateBR(nc.prazo) : '',
      }));
    }
  };

  const handleUpdateItemObs = (id: string, obsVal: string) => {
    setDirty(true);
    setItens((prev) =>
      prev.map((it) => (it.id === id ? { ...it, obs: obsVal || null } : it))
    );
  };

  const handleAddItem = () => {
    const desc = newItemDesc.trim();
    if (!desc) return;
    setDirty(true);
    setItens((prev) => [
      ...prev,
      {
        id: makeTempId('it'),
        setor: newItemSetor,
        descricao: desc,
        situacao: 'NE',
        obs: null,
      },
    ]);
    setNewItemDesc('');
  };

  const handleOpenCreateRef = () => {
    setTempError(null);
    setRefFormLocal('');
    setRefFormOperador('<=');
    setRefFormLimiteText('');
    setRefFormNorma('');
    setRefFormConfirmada(false);
    setRefEditorMode('create');
  };

  const handleOpenEditRef = () => {
    if (!selectedRef) return;
    setTempError(null);
    setRefFormLocal(selectedRef.local);
    setRefFormOperador(selectedRef.operador);
    setRefFormLimiteText(
      selectedRef.limiteRef !== null ? String(selectedRef.limiteRef).replace('.', ',') : ''
    );
    setRefFormNorma(selectedRef.normaOrigem ?? '');
    setRefFormConfirmada(Boolean(selectedRef.confirmada));
    setRefEditorMode('edit');
  };

  const handleSaveRef = async () => {
    const local = refFormLocal.trim();
    const rawLimite = refFormLimiteText.trim();
    const limite = rawLimite ? parseNumericValue(rawLimite) : null;
    const norma = refFormNorma.trim() || null;

    if (!local) {
      setTempError('Informe o nome do local ou equipamento.');
      return;
    }
    if (rawLimite && limite === null) {
      setTempError('Informe um limite numérico válido em °C (ex.: 4 ou -18) ou deixe vazio.');
      return;
    }
    if (refFormConfirmada && !hasCompleteTempRefValues(limite, norma)) {
      setTempError(
        'Para marcar como confirmada, preencha o limite (°C) e a norma de origem vigente.'
      );
      return;
    }

    const payload: TempReferenciaLocal =
      refEditorMode === 'edit' && selectedRef
        ? {
            ...selectedRef,
            local,
            operador: refFormOperador,
            limiteRef: limite,
            normaOrigem: norma,
            confirmada: refFormConfirmada,
          }
        : {
            id: makeTempId('ref-custom'),
            local,
            operador: refFormOperador,
            limiteRef: limite,
            normaOrigem: norma,
            confirmada: refFormConfirmada,
          };

    setSavingRef(true);
    setTempError(null);
    try {
      const saved = await onSaveReferencia(payload);
      setSelectedRefId(saved.id);
      setRefEditorMode('closed');
    } catch (err) {
      setTempError(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar a referência de temperatura.'
      );
    } finally {
      setSavingRef(false);
    }
  };

  const handleAddTemp = () => {
    setTempError(null);
    const valor = parseNumericValue(tempValorText);
    if (valor === null) {
      setTempError('Informe o valor medido em °C (ex.: 2,4 ou -18,5).');
      return;
    }
    if (!selectedRef) {
      setTempError('Selecione um local de referência.');
      return;
    }
    if (hasDuplicateTempMeasurement(temps, selectedRef.local, valor)) {
      setTempError(
        `Medição duplicada: já existe um registro para "${selectedRef.local}" com ${formatTemperatureBR(valor)} nesta visita.`
      );
      return;
    }

    const refConfirmada = isTempRefConfirmed(
      selectedRef.limiteRef,
      selectedRef.normaOrigem,
      selectedRef.confirmada
    );
    const conforme = evaluateTemperatureConformity(
      valor,
      selectedRef.limiteRef,
      selectedRef.operador,
      selectedRef.normaOrigem,
      refConfirmada
    );

    const record: VisitaTemp = {
      id: makeTempId('tmp'),
      local: selectedRef.local,
      valorMedido: valor,
      operador: selectedRef.operador,
      limiteRef: selectedRef.limiteRef,
      normaOrigem: selectedRef.normaOrigem,
      confirmada: refConfirmada,
      conforme,
      obs: tempObsText.trim() || null,
    };

    setDirty(true);
    setTemps((prev) => [...prev, record]);
    setTempValorText('');
    setTempObsText('');
  };

  // Edição inline do valor medido (Enter/blur confirma, Esc cancela).
  // A conformidade é recalculada pela mesma regra do cadastro; o
  // valor editado não pode duplicar outra medição do mesmo ponto.
  const handleCommitEditTemp = (temp: VisitaTemp) => {
    const valor = parseNumericValue(editTempTexto);
    setEditandoTempId(null);
    if (valor === null) {
      setTempError('Informe um valor numérico válido em °C (ex.: 2,4 ou -18,5).');
      return;
    }
    if (valor === temp.valorMedido) return;
    if (
      hasDuplicateTempMeasurement(
        temps.filter((t) => t.id !== temp.id),
        temp.local,
        valor,
      )
    ) {
      setTempError(
        `Medição duplicada: já existe um registro para "${temp.local}" com ${formatTemperatureBR(valor)} nesta visita.`,
      );
      return;
    }
    setTempError(null);
    setDirty(true);
    setTemps((prev) => editarValorMedido(prev, temp.id, valor));
  };

  const handleAddNc = () => {
    setNcError(null);
    const desc = newNcDesc.trim();
    if (!desc) {
      setNcError('Descreva a não conformidade encontrada.');
      return;
    }
    const parsedPrazo = parseDateBRToISO(newNcPrazoText);
    if (parsedPrazo.error) {
      setNcError(parsedPrazo.error);
      return;
    }

    setDirty(true);
    setNcs((prev) => [
      ...prev,
      // NC 5W2H automática: a NC avulsa já nasce com o plano gerado
      // (como/custo pendentes, nunca inventados) p/ revisar no card.
      aplicar5w2hAutomatico(
        {
        id: makeTempId('nc'),
        setor: newNcSetor,
        descricao: desc,
        acaoCorretiva: newNcAcao.trim(),
        prazo: parsedPrazo.iso,
        responsavel: newNcResp.trim() || null,
        // Onda §59 — campos da RNC inteligente.
        casoId: null,
        criticidade: newNcCriticidade,
        causaRaiz: null,
        porques: [],
        evidenciaCausaRaiz: null,
        prazoVerificacao: null,
        origemAcao: null,
        causaRaizParcial: false,
        // Onda §62: NC avulsa (sem item do checklist), NC simples.
        itemId: null,
        exigeRnc: false,
        // Onda 3: ciclo do plano nasce aberto.
        planoStatus: 'aberta',
        evidenciaPlano: null,
        evidenciaAnexoId: null,
        evidenciaEm: null,
        verificadoEm: null,
        verificadoPor: null,
        verificacaoObs: null,
        historicoPlano: [],
        plano5w2h: null,
        },
        contexto5w2hAtual()
      ),
    ]);
    setNewNcDesc('');
    setNewNcAcao('');
    setNewNcPrazoText('');
    setNewNcResp('');
    setNewNcCriticidade('media');
  };

  /**
   * Onda §62: valida cliente e data destacando o campo que falta
   * (anel vermelho + aria-invalid + foco) com mensagem clara — vale
   * para salvar e para o "Ver RNC" (nunca botão mudo). Devolve a
   * data ISO ou null.
   */
  const validarClienteEData = (): string | null => {
    setFormError(null);
    if (!estabId) {
      setCampoErro('estab');
      setFormError('Selecione o cliente da visita para continuar.');
      estabSelectRef.current?.focus();
      return null;
    }
    const parsedDate = parseDateBRToISO(dataText);
    if (!parsedDate.iso || parsedDate.error) {
      setCampoErro('data');
      setFormError(
        parsedDate.error ?? 'Informe a data da visita no formato DD/MM/AAAA.'
      );
      dataInputRef.current?.focus();
      return null;
    }
    // Prazo de NC em digitação inválido não é salvo em silêncio.
    for (const nc of ncs) {
      const texto = ncPrazoTextos[nc.id];
      if (texto && texto.trim() && !parseDateBRToISO(texto).iso) {
        setFormError(
          `Prazo inválido na NC "${nc.descricao}" — use DD/MM/AAAA ou deixe vazio.`
        );
        return null;
      }
      const custoTexto = ncCustoTextos[nc.id];
      if (custoTexto && custoTexto.trim() && parseValorBRL(custoTexto) === null) {
        setFormError(
          `Quanto custa inválido na NC "${nc.descricao}" — use valor em R$ (ex.: 250,00) ou deixe vazio (a estimar).`
        );
        return null;
      }
    }
    // Assinatura/recusa incompleta não grava (recusa sem quem/motivo
    // não é registro); erro aparece no topo e na seção.
    const errosAssinatura = validarAssinaturaVisita(buildAssinatura());
    if (errosAssinatura.length > 0) {
      setAssinaturaError(errosAssinatura[0]);
      setFormError(errosAssinatura[0]);
      return null;
    }
    setAssinaturaError(null);
    setCampoErro(null);
    return parsedDate.iso;
  };

  const buildVisitaInput = (dataIso: string): VisitaInput => ({
    estabId,
    data: dataIso,
    tipo,
    status,
    setores,
    itens,
    // Onda §62: grava a unidade única "NC registrada".
    nc: contarNcs({ itens, ncs }),
    ncs,
    temps,
    obs: obs.trim() || null,
    pct: metrics.pct,
    assinatura: buildAssinatura(),
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const dataIso = validarClienteEData();
    if (!dataIso) return;

    setSaving(true);
    try {
      await onSave(buildVisitaInput(dataIso), editingVisita?.id);
      expurgarFilaGravada('sincronizou', { idsSincronizados: [idRascunhoOffline] });
      setDirty(false);
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Não foi possível salvar a visita técnica.'
      );
    } finally {
      setSaving(false);
    }
  };

  /**
   * Bug 3 (§61g) — "Ver RNC" em um clique só: valida cliente/data,
   * salva a visita (rascunho inclusive), pega a NC salva pelo id e
   * abre a RNC, fechando o modal. Sem NC persistida antes, sem
   * botão desabilitado.
   */
  const handleVerRnc = async (nc: VisitaNc) => {
    if (!onOpenRnc || saving) return;
    const dataIso = validarClienteEData();
    if (!dataIso) return;

    setSaving(true);
    setSalvandoRncId(nc.id);
    try {
      const savedVisita = await onSave(buildVisitaInput(dataIso), editingVisita?.id, {
        suprimirOfertaPdf: true,
      });
      const savedNc = savedVisita.ncs.find((n) => n.id === nc.id);
      if (!savedNc) {
        setFormError(
          'A visita foi salva, mas esta NC não foi localizada nela. Reabra a visita e tente de novo.'
        );
        return;
      }
      expurgarFilaGravada('sincronizou', { idsSincronizados: [idRascunhoOffline] });
      setDirty(false);
      onOpenRnc(savedVisita, savedNc);
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar a visita para abrir a RNC.'
      );
    } finally {
      setSaving(false);
      setSalvandoRncId(null);
    }
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="visita-modal-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1A1A18]/60 overflow-y-auto"
      >
        <div className="w-full max-w-4xl my-6 rounded-lg bg-[#FAF7F1] border border-[#CDA08C] shadow-xl flex flex-col max-h-[92vh]">
          {/* Header */}
          <div className="px-6 py-4 border-b border-[#E8D5CC] flex items-center justify-between gap-4 shrink-0">
            <div>
              <h2 id="visita-modal-title" className="text-xl font-semibold text-[#1B3A2E]">
                {editingVisita ? 'Editar visita técnica' : 'Registrar visita técnica'}
              </h2>
              <p className="text-xs text-[#8C7B6E] mt-0.5 tabular-nums">
                {metrics.aplicaveis === 0 ? (
                  <>
                    Nenhum item avaliado ainda — {itens.length}{' '}
                    {itens.length === 1 ? 'item' : 'itens'} aguardando
                    avaliação
                  </>
                ) : (
                  <>
                    Conformidade calculada:{' '}
                    <strong>{metrics.pct.toFixed(1).replace('.', ',')}%</strong>{' '}
                    ({resumoChecklist.rotulo})
                  </>
                )}{' '}
                · <strong>{ncCount}</strong>{' '}
                {ncCount === 1 ? 'NC registrada' : 'NCs registradas'}
                {medicoesForaDoLimite > 0 && (
                  <>
                    {' '}
                    · {medicoesForaDoLimite}{' '}
                    {medicoesForaDoLimite === 1
                      ? 'medição fora do limite'
                      : 'medições fora do limite'}
                  </>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={requestClose}
              aria-label="Fechar janela de visita técnica"
              className="p-2 rounded text-[#8C7B6E] hover:text-[#1A1A18] hover:bg-[#EFE4D6]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-6 flex-1">
            {formError && (
              <div
                role="alert"
                className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]"
              >
                {formError}
              </div>
            )}

            {/* 1. Identification */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="visita-estab"
                  className="block text-xs font-medium text-[#1B3A2E] mb-1"
                >
                  Estabelecimento *
                </label>
                {clienteFixo && !editingVisita ? (
                  // Onda §62: veio de um cliente — nome fixo, campo
                  // desabilitado, estabId pré-preenchido (defaultEstabId).
                  <input
                    id="visita-estab"
                    type="text"
                    disabled
                    aria-readonly="true"
                    value={clienteFixoNome}
                    placeholder="Cliente selecionado"
                    className="w-full px-3 py-2 text-sm rounded-md bg-[#EFE4D6] border border-[#CDA08C] text-[#1B3A2E] font-medium cursor-not-allowed"
                  />
                ) : (
                  <select
                    id="visita-estab"
                    ref={estabSelectRef}
                    aria-required="true"
                    aria-invalid={campoErro === 'estab'}
                    value={estabId}
                    onChange={(e) => {
                      setDirty(true);
                      setEstabId(e.target.value);
                      if (e.target.value) setCampoErro(null);
                    }}
                    className={`w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border text-[#1A1A18] ${
                      campoErro === 'estab'
                        ? 'border-[#8F2D2D] ring-2 ring-[#8F2D2D]/50'
                        : 'border-[#CDA08C]'
                    }`}
                  >
                    <option value="">Selecione o cliente</option>
                    {activeEstabs.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.nome}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label
                  htmlFor="visita-data"
                  className="block text-xs font-medium text-[#1B3A2E] mb-1"
                >
                  Data (DD/MM/AAAA) *
                </label>
                <input
                  id="visita-data"
                  ref={dataInputRef}
                  type="text"
                  inputMode="numeric"
                  aria-required="true"
                  aria-invalid={campoErro === 'data'}
                  value={dataText}
                  onChange={(e) => {
                    setDirty(true);
                    setDataText(maskDateBR(e.target.value));
                    setCampoErro(null);
                  }}
                  placeholder="DD/MM/AAAA"
                  className={`w-full px-3 py-2 text-sm tabular-nums rounded-md bg-[#FAF7F1] border text-[#1A1A18] ${
                    campoErro === 'data'
                      ? 'border-[#8F2D2D] ring-2 ring-[#8F2D2D]/50'
                      : 'border-[#CDA08C]'
                  }`}
                />
              </div>

              <div>
                <label
                  htmlFor="visita-status"
                  className="block text-xs font-medium text-[#1B3A2E] mb-1"
                >
                  Status
                </label>
                <select
                  id="visita-status"
                  value={status}
                  onChange={(e) => {
                    setDirty(true);
                    setStatus(e.target.value as VisitaStatus);
                  }}
                  className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
                >
                  {VISITA_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <label
                  htmlFor="visita-tipo"
                  className="block text-xs font-medium text-[#1B3A2E] mb-1"
                >
                  Tipo de visita
                </label>
                <select
                  id="visita-tipo"
                  value={tipo}
                  onChange={(e) => {
                    setDirty(true);
                    setTipo(e.target.value);
                  }}
                  className="w-full sm:w-80 px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
                >
                  {VISITA_TIPOS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 2. Sectors Evaluated */}
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-[#1B3A2E]">Setores avaliados</legend>
              <p className="text-xs text-[#8C7B6E]">
                Só os itens dos setores selecionados aparecem abaixo, na
                seção &ldquo;Itens avaliados em Boas Práticas&rdquo; — os demais
                continuam salvos na visita, apenas ocultos.
              </p>
              <div className="flex flex-wrap gap-2">
                {[...VISITA_SETORES_PADRAO, ...SETORES_VISITA_EXTENDIDOS].map((setor) => {
                  const selected = setores.includes(setor);
                  return (
                    <button
                      key={setor}
                      type="button"
                      onClick={() => toggleSetor(setor)}
                      aria-pressed={selected}
                      className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
                        selected
                          ? 'bg-[#1B3A2E] border-[#1B3A2E] text-[#FAF7F1] font-medium'
                          : 'bg-[#FAF7F1] border-[#CDA08C] text-[#5C4F44] hover:bg-[#EFE4D6]'
                      }`}
                    >
                      {setor}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* 3. Temperature Measurements — SINGLE MEASURED VALUE ONLY (Contract 3.2) */}
            <section className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-semibold text-[#1B3A2E] flex items-center gap-1.5">
                    <Thermometer className="w-4 h-4 text-[#B07A63]" />
                    <span>Medições de temperatura (valor único por ponto)</span>
                  </h3>
                  <p className="text-xs text-[#8C7B6E] mt-0.5">
                    Digite apenas o valor medido no momento; a conformidade é avaliada contra o
                    limite de referência do local e sua norma de origem (editáveis abaixo).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {selectedRef && (
                    <button
                      type="button"
                      onClick={() =>
                        refEditorMode === 'edit'
                          ? setRefEditorMode('closed')
                          : handleOpenEditRef()
                      }
                      className="text-xs font-medium text-[#8A5641] underline underline-offset-4 hover:text-[#1B3A2E]"
                    >
                      {refEditorMode === 'edit'
                        ? 'Fechar edição'
                        : 'Editar limite/norma do local'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      refEditorMode === 'create'
                        ? setRefEditorMode('closed')
                        : handleOpenCreateRef()
                    }
                    className="text-xs font-medium text-[#1B3A2E] underline underline-offset-4 hover:text-[#B07A63]"
                  >
                    {refEditorMode === 'create'
                      ? 'Fechar novo local'
                      : '+ Novo local de referência'}
                  </button>
                </div>
              </div>

              {/* Progresso dos pontos desta visita (planilhas como app). */}
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#1B3A2E]">{progressoPontos.rotulo}</span>
                  <span className="tabular-nums font-semibold text-[#1B3A2E]">
                    {progressoPontos.pct}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Progresso dos pontos de temperatura da visita"
                  aria-valuenow={progressoPontos.pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="mt-1 h-2 rounded-full bg-[#EFE4D6] overflow-hidden"
                >
                  <div
                    className="h-full rounded-full bg-[#4A7A60] transition-all"
                    style={{ width: `${progressoPontos.pct}%` }}
                  />
                </div>
              </div>

              {referenciasTableMissing && (
                <div
                  role="alert"
                  className="p-3 rounded-md bg-[#F6ECE6] border border-[#CDA08C] text-xs text-[#7D4D39] flex flex-wrap items-center justify-between gap-2"
                >
                  <span>
                    Tabela <strong>referencias_temperatura</strong> ainda não criada no Supabase
                    (execute <code className="px-1 rounded bg-[#FAF7F1]">supabase/onda1_referencias_temperatura.sql</code>).
                    Medições seguem disponíveis como &ldquo;A conferir&rdquo;.
                  </span>
                  {onRetryLoad && (
                    <button
                      type="button"
                      onClick={onRetryLoad}
                      className="px-2.5 py-1 rounded bg-[#1B3A2E] text-[#FAF7F1] font-medium shrink-0"
                    >
                      Tentar novamente
                    </button>
                  )}
                </div>
              )}

              {refEditorMode !== 'closed' && (
                <div className="p-3 rounded-md bg-[#EFE4D6]/60 border border-[#CDA08C] space-y-2.5 text-xs">
                  <p className="font-semibold text-[#1B3A2E]">
                    {refEditorMode === 'edit'
                      ? 'Editar limite e norma de origem do local selecionado'
                      : 'Cadastrar novo local de referência'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <div className="sm:col-span-4">
                      <label htmlFor="ref-form-local" className="block text-[#1B3A2E] font-medium mb-1">
                        Nome do local / equipamento
                      </label>
                      <input
                        id="ref-form-local"
                        type="text"
                        value={refFormLocal}
                        onChange={(e) => setRefFormLocal(e.target.value)}
                        placeholder="Ex.: Câmara de maturação"
                        className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="ref-form-op" className="block text-[#1B3A2E] font-medium mb-1">
                        Regra
                      </label>
                      <select
                        id="ref-form-op"
                        value={refFormOperador}
                        onChange={(e) => setRefFormOperador(e.target.value as TempOperador)}
                        className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                      >
                        <option value="<=">≤ (até)</option>
                        <option value=">=">≥ (mínimo)</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="ref-form-limite" className="block text-[#1B3A2E] font-medium mb-1">
                        Limite (°C)
                      </label>
                      <input
                        id="ref-form-limite"
                        type="text"
                        inputMode="decimal"
                        value={refFormLimiteText}
                        onChange={(e) => setRefFormLimiteText(e.target.value)}
                        placeholder="Ex.: 8"
                        className="w-full px-2.5 py-1.5 tabular-nums rounded bg-[#FAF7F1] border border-[#CDA08C]"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label htmlFor="ref-form-norma" className="block text-[#1B3A2E] font-medium mb-1">
                        Norma de origem
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          id="ref-form-norma"
                          type="text"
                          value={refFormNorma}
                          onChange={(e) => setRefFormNorma(e.target.value)}
                          placeholder="Digite a norma de origem"
                          className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                        />
                        <button
                          type="button"
                          disabled={savingRef}
                          onClick={() => void handleSaveRef()}
                          className="px-3 py-1.5 rounded bg-[#1B3A2E] text-[#FAF7F1] font-medium shrink-0 disabled:opacity-60"
                        >
                          {savingRef ? 'Salvando...' : 'Salvar'}
                        </button>
                      </div>
                    </div>
                  </div>
                  <label
                    htmlFor="ref-form-confirmada"
                    className="flex items-start gap-2 pt-1 text-xs text-[#1B3A2E] cursor-pointer select-none"
                  >
                    <input
                      id="ref-form-confirmada"
                      type="checkbox"
                      checked={refFormConfirmada}
                      onChange={(e) => {
                        setRefFormConfirmada(e.target.checked);
                        setTempError(null);
                      }}
                      className="mt-0.5 rounded border-[#CDA08C] accent-[#1B3A2E]"
                    />
                    <span>
                      <strong>Confirmada pela RT</strong> — a medição só é avaliada
                      como Conforme / Não conforme depois que o limite e a norma
                      estiverem confirmados.
                    </span>
                  </label>
                </div>
              )}

              {/* Single-value Measurement Entry */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-5">
                  <label
                    htmlFor="temp-local-ref"
                    className="block text-xs font-medium text-[#1B3A2E] mb-1"
                  >
                    Ponto / local com limite de referência
                  </label>
                  <select
                    id="temp-local-ref"
                    value={selectedRefId}
                    onChange={(e) => setSelectedRefId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
                  >
                    {allRefs.map((ref) => (
                      <option key={ref.id} value={ref.id}>
                        {ref.local} (
                        {ref.limiteRef !== null &&
                        isTempRefConfirmed(ref.limiteRef, ref.normaOrigem, ref.confirmada)
                          ? formatTempReference(ref.operador, ref.limiteRef)
                          : TEMP_A_CONFERIR_LABEL}
                        )
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label
                    htmlFor="temp-valor-medido"
                    className="block text-xs font-medium text-[#1B3A2E] mb-1"
                  >
                    Temperatura medida (°C)
                  </label>
                  <input
                    id="temp-valor-medido"
                    ref={valorInputRef}
                    type="text"
                    inputMode="decimal"
                    value={tempValorText}
                    onChange={(e) => {
                      setTempValorText(e.target.value);
                      setTempError(null);
                    }}
                    placeholder="Ex.: 2,4 ou -18,5"
                    className="w-full px-3 py-2 text-sm tabular-nums rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
                  />
                </div>

                <div className="sm:col-span-4 flex gap-2">
                  <div className="flex-1">
                    <label
                      htmlFor="temp-obs"
                      className="block text-xs font-medium text-[#1B3A2E] mb-1"
                    >
                      Observação (opcional)
                    </label>
                    <input
                      id="temp-obs"
                      type="text"
                      value={tempObsText}
                      onChange={(e) => setTempObsText(e.target.value)}
                      placeholder="Ex.: Termômetro 01"
                      className="w-full px-3 py-2 text-xs rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddTemp}
                    className="self-end px-3.5 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] whitespace-nowrap"
                  >
                    Adicionar
                  </button>
                </div>
              </div>

              {selectedRef && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E5E52]">
                  <span>
                    Referência selecionada:{' '}
                    <strong className="text-[#1B3A2E] tabular-nums">
                      {formatTempReference(selectedRef.operador, selectedRef.limiteRef)}
                    </strong>
                    {selectedRef.normaOrigem?.trim() && (
                      <> · {selectedRef.normaOrigem.trim()}</>
                    )}
                  </span>
                  {isTempRefPendingReview(
                    selectedRef.limiteRef,
                    selectedRef.normaOrigem,
                    selectedRef.confirmada
                  ) ? (
                    <span className="px-2 py-0.5 rounded bg-[#F6ECE6] border border-[#CDA08C] text-[#8A5641] font-medium">
                      {TEMP_A_CONFERIR_LABEL} (preencha limite, norma e marque
                      &ldquo;Confirmada&rdquo;)
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-[#4A7A60] border border-[#4A7A60] text-[#FAF7F1] font-medium">
                      Confirmada
                    </span>
                  )}
                </div>
              )}

              {tempError && <p className="text-xs text-[#8F2D2D]">{tempError}</p>}

              {/* Registro rápido: tocar no ponto já o deixa selecionado
                  e leva o cursor para o valor medido. */}
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[#1B3A2E]">Registro rápido — tocar no ponto:</p>
                <div className="flex flex-wrap gap-1.5">
                  {allRefs.map((ref) => {
                    const ativo = selectedRefId === ref.id;
                    return (
                      <button
                        key={ref.id}
                        type="button"
                        onClick={() => {
                          setSelectedRefId(ref.id);
                          setTempError(null);
                          valorInputRef.current?.focus();
                        }}
                        aria-pressed={ativo}
                        className={`px-2.5 py-1.5 text-xs rounded-md border transition-colors ${
                          ativo
                            ? 'bg-[#1B3A2E] border-[#1B3A2E] text-[#FAF7F1] font-medium'
                            : 'bg-[#FAF7F1] border-[#CDA08C] text-[#5C4F44] hover:bg-[#EFE4D6]'
                        }`}
                      >
                        {ref.local}
                      </button>
                    );
                  })}
                </div>
              </div>

              {temps.length > 0 && (
                <div className="divide-y divide-[#E8D5CC] rounded-md border border-[#E8D5CC] bg-[#FAF7F1]">
                  {temps.map((t) => {
                    const tempStatus = getVisitaTempStatus(t);
                    return (
                      <div
                        key={t.id}
                        className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-[#1A1A18]">
                            {t.local}{' '}
                            {editandoTempId === t.id ? (
                              <input
                                type="text"
                                inputMode="decimal"
                                autoFocus
                                aria-label={`Editar valor medido de ${t.local}`}
                                value={editTempTexto}
                                onChange={(e) => setEditTempTexto(e.target.value)}
                                onBlur={() => handleCommitEditTemp(t)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleCommitEditTemp(t);
                                  } else if (e.key === 'Escape') {
                                    setEditandoTempId(null);
                                  }
                                }}
                                className="w-20 ml-1 px-1.5 py-0.5 text-xs tabular-nums rounded border border-[#1B3A2E] bg-[#FAF7F1] text-[#1B3A2E]"
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditandoTempId(t.id);
                                  setEditTempTexto(
                                    String(t.valorMedido).replace('.', ','),
                                  );
                                  setTempError(null);
                                }}
                                title="Toque para editar o valor medido"
                                aria-label={`Editar valor medido de ${t.local}: ${formatTemperatureBR(t.valorMedido)}`}
                                className="tabular-nums text-[#1B3A2E] ml-1 underline decoration-dotted underline-offset-4 hover:text-[#B07A63]"
                              >
                                {formatTemperatureBR(t.valorMedido)}
                              </button>
                            )}
                          </p>
                          <p className="text-[#6E5E52] mt-0.5">
                            Limite: {formatTempReference(t.operador, t.limiteRef)} ·{' '}
                            {t.normaOrigem?.trim() || 'Norma não informada'}
                            {t.obs ? ` · ${t.obs}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium ${
                              tempStatus === 'conforme'
                                ? 'bg-[#4A7A60] text-[#FAF7F1]'
                                : tempStatus === 'nao_conforme'
                                  ? 'bg-[#F7E8E6] text-[#8F2D2D]'
                                  : 'bg-[#F6ECE6] text-[#8A5641]'
                            }`}
                          >
                            {tempStatus === 'conforme' ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <AlertTriangle className="w-3 h-3" />
                            )}
                            <span>
                              {tempStatus === 'a_conferir'
                                ? TEMP_A_CONFERIR_LABEL
                                : formatTempStatusLabel(tempStatus)}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setDirty(true);
                              setTemps((prev) => prev.filter((item) => item.id !== t.id));
                            }}
                            aria-label={`Remover medição de ${t.local}`}
                            title={`Remover medição de ${t.local}`}
                            className="p-1 text-[#8C7B6E] hover:text-[#8F2D2D]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 4. BPF Items Evaluated */}
            <section className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-3">
              <h3 className="text-lg font-semibold text-[#1B3A2E]">
                Itens avaliados em Boas Práticas — {resumoChecklist.rotulo}
                {resumoChecklist.pctConformidade !== null &&
                  ` · ${resumoChecklist.pctConformidade.toLocaleString('pt-BR')}% de conformidade`}
              </h3>
              <label className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-medium text-[#5C4F44]">Checklist do segmento:</span>
                <select
                  value={segmentoVisita}
                  disabled={algumItemAvaliado || Boolean(editingVisita)}
                  onChange={(e) => handleTrocarSegmento(e.target.value as SegmentoVisitaId)}
                  className="rounded-md border border-[#CDA08C] bg-white px-2 py-1.5 text-sm disabled:opacity-60"
                  aria-label="Segmento do checklist de visita"
                >
                  {SEGMENTOS_VISITA.map((seg) => (
                    <option key={seg.id} value={seg.id}>
                      {seg.rotulo}
                    </option>
                  ))}
                </select>
                {(algumItemAvaliado || editingVisita) && (
                  <span className="text-xs text-[#8C7B6E]">
                    (troca de template só antes de avaliar o primeiro item)
                  </span>
                )}
              </label>
              {/* Onda §62: exceções destacadas + avaliação em lote dos
                  não avaliados visíveis (só NE é tocado). */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium tabular-nums text-[#5C4F44]">
                  {excecoesVisiveis.excecoes}{' '}
                  {excecoesVisiveis.excecoes === 1 ? 'exceção' : 'exceções'} (NC) ·{' '}
                  {excecoesVisiveis.naoAvaliados} não avaliados
                </span>
                <button
                  type="button"
                  disabled={excecoesVisiveis.naoAvaliados === 0}
                  onClick={() => handleMarcarNaoAvaliados('C')}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#1B3A2E] text-[#1B3A2E] hover:bg-[#EFE4D6] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Marcar não avaliados como Conforme
                </button>
                <button
                  type="button"
                  disabled={excecoesVisiveis.naoAvaliados === 0}
                  onClick={() => handleMarcarNaoAvaliados('NA')}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#CDA08C] text-[#5C4F44] hover:bg-[#EFE4D6] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Marcar não avaliados como N.A.
                </button>
              </div>
              {itens.some((i) => !setores.includes(i.setor)) && (
                <p className="text-xs text-[#8C7B6E]">
                  {itens.filter((i) => !setores.includes(i.setor)).length}{' '}
                  {itens.filter((i) => !setores.includes(i.setor)).length === 1
                    ? 'item'
                    : 'itens'}{' '}
                  de setores não selecionados {itens.filter((i) => !setores.includes(i.setor)).length === 1 ? 'está oculto' : 'estão ocultos'} —
                  selecione o setor acima para vê-los. Itens ocultos continuam
                  salvos na visita.
                </p>
              )}

              <div className="divide-y divide-[#E8D5CC] rounded-md border border-[#E8D5CC]">
                {itens.filter((i) => setores.includes(i.setor)).map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 space-y-2 ${
                      item.situacao === 'NC'
                        ? 'bg-[#F7E8E6]/60 border-l-4 border-l-[#8F2D2D]'
                        : 'bg-[#FAF7F1]/50'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[#B07A63]">
                          {item.setor}
                          {item.situacao === 'NC' && (
                            <span className="ml-2 px-1.5 py-0.5 rounded font-medium text-[10px] bg-[#8F2D2D] text-[#FAF7F1]">
                              exceção
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#1A1A18] font-medium">{item.descricao}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {(['NE', 'C', 'NC', 'NA'] as const).map((st) => {
                          const active = item.situacao === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleUpdateItemSituacao(item.id, st)}
                              className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors ${
                                active
                                  ? st === 'C'
                                    ? 'bg-[#2F5240] border-[#2F5240] text-[#FAF7F1]'
                                    : st === 'NC'
                                      ? 'bg-[#8F2D2D] border-[#8F2D2D] text-[#FAF7F1]'
                                      : 'bg-[#6E5E52] border-[#6E5E52] text-[#FAF7F1]'
                                  : 'bg-[#FAF7F1] border-[#CDA08C] text-[#5C4F44]'
                              }`}
                            >
                              {st === 'C'
                                ? 'Conforme'
                                : st === 'NC'
                                  ? 'NC'
                                  : st === 'NE'
                                    ? 'Não avaliado'
                                    : 'N.A.'}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => {
                            setDirty(true);
                            setItens((prev) => prev.filter((it) => it.id !== item.id));
                          }}
                          aria-label="Remover item avaliado"
                          className="p-1 text-[#8C7B6E] hover:text-[#8F2D2D]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={item.obs ?? ''}
                      onChange={(e) => handleUpdateItemObs(item.id, e.target.value)}
                      placeholder="Observação do item (opcional)"
                      className="w-full px-2.5 py-1 text-xs rounded bg-[#FAF7F1] border border-[#E8D5CC] text-[#1A1A18]"
                    />
                  </div>
                ))}
              </div>

              {/* Add custom BPF item */}
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <select
                  aria-label="Setor do novo item"
                  value={newItemSetor}
                  onChange={(e) => setNewItemSetor(e.target.value)}
                  className="sm:w-52 px-2.5 py-1.5 text-xs rounded bg-[#FAF7F1] border border-[#CDA08C]"
                >
                  {VISITA_SETORES_PADRAO.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newItemDesc}
                  onChange={(e) => setNewItemDesc(e.target.value)}
                  placeholder="Adicionar outro item verificado..."
                  className="flex-1 px-2.5 py-1.5 text-xs rounded bg-[#FAF7F1] border border-[#CDA08C]"
                />
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium rounded border border-[#1B3A2E] text-[#1B3A2E] hover:bg-[#EFE4D6] whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Incluir item</span>
                </button>
              </div>
            </section>

            {/* 5. Non-Conformities */}
            <section className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-3">
              <h3 className="text-lg font-semibold text-[#1B3A2E]">
                Não conformidades e plano de ação ({ncCount}{' '}
                {ncCount === 1 ? 'NC registrada' : 'NCs registradas'})
              </h3>
              <p className="text-xs text-[#8C7B6E]">
                Item do checklist marcado NC já entra aqui como rascunho —
                complete ação, prazo e responsável no próprio card, sem
                redigitar. O plano 5W2H é gerado automaticamente no card
                (revise; como e quanto custa você preenche). O formulário
                abaixo é para NC avulsa.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs">
                <div className="sm:col-span-4">
                  <label htmlFor="nc-setor" className="block text-[#6E5E52] mb-1">
                    Setor
                  </label>
                  <select
                    id="nc-setor"
                    value={newNcSetor}
                    onChange={(e) => setNewNcSetor(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                  >
                    {VISITA_SETORES_PADRAO.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-8">
                  <label htmlFor="nc-desc" className="block text-[#6E5E52] mb-1">
                    Descrição da não conformidade
                  </label>
                  <input
                    id="nc-desc"
                    type="text"
                    value={newNcDesc}
                    onChange={(e) => {
                      setNewNcDesc(e.target.value);
                      setNcError(null);
                    }}
                    placeholder="Descreva objetivamente o desvio encontrado"
                    className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                  />
                </div>
                <div className="sm:col-span-6">
                  <label htmlFor="nc-acao" className="block text-[#6E5E52] mb-1">
                    Ação corretiva orientada
                  </label>
                  <input
                    id="nc-acao"
                    type="text"
                    value={newNcAcao}
                    onChange={(e) => setNewNcAcao(e.target.value)}
                    placeholder="Orientação técnica para adequação"
                    className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="nc-prazo" className="block text-[#6E5E52] mb-1">
                    Prazo (DD/MM/AAAA)
                  </label>
                  <input
                    id="nc-prazo"
                    type="text"
                    inputMode="numeric"
                    value={newNcPrazoText}
                    onChange={(e) => setNewNcPrazoText(maskDateBR(e.target.value))}
                    placeholder="DD/MM/AAAA"
                    className="w-full px-2.5 py-1.5 tabular-nums rounded bg-[#FAF7F1] border border-[#CDA08C]"
                  />
                </div>
                <div className="sm:col-span-3 flex gap-2 items-end">
                  <div className="flex-1">
                    <label htmlFor="nc-resp" className="block text-[#6E5E52] mb-1">
                      Responsável
                    </label>
                    <input
                      id="nc-resp"
                      type="text"
                      value={newNcResp}
                      onChange={(e) => setNewNcResp(e.target.value)}
                      placeholder="Nome"
                      className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddNc}
                    className="px-3 py-1.5 rounded bg-[#1B3A2E] text-[#FAF7F1] font-medium hover:bg-[#2F5240] whitespace-nowrap"
                  >
                    + NC
                  </button>
                </div>
                {/* Onda §59 — criticidade da NC (4 chips, padrão média). */}
                <div className="sm:col-span-12">
                  <span className="block text-[#6E5E52] mb-1">Criticidade</span>
                  <div className="flex gap-2" role="group" aria-label="Criticidade da NC">
                    {CRITICIDADES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewNcCriticidade(c)}
                        aria-pressed={newNcCriticidade === c}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                          newNcCriticidade === c
                            ? 'bg-[#1B3A2E] text-[#FAF7F1] border-[#1B3A2E]'
                            : 'border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]'
                        }`}
                      >
                        {CRITICIDADE_LABEL[c]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {ncError && <p className="text-xs text-[#8F2D2D]">{ncError}</p>}

              {ncs.length > 0 && (
                <div className="space-y-2">
                  {ncs.map((nc) => {
                    const prazoTexto =
                      ncPrazoTextos[nc.id] ??
                      (nc.prazo ? formatDateBR(nc.prazo) : '');
                    const plano5w2h = nc.plano5w2h ?? null;
                    const faltas5w2h = pendencias5w2h(plano5w2h);
                    const custoTexto =
                      ncCustoTextos[nc.id] ??
                      (plano5w2h?.quantoCusta !== null &&
                      plano5w2h?.quantoCusta !== undefined
                        ? plano5w2h.quantoCusta.toLocaleString('pt-BR', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })
                        : '');
                    return (
                      <div
                        key={nc.id}
                        className="p-3 rounded border border-[#E8D5CC] bg-[#FAF7F1] text-xs space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-[#8F2D2D] min-w-0">
                            [{nc.setor}] {nc.descricao}
                            <span
                              className={`ml-2 px-1.5 py-0.5 rounded font-medium text-[10px] ${
                                nc.exigeRnc
                                  ? 'bg-[#8F2D2D] text-[#FAF7F1]'
                                  : 'bg-[#EFE4D6] text-[#5C4F44]'
                              }`}
                            >
                              {nc.exigeRnc ? 'RNC formal aberta' : 'NC simples'}
                            </span>
                            {nc.causaRaizParcial && (
                              <span className="ml-2 px-1.5 py-0.5 rounded font-medium text-[10px] bg-[#EFE4D6] text-[#5C4F44]">
                                Causa raiz parcial
                              </span>
                            )}
                          </p>
                          <div className="flex items-center gap-1 shrink-0">
                            {onOpenRnc && (
                              <button
                                type="button"
                                title="Salva a visita e abre o detalhe da RNC"
                                onClick={() => void handleVerRnc(nc)}
                                className="px-2 py-1.5 rounded border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
                              >
                                {salvandoRncId === nc.id ? 'Salvando…' : 'Ver RNC'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setDirty(true);
                                setNcs((prev) =>
                                  prev.filter((item) => item.id !== nc.id)
                                );
                              }}
                              aria-label="Remover não conformidade"
                              className="p-1 text-[#8C7B6E] hover:text-[#8F2D2D]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Edição inline (onda §62): completar o rascunho
                            no próprio card, sem redigitar no formulário. */}
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                          <div className="sm:col-span-12">
                            <label
                              htmlFor={`nc-card-desc-${nc.id}`}
                              className="block text-[#6E5E52] mb-1"
                            >
                              Descrição da não conformidade
                            </label>
                            <input
                              id={`nc-card-desc-${nc.id}`}
                              type="text"
                              value={nc.descricao}
                              onChange={(e) =>
                                handleUpdateNc(nc.id, { descricao: e.target.value })
                              }
                              className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                            />
                          </div>
                          <div className="sm:col-span-6">
                            <label
                              htmlFor={`nc-card-acao-${nc.id}`}
                              className="block text-[#6E5E52] mb-1"
                            >
                              Ação corretiva orientada
                            </label>
                            <input
                              id={`nc-card-acao-${nc.id}`}
                              type="text"
                              value={nc.acaoCorretiva}
                              onChange={(e) =>
                                handleUpdateNc(nc.id, {
                                  acaoCorretiva: e.target.value,
                                })
                              }
                              placeholder="Orientação técnica para adequação"
                              className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label
                              htmlFor={`nc-card-prazo-${nc.id}`}
                              className="block text-[#6E5E52] mb-1"
                            >
                              Prazo (DD/MM/AAAA)
                            </label>
                            <input
                              id={`nc-card-prazo-${nc.id}`}
                              type="text"
                              inputMode="numeric"
                              value={prazoTexto}
                              onChange={(e) => handleNcPrazoTexto(nc, e.target.value)}
                              onBlur={() => handleNcPrazoBlur(nc, prazoTexto)}
                              placeholder="DD/MM/AAAA"
                              className="w-full px-2.5 py-1.5 tabular-nums rounded bg-[#FAF7F1] border border-[#CDA08C]"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label
                              htmlFor={`nc-card-resp-${nc.id}`}
                              className="block text-[#6E5E52] mb-1"
                            >
                              Responsável
                            </label>
                            <input
                              id={`nc-card-resp-${nc.id}`}
                              type="text"
                              value={nc.responsavel ?? ''}
                              onChange={(e) =>
                                handleUpdateNc(nc.id, {
                                  responsavel: e.target.value || null,
                                })
                              }
                              placeholder="Nome"
                              className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                            />
                          </div>
                          <div className="sm:col-span-6">
                            <span className="block text-[#6E5E52] mb-1">
                              Criticidade
                            </span>
                            <div
                              className="flex flex-wrap gap-1.5"
                              role="group"
                              aria-label={`Criticidade da NC ${nc.descricao}`}
                            >
                              {CRITICIDADES.map((c) => (
                                <button
                                  key={c}
                                  type="button"
                                  onClick={() =>
                                    handleUpdateNc(nc.id, { criticidade: c })
                                  }
                                  aria-pressed={(nc.criticidade ?? 'media') === c}
                                  className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                                    (nc.criticidade ?? 'media') === c
                                      ? 'bg-[#1B3A2E] text-[#FAF7F1] border-[#1B3A2E]'
                                      : 'border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]'
                                  }`}
                                >
                                  {CRITICIDADE_LABEL[c]}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="sm:col-span-6">
                            <span className="block text-[#6E5E52] mb-1">Tipo</span>
                            <div
                              className="flex flex-wrap gap-1.5"
                              role="group"
                              aria-label={`Tipo da NC ${nc.descricao}: NC simples ou RNC formal`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateNc(nc.id, { exigeRnc: false })
                                }
                                aria-pressed={nc.exigeRnc !== true}
                                className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                                  nc.exigeRnc !== true
                                    ? 'bg-[#1B3A2E] text-[#FAF7F1] border-[#1B3A2E]'
                                    : 'border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]'
                                }`}
                              >
                                NC simples
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateNc(nc.id, { exigeRnc: true })
                                }
                                aria-pressed={nc.exigeRnc === true}
                                className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                                  nc.exigeRnc === true
                                    ? 'bg-[#8F2D2D] text-[#FAF7F1] border-[#8F2D2D]'
                                    : 'border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]'
                                }`}
                              >
                                RNC formal aberta
                              </button>
                            </div>
                          </div>
                          {/* NC 5W2H automática: gerado ao nascer a NC,
                              editável aqui; como/custo nunca inventados. */}
                          <div className="sm:col-span-12">
                            <div className="rounded border border-[#E8D5CC] bg-[#FAF7F1] p-2.5 space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-[#1B3A2E]">
                                  Plano 5W2H
                                </span>
                                {plano5w2h?.origem === 'automatico' && (
                                  <span className="px-1.5 py-0.5 rounded font-medium text-[10px] bg-[#EFE4D6] text-[#5C4F44]">
                                    Gerado automaticamente — revisar
                                  </span>
                                )}
                                {plano5w2h?.origem === 'manual' && (
                                  <span className="px-1.5 py-0.5 rounded font-medium text-[10px] bg-[#EFE4D6] text-[#5C4F44]">
                                    Editado manualmente
                                  </span>
                                )}
                                {faltas5w2h.length > 0 ? (
                                  <span className="text-[11px] text-[#8A5641]">
                                    Falta: {faltas5w2h.join(', ')}
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-[#2F5240]">
                                    Completo
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleGerar5w2h(nc.id)}
                                  className="ml-auto px-2.5 py-1 rounded border border-[#1B3A2E] text-[#1B3A2E] hover:bg-[#EFE4D6] whitespace-nowrap"
                                >
                                  {plano5w2h
                                    ? 'Completar automático'
                                    : 'Gerar 5W2H automático'}
                                </button>
                              </div>
                              {plano5w2h ? (
                                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                                  <div className="sm:col-span-6">
                                    <label htmlFor={`nc-5w2h-oque-${nc.id}`} className="block text-[#6E5E52] mb-1">
                                      O quê (mesma ação corretiva)
                                    </label>
                                    <input
                                      id={`nc-5w2h-oque-${nc.id}`}
                                      type="text"
                                      value={plano5w2h.oQue ?? ''}
                                      onChange={(e) =>
                                        handleUpdate5w2h(nc.id, { oQue: e.target.value || null })
                                      }
                                      className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                                    />
                                  </div>
                                  <div className="sm:col-span-6">
                                    <label htmlFor={`nc-5w2h-porque-${nc.id}`} className="block text-[#6E5E52] mb-1">
                                      Por quê
                                    </label>
                                    <input
                                      id={`nc-5w2h-porque-${nc.id}`}
                                      type="text"
                                      value={plano5w2h.porQue ?? ''}
                                      onChange={(e) =>
                                        handleUpdate5w2h(nc.id, { porQue: e.target.value || null })
                                      }
                                      className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                                    />
                                  </div>
                                  <div className="sm:col-span-4">
                                    <label htmlFor={`nc-5w2h-onde-${nc.id}`} className="block text-[#6E5E52] mb-1">
                                      Onde
                                    </label>
                                    <input
                                      id={`nc-5w2h-onde-${nc.id}`}
                                      type="text"
                                      value={plano5w2h.onde ?? ''}
                                      onChange={(e) =>
                                        handleUpdate5w2h(nc.id, { onde: e.target.value || null })
                                      }
                                      className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                                    />
                                  </div>
                                  <div className="sm:col-span-4">
                                    <label htmlFor={`nc-5w2h-quando-${nc.id}`} className="block text-[#6E5E52] mb-1">
                                      Quando (mesmo prazo)
                                    </label>
                                    <input
                                      id={`nc-5w2h-quando-${nc.id}`}
                                      type="text"
                                      inputMode="numeric"
                                      value={prazoTexto}
                                      onChange={(e) => handleNcPrazoTexto(nc, e.target.value)}
                                      onBlur={() => handleNcPrazoBlur(nc, prazoTexto)}
                                      placeholder="DD/MM/AAAA"
                                      className="w-full px-2.5 py-1.5 tabular-nums rounded bg-[#FAF7F1] border border-[#CDA08C]"
                                    />
                                  </div>
                                  <div className="sm:col-span-4">
                                    <label htmlFor={`nc-5w2h-quem-${nc.id}`} className="block text-[#6E5E52] mb-1">
                                      Quem (mesmo responsável)
                                    </label>
                                    <input
                                      id={`nc-5w2h-quem-${nc.id}`}
                                      type="text"
                                      value={plano5w2h.quem ?? ''}
                                      onChange={(e) =>
                                        handleUpdate5w2h(nc.id, { quem: e.target.value || null })
                                      }
                                      placeholder="Nome"
                                      className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                                    />
                                  </div>
                                  <div className="sm:col-span-8">
                                    <label htmlFor={`nc-5w2h-como-${nc.id}`} className="block text-[#6E5E52] mb-1">
                                      Como (método — a definir pela RT)
                                    </label>
                                    <input
                                      id={`nc-5w2h-como-${nc.id}`}
                                      type="text"
                                      value={plano5w2h.como ?? ''}
                                      onChange={(e) =>
                                        handleUpdate5w2h(nc.id, { como: e.target.value || null })
                                      }
                                      placeholder="Ex.: trocar a tela, retreinar a equipe e registrar em planilha"
                                      className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                                    />
                                  </div>
                                  <div className="sm:col-span-4">
                                    <label htmlFor={`nc-5w2h-quanto-${nc.id}`} className="block text-[#6E5E52] mb-1">
                                      Quanto custa (R$ — vazio = a estimar)
                                    </label>
                                    <input
                                      id={`nc-5w2h-quanto-${nc.id}`}
                                      type="text"
                                      inputMode="decimal"
                                      value={custoTexto}
                                      onChange={(e) => {
                                        const texto = e.target.value;
                                        setNcCustoTextos((prev) => ({ ...prev, [nc.id]: texto }));
                                        setNcError(null);
                                        if (!texto.trim()) {
                                          handleUpdate5w2h(nc.id, { quantoCusta: null });
                                        } else {
                                          const valor = parseValorBRL(texto);
                                          if (valor !== null) {
                                            handleUpdate5w2h(nc.id, { quantoCusta: valor });
                                          }
                                        }
                                      }}
                                      onBlur={() => {
                                        if (custoTexto.trim() && parseValorBRL(custoTexto) === null) {
                                          setNcError(
                                            `Quanto custa inválido na NC "${nc.descricao}" — use valor em R$ (ex.: 250,00) ou deixe vazio (a estimar).`
                                          );
                                          setNcCustoTextos((prev) => {
                                            const copia = { ...prev };
                                            delete copia[nc.id];
                                            return copia;
                                          });
                                        }
                                      }}
                                      placeholder="A estimar"
                                      className="w-full px-2.5 py-1.5 tabular-nums rounded bg-[#FAF7F1] border border-[#CDA08C]"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <p className="text-[11px] text-[#6E5E52]">
                                  NC antiga sem plano 5W2H — gere o automático a
                                  partir da descrição, setor, ação, prazo e
                                  criticidade já registrados. Como e quanto
                                  custa ficam pendentes até você preencher.
                                </p>
                              )}
                            </div>
                          </div>
                          {/* Onda 3: ciclo evidência/prazo/verificado do plano. */}
                          <div className="sm:col-span-12">
                            <PlanoAcaoPanel
                              nc={nc}
                              visitaData={parseDateBRToISO(dataText).iso}
                              onChange={(atualizada) => {
                                setDirty(true);
                                setNcs((prev) =>
                                  prev.map((item) =>
                                    item.id === atualizada.id ? atualizada : item
                                  )
                                );
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 6. Assinatura/recusa/ausência (ciência do estabelecimento) */}
            <section className="p-4 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-3">
              <h3 className="text-lg font-semibold text-[#1B3A2E]">
                Assinatura do estabelecimento
              </h3>
              <p className="text-xs text-[#8C7B6E]">
                Registre a ciência do relatório: quem assinou, quem recusou
                (com o motivo) ou se o responsável estava ausente. Recusa e
                ausência registradas valem como registro — não deixe em
                branco fingindo assinatura.
              </p>
              <div
                className="flex flex-wrap gap-1.5"
                role="group"
                aria-label="Situação da assinatura da visita"
              >
                <button
                  type="button"
                  onClick={() => {
                    setDirty(true);
                    setAssinaturaSituacao('nao-registrada');
                    setAssinaturaError(null);
                  }}
                  aria-pressed={assinaturaSituacao === 'nao-registrada'}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                    assinaturaSituacao === 'nao-registrada'
                      ? 'bg-[#1B3A2E] text-[#FAF7F1] border-[#1B3A2E]'
                      : 'border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]'
                  }`}
                >
                  Não registrada
                </button>
                {VISITA_ASSINATURA_SITUACOES.map((situacao) => (
                  <button
                    key={situacao}
                    type="button"
                    onClick={() => {
                      setDirty(true);
                      setAssinaturaSituacao(situacao);
                      setAssinaturaError(null);
                      if (!assinaturaEmText.trim()) {
                        setAssinaturaEmText(dataText);
                      }
                    }}
                    aria-pressed={assinaturaSituacao === situacao}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                      assinaturaSituacao === situacao
                        ? situacao === 'recusada'
                          ? 'bg-[#8F2D2D] text-[#FAF7F1] border-[#8F2D2D]'
                          : 'bg-[#1B3A2E] text-[#FAF7F1] border-[#1B3A2E]'
                        : 'border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]'
                    }`}
                  >
                    {VISITA_ASSINATURA_LABEL[situacao]}
                  </button>
                ))}
              </div>

              {assinaturaSituacao !== 'nao-registrada' && (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs">
                  <div className="sm:col-span-5">
                    <label htmlFor="assinatura-nome" className="block text-[#6E5E52] mb-1">
                      {assinaturaSituacao === 'assinada'
                        ? 'Quem assinou'
                        : assinaturaSituacao === 'recusada'
                          ? 'Quem recusou assinar'
                          : 'Responsável ausente (nome, se souber)'}
                    </label>
                    <input
                      id="assinatura-nome"
                      type="text"
                      value={assinaturaNome}
                      onChange={(e) => {
                        setDirty(true);
                        setAssinaturaNome(e.target.value);
                        setAssinaturaError(null);
                      }}
                      placeholder="Nome"
                      className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label htmlFor="assinatura-cargo" className="block text-[#6E5E52] mb-1">
                      Cargo/função
                    </label>
                    <input
                      id="assinatura-cargo"
                      type="text"
                      value={assinaturaCargo}
                      onChange={(e) => {
                        setDirty(true);
                        setAssinaturaCargo(e.target.value);
                      }}
                      placeholder="Ex.: proprietário, gerente"
                      className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label htmlFor="assinatura-em" className="block text-[#6E5E52] mb-1">
                      Data (DD/MM/AAAA)
                    </label>
                    <input
                      id="assinatura-em"
                      type="text"
                      inputMode="numeric"
                      value={assinaturaEmText}
                      onChange={(e) => {
                        setDirty(true);
                        setAssinaturaEmText(maskDateBR(e.target.value));
                        setAssinaturaError(null);
                      }}
                      placeholder="DD/MM/AAAA"
                      className="w-full px-2.5 py-1.5 tabular-nums rounded bg-[#FAF7F1] border border-[#CDA08C]"
                    />
                  </div>
                  {assinaturaSituacao !== 'assinada' && (
                    <div className="sm:col-span-8">
                      <label htmlFor="assinatura-motivo" className="block text-[#6E5E52] mb-1">
                        {assinaturaSituacao === 'recusada'
                          ? 'Motivo da recusa (obrigatório)'
                          : 'Ausência: o que aconteceu / orientação deixada (obrigatório)'}
                      </label>
                      <input
                        id="assinatura-motivo"
                        type="text"
                        value={assinaturaMotivo}
                        onChange={(e) => {
                          setDirty(true);
                          setAssinaturaMotivo(e.target.value);
                          setAssinaturaError(null);
                        }}
                        placeholder={
                          assinaturaSituacao === 'recusada'
                            ? 'Ex.: disse que só assina após falar com o contador'
                            : 'Ex.: proprietário viajando; relatório deixado com a atendente'
                        }
                        className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                      />
                    </div>
                  )}
                  <div className={assinaturaSituacao === 'assinada' ? 'sm:col-span-12' : 'sm:col-span-4'}>
                    <label htmlFor="assinatura-testemunha" className="block text-[#6E5E52] mb-1">
                      Testemunha (recomendado na recusa/ausência)
                    </label>
                    <input
                      id="assinatura-testemunha"
                      type="text"
                      value={assinaturaTestemunha}
                      onChange={(e) => {
                        setDirty(true);
                        setAssinaturaTestemunha(e.target.value);
                      }}
                      placeholder="Nome de quem presenciou"
                      className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F1] border border-[#CDA08C]"
                    />
                  </div>
                </div>
              )}
              {assinaturaError && (
                <p className="text-xs font-medium text-[#8F2D2D]">{assinaturaError}</p>
              )}
              {!assinaturaError &&
                avisosAssinaturaVisita(buildAssinatura()).map((aviso) => (
                  <p key={aviso} className="text-xs text-[#8A5641]">
                    {aviso}
                  </p>
                ))}
            </section>

            {/* 7. General Observations */}
            <div>
              <label
                htmlFor="visita-obs"
                className="block text-sm font-semibold text-[#1B3A2E] mb-1.5"
              >
                Observações e recomendações gerais
              </label>
              <textarea
                id="visita-obs"
                rows={3}
                value={obs}
                onChange={(e) => {
                  setDirty(true);
                  setObs(e.target.value);
                }}
                placeholder="Síntese técnica da visita, orientações repassadas à equipe e próximos passos..."
                className="w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
              />
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E8D5CC]">
              <button
                type="button"
                onClick={requestClose}
                disabled={saving}
                className="px-4 py-2 text-sm rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-50"
              >
                {saving
                  ? 'Salvando visita...'
                  : editingVisita
                    ? 'Salvar alterações'
                    : 'Registrar visita'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDiscard}
        title="Descartar alterações da visita?"
        description="Há dados não salvos nesta visita técnica. Se sair agora, as alterações serão perdidas."
        confirmLabel="Descartar"
        cancelLabel="Continuar preenchendo"
        variant="danger"
        onConfirm={() => {
          setConfirmDiscard(false);
          onClose();
        }}
        onCancel={() => setConfirmDiscard(false)}
      />
    </>
  );
}
