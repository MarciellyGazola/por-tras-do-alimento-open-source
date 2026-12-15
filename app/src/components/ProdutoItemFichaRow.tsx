import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Edit3 } from 'lucide-react';
import type { Insumo, ProdutoInsumo } from '../types/domain';
import { calcularFC, validarProdutoInsumo } from '../services/fichaTecnicaLogic';
import { formatarCustoUnitario, formatarValorBRL, parseValorDecimal } from '../services/financeiroLogic';
import { etiquetaFonteNutricional } from '../services/rotulagemLogic';

interface ProdutoItemFichaRowProps {
  item: ProdutoInsumo;
  insumo: Insumo | undefined;
  /** Texto do rascunho da bruta (controlado pela página — é ele que recalcula tudo ao vivo). */
  rascunhoBruta: string;
  /** Texto do rascunho da líquida (controlado pela página). */
  rascunhoLiquida: string;
  onRascunhoChange: (bruta: string, liquida: string) => void;
  /**
   * Salva o rascunho em vigor. A página valida (bruta/líquida > 0,
   * bruta ≥ líquida) e grava via repositório; rejeita com a mensagem
   * de erro em pt-BR quando inválido ou quando a gravação falha.
   */
  onSalvar: () => Promise<void>;
  /** Abre o modal de edição completa do item (insumo, obs, ordem). */
  onEditItem: () => void;
}

function formatNumero(valor: number): string {
  return String(valor).replace('.', ',');
}

function formatQuantidade(valor: number): string {
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
}

type StatusLinha = 'idle' | 'saving' | 'saved';

/**
 * Linha interativa da ficha técnica (onda planilhas interativas):
 * bruta e líquida editáveis inline, com recálculo VIVO de FC e custo
 * parcial enquanto a RT digita (os valores em vigor vêm do rascunho,
 * controlado pela página), salvamento ao sair do campo ou com Enter e
 * feedback "Registrado". Nenhum cálculo novo: FC e custo parcial usam
 * fichaTecnicaLogic, e a validação é validarProdutoInsumo — as mesmas
 * regras do modal. A remoção de item NÃO existe nesta onda (§44: sem
 * DELETE na v1, por decisão do coordenador — reativar só com a
 * aprovação da Marci).
 */
