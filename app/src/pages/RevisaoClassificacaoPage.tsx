// ============================================================================
// FILA "A REVISAR" — classificação de conteúdo do checklist
// CONTRATO (v1.5) §3 regra 1; DECISOES-ONDA2 §29 (Q7/Q8); PLANO-ONDA3 §4.
// A RT decide cada revisão com UM clique (sem modal extra): aceitar marca
// o item como "Tem (confirmado pela RT)"; rejeitar não marca nada. O botão
// desabilita durante a requisição (§4: sem duplo envio). NENHUM dado real
// de cliente nas telas de exemplo — a calibração usa só documentos
// fictícios (calibracaoClassificacao.ts).
// ============================================================================

import { useMemo, useState } from 'react';
import { Check, FlaskConical, ListChecks, X } from 'lucide-react';
import type {
  Anexo,
  ChecklistSetor,
  ChecklistSetorInput,
  Estab,
  RevisaoClassificacao,
} from '../types/domain';
import { CAT_DOCS, rotuloChecklistSetor } from '../utils/catDocs';
import { formatDateBR, formatDateTimeBR } from '../utils/date';
import { pluralizar } from '../utils/pluralizar';
import { rotuloConfianca } from '../utils/rotuloConfianca';
import { formatarNomeNorma } from '../services/legislacaoLogic';
import {
  avaliarCalibracao,
  CASOS_CALIBRACAO,
  type DetalheCalibracao,
  type ResultadoCalibracao,
} from '../services/calibracaoClassificacao';

// Motivos de revisão em linguagem da RT (auditoria de UX, A7/C3): cada
// motivo diz o que o sistema não conseguiu confirmar e o que ela precisa
// conferir — nunca o vocabulário interno ("limiar", "confiança", "checagem").
// Os códigos vêm de classificacaoLogic.ts — 'protocolo', 'proposta',
// 'orcamento', 'cotacao', 'minuta', 'rascunho', 'reprovado' etc. são os
// marcadores de documento não-final encontrados no texto.
const MOTIVO_LABEL: Record<string, string> = {
  cnpj_divergente: 'O CNPJ do documento não é o do cliente — confira se é o arquivo certo',
  cnpj_nao_encontrado:
    'Não encontrei o CNPJ do cliente no documento — confira se é o arquivo certo',
  vencido: 'Documento vencido — confira a data de validade',
  validade_nao_encontrada:
    'Não encontrei a data de validade no documento — confira o arquivo',
  protocolo: 'Não vale como documento final — parece protocolo, proposta, rascunho ou laudo reprovado',
  documento_nao_final:
    'Não vale como documento final — parece protocolo, proposta, rascunho ou laudo reprovado',
  requerimento:
    'Não vale como documento final — parece protocolo, proposta, rascunho ou laudo reprovado',
  solicitacao:
    'Não vale como documento final — parece protocolo, proposta, rascunho ou laudo reprovado',
  'guia de pagamento':
    'Não vale como documento final — parece protocolo, proposta, rascunho ou laudo reprovado',
  boleto: 'Não vale como documento final — parece protocolo, proposta, rascunho ou laudo reprovado',
  proposta: 'Não vale como documento final — parece protocolo, proposta, rascunho ou laudo reprovado',
  orcamento:
    'Não vale como documento final — parece protocolo, proposta, rascunho ou laudo reprovado',
  cotacao: 'Não vale como documento final — parece protocolo, proposta, rascunho ou laudo reprovado',
  minuta: 'Não vale como documento final — parece protocolo, proposta, rascunho ou laudo reprovado',
  rascunho:
    'Não vale como documento final — parece protocolo, proposta, rascunho ou laudo reprovado',
  reprovado:
    'Não vale como documento final — parece protocolo, proposta, rascunho ou laudo reprovado',
  reprovada:
    'Não vale como documento final — parece protocolo, proposta, rascunho ou laudo reprovado',
  indeferido:
    'Não vale como documento final — parece protocolo, proposta, rascunho ou laudo reprovado',
  indeferida:
    'Não vale como documento final — parece protocolo, proposta, rascunho ou laudo reprovado',
  'nao aprovado':
    'Não vale como documento final — parece protocolo, proposta, rascunho ou laudo reprovado',
  'nao conforme':
    'Não vale como documento final — parece protocolo, proposta, rascunho ou laudo reprovado',
  confianca_baixa: 'Não tenho certeza desta classificação — confira o documento',
  sem_item_correspondente: 'Não encontrei um item do checklist para este documento',
  aso_dado_sensivel: 'ASO — dado sensível de saúde, só a RT decide',
  ilegivel: 'Não consegui ler o texto deste documento — confira se está legível',
  imagem_sem_leitura_local: 'É uma imagem — só consigo ler PDF com texto. Confira o arquivo',
  documento_word_sem_leitura_local:
    'É um documento Word — ainda não consigo ler .docx. Confira o arquivo',
};

