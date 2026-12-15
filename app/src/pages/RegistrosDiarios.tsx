// Onda §76 frente A — registros diários estruturados F01/F04/F05
// (+ F18/F19/F20/F21 enxutos) dentro da página de Operação.
// Desenho para celular: faixa de 7 dias clicável (padrão §44),
// botões grandes, lançamento em poucos toques, responsável lembrado
// na sessão da tela. Fora do limite/recusa NÃO grava NC: entra na
// fila de propostas (§63) e só a confirmação da RT cria o registro.
import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Printer } from 'lucide-react';
import {
  OPERACAO_TIPO_LABEL,
  type Estab,
  type OperacaoRegistro,
  type OperacaoRegistroInput,
  type OperacaoTipo,
} from '../types/domain';
import { dadoNumero, dadoTexto } from '../services/operacaoLogic';
import {
  AVALIACAO_LABEL,
  COLUNAS_FORMULARIO,
  FORMULARIO_CODIGO,
  PRESETS_LIMITE,
  CONTEXTO_NC_LABEL,
  DESTINO_NC_LABEL,
  avaliarTemperatura,
  destinoPadraoNc,
  filaPropostasNc,
  lerAgendaF01,
  momentosEsperadosF01,
  formatarTemp,
  gerarCsvFormulario,
  lerLimite,
  limitePronto,
  montarDadosTemperatura,
  montarDecisaoPropostaNc,
  recalcularAvaliacao,
  registrosDoDia,
  registrosDoMes,
  rotuloLimite,
  type AvaliacaoTemperatura,
  type ContextoNc,
} from '../services/registrosLogic';
import { gerarFaixaDias } from '../services/interacaoPlanilhas';
import { formatDateBR, toISODateLocal } from '../utils/date';
import { QrEquipamentoEtiqueta } from '../components/QrEquipamentoEtiqueta';

type AbaRegistro =
  | 'registro-temperatura'
  | 'registro-recebimento'
  | 'registro-higienizacao'
  | 'registro-estoque'
  | 'registro-expedicao'
  | 'registro-maos'
  | 'registro-potabilidade'
  | 'equipamentos'
  | 'fila-nc';

const ABAS: Array<{ id: AbaRegistro; rotulo: string }> = [
  { id: 'registro-temperatura', rotulo: 'F01 Temperatura' },
  { id: 'registro-recebimento', rotulo: 'F04 Recebimento' },
  { id: 'registro-higienizacao', rotulo: 'F05 Higienização' },
  { id: 'registro-estoque', rotulo: 'F18 Estoque' },
  { id: 'registro-expedicao', rotulo: 'F19 Expedição' },
  { id: 'registro-maos', rotulo: 'F20 Mãos' },
  { id: 'registro-potabilidade', rotulo: 'F21 Potabilidade' },
  { id: 'equipamentos', rotulo: 'Equipamentos' },
  { id: 'fila-nc', rotulo: 'NC propostas' },
];

const TIPOS_EQUIPAMENTO = ['câmara fria', 'freezer', 'geladeira', 'estufa/balcão quente', 'balcão refrigerado', 'outro'];

const inputCls = 'mt-1 w-full rounded-lg border border-[#D8D2C4] px-3 py-2.5 text-base';
const btnGrande = 'rounded-lg px-4 py-3 text-base font-medium min-h-[48px]';