export function ProdutoItemFichaRow({
  item,
  insumo,
  rascunhoBruta,
  rascunhoLiquida,
  onRascunhoChange,
  onSalvar,
  onEditItem,
}: ProdutoItemFichaRowProps) {
  const [status, setStatus] = useState<StatusLinha>('idle');
  const [erro, setErro] = useState<string | null>(null);
  const salvoTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (salvoTimeoutRef.current) clearTimeout(salvoTimeoutRef.current);
    },
    [],
  );

  // Valores em vigor na linha: o rascunho, quando digitável; senão o
  // valor salvo na ficha. É daqui que saem FC e custo parcial ao vivo.
  const brutaEmVigor = parseValorDecimal(rascunhoBruta) ?? item.quantidadeBruta;
  const liquidaEmVigor =
    parseValorDecimal(rascunhoLiquida) ?? item.quantidadeLiquida;
  const sujo =
    rascunhoBruta !== formatNumero(item.quantidadeBruta) ||
    rascunhoLiquida !== formatNumero(item.quantidadeLiquida);

  let fcTexto = '—';
  try {
    fcTexto = formatQuantidade(calcularFC(brutaEmVigor, liquidaEmVigor));
  } catch {
    fcTexto = '—';
  }
  const custoParcial = insumo ? brutaEmVigor * insumo.custoUnitario : null;
  const errosRascunho = sujo
    ? validarProdutoInsumo(
        parseValorDecimal(rascunhoBruta),
        parseValorDecimal(rascunhoLiquida),
      )
    : [];

  const salvar = async () => {
    if (!sujo || status === 'saving') return;
    if (errosRascunho.length > 0) {
      setErro(errosRascunho[0]);
      return;
    }
    setErro(null);
    setStatus('saving');
    try {
      await onSalvar();
      setStatus('saved');
      if (salvoTimeoutRef.current) clearTimeout(salvoTimeoutRef.current);
      salvoTimeoutRef.current = setTimeout(() => setStatus('idle'), 2500);
    } catch (err) {
      setErro(
        err instanceof Error ? err.message : 'Não foi possível salvar.',
      );
      setStatus('idle');
    }
  };

  const inputClass =
    'w-24 px-2 py-1.5 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] tabular-nums placeholder:text-[#8C7B6E]/70';

  return (
    <div className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-[#FAF7F1]/75 transition-colors">
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#EFE4D6] text-xs font-semibold text-[#1B3A2E] tabular-nums shrink-0">
            {item.ordem}
          </span>
          <span className="text-base font-semibold text-[#1B3A2E]">
            {insumo ? insumo.nome : 'Insumo não localizado'}
          </span>
          {insumo && (
            <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#F6ECE6] text-[#8A5641]">
              {etiquetaFonteNutricional(insumo)}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#6E5E52]">
          <label className="inline-flex items-center gap-1.5">
            <span>Bruta:</span>
            <input
              type="text"
              inputMode="decimal"
              aria-label={`Quantidade bruta de ${insumo ? insumo.nome : 'insumo'}`}
              value={rascunhoBruta}
              onChange={(e) =>
                onRascunhoChange(e.target.value, rascunhoLiquida)
              }
              onBlur={() => void salvar()}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void salvar();
              }}
              className={inputClass}
            />
            {insumo ? <span>{insumo.unidade}</span> : null}
          </label>
          <label className="inline-flex items-center gap-1.5">
            <span>Líquida:</span>
            <input
              type="text"
              inputMode="decimal"
              aria-label={`Quantidade líquida de ${insumo ? insumo.nome : 'insumo'}`}
              value={rascunhoLiquida}
              onChange={(e) =>
                onRascunhoChange(rascunhoBruta, e.target.value)
              }
              onBlur={() => void salvar()}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void salvar();
              }}
              className={inputClass}
            />
            {insumo ? <span>{insumo.unidade}</span> : null}
          </label>
          <span className="tabular-nums">FC: {fcTexto}</span>
          {insumo && (
            <span className="tabular-nums">
              {formatarCustoUnitario(insumo.custoUnitario, insumo.unidade)}
            </span>
          )}
        </div>

        {item.obs && (
          <p className="text-sm leading-relaxed text-[#1A1A18] whitespace-pre-wrap">
            {item.obs}
          </p>
        )}

        {status === 'saved' && (
          <p role="status" className="text-xs font-medium text-[#2F5240]">
            <CheckCircle2 className="w-3.5 h-3.5 inline-block mr-1 -mt-0.5" />
            Registrado — FC e custo recalculados.
          </p>
        )}
        {status === 'saving' && (
          <p role="status" className="text-xs text-[#8C7B6E]">
            Salvando...
          </p>
        )}
        {sujo && status === 'idle' && errosRascunho.length === 0 && (
          <p className="text-xs text-[#8C7B6E]">
            Não salvo — saia do campo ou tecle Enter para registrar.
          </p>
        )}
        {(erro ?? (errosRascunho.length > 0 ? errosRascunho[0] : null)) && (
          <p role="alert" className="text-xs font-medium text-[#8F2D2D]">
            {erro ?? errosRascunho[0]}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 shrink-0">
        <div className="text-right">
          <p className="text-xs text-[#8C7B6E]">Custo parcial</p>
          <p className="text-base font-semibold text-[#1B3A2E] tabular-nums">
            {custoParcial !== null ? formatarValorBRL(custoParcial) : '—'}
          </p>
          <p className="text-xs text-[#8C7B6E]">bruta × custo unitário</p>
        </div>
        <button
          type="button"
          onClick={onEditItem}
          className="inline-flex items-center gap-1 px-3 py-2 text-xs rounded-md border border-[#CDA08C] text-[#1A1A18] hover:bg-[#EFE4D6] whitespace-nowrap"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Editar</span>
        </button>
      </div>
    </div>
  );
}
