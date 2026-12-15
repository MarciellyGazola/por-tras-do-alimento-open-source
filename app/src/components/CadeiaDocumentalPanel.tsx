// §81 (frente C) — painel "Cadeia documental" na aba Documentos do
// cliente: estado resumido da cadeia (obrigatório → desenvolvimento)
// + fila "Me envie / gerar". Gerar só mostra/copia o RASCUNHO para
// revisão — nada é gravado nem finalizado aqui, e "tem" continua
// vindo só do checklist (regras existentes, §63).

import { useMemo, useState } from 'react';
import { Copy, FileText, HelpCircle, Send } from 'lucide-react';
import type { Anexo, ChecklistItem, Doc, Estab, Modelo } from '../types/domain';
import {
  estadoCadeiaCliente,
  filaPedidosDocumentos,
  gerarRascunhoDependente,
  resumoCadeia,
  type EstadoNo,
  type PedidoDocumento,
} from '../services/cadeiaDocumentalLogic';
import { copiarTextoParaAreaTransferencia } from '../utils/copiarTexto';
import { toISODateLocal } from '../utils/date';

interface CadeiaDocumentalPanelProps {
  client: Estab;
  checklist: ChecklistItem[];
  anexos: Anexo[];
  docs?: Doc[];
  modelos?: Modelo[];
}

const ROTULO_ESTADO: Record<EstadoNo, string> = {
  tem: 'Tem',
  falta: 'Falta',
  vencido: 'Vencido',
  a_conferir: 'A conferir',
  'n.a.': 'N/A',
};

const COR_ESTADO: Record<EstadoNo, string> = {
  tem: 'bg-[#E3EBDD] text-[#1B3A2E]',
  falta: 'bg-[#F3DCD2] text-[#8A3B2A]',
  vencido: 'bg-[#F3DCD2] text-[#8A3B2A]',
  a_conferir: 'bg-[#EFE4D6] text-[#5C4F44]',
  'n.a.': 'bg-[#EFE4D6] text-[#8C7B6E]',
};

const ROTULO_TIPO: Record<PedidoDocumento['tipo'], string> = {
  enviar: 'Me envie',
  'gerar-rascunho': 'Gerar rascunho',
  instruir: 'Preciso de instrução',
};