function rotuloMotivo(motivo: string): string {
  return MOTIVO_LABEL[motivo] ?? motivo;
}

function rotuloClassificacao(chave: string | null): string {
  if (!chave) return 'Sem item correspondente';
  // Título CAT_DOCS, senão título do extra por ramo (Rodada 8), senão
  // a própria chave — nunca devolve chave crua de extra conhecido.
  return rotuloChecklistSetor(chave);
}

function rotuloDecisao(decisao: string): string {
  if (decisao === 'marcarTem') return 'Marcar Tem';
  if (decisao === 'semItem') return 'Sem item';
  return 'A revisar';
}

/** Certeza da leitura em linguagem da RT (auditoria de UX, A7/C3) —
 *  nunca o número ("Confiança 85%") nem o limiar interno. */
function formatConfianca(confianca: number | null | undefined): string | null {
  return rotuloConfianca(confianca);
}

interface RevisaoClassificacaoPageProps {
  revisoes: RevisaoClassificacao[];
  anexos: Anexo[];
  estabs: Estab[];
  checklistSetor: ChecklistSetor[];
  onDecidirRevisao: (id: string, aceitar: boolean, itemKey?: string) => Promise<void>;
  /** Rodada 8: confirma um extra por ramo 'a_conferir' (vira 'confirmado'). */
  onConfirmarExtra?: (id: string) => Promise<void>;
  /** Base ampliada — Implementação B (§58): cria um extra por ramo
   *  (sempre nasce 'a_conferir'). */
  onCriarExtra?: (input: ChecklistSetorInput) => Promise<void>;
  /** Achado 5: o nome do cliente em cada revisão abre a ficha dele na
   *  aba checklist (a aba pertinente à revisão). */
  onOpenClient?: (
    estabId: string,
    initialTab?: 'anexos' | 'checklist' | 'visitas'
  ) => void;
}

