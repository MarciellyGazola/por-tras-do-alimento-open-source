// Onda §79 frente C — etiqueta imprimível de QR do equipamento (F01).
//
// O QR carrega só ids opacos (qrEquipamentoLogic); nome do
// equipamento/cliente/setor vão impressos em texto na etiqueta, não
// dentro do código. Lançamento é logado: quem escaneia entra no
// sistema e cai no F01 com o equipamento pré-selecionado (fiação do
// deep-link é do coordenador, no App). Sem login depende do portal
// do cliente (§56) — ver DEPENDENCIA_QR_SEM_LOGIN.
import { useMemo } from 'react';
import { Printer } from 'lucide-react';
import {
  gerarMatrizQr,
  montarPayloadQrEquipamento,
  montarTextoEtiquetaQr,
} from '../services/qrEquipamentoLogic';

export interface QrEquipamentoEtiquetaProps {
  /** Origem do app publicado, ex.: https://sistema.exemplo.com.br */
  baseUrl: string;
  estabId: string;
  equipamentoId: string;
  equipamentoNome: string;
  clienteNome: string;
  setor?: string | null;
  /** Mostra o botão de imprimir (padrão: sim). */
  mostrarBotaoImprimir?: boolean;
}

export function QrEquipamentoEtiqueta({
  baseUrl,
  estabId,
  equipamentoId,
  equipamentoNome,
  clienteNome,
  setor,
  mostrarBotaoImprimir = true,
}: QrEquipamentoEtiquetaProps) {
  const { payload, matriz, texto } = useMemo(() => {
    const payloadGerado = montarPayloadQrEquipamento({ baseUrl, estabId, equipamentoId });
    return {
      payload: payloadGerado,
      matriz: gerarMatrizQr(payloadGerado),
      texto: montarTextoEtiquetaQr({ equipamentoNome, clienteNome, setor }),
    };
  }, [baseUrl, estabId, equipamentoId, equipamentoNome, clienteNome, setor]);

  const silencio = 4;
  const lado = matriz.tamanho + silencio * 2;

  return (
    <div>
      <div className="inline-block rounded-xl border-2 border-[#1B3A2E] bg-white p-4 text-center text-[#1A1A18]">
        <p className="text-sm font-bold tracking-wide text-[#1B3A2E]">{texto.titulo}</p>
        <svg
          viewBox={`0 0 ${lado} ${lado}`}
          width={220}
          height={220}
          role="img"
          aria-label={`QR code do equipamento ${equipamentoNome}`}
          className="mx-auto mt-2 block"
          shapeRendering="crispEdges"
        >
          <rect width={lado} height={lado} fill="#ffffff" />
          {matriz.modulos.map((linha, y) =>
            linha.map((escuro, x) =>
              escuro ? (
                <rect
                  key={`${x}-${y}`}
                  x={x + silencio}
                  y={y + silencio}
                  width={1}
                  height={1}
                  fill="#000000"
                />
              ) : null,
            ),
          )}
        </svg>
        {texto.linhas.map((linha, i) => (
          <p key={linha} className={i === 0 ? 'mt-2 text-lg font-bold' : 'text-sm text-[#6E5E52]'}>
            {linha}
          </p>
        ))}
        <p className="mx-auto mt-3 max-w-[260px] text-sm font-medium">{texto.instrucao}</p>
        <p className="mx-auto mt-1 max-w-[260px] text-xs text-[#6E5E52]">{texto.aviso}</p>
      </div>
      {mostrarBotaoImprimir && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#1B3A2E] px-4 py-3 font-medium text-white"
          >
            <Printer className="h-5 w-5" aria-hidden /> Imprimir etiqueta
          </button>
          <p className="mt-2 break-all text-xs text-[#6E5E52]">{payload}</p>
        </div>
      )}
    </div>
  );
}
