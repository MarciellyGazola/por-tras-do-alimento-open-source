// §76 (A11) — pescado na rotulagem: denominação/espécie, peso
// líquido × glaciamento (peso drenado), origem e inspeção.
// Conferência de bancada (estado local, não grava): a lógica e as
// fontes vivem em services/dossieLogic.ts. Limite de glaciamento e
// denominação específica do pescado dependem do texto integral da
// Portaria SDA/MAPA 1.712/2026 — [confirmar], nunca afirmado.
import { useMemo, useState } from 'react';
import { avaliarPescadoRotulagem } from '../services/dossieLogic';

interface Props {
  denominacaoInicial?: string | null;
  inspecaoInicial?: string | null;
}

function numeroOuNull(v: string): number | null {
  if (!v.trim()) return null;
  const n = Number(v.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

export function PescadoRotulagemPanel({ denominacaoInicial, inspecaoInicial }: Props) {
  const [denominacao, setDenominacao] = useState(denominacaoInicial ?? '');
  const [especieComum, setEspecieComum] = useState('');
  const [especieCientifica, setEspecieCientifica] = useState('');
  const [pesoLiquido, setPesoLiquido] = useState('');
  const [pesoDrenado, setPesoDrenado] = useState('');
  const [pesoGlaciado, setPesoGlaciado] = useState('');
  const [origem, setOrigem] = useState('');
  const [inspecao, setInspecao] = useState(inspecaoInicial ?? '');
  const [conservacao, setConservacao] = useState('');

  const avaliacao = useMemo(
    () =>
      avaliarPescadoRotulagem({
        denominacaoVenda: denominacao || null,
        especieComum: especieComum || null,
        especieCientifica: especieCientifica || null,
        pesoLiquidoDeclaradoG: numeroOuNull(pesoLiquido),
        pesoDrenadoG: numeroOuNull(pesoDrenado),
        pesoGlaciadoTotalG: numeroOuNull(pesoGlaciado),
        origem: origem || null,
        inspecao: inspecao || null,
        conservacao: conservacao || null,
      }),
    [
      denominacao, especieComum, especieCientifica, pesoLiquido,
      pesoDrenado, pesoGlaciado, origem, inspecao, conservacao,
    ]
  );

  const campo = (
    rotulo: string,
    valor: string,
    set: (v: string) => void,
    placeholder: string,
    numerico = false
  ) => (
    <label className="block text-sm">
      <span className="font-medium text-[#1B3A2E]">{rotulo}</span>
      <input
        value={valor}
        onChange={(e) => set(e.target.value)}
        placeholder={placeholder}
        inputMode={numerico ? 'decimal' : undefined}
        className="mt-1 w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
      />
    </label>
  );

  return (
    <section
      aria-label="Pescado na rotulagem"
      className="rounded-lg bg-white border border-[#E8D5CC] p-4 space-y-3"
    >
      <div>
        <h3 className="text-base font-semibold text-[#1B3A2E]">
          Pescado na rotulagem — denominação, glaciamento, origem
        </h3>
        <p className="text-xs text-[#8C7B6E]">
          Conferência rápida (não grava). Peso líquido declarado é sem o gelo
          do glaciamento; pese o total glaciado e o drenado por amostragem.
          O limite aplicável de glaciamento depende do texto integral da
          Portaria SDA/MAPA nº 1.712/2026 — [confirmar].
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {campo('Denominação de venda', denominacao, setDenominacao, 'Ex.: Filé de tilápia congelado glaciado')}
        {campo('Espécie (nome comum)', especieComum, setEspecieComum, 'Ex.: Tilápia')}
        {campo('Espécie (nome científico)', especieCientifica, setEspecieCientifica, '[confirmar] exigência')}
        {campo('Peso líquido declarado (g)', pesoLiquido, setPesoLiquido, 'Ex.: 1000', true)}
        {campo('Peso drenado conferido (g)', pesoDrenado, setPesoDrenado, 'Após desglaciar', true)}
        {campo('Peso total glaciado (g)', pesoGlaciado, setPesoGlaciado, 'Com a camada de gelo', true)}
        {campo('Identificação de origem', origem, setOrigem, 'Ex.: Brasil / estabelecimento')}
        {campo('Registro de inspeção', inspecao, setInspecao, 'Ex.: SIM nº … / SISBI / SIF nº …')}
        {campo('Instrução de conservação', conservacao, setConservacao, 'Ex.: Manter congelado')}
      </div>
      <p className="text-sm font-medium text-[#1B3A2E]">{avaliacao.leitura}</p>
      <ul className="space-y-1.5 text-sm">
        {avaliacao.checagens.map((c) => (
          <li key={c.item} className="flex gap-2">
            <span
              className={`shrink-0 text-[11px] font-medium px-1.5 py-0.5 rounded ${
                c.status === 'ok'
                  ? 'bg-[#4A7A60] text-[#FAF7F1]'
                  : c.status === 'falta'
                    ? 'bg-[#F7E8E6] text-[#8F2D2D]'
                    : 'bg-[#F6ECE6] text-[#8A5641]'
              }`}
            >
              {c.status === 'ok' ? 'OK' : c.status === 'falta' ? 'Falta' : '[confirmar]'}
            </span>
            <span>
              <strong>{c.item}:</strong> {c.detalhe}{' '}
              <span className="text-xs text-[#8C7B6E]">({c.fonte})</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