export function RevisaoClassificacaoPage({
  revisoes,
  anexos,
  estabs,
  checklistSetor,
  onDecidirRevisao,
  onConfirmarExtra,
  onCriarExtra,
  onOpenClient,
}: RevisaoClassificacaoPageProps) {
  const [decidingId, setDecidingId] = useState<string | null>(null);
  const [confirmandoExtraId, setConfirmandoExtraId] = useState<string | null>(null);
  const [criandoExtra, setCriandoExtra] = useState(false);
  const [extraSegmento, setExtraSegmento] = useState('');
  const [extraChave, setExtraChave] = useState('');
  const [extraNorma, setExtraNorma] = useState('');
  const [itemEscolhido, setItemEscolhido] = useState<Record<string, string>>({});
  const [calibracao, setCalibracao] = useState<ResultadoCalibracao | null>(null);
  const [rodandoCalibracao, setRodandoCalibracao] = useState(false);
  const [mostrarCalibracao, setMostrarCalibracao] = useState(false);

  const anexoById = useMemo(() => new Map(anexos.map((a) => [a.id, a])), [anexos]);
  const estabById = useMemo(() => new Map(estabs.map((e) => [e.id, e])), [estabs]);
  const casoCalibracaoById = useMemo(
    () => new Map(CASOS_CALIBRACAO.map((c) => [c.id, c])),
    []
  );

  // Fila: mais antigas primeiro. Histórico: decididas mais recentes primeiro.
  const pendentes = useMemo(
    () =>
      revisoes
        .filter((r) => r.status === 'pendente')
        .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm)),
    [revisoes]
  );
  const decididas = useMemo(
    () =>
      revisoes
        .filter((r) => r.status !== 'pendente')
        .sort((a, b) =>
          (b.decididoEm ?? b.criadoEm).localeCompare(a.decididoEm ?? a.criadoEm)
        ),
    [revisoes]
  );

  const handleDecidir = async (id: string, aceitar: boolean, itemKey?: string) => {
    if (decidingId) return;
    setDecidingId(id);
    try {
      await onDecidirRevisao(id, aceitar, itemKey);
    } finally {
      setDecidingId(null);
    }
  };

  const handleConfirmarExtra = async (id: string) => {
    if (confirmandoExtraId || !onConfirmarExtra) return;
    setConfirmandoExtraId(id);
    try {
      await onConfirmarExtra(id);
    } finally {
      setConfirmandoExtraId(null);
    }
  };

  // Base ampliada — Implementação B (§58): criar um extra por ramo. O
  // extra nasce 'a_conferir'; o formulário limpa depois de criado. A
  // validação de conteúdo (segmento/chave vazios, duplicata) é do
  // repositório — aqui só não se envia duas vezes.
  const handleCriarExtra = async () => {
    if (criandoExtra || !onCriarExtra) return;
    setCriandoExtra(true);
    try {
      await onCriarExtra({
        segmento: extraSegmento,
        checklistKey: extraChave,
        normaSlug: extraNorma || null,
      });
      setExtraSegmento('');
      setExtraChave('');
      setExtraNorma('');
    } finally {
      setCriandoExtra(false);
    }
  };

  const handleRodarCalibracao = () => {
    if (rodandoCalibracao) return;
    setRodandoCalibracao(true);
    try {
      setCalibracao(avaliarCalibracao());
    } finally {
      setRodandoCalibracao(false);
    }
  };

  const renderClassificacaoEsperada = (detalhe: DetalheCalibracao, lado: 'esperado' | 'obtido') => {
    const fonte = lado === 'esperado' ? detalhe.esperado : detalhe.obtido;
    return (
      <span>
        {rotuloDecisao(fonte.decisao)}
        {' — '}
        {rotuloClassificacao(fonte.chaveSugerida)}
        {lado === 'obtido' && fonte.decisao !== 'marcarTem' && (
          <span className="block text-xs text-[#8C7B6E] mt-0.5">
            {rotuloMotivo(detalhe.obtido.motivo)}
          </span>
        )}
      </span>
    );
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-1.5">
        <h1 className="text-3xl font-semibold text-[#1B3A2E]">A revisar</h1>
        <p className="text-sm text-[#6E5E52] leading-relaxed">
          O sistema leu este documento e não tem certeza de onde ele vai. Confira
          e decida: aceitar (o documento conta como entregue) ou rejeitar (não
          conta).
        </p>
      </div>

      {/* Pendentes */}
      <section aria-label="Revisões pendentes" className="space-y-4">
        <h2 className="text-xl font-semibold text-[#1B3A2E]">
          Pendentes ({pendentes.length})
        </h2>

        {pendentes.length === 0 ? (
          <div className="p-8 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] text-center space-y-2">
            <p className="text-sm font-medium text-[#1B3A2E]">
              Nenhuma revisão pendente.
            </p>
            <p className="text-xs text-[#8C7B6E]">
              Os documentos classificados automaticamente já marcaram o checklist — ou
              nenhum anexo foi classificado ainda.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendentes.map((revisao) => {
              const cliente = estabById.get(revisao.estabId);
              const anexo = revisao.anexoId ? anexoById.get(revisao.anexoId) : null;
              const confianca = formatConfianca(revisao.confianca);
              const semSugestao = !revisao.classificacaoSugerida;
              const escolhido = itemEscolhido[revisao.id] ?? '';
              const isDeciding = decidingId === revisao.id;

              return (
                <article
                  key={revisao.id}
                  className="p-4 sm:p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      {cliente && onOpenClient ? (
                        <button
                          type="button"
                          onClick={() => onOpenClient(cliente.id, 'checklist')}
                          title={`Abrir checklist de ${cliente.nome}`}
                          className="text-lg font-semibold text-[#1A1A18] hover:text-[#1B3A2E] hover:underline"
                        >
                          {cliente.nome}
                        </button>
                      ) : (
                        <h3 className="text-lg font-semibold text-[#1A1A18]">
                          {cliente?.nome ?? 'Cliente não localizado'}
                        </h3>
                      )}
                      <p className="text-xs text-[#8C7B6E] truncate">
                        {anexo ? anexo.nome : 'Documento sem arquivo vinculado'}
                      </p>
                    </div>
                    <span className="text-xs tabular-nums text-[#8C7B6E] shrink-0">
                      {formatDateTimeBR(revisao.criadoEm)}
                    </span>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <div>
                      <dt className="text-xs text-[#8C7B6E]">Classificação sugerida</dt>
                      <dd className="font-medium text-[#1A1A18]">
                        {rotuloClassificacao(revisao.classificacaoSugerida)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#8C7B6E]">Certeza da leitura</dt>
                      <dd className="font-medium text-[#1A1A18] tabular-nums">
                        {confianca ?? '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#8C7B6E]">Motivo</dt>
                      <dd className="text-[#1A1A18]">{rotuloMotivo(revisao.motivo)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#8C7B6E]">Fonte da leitura</dt>
                      <dd className="text-[#1A1A18]">
                        {revisao.fonteLeitura === 'gemini'
                          ? 'Gemini (IA)'
                          : 'Leitura local (PDF com texto)'}
                      </dd>
                    </div>
                  </dl>

                  {revisao.trechoLido && (
                    <blockquote className="p-3 rounded-md bg-[#FAF7F1] border-l-4 border-[#CDA08C] text-sm text-[#4A433D] leading-relaxed whitespace-pre-wrap break-words">
                      {revisao.trechoLido}
                    </blockquote>
                  )}

                  {semSugestao && (
                    <div className="space-y-1.5">
                      <label
                        htmlFor={`revisao-item-${revisao.id}`}
                        className="text-xs font-medium text-[#1B3A2E]"
                      >
                        Nenhum item sugerido — escolha o item do checklist antes de aceitar:
                      </label>
                      <select
                        id={`revisao-item-${revisao.id}`}
                        value={escolhido}
                        disabled={isDeciding}
                        onChange={(e) =>
                          setItemEscolhido((prev) => ({
                            ...prev,
                            [revisao.id]: e.target.value,
                          }))
                        }
                        className="w-full sm:max-w-md px-2.5 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] disabled:opacity-50"
                      >
                        <option value="">Escolher item do checklist…</option>
                        {CAT_DOCS.map((doc) => (
                          <option key={doc.key} value={doc.key}>
                            {doc.titulo}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isDeciding || (semSugestao && !escolhido)}
                      onClick={() =>
                        void handleDecidir(
                          revisao.id,
                          true,
                          semSugestao ? escolhido : undefined
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Aceitar — marcar Tem (confirmado pela RT)</span>
                    </button>
                    <button
                      type="button"
                      disabled={isDeciding}
                      onClick={() => void handleDecidir(revisao.id, false)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[#CDA08C] text-[#5C4F44] hover:bg-[#EFE4D6] transition-colors disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Rejeitar</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Decididas */}
      <section aria-label="Revisões decididas" className="space-y-4">
        <h2 className="text-xl font-semibold text-[#1B3A2E]">
          Decididas ({decididas.length})
        </h2>

        {decididas.length === 0 ? (
          <p className="text-sm text-[#8C7B6E]">
            Nenhuma revisão decidida ainda — o histórico aparece aqui.
          </p>
        ) : (
          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
            {decididas.map((revisao) => {
              const cliente = estabById.get(revisao.estabId);
              const anexo = revisao.anexoId ? anexoById.get(revisao.anexoId) : null;
              const aceita = revisao.status === 'aceito';
              return (
                <div key={revisao.id} className="p-4 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-medium ${
                        aceita
                          ? 'bg-[#4A7A60] text-[#FAF7F1]'
                          : 'bg-[#F6ECE6] text-[#8A5641]'
                      }`}
                    >
                      {aceita ? 'Aceita' : 'Rejeitada'}
                    </span>
                    {cliente && onOpenClient ? (
                      <button
                        type="button"
                        onClick={() => onOpenClient(cliente.id, 'checklist')}
                        title={`Abrir checklist de ${cliente.nome}`}
                        className="text-sm font-semibold text-[#1A1A18] hover:text-[#1B3A2E] hover:underline"
                      >
                        {cliente.nome}
                      </button>
                    ) : (
                      <span className="text-sm font-semibold text-[#1A1A18]">
                        {cliente?.nome ?? 'Cliente não localizado'}
                      </span>
                    )}
                    <span className="text-xs text-[#8C7B6E] truncate">
                      {anexo ? anexo.nome : 'Documento sem arquivo vinculado'}
                    </span>
                  </div>
                  <p className="text-xs text-[#6E5E52]">
                    {rotuloClassificacao(revisao.classificacaoSugerida)}
                    {' · '}
                    {rotuloMotivo(revisao.motivo)}
                  </p>
                  <p className="text-xs text-[#8C7B6E]">
                    Decidido por {revisao.decididoPor ?? '—'} em{' '}
                    {formatDateTimeBR(revisao.decididoEm)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Calibração da leitura — área de testes, fora do caminho de trabalho
          da RT (auditoria de UX, A7/C3): só aparece atrás de um link discreto. */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => setMostrarCalibracao((v) => !v)}
          aria-expanded={mostrarCalibracao}
          className="inline-flex items-center gap-1.5 text-xs text-[#8C7B6E] hover:text-[#1B3A2E] transition-colors"
        >
          <FlaskConical className="w-3.5 h-3.5" />
          <span>
            {mostrarCalibracao
              ? 'Ocultar calibração da leitura'
              : 'Calibração da leitura (área de testes)'}
          </span>
        </button>

        {mostrarCalibracao && (
          <section
            aria-label="Calibração da leitura"
            className="mt-3 space-y-4 p-4 sm:p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC]"
          >
        <div className="flex items-start gap-3">
          <div className="p-2 rounded bg-[#EFE4D6]/70 text-[#1B3A2E] shrink-0">
            <FlaskConical className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-[#1B3A2E]">
              Calibração da leitura
            </h2>
            <p className="text-sm text-[#6E5E52] leading-relaxed">
              Conjunto de documentos fictícios para calibrar a classificação. Meta:
              nenhum documento marcado como entregue por engano — meta, não
              garantia. ({CASOS_CALIBRACAO.length} casos fictícios, nenhum dado
              real de cliente.)
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={rodandoCalibracao}
          onClick={handleRodarCalibracao}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors disabled:opacity-50"
        >
          <FlaskConical className="w-3.5 h-3.5" />
          <span>{calibracao ? 'Rodar calibração novamente' : 'Rodar calibração'}</span>
        </button>

        {calibracao && (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-[#1B3A2E] tabular-nums">
              {calibracao.acertos}/{calibracao.total} corretos ·{' '}
              {pluralizar(
                calibracao.falsosPositivos,
                'documento marcado como entregue por engano',
                'documentos marcados como entregue por engano'
              )}
            </p>
            <div className="overflow-x-auto rounded-md border border-[#E8D5CC]">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#EFE4D6]/60 text-left text-xs text-[#5C4F44]">
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Caso
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Esperado
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Obtido
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Resultado
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8D5CC]">
                  {calibracao.detalhes.map((detalhe) => {
                    const caso = casoCalibracaoById.get(detalhe.id);
                    return (
                      <tr key={detalhe.id} className="align-top">
                        <td className="px-3 py-2">
                          <span className="font-medium text-[#1A1A18]">{detalhe.id}</span>
                          {caso && (
                            <span className="block text-xs text-[#8C7B6E] mt-0.5">
                              {caso.descricao}
                            </span>
                          )}
                          {detalhe.falsoPositivo && (
                            <span className="inline-block mt-1 px-2 py-0.5 rounded text-xs font-medium bg-[#F7E8E6] text-[#8F2D2D]">
                              Marcado por engano
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-[#1A1A18]">
                          {renderClassificacaoEsperada(detalhe, 'esperado')}
                        </td>
                        <td className="px-3 py-2 text-[#1A1A18]">
                          {renderClassificacaoEsperada(detalhe, 'obtido')}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-medium ${
                              detalhe.acertou
                                ? 'bg-[#4A7A60] text-[#FAF7F1]'
                                : 'bg-[#F7E8E6] text-[#8F2D2D]'
                            }`}
                          >
                            {detalhe.acertou ? 'Acerto' : 'Erro'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
          </section>
        )}
      </div>

      {/* Extras por ramo (checklist_setor) */}
      <section aria-label="Extras por ramo" className="space-y-4">
        <h2 className="text-xl font-semibold text-[#1B3A2E] flex items-center gap-2">
          <ListChecks className="w-4 h-4 text-[#B07A63]" />
          <span>Extras por ramo</span>
        </h2>
        <p className="text-sm text-[#6E5E52] leading-relaxed">
          Extras por ramo só entram após conferência da norma na fonte oficial e
          começam como &lsquo;a conferir&rsquo;.
        </p>

        {checklistSetor.length === 0 ? (
          <p className="text-sm text-[#8C7B6E]">
            Nenhum extra por ramo cadastrado ainda.
          </p>
        ) : (
          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
            {checklistSetor.map((extra) => (
              <div
                key={extra.id}
                className="p-4 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1A1A18]">
                    {rotuloClassificacao(extra.checklistKey)}
                  </p>
                  <p className="text-xs text-[#8C7B6E]">
                    {extra.segmento}
                    {extra.normaSlug
                      ? ` · norma: ${formatarNomeNorma(extra.normaSlug)}`
                      : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {extra.status === 'a_conferir' && onConfirmarExtra && (
                    <button
                      type="button"
                      onClick={() => void handleConfirmarExtra(extra.id)}
                      disabled={confirmandoExtraId === extra.id}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#4A7A60] text-[#FAF7F1] text-xs font-medium hover:bg-[#3E6A52] disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Confirmar
                    </button>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-medium ${
                      extra.status === 'confirmado'
                        ? 'bg-[#4A7A60] text-[#FAF7F1]'
                        : 'bg-[#F6ECE6] text-[#8A5641]'
                    }`}
                  >
                    {extra.status === 'confirmado' ? 'Confirmado' : 'A conferir'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Base ampliada — Implementação B (§58): criar um extra por ramo.
            O extra nasce 'a_conferir' e só vira 'confirmado' pelo botão
            Confirmar acima. A chave é a identificação do item (ex.:
            plano_appcc); a norma é o slug no monitor, quando houver. */}
        {onCriarExtra && (
          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-4 space-y-3">
            <p className="text-sm font-semibold text-[#1A1A18]">
              Adicionar extra por ramo
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block">
                <span className="text-xs text-[#8C7B6E]">Ramo (segmento)</span>
                <input
                  type="text"
                  value={extraSegmento}
                  onChange={(e) => setExtraSegmento(e.target.value)}
                  placeholder="Ex.: Indústria de alimentos (POA)"
                  className="mt-1 w-full px-2.5 py-1.5 rounded-md border border-[#E8D5CC] bg-white text-sm text-[#1A1A18] placeholder:text-[#B9A99B]"
                />
              </label>
              <label className="block">
                <span className="text-xs text-[#8C7B6E]">Chave do item</span>
                <input
                  type="text"
                  value={extraChave}
                  onChange={(e) => setExtraChave(e.target.value)}
                  placeholder="Ex.: plano_appcc"
                  className="mt-1 w-full px-2.5 py-1.5 rounded-md border border-[#E8D5CC] bg-white text-sm text-[#1A1A18] placeholder:text-[#B9A99B]"
                />
              </label>
              <label className="block">
                <span className="text-xs text-[#8C7B6E]">Norma (slug, opcional)</span>
                <input
                  type="text"
                  value={extraNorma}
                  onChange={(e) => setExtraNorma(e.target.value)}
                  placeholder="Ex.: rdc-anvisa-275-2002"
                  className="mt-1 w-full px-2.5 py-1.5 rounded-md border border-[#E8D5CC] bg-white text-sm text-[#1A1A18] placeholder:text-[#B9A99B]"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => void handleCriarExtra()}
              disabled={criandoExtra || !extraSegmento.trim() || !extraChave.trim()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#1B3A2E] text-[#FAF7F1] text-xs font-medium hover:bg-[#2F5240] disabled:opacity-50"
            >
              Adicionar extra (a conferir)
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