export function CadeiaDocumentalPanel({
  client,
  checklist,
  anexos,
  docs = [],
  modelos = [],
}: CadeiaDocumentalPanelProps) {
  const hoje = toISODateLocal(new Date());
  const estados = useMemo(
    () => estadoCadeiaCliente(client, checklist, anexos, docs, hoje),
    [client, checklist, anexos, docs, hoje],
  );
  const fila = useMemo(
    () => filaPedidosDocumentos(client, checklist, anexos, docs, modelos, hoje),
    [client, checklist, anexos, docs, modelos, hoje],
  );
  const resumo = resumoCadeia(estados);
  const [rascunho, setRascunho] = useState<{ key: string; texto: string } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [mostrarTodos, setMostrarTodos] = useState(false);

  const gerar = (pedido: PedidoDocumento) => {
    const r = gerarRascunhoDependente(pedido.key, client, modelos, hoje);
    if (r.ok) {
      setRascunho({ key: pedido.key, texto: r.texto });
      setAviso(null);
    } else {
      setRascunho(null);
      setAviso(r.motivo);
    }
  };

  const copiar = async (texto: string) => {
    try {
      await copiarTextoParaAreaTransferencia(texto);
      setAviso('Rascunho copiado — cole onde for revisar. Nada foi gravado nem finalizado.');
    } catch {
      setAviso('Não consegui copiar — selecione o texto do rascunho e copie manualmente.');
    }
  };

  const filaVisivel = mostrarTodos ? fila : fila.slice(0, 5);

  return (
    <section
      aria-label="Cadeia documental do cliente"
      className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-4 space-y-4"
    >
      <div>
        <h2 className="text-xl font-semibold text-[#1B3A2E]">Cadeia documental</h2>
        <p className="text-sm text-[#5C4F44]">
          Do obrigatório ao desenvolvimento: um documento gera o outro. O sistema pede o
          próximo a você — ou gera o rascunho para revisão. Nada é finalizado sozinho, e
          &quot;tem&quot; continua vindo só do checklist.
        </p>
        <div className="flex flex-wrap gap-2 mt-2 text-xs">
          <span className="px-2 py-1 rounded-full bg-[#E3EBDD] text-[#1B3A2E]">Tem: {resumo.tem}</span>
          <span className="px-2 py-1 rounded-full bg-[#F3DCD2] text-[#8A3B2A]">Falta: {resumo.falta}</span>
          <span className="px-2 py-1 rounded-full bg-[#F3DCD2] text-[#8A3B2A]">Vencido: {resumo.vencido}</span>
          <span className="px-2 py-1 rounded-full bg-[#EFE4D6] text-[#5C4F44]">A conferir: {resumo.aConferir}</span>
          <span className="px-2 py-1 rounded-full bg-[#EFE4D6] text-[#8C7B6E]">N/A: {resumo.naoSeAplica}</span>
          <span className="px-2 py-1 rounded-full border border-[#CDA08C] text-[#1B3A2E]">
            Obrigatórios pendentes: {resumo.obrigatoriosPendentes}
          </span>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-[#1B3A2E]">Me envie / gerar (próximos passos)</h3>
        {fila.length === 0 ? (
          <p className="text-sm text-[#5C4F44] mt-1">
            Nada pendente na cadeia — todos os documentos aplicáveis estão &quot;tem&quot;.
          </p>
        ) : (
          <ul className="mt-2 space-y-2">
            {filaVisivel.map((pedido, i) => (
              <li
                key={pedido.key}
                className="rounded-md border border-[#CDA08C] bg-white/60 p-3 space-y-1"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#8C7B6E]">{i + 1}.</span>
                  <span className="text-sm font-semibold text-[#1A1A18]">{pedido.titulo}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-[#1B3A2E] text-[#FAF7F1]">
                    {ROTULO_TIPO[pedido.tipo]}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${COR_ESTADO[pedido.estado]}`}>
                    {ROTULO_ESTADO[pedido.estado]}
                    {pedido.obrigatorio ? ' · obrigatório' : ' · desenvolvimento'}
                  </span>
                </div>
                <p className="text-sm text-[#5C4F44]">{pedido.motivo}</p>
                {pedido.tipo === 'gerar-rascunho' && (
                  <button
                    type="button"
                    onClick={() => gerar(pedido)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-full bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240]"
                  >
                    <FileText size={14} /> Gerar rascunho para revisar
                  </button>
                )}
                {pedido.tipo === 'enviar' && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#8C7B6E]">
                    <Send size={12} /> Envie pela aba Anexos e confirme no checklist.
                  </p>
                )}
                {pedido.tipo === 'instruir' && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#8C7B6E]">
                    <HelpCircle size={12} /> Sem modelo casado — o sistema declarou o porquê acima.
                  </p>
                )}
                {rascunho?.key === pedido.key && (
                  <div className="space-y-2 pt-1">
                    <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-md bg-[#FAF7F1] border border-[#E8D5CC] p-3 text-xs text-[#1A1A18]">
                      {rascunho.texto}
                    </pre>
                    <button
                      type="button"
                      onClick={() => void copiar(rascunho.texto)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-full border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6]"
                    >
                      <Copy size={14} /> Copiar rascunho
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {fila.length > 5 && (
          <button
            type="button"
            onClick={() => setMostrarTodos((v) => !v)}
            className="mt-2 text-sm text-[#1B3A2E] underline"
          >
            {mostrarTodos ? 'Mostrar só os 5 próximos' : `Mostrar todos os ${fila.length} pedidos`}
          </button>
        )}
        {aviso && <p className="text-sm text-[#5C4F44] mt-2">{aviso}</p>}
      </div>

      <details>
        <summary className="text-sm font-semibold text-[#1B3A2E] cursor-pointer">
          Estado de todos os documentos da cadeia ({estados.length})
        </summary>
        <ul className="mt-2 space-y-1">
          {estados.map((e) => (
            <li key={e.key} className="flex flex-wrap items-center gap-2 text-sm">
              <span className={`text-xs px-2 py-0.5 rounded-full ${COR_ESTADO[e.estado]}`}>
                {ROTULO_ESTADO[e.estado]}
              </span>
              <span className="text-[#1A1A18]">{e.titulo}</span>
              <span className="text-xs text-[#8C7B6E]">
                {e.obrigatorio ? 'obrigatório' : 'desenvolvimento'} · {e.baseLegal}
                {e.bloqueios.length > 0 &&
                  ` · aguardando: ${e.bloqueios
                    .map((b) => estados.find((x) => x.key === b)?.titulo ?? b)
                    .join('; ')}`}
              </span>
              {e.evidencia && <span className="text-xs text-[#8A5641]">{e.evidencia}</span>}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