function chipAvaliacao(avaliacao: AvaliacaoTemperatura) {
  const cls =
    avaliacao === 'conforme'
      ? 'bg-emerald-100 text-emerald-900'
      : avaliacao === 'nao-conforme'
        ? 'bg-red-100 text-red-900'
        : 'bg-amber-100 text-amber-900';
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`}>
      {AVALIACAO_LABEL[avaliacao]}
    </span>
  );
}

interface Props {
  operacao: OperacaoRegistro[];
  estabs: Estab[];
  onCreate: (input: OperacaoRegistroInput) => Promise<void>;
  onUpdate: (id: string, patch: Partial<OperacaoRegistroInput>) => Promise<void>;
}

export function RegistrosDiarios({ operacao, estabs, onCreate, onUpdate }: Props) {
  const hoje = toISODateLocal(new Date());
  const [aba, setAba] = useState<AbaRegistro>('registro-temperatura');
  const [clienteId, setClienteId] = useState('');
  const [dia, setDia] = useState(hoje);
  const [responsavel, setResponsavel] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [mesExport, setMesExport] = useState(hoje.slice(0, 7));
  // §80: contexto da NC (fiscal → RNC formal; assessoria → aviso).
  const [contextoNc, setContextoNc] = useState<ContextoNc>('assessoria');
  const [formExport, setFormExport] = useState<OperacaoTipo>('registro-temperatura');
  // §104 contingência papel: formulário em branco p/ preencher à mão
  // (sem sistema/sem energia na visita) — linhas vazias na impressão.
  const [impressaoEmBranco, setImpressaoEmBranco] = useState(false);
  const imprimirEmBranco = () => {
    setImpressaoEmBranco(true);
    window.setTimeout(() => {
      window.print();
      setImpressaoEmBranco(false);
    }, 50);
  };

  const faixa = useMemo(() => gerarFaixaDias(new Date()), []);
  const fila = useMemo(
    () => filaPropostasNc(operacao).filter((p) => !clienteId || p.estabId === clienteId),
    [operacao, clienteId]
  );
  const equipamentos = useMemo(
    () =>
      operacao.filter(
        (r) => r.tipo === 'equipamento' && r.ativo && (!clienteId || r.estabId === clienteId)
      ),
    [operacao, clienteId]
  );
  const nomeCliente = (id: string | null) =>
    id ? (estabs.find((e) => e.id === id)?.nome ?? 'Cliente') : 'Sem cliente (RT)';

  const executar = async (fn: () => Promise<void>) => {
    setSalvando(true);
    setErro(null);
    try {
      await fn();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível salvar.');
    } finally {
      setSalvando(false);
    }
  };

  const baixarCsv = () => {
    const csv = gerarCsvFormulario(operacao, formExport, mesExport, clienteId || undefined);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${FORMULARIO_CODIGO[formExport] ?? 'registro'}-${mesExport}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const linhasImpressao = registrosDoMes(operacao, formExport, mesExport, clienteId || undefined);
  const colunasImpressao = COLUNAS_FORMULARIO[formExport] ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={clienteId}
          onChange={(e) => setClienteId(e.target.value)}
          className="rounded-lg border border-[#D8D2C4] bg-white px-3 py-2.5 text-base"
          aria-label="Cliente dos registros"
        >
          <option value="">Todos os clientes</option>
          {estabs
            .filter((e) => !e.arquivado)
            .map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
        </select>
        <label className="text-sm">
          <span className="sr-only">Responsável pelo preenchimento</span>
          <input
            value={responsavel}
            onChange={(e) => setResponsavel(e.target.value)}
            placeholder="Quem está registrando"
            className="rounded-lg border border-[#D8D2C4] px-3 py-2.5 text-base"
          />
        </label>
      </div>

      {/* Faixa de 7 dias clicável (padrão §44) */}
      <div className="grid grid-cols-7 gap-1" role="tablist" aria-label="Dia do registro">
        {faixa.map((d) => (
          <button
            key={d.iso}
            type="button"
            onClick={() => setDia(d.iso)}
            className={`rounded-lg px-1 py-2.5 text-center min-h-[52px] ${
              dia === d.iso
                ? 'bg-[#1B3A2E] text-white'
                : 'bg-white text-[#1B3A2E] border border-[#D8D2C4]'
            }`}
          >
            <span className="block text-xs">{d.diaSemana}</span>
            <span className="block text-base font-semibold">{d.dia}</span>
            {d.ehHoje && <span className="block text-[10px] font-bold">HOJE</span>}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {ABAS.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setAba(a.id)}
            className={`rounded-full px-3 py-2 text-sm font-medium min-h-[44px] ${
              aba === a.id
                ? 'bg-[#1B3A2E] text-white'
                : 'bg-white text-[#1B3A2E] border border-[#D8D2C4]'
            }`}
          >
            {a.rotulo}
            {a.id === 'fila-nc' && fila.length > 0 ? ` (${fila.length})` : ''}
          </button>
        ))}
      </div>

      {erro && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
          {erro}
        </div>
      )}

      {aba === 'registro-temperatura' && (
        <F01Temperatura
          equipamentos={equipamentos}
          operacao={operacao}
          dia={dia}
          clienteId={clienteId}
          responsavel={responsavel}
          salvando={salvando}
          executar={executar}
          onCreate={onCreate}
          onUpdate={onUpdate}
          nomeCliente={nomeCliente}
          irEquipamentos={() => setAba('equipamentos')}
        />
      )}
      {aba === 'registro-recebimento' && (
        <F04Recebimento
          operacao={operacao}
          dia={dia}
          clienteId={clienteId}
          responsavel={responsavel}
          salvando={salvando}
          executar={executar}
          onCreate={onCreate}
        />
      )}
      {aba === 'registro-higienizacao' && (
        <FormularioSimples
          tipo="registro-higienizacao"
          operacao={operacao}
          dia={dia}
          clienteId={clienteId}
          responsavel={responsavel}
          salvando={salvando}
          executar={executar}
          onCreate={onCreate}
          campos={[
            { chave: 'areaEquipamento', rotulo: 'Área/equipamento', opcoes: equipamentos.map((e) => e.titulo) },
            { chave: 'produtoSaneante', rotulo: 'Produto/saneante' },
            { chave: 'concentracao', rotulo: 'Concentração/diluição (conforme rótulo)' },
          ]}
          verificacao
        />
      )}
      {aba === 'registro-estoque' && (
        <FormularioSimples
          tipo="registro-estoque"
          operacao={operacao}
          dia={dia}
          clienteId={clienteId}
          responsavel={responsavel}
          salvando={salvando}
          executar={executar}
          onCreate={onCreate}
          campos={[
            { chave: 'produto', rotulo: 'Produto' },
            { chave: 'quantidade', rotulo: 'Quantidade', numero: true },
            { chave: 'unidade', rotulo: 'Unidade (pacotes, kg, caixas)' },
            { chave: 'local', rotulo: 'Local de estocagem' },
            { chave: 'validade', rotulo: 'Validade mais próxima', data: true },
          ]}
        />
      )}
      {aba === 'registro-expedicao' && (
        <FormularioSimples
          tipo="registro-expedicao"
          operacao={operacao}
          dia={dia}
          clienteId={clienteId}
          responsavel={responsavel}
          salvando={salvando}
          executar={executar}
          onCreate={onCreate}
          campos={[
            { chave: 'produto', rotulo: 'Produto' },
            { chave: 'lote', rotulo: 'Lote' },
            { chave: 'destino', rotulo: 'Destino/cliente' },
            { chave: 'temperaturaSaida', rotulo: 'Temperatura na saída (°C)', numero: true },
          ]}
          decisaoExpedicao
        />
      )}
      {aba === 'registro-maos' && (
        <FormularioSimples
          tipo="registro-maos"
          operacao={operacao}
          dia={dia}
          clienteId={clienteId}
          responsavel={responsavel}
          salvando={salvando}
          executar={executar}
          onCreate={onCreate}
          campos={[{ chave: 'setor', rotulo: 'Setor' }]}
          verificacao
        />
      )}
      {aba === 'registro-potabilidade' && (
        <FormularioSimples
          tipo="registro-potabilidade"
          operacao={operacao}
          dia={dia}
          clienteId={clienteId}
          responsavel={responsavel}
          salvando={salvando}
          executar={executar}
          onCreate={onCreate}
          campos={[
            { chave: 'ponto', rotulo: 'Ponto de coleta' },
            { chave: 'laudoRef', rotulo: 'Laudo/referência (nº, laboratório)' },
          ]}
          resultadoPotabilidade
        />
      )}
      {aba === 'equipamentos' && (
        <Equipamentos
          operacao={operacao}
          estabs={estabs}
          clienteId={clienteId}
          salvando={salvando}
          executar={executar}
          onCreate={onCreate}
          onUpdate={onUpdate}
          nomeCliente={nomeCliente}
        />
      )}
      {aba === 'fila-nc' && (
        <section className="space-y-2">
          <p className="text-sm text-[#5C554D]">
            Lançamento fora do limite, recusa ou reprovação vira proposta aqui — nenhuma NC é
            gravada sozinha. O destino depende do seu papel (§80): fiscal/inspeção oficial vira
            RNC formal; visita/assessoria vira aviso/conversa. Descartar registra a decisão.
          </p>
          <label className="block text-sm">
            <span className="font-medium">Seu papel neste caso</span>
            <select
              value={contextoNc}
              onChange={(e) => setContextoNc(e.target.value as ContextoNc)}
              className={inputCls}
            >
              {(Object.keys(CONTEXTO_NC_LABEL) as ContextoNc[]).map((c) => (
                <option key={c} value={c}>
                  {CONTEXTO_NC_LABEL[c]} → {DESTINO_NC_LABEL[destinoPadraoNc(c)]}
                </option>
              ))}
            </select>
          </label>
          {fila.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[#D8D2C4] bg-white p-4 text-sm text-[#5C554D]">
              Nenhuma NC proposta aguardando decisão.
            </p>
          ) : (
            fila.map((p) => (
              <div key={p.origemId} className="rounded-lg border border-amber-300 bg-amber-50 p-3">
                <p className="flex items-start gap-2 text-sm text-amber-950">
                  <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                  <span>
                    <strong>{nomeCliente(p.estabId)}</strong> — {p.descricao}
                  </span>
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={salvando}
                    onClick={() =>
                      void executar(() =>
                        onCreate(
                          montarDecisaoPropostaNc(p, 'confirmada', responsavel, hoje, undefined, contextoNc)
                        )
                      )
                    }
                    className={`${btnGrande} bg-[#1B3A2E] text-white disabled:opacity-60`}
                  >
                    Confirmar — {DESTINO_NC_LABEL[destinoPadraoNc(contextoNc)]}
                  </button>
                  <button
                    type="button"
                    disabled={salvando}
                    onClick={() =>
                      void executar(() =>
                        onCreate(
                          montarDecisaoPropostaNc(p, 'descartada', responsavel, hoje, undefined, contextoNc)
                        )
                      )
                    }
                    className={`${btnGrande} border border-[#D8D2C4] bg-white disabled:opacity-60`}
                  >
                    Descartar
                  </button>
                </div>
              </div>
            ))
          )}
          <DecisoesNc operacao={operacao} clienteId={clienteId} nomeCliente={nomeCliente} />
        </section>
      )}

      {/* Exportação/impressão do formulário do mês */}
      <section className="rounded-lg border border-[#E3DCCB] bg-white p-3">
        <h3 className="text-sm font-semibold text-[#1B3A2E]">Formulário do mês</h3>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <label className="text-sm">
            <span className="font-medium">Formulário</span>
            <select
              value={formExport}
              onChange={(e) => setFormExport(e.target.value as OperacaoTipo)}
              className={inputCls}
            >
              {(Object.keys(COLUNAS_FORMULARIO) as OperacaoTipo[]).map((t) => (
                <option key={t} value={t}>
                  {OPERACAO_TIPO_LABEL[t]}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="font-medium">Mês</span>
            <input
              type="month"
              value={mesExport}
              onChange={(e) => setMesExport(e.target.value)}
              className={inputCls}
            />
          </label>
          <button
            type="button"
            onClick={baixarCsv}
            className={`${btnGrande} flex items-center gap-2 border border-[#1B3A2E] text-[#1B3A2E]`}
          >
            <Download size={18} /> CSV ({linhasImpressao.length})
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className={`${btnGrande} flex items-center gap-2 border border-[#1B3A2E] text-[#1B3A2E]`}
          >
            <Printer size={18} /> Imprimir
          </button>
          <button
            type="button"
            onClick={imprimirEmBranco}
            className={`${btnGrande} flex items-center gap-2 border border-[#1B3A2E] text-[#1B3A2E]`}
            title="Contingência papel: mesmo formulário com linhas vazias p/ preencher à mão e transcrever depois"
          >
            <Printer size={18} /> Imprimir em branco (contingência)
          </button>
        </div>
        <p className="mt-1 text-xs text-[#5C554D]">
          Respeita o filtro de cliente acima. A impressão sai só com a tabela do formulário.
          Em branco = contingência papel (preencher à mão e transcrever no sistema depois).
        </p>
      </section>

      {/* Visão imprimível (@media print em index.css) */}
      <div id="formulario-impressao" className="hidden print:block">
        <h2>
          {OPERACAO_TIPO_LABEL[formExport]} — {mesExport}
          {clienteId ? ` — ${nomeCliente(clienteId)}` : ''}
          {impressaoEmBranco ? ' — CONTINGÊNCIA PAPEL (preencher à mão)' : ''}
        </h2>
        {impressaoEmBranco && (
          <p>
            Estabelecimento: ________________________________________ Mês/ano:
            __________ Responsável pelo preenchimento: ______________________
          </p>
        )}
        <table>
          <thead>
            <tr>
              {colunasImpressao.map((c) => (
                <th key={c.chave}>{c.rotulo}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {impressaoEmBranco &&
              Array.from({ length: 25 }, (_, i) => (
                <tr key={`branco-${i}`}>
                  {colunasImpressao.map((c) => (
                    <td key={c.chave} style={{ height: '22px' }} />
                  ))}
                </tr>
              ))}
            {!impressaoEmBranco &&
              linhasImpressao.map((r) => (
              <tr key={r.id}>
                {colunasImpressao.map((c) => (
                  <td key={c.chave}>
                    {c.formatar ? c.formatar(r) : (dadoTexto(r.dados, c.chave) ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p>Verificação da RT: ______________________________ Data: ____/____/________</p>
      </div>
    </div>
  );
}

function DecisoesNc({
  operacao,
  clienteId,
  nomeCliente,
}: {
  operacao: OperacaoRegistro[];
  clienteId: string;
  nomeCliente: (id: string | null) => string;
}) {
  const decisoes = operacao
    .filter((r) => r.tipo === 'proposta-nc' && r.ativo && (!clienteId || r.estabId === clienteId))
    .slice(0, 10);
  if (decisoes.length === 0) return null;
  return (
    <div className="pt-2">
      <h3 className="text-sm font-semibold text-[#1B3A2E]">Decisões recentes</h3>
      <ul className="mt-1 space-y-1 text-sm text-[#3E3831]">
        {decisoes.map((r) => (
          <li key={r.id} className="flex items-start gap-1">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#1B3A2E]" />
            <span>
              <strong>{nomeCliente(r.estabId)}</strong> — {dadoTexto(r.dados, 'descricao')}{' '}
              <em>
                ({dadoTexto(r.dados, 'destino') === 'rnc-formal'
                  ? 'RNC formal'
                  : dadoTexto(r.dados, 'destino') === 'aviso-assessoria'
                    ? 'aviso/assessoria'
                    : dadoTexto(r.dados, 'status')}{' '}
                por {dadoTexto(r.dados, 'decididoPor')} em{' '}
                {formatDateBR(dadoTexto(r.dados, 'decididoEm') ?? '')})
              </em>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// F01 — temperatura por equipamento
// ---------------------------------------------------------------------------

function F01Temperatura(props: {
  equipamentos: OperacaoRegistro[];
  operacao: OperacaoRegistro[];
  dia: string;
  clienteId: string;
  responsavel: string;
  salvando: boolean;
  executar: (fn: () => Promise<void>) => Promise<void>;
  onCreate: Props['onCreate'];
  onUpdate: Props['onUpdate'];
  nomeCliente: (id: string | null) => string;
  irEquipamentos: () => void;
}) {
  const [valores, setValores] = useState<Record<string, string>>({});
  const [editando, setEditando] = useState<Record<string, string>>({});
  const lancamentosDia = registrosDoDia(
    props.operacao,
    'registro-temperatura',
    props.dia,
    props.clienteId || undefined
  );

  if (props.equipamentos.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-[#D8D2C4] bg-white p-4 text-sm text-[#5C554D]">
        Nenhum equipamento cadastrado{props.clienteId ? ' para este cliente' : ''}.{' '}
        <button type="button" onClick={props.irEquipamentos} className="font-semibold underline">
          Cadastrar equipamento
        </button>{' '}
        (câmara, freezer, geladeira, estufa) com limite e fonte.
      </p>
    );
  }

  const registrar = (equip: OperacaoRegistro) => {
    const bruto = (valores[equip.id] ?? '').trim();
    const valor = Number(bruto.replace(',', '.'));
    if (!bruto || !Number.isFinite(valor)) return;
    const agora = new Date();
    const hora = `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`;
    void props.executar(async () => {
      await props.onCreate({
        estabId: equip.estabId,
        tipo: 'registro-temperatura',
        titulo: `F01 ${equip.titulo} ${formatDateBR(props.dia)} ${hora}`,
        dados: montarDadosTemperatura({
          equipamento: equip,
          data: props.dia,
          hora,
          valor,
          responsavel: props.responsavel,
        }),
        vencimento: null,
        ativo: true,
      });
      setValores((v) => ({ ...v, [equip.id]: '' }));
    });
  };

  const salvarEdicao = (lanc: OperacaoRegistro) => {
    const valor = Number((editando[lanc.id] ?? '').replace(',', '.'));
    if (!Number.isFinite(valor)) return;
    const dados: Record<string, unknown> = { ...lanc.dados, valor };
    dados['avaliacao'] = recalcularAvaliacao(dados);
    void props.executar(async () => {
      await props.onUpdate(lanc.id, { dados });
      setEditando((e) => {
        const copia = { ...e };
        delete copia[lanc.id];
        return copia;
      });
    });
  };

  return (
    <div className="space-y-3">
      {props.equipamentos.map((equip) => {
        const limite = lerLimite(equip.dados);
        const doEquip = lancamentosDia.filter(
          (r) => dadoTexto(r.dados, 'equipamentoId') === equip.id
        );
        const bruto = (valores[equip.id] ?? '').trim();
        const valorPreview = bruto ? Number(bruto.replace(',', '.')) : NaN;
        return (
          <section key={equip.id} className="rounded-lg border border-[#E3DCCB] bg-white p-3">
            <div className="flex flex-wrap items-baseline gap-2">
              <strong className="text-[#1B3A2E]">{equip.titulo}</strong>
              <span className="text-xs text-[#5C554D]">
                {props.nomeCliente(equip.estabId)}
                {dadoTexto(equip.dados, 'setor') ? ` · ${dadoTexto(equip.dados, 'setor')}` : ''}
              </span>
              <span className="ml-auto text-sm font-medium">{rotuloLimite(limite)}</span>
            </div>
            <p className="text-xs text-[#5C554D]">
              Meta F01: {lerAgendaF01(equip.dados).frequenciaDia}×/dia —{' '}
              {momentosEsperadosF01(lerAgendaF01(equip.dados)).join(' e ')} · hoje:{' '}
              {doEquip.length} lançamento(s)
            </p>
            <p className="text-xs text-[#5C554D]">
              {limitePronto(limite)
                ? `Fonte: ${limite.fonteLimite}`
                : 'Limite ainda não confirmado — lançamento entra como “Sem limite confirmado”, nunca Conforme. Confirme valor + fonte em Equipamentos.'}
            </p>
            <ul className="mt-2 space-y-1">
              {doEquip.map((lanc) => (
                <li key={lanc.id} className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="tabular-nums">{dadoTexto(lanc.dados, 'hora') ?? ''}</span>
                  {editando[lanc.id] !== undefined ? (
                    <>
                      <input
                        value={editando[lanc.id]}
                        onChange={(e) =>
                          setEditando((v) => ({ ...v, [lanc.id]: e.target.value }))
                        }
                        inputMode="decimal"
                        className="w-24 rounded-lg border border-[#D8D2C4] px-2 py-1.5 text-base"
                        aria-label="Corrigir temperatura"
                      />
                      <button
                        type="button"
                        disabled={props.salvando}
                        onClick={() => salvarEdicao(lanc)}
                        className="font-semibold text-[#1B3A2E] underline"
                      >
                        Salvar
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      title="Toque para corrigir o valor"
                      onClick={() =>
                        setEditando((v) => ({
                          ...v,
                          [lanc.id]: String(dadoNumero(lanc.dados, 'valor') ?? '').replace('.', ','),
                        }))
                      }
                      className="font-semibold tabular-nums underline decoration-dotted"
                    >
                      {formatarTemp(dadoNumero(lanc.dados, 'valor'))}
                    </button>
                  )}
                  {chipAvaliacao(
                    (dadoTexto(lanc.dados, 'avaliacao') as AvaliacaoTemperatura | null) ??
                      'sem-limite-confirmado'
                  )}
                  <span className="text-xs text-[#5C554D]">
                    {dadoTexto(lanc.dados, 'responsavel') ?? ''}
                  </span>
                </li>
              ))}
              {doEquip.length === 0 && (
                <li className="text-sm text-[#5C554D]">Sem lançamento neste dia.</li>
              )}
            </ul>
            <div className="mt-3 flex items-end gap-2">
              <label className="flex-1 text-sm">
                <span className="font-medium">Temperatura agora (°C)</span>
                <input
                  value={valores[equip.id] ?? ''}
                  onChange={(e) => setValores((v) => ({ ...v, [equip.id]: e.target.value }))}
                  inputMode="decimal"
                  placeholder="ex.: -19,5"
                  className={inputCls}
                />
              </label>
              {Number.isFinite(valorPreview) &&
                chipAvaliacao(avaliarTemperatura(valorPreview, limite))}
              <button
                type="button"
                disabled={props.salvando || !bruto}
                onClick={() => registrar(equip)}
                className={`${btnGrande} bg-[#1B3A2E] text-white disabled:opacity-60`}
              >
                Registrar
              </button>
            </div>
          </section>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Equipamentos (cadastro do F01)
// ---------------------------------------------------------------------------

function Equipamentos(props: {
  operacao: OperacaoRegistro[];
  estabs: Estab[];
  clienteId: string;
  salvando: boolean;
  executar: (fn: () => Promise<void>) => Promise<void>;
  onCreate: Props['onCreate'];
  onUpdate: Props['onUpdate'];
  nomeCliente: (id: string | null) => string;
}) {
  const [editando, setEditando] = useState<OperacaoRegistro | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [confirmado, setConfirmado] = useState(false);
  const [aberto, setAberto] = useState(false);
  const [qrAbertoId, setQrAbertoId] = useState<string | null>(null);

  const lista = props.operacao.filter(
    (r) => r.tipo === 'equipamento' && (!props.clienteId || r.estabId === props.clienteId)
  );

  const abrir = (r: OperacaoRegistro | null) => {
    setEditando(r);
    setConfirmado(r ? r.dados['limiteConfirmado'] === true : false);
    setForm({
      titulo: r?.titulo ?? '',
      estabId: r?.estabId ?? props.clienteId,
      tipoEquipamento: dadoTexto(r?.dados ?? {}, 'tipoEquipamento') ?? 'câmara fria',
      setor: dadoTexto(r?.dados ?? {}, 'setor') ?? '',
      limiteMin: dadoNumero(r?.dados ?? {}, 'limiteMin')?.toString().replace('.', ',') ?? '',
      limiteMax: dadoNumero(r?.dados ?? {}, 'limiteMax')?.toString().replace('.', ',') ?? '',
      limiteMinExclusivo: r?.dados['limiteMinExclusivo'] === true ? 'sim' : '',
      limiteMaxExclusivo: r?.dados['limiteMaxExclusivo'] === true ? 'sim' : '',
      fonteLimite: dadoTexto(r?.dados ?? {}, 'fonteLimite') ?? '',
      frequenciaDia: String(lerAgendaF01(r?.dados ?? {}).frequenciaDia),
      horarioEntrada: lerAgendaF01(r?.dados ?? {}).horarioEntrada,
      horarioSaida: lerAgendaF01(r?.dados ?? {}).horarioSaida,
    });
    setAberto(true);
  };

  const aplicarPreset = (presetId: string) => {
    const preset = PRESETS_LIMITE.find((p) => p.id === presetId);
    if (!preset) return;
    setConfirmado(false);
    setForm((f) => ({
      ...f,
      limiteMin: preset.limite.limiteMin?.toString().replace('.', ',') ?? '',
      limiteMax: preset.limite.limiteMax?.toString().replace('.', ',') ?? '',
      limiteMinExclusivo: preset.limite.limiteMinExclusivo ? 'sim' : '',
      limiteMaxExclusivo: preset.limite.limiteMaxExclusivo ? 'sim' : '',
      fonteLimite: preset.limite.fonteLimite ?? '',
    }));
  };

  const salvar = () => {
    const num = (chave: string) => {
      const bruto = (form[chave] ?? '').trim();
      if (!bruto) return null;
      const n = Number(bruto.replace(',', '.'));
      return Number.isFinite(n) ? n : null;
    };
    const dados: Record<string, unknown> = {
      ...(editando?.dados ?? {}),
      tipoEquipamento: form['tipoEquipamento'],
      setor: form['setor']?.trim() || null,
      limiteMin: num('limiteMin'),
      limiteMax: num('limiteMax'),
      limiteMinExclusivo: form['limiteMinExclusivo'] === 'sim',
      limiteMaxExclusivo: form['limiteMaxExclusivo'] === 'sim',
      fonteLimite: form['fonteLimite']?.trim() || null,
      limiteConfirmado: confirmado,
      frequenciaDia: num('frequenciaDia') ?? 2,
      horarioEntrada: form['horarioEntrada']?.trim() || '08:00',
      horarioSaida: form['horarioSaida']?.trim() || '17:00',
    };
    const input: OperacaoRegistroInput = {
      estabId: form['estabId'] || null,
      tipo: 'equipamento',
      titulo: form['titulo'] ?? '',
      dados,
      vencimento: null,
      ativo: editando?.ativo ?? true,
    };
    void props.executar(async () => {
      if (editando) await props.onUpdate(editando.id, input);
      else await props.onCreate(input);
      setAberto(false);
    });
  };

  const campo = (chave: string, rotulo: string, propsInput: Record<string, string> = {}) => (
    <label className="block text-sm">
      <span className="font-medium">{rotulo}</span>
      <input
        value={form[chave] ?? ''}
        onChange={(e) => setForm((f) => ({ ...f, [chave]: e.target.value }))}
        className={inputCls}
        {...propsInput}
      />
    </label>
  );

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => abrir(null)}
        className={`${btnGrande} bg-[#1B3A2E] text-white`}
      >
        Novo equipamento
      </button>
      {lista.map((r) => {
        const limite = lerLimite(r.dados);
        return (
          <section
            key={r.id}
            className={`rounded-lg border border-[#E3DCCB] bg-white p-3 ${r.ativo ? '' : 'opacity-60'}`}
          >
            <div className="flex flex-wrap items-baseline gap-2">
              <strong className="text-[#1B3A2E]">{r.titulo}</strong>
              <span className="text-xs text-[#5C554D]">
                {props.nomeCliente(r.estabId)} · {dadoTexto(r.dados, 'tipoEquipamento')}
                {dadoTexto(r.dados, 'setor') ? ` · ${dadoTexto(r.dados, 'setor')}` : ''}
              </span>
              <span className="ml-auto flex gap-3">
                <button type="button" onClick={() => abrir(r)} className="text-sm font-medium underline">
                  Editar
                </button>
                {r.estabId && (
                  <button
                    type="button"
                    onClick={() => setQrAbertoId(qrAbertoId === r.id ? null : r.id)}
                    className="text-sm font-medium underline"
                  >
                    QR
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void props.executar(() => props.onUpdate(r.id, { ativo: !r.ativo }))}
                  className="text-sm font-medium text-[#5C554D] underline"
                >
                  {r.ativo ? 'Desativar' : 'Reativar'}
                </button>
              </span>
            </div>
            <p className="mt-1 text-sm">
              Limite: <strong>{rotuloLimite(limite)}</strong>{' '}
              {limitePronto(limite) ? (
                <span className="text-emerald-800">confirmado</span>
              ) : (
                <span className="text-amber-800">não confirmado [confirmar]</span>
              )}
            </p>
            <p className="text-xs text-[#5C554D]">Fonte: {limite.fonteLimite ?? '[confirmar]'}</p>
            {qrAbertoId === r.id && r.estabId && (
              <QrEquipamentoEtiqueta
                baseUrl={window.location.origin}
                estabId={r.estabId}
                equipamentoId={r.id}
                equipamentoNome={r.titulo}
                clienteNome={props.nomeCliente(r.estabId)}
                setor={dadoTexto(r.dados, 'setor')}
              />
            )}
            <p className="text-xs text-[#5C554D]">
              F01 {lerAgendaF01(r.dados).frequenciaDia}×/dia —{' '}
              {momentosEsperadosF01(lerAgendaF01(r.dados)).join(' e ')}
            </p>
          </section>
        );
      })}

      {aberto && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-4 sm:rounded-2xl">
            <h2 className="text-lg font-semibold text-[#1B3A2E]">
              {editando ? 'Editar' : 'Novo'} equipamento (F01)
            </h2>
            <div className="mt-3 space-y-3">
              {campo('titulo', 'Nome/identificação (ex.: Câmara de congelados 01)')}
              <label className="block text-sm">
                <span className="font-medium">Cliente</span>
                <select
                  value={form['estabId'] ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, estabId: e.target.value }))}
                  className={inputCls}
                >
                  <option value="">Sem cliente (RT)</option>
                  {props.estabs
                    .filter((e) => !e.arquivado)
                    .map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.nome}
                      </option>
                    ))}
                </select>
              </label>
              <label className="block text-sm">
                <span className="font-medium">Tipo</span>
                <select
                  value={form['tipoEquipamento'] ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, tipoEquipamento: e.target.value }))}
                  className={inputCls}
                >
                  {TIPOS_EQUIPAMENTO.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              {campo('setor', 'Setor/local')}
              <div>
                <span className="text-sm font-medium">Preset de referência (confirmar aplicabilidade)</span>
                <div className="mt-1 flex flex-wrap gap-2">
                  {PRESETS_LIMITE.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => aplicarPreset(p.id)}
                      className="rounded-full border border-[#D8D2C4] px-3 py-2 text-sm min-h-[44px]"
                    >
                      {p.rotulo}
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-xs text-[#5C554D]">
                  Escopo (§80): {PRESETS_LIMITE[0].escopo} Fora dele: {PRESETS_LIMITE[0].foraDoEscopo}{' '}
                  Preset preenche valor + fonte, mas nasce não confirmado — ajuste a fonte antes
                  de confirmar.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {campo('limiteMin', 'Limite mínimo (°C)', { inputMode: 'decimal' })}
                {campo('limiteMax', 'Limite máximo (°C)', { inputMode: 'decimal' })}
              </div>
              {campo('fonteLimite', 'Fonte do limite (norma/POP/rótulo)')}
              {campo('frequenciaDia', 'Lançamentos por dia (padrão §80: 2× — entrada e saída)', {
                inputMode: 'numeric',
              })}
              <div className="grid grid-cols-2 gap-2">
                {campo('horarioEntrada', 'Horário de entrada', { type: 'time' })}
                {campo('horarioSaida', 'Horário de saída', { type: 'time' })}
              </div>
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={confirmado}
                  onChange={(e) => setConfirmado(e.target.checked)}
                  className="mt-1 h-5 w-5"
                />
                <span>
                  Limite confirmado pela RT (valor + fonte conferidos). Sem isso, lançamento nunca
                  sai como Conforme.
                </span>
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAberto(false)}
                  className={`${btnGrande} border border-[#D8D2C4]`}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={props.salvando}
                  onClick={salvar}
                  className={`${btnGrande} bg-[#1B3A2E] text-white disabled:opacity-60`}
                >
                  Salvar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// F04 — recebimento
// ---------------------------------------------------------------------------

function F04Recebimento(props: {
  operacao: OperacaoRegistro[];
  dia: string;
  clienteId: string;
  responsavel: string;
  salvando: boolean;
  executar: (fn: () => Promise<void>) => Promise<void>;
  onCreate: Props['onCreate'];
}) {
  const [form, setForm] = useState<Record<string, string>>({});
  const [decisao, setDecisao] = useState<string>('');
  const fornecedores = props.operacao.filter(
    (r) => r.tipo === 'fornecedor' && r.ativo && (!props.clienteId || r.estabId === props.clienteId)
  );
  const lotes = props.operacao.filter(
    (r) => r.tipo === 'lote' && r.ativo && (!props.clienteId || r.estabId === props.clienteId)
  );
  const doDia = registrosDoDia(props.operacao, 'registro-recebimento', props.dia, props.clienteId || undefined);

  const salvar = () => {
    const agora = new Date();
    const hora = `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`;
    const tempBruta = (form['temperaturaChegada'] ?? '').trim();
    void props.executar(async () => {
      await props.onCreate({
        estabId: props.clienteId || null,
        tipo: 'registro-recebimento',
        titulo: `F04 ${form['produto'] ?? ''} ${formatDateBR(props.dia)}`,
        dados: {
          formulario: 'F04',
          data: props.dia,
          hora,
          fornecedorNome: form['fornecedorNome']?.trim() || null,
          fornecedorId: form['fornecedorId'] || null,
          produto: form['produto']?.trim() || null,
          lote: form['lote']?.trim() || null,
          validade: form['validade'] || null,
          temperaturaChegada: tempBruta ? Number(tempBruta.replace(',', '.')) : null,
          condicoesTransporte: form['condicoesTransporte']?.trim() || null,
          decisao,
          loteId: form['loteId'] || null,
          responsavel: props.responsavel,
          observacao: form['observacao']?.trim() || null,
        },
        vencimento: form['validade'] || null,
        ativo: true,
      });
      setForm({});
      setDecisao('');
    });
  };

  const campo = (chave: string, rotulo: string, tipo = 'text') => (
    <label className="block text-sm">
      <span className="font-medium">{rotulo}</span>
      <input
        type={tipo}
        value={form[chave] ?? ''}
        onChange={(e) => setForm((f) => ({ ...f, [chave]: e.target.value }))}
        className={inputCls}
        inputMode={tipo === 'text' && chave === 'temperaturaChegada' ? 'decimal' : undefined}
      />
    </label>
  );

  return (
    <div className="space-y-3">
      <section className="rounded-lg border border-[#E3DCCB] bg-white p-3">
        <h3 className="text-sm font-semibold text-[#1B3A2E]">
          Novo recebimento — {formatDateBR(props.dia)}
        </h3>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="font-medium">Fornecedor homologado (§75)</span>
            <select
              value={form['fornecedorId'] ?? ''}
              onChange={(e) => {
                const f = fornecedores.find((x) => x.id === e.target.value);
                setForm((v) => ({
                  ...v,
                  fornecedorId: e.target.value,
                  fornecedorNome: f ? f.titulo : v['fornecedorNome'] ?? '',
                }));
              }}
              className={inputCls}
            >
              <option value="">Outro / digitar abaixo</option>
              {fornecedores.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.titulo}
                </option>
              ))}
            </select>
          </label>
          {campo('fornecedorNome', 'Fornecedor')}
          {campo('produto', 'Produto')}
          {campo('lote', 'Lote do fornecedor')}
          {campo('validade', 'Validade', 'date')}
          {campo('temperaturaChegada', 'Temperatura na chegada (°C)')}
          {campo('condicoesTransporte', 'Condições do transporte/embalagem')}
          <label className="block text-sm">
            <span className="font-medium">Vincular a lote (§75, opcional)</span>
            <select
              value={form['loteId'] ?? ''}
              onChange={(e) => setForm((v) => ({ ...v, loteId: e.target.value }))}
              className={inputCls}
            >
              <option value="">Sem vínculo</option>
              {lotes.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.titulo}
                </option>
              ))}
            </select>
          </label>
          {campo('observacao', 'Observação')}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            { id: 'aceito', rotulo: 'Aceito', cls: 'bg-emerald-700' },
            { id: 'aceito-com-restricao', rotulo: 'Aceito c/ restrição', cls: 'bg-amber-600' },
            { id: 'recusado', rotulo: 'Recusado', cls: 'bg-red-700' },
          ].map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDecisao(d.id)}
              className={`${btnGrande} text-white ${decisao === d.id ? d.cls : 'bg-[#8C7B6E] opacity-70'}`}
            >
              {d.rotulo}
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={props.salvando || !decisao}
          onClick={salvar}
          className={`${btnGrande} mt-3 w-full bg-[#1B3A2E] text-white disabled:opacity-60`}
        >
          Registrar recebimento
        </button>
        <p className="mt-1 text-xs text-[#5C554D]">
          Recusa/restrição gera NC proposta na fila — não grava NC sozinha.
        </p>
      </section>
      <ListaDoDia registros={doDia} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Formulários simples (F05/F18/F19/F20/F21)
// ---------------------------------------------------------------------------

interface CampoSimples {
  chave: string;
  rotulo: string;
  numero?: boolean;
  data?: boolean;
  opcoes?: string[];
}

function FormularioSimples(props: {
  tipo: OperacaoTipo;
  operacao: OperacaoRegistro[];
  dia: string;
  clienteId: string;
  responsavel: string;
  salvando: boolean;
  executar: (fn: () => Promise<void>) => Promise<void>;
  onCreate: Props['onCreate'];
  campos: CampoSimples[];
  verificacao?: boolean;
  decisaoExpedicao?: boolean;
  resultadoPotabilidade?: boolean;
}) {
  const [form, setForm] = useState<Record<string, string>>({});
  const [escolha, setEscolha] = useState('');
  const doDia = registrosDoDia(props.operacao, props.tipo, props.dia, props.clienteId || undefined);
  const codigo = FORMULARIO_CODIGO[props.tipo] ?? '';

  const opcoesEscolha = props.verificacao
    ? [
        { id: 'conforme', rotulo: 'Verificado conforme' },
        { id: 'nao-conforme', rotulo: 'Não conforme' },
        { id: 'nao-verificado', rotulo: 'Não verificado' },
      ]
    : props.decisaoExpedicao
      ? [
          { id: 'liberado', rotulo: 'Liberado' },
          { id: 'retido', rotulo: 'Retido' },
        ]
      : props.resultadoPotabilidade
        ? [
            { id: 'conforme', rotulo: 'Conforme' },
            { id: 'nao-conforme', rotulo: 'Não conforme' },
            { id: 'aguardando', rotulo: 'Aguardando laudo' },
          ]
        : [];

  const salvar = () => {
    const agora = new Date();
    const hora = `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`;
    const dados: Record<string, unknown> = {
      formulario: codigo,
      data: props.dia,
      hora,
      responsavel: props.responsavel,
      observacao: form['observacao']?.trim() || null,
    };
    for (const campo of props.campos) {
      const bruto = (form[campo.chave] ?? '').trim();
      dados[campo.chave] = campo.numero
        ? bruto
          ? Number(bruto.replace(',', '.'))
          : null
        : bruto || null;
    }
    if (props.verificacao) {
      dados['verificacao'] = escolha || 'nao-verificado';
      dados['verificadoPor'] = form['verificadoPor']?.trim() || null;
    }
    if (props.decisaoExpedicao) dados['decisao'] = escolha || 'liberado';
    if (props.resultadoPotabilidade) dados['resultado'] = escolha || 'aguardando';
    const primeiro = props.campos[0] ? (form[props.campos[0].chave] ?? '') : '';
    void props.executar(async () => {
      await props.onCreate({
        estabId: props.clienteId || null,
        tipo: props.tipo,
        titulo: `${codigo} ${primeiro} ${formatDateBR(props.dia)}`.trim(),
        dados,
        vencimento: null,
        ativo: true,
      });
      setForm({});
      setEscolha('');
    });
  };

  return (
    <div className="space-y-3">
      <section className="rounded-lg border border-[#E3DCCB] bg-white p-3">
        <h3 className="text-sm font-semibold text-[#1B3A2E]">
          {OPERACAO_TIPO_LABEL[props.tipo]} — {formatDateBR(props.dia)}
        </h3>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {props.campos.map((campo) => (
            <label key={campo.chave} className="block text-sm">
              <span className="font-medium">{campo.rotulo}</span>
              <input
                type={campo.data ? 'date' : 'text'}
                value={form[campo.chave] ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, [campo.chave]: e.target.value }))}
                className={inputCls}
                inputMode={campo.numero ? 'decimal' : undefined}
                list={campo.opcoes ? `opcoes-${campo.chave}` : undefined}
              />
              {campo.opcoes && (
                <datalist id={`opcoes-${campo.chave}`}>
                  {campo.opcoes.map((o) => (
                    <option key={o} value={o} />
                  ))}
                </datalist>
              )}
            </label>
          ))}
          {props.verificacao && (
            <label className="block text-sm">
              <span className="font-medium">Verificado por</span>
              <input
                value={form['verificadoPor'] ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, verificadoPor: e.target.value }))}
                className={inputCls}
              />
            </label>
          )}
          <label className="block text-sm">
            <span className="font-medium">Observação</span>
            <input
              value={form['observacao'] ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, observacao: e.target.value }))}
              className={inputCls}
            />
          </label>
        </div>
        {opcoesEscolha.length > 0 && (
          <div className={`mt-3 grid gap-2 ${opcoesEscolha.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {opcoesEscolha.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setEscolha(o.id)}
                className={`${btnGrande} ${
                  escolha === o.id
                    ? o.id === 'nao-conforme' || o.id === 'retido'
                      ? 'bg-red-700 text-white'
                      : 'bg-[#1B3A2E] text-white'
                    : 'border border-[#D8D2C4] bg-white'
                }`}
              >
                {o.rotulo}
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          disabled={props.salvando}
          onClick={salvar}
          className={`${btnGrande} mt-3 w-full bg-[#1B3A2E] text-white disabled:opacity-60`}
        >
          Registrar {codigo}
        </button>
      </section>
      <ListaDoDia registros={doDia} />
    </div>
  );
}

function ListaDoDia({ registros }: { registros: OperacaoRegistro[] }) {
  if (registros.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-[#D8D2C4] bg-white p-4 text-sm text-[#5C554D]">
        Nenhum lançamento neste dia.
      </p>
    );
  }
  return (
    <ul className="space-y-2">
      {registros.map((r) => (
        <li key={r.id} className="rounded-lg border border-[#E3DCCB] bg-white p-3 text-sm">
          <strong className="text-[#1B3A2E]">{r.titulo}</strong>
          <span className="text-[#5C554D]">
            {' '}
            · {dadoTexto(r.dados, 'hora') ?? ''} · {dadoTexto(r.dados, 'responsavel') ?? ''}
            {dadoTexto(r.dados, 'decisao') ? ` · ${dadoTexto(r.dados, 'decisao')}` : ''}
            {dadoTexto(r.dados, 'verificacao') ? ` · verificação: ${dadoTexto(r.dados, 'verificacao')}` : ''}
            {dadoTexto(r.dados, 'resultado') ? ` · ${dadoTexto(r.dados, 'resultado')}` : ''}
          </span>
        </li>
      ))}
    </ul>
  );
}
