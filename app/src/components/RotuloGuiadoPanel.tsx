import { useMemo, useState } from 'react';
import { CheckCircle2, Download, MessageCircleQuestion, Printer, ScanSearch } from 'lucide-react';
import type { AvaliacaoLupa, TabelaNutricional } from '../types/domain';
import {
  DADOS_ROTULO_VAZIO, checklistConferencia, gerarSvgRotulo, passosGuiados,
  identificacaoRotuloFaltante, podeExportarRotuloFinal, proximaPergunta, validarRotuloExistente, type DadosRotuloGuiado,
} from '../services/rotuloGuiadoLogic';
import { formatarValorComUnidade } from '../services/rotulagemLogic';
import { verificarRotulo2 } from '../services/filaPos87Logic';

const LUPA_SELO: Record<string, string> = {
  acucaresAdicionados: 'ALTO EM AÇÚCAR ADICIONADO',
  gordurasSaturadas: 'ALTO EM GORDURA SATURADA',
  sodio: 'ALTO EM SÓDIO',
};
const inputClass = 'w-full rounded-md border border-[#E8D5CC] bg-white px-3 py-2 text-sm';
const labelClass = 'block text-xs font-medium text-[#6E5E52] mb-1';

interface Props {
  produtoNome: string;
  registroSim: string | null;
  tabela: TabelaNutricional;
  lupa: AvaliacaoLupa;
  ingredientesTexto: string;
  advertenciasTexto: string;
}

/** §85 — fluxo guiado "criar rótulo": pergunta passo a passo (como
 *  conversar), prévia visual frente/verso, exportar p/ gráfica,
 *  checklist norma a norma e validador de rótulo existente.
 *  Determinístico, sem IA externa; quem confere e assina é a RT. */
export function RotuloGuiadoPanel({ produtoNome, registroSim, tabela, lupa, ingredientesTexto, advertenciasTexto }: Props) {
  const [dados, setDados] = useState<DadosRotuloGuiado>({
    ...DADOS_ROTULO_VAZIO, denominacao: produtoNome, registroInspecao: registroSim ?? '',
    jurisdicao: registroSim ? 'SIM' : '',
  });
  const [textoExistente, setTextoExistente] = useState('');
  const [exportacaoFinal, setExportacaoFinal] = useState(false);
  const set = (campo: keyof DadosRotuloGuiado, valor: string) =>
    setDados((d) => ({ ...d, [campo]: campo === 'larguraMm' || campo === 'alturaMm' ? Number(valor) || 0 : valor }));

  const passos = passosGuiados(dados);
  const proxima = proximaPergunta(dados);
  const checklist = checklistConferencia(dados, {
    temTabela: true, lupaAciona: lupa.aciona, lupaVedada: lupa.vedada,
    temIngredientes: ingredientesTexto.trim() !== '', temAdvertencias: advertenciasTexto.trim() !== '',
    avisosTabela: tabela.avisos.length,
  });
  const svg = useMemo(() => gerarSvgRotulo(dados, {
    linhas: tabela.linhas.map((l) => ({
      rotulo: `${l.rotulo} (${l.unidade})`,
      por100: String(l.por100g).replace('.', ','),
      porcao: String(l.porcao).replace('.', ','),
      vd: l.vdPercentual === null ? '' : String(l.vdPercentual),
    })),
    porcaoTexto: `Porção: ${formatarValorComUnidade(tabela.porcaoGramas, 'g')}${tabela.medidaCaseira ? ` (${tabela.medidaCaseira})` : ''}`,
    ingredientes: ingredientesTexto, advertencias: advertenciasTexto,
    lupaSelos: lupa.aciona && !lupa.vedada ? lupa.nutrientes.map((n) => LUPA_SELO[n]) : [],
    notaRodape: tabela.notaRodape,
  }), [dados, tabela, lupa, ingredientesTexto, advertenciasTexto]);

  const divergencias = useMemo(() => textoExistente.trim() === '' ? null : validarRotuloExistente(textoExistente, {
    denominacao: dados.denominacao,
    ingredientes: ingredientesTexto.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 12),
    alergenicos: advertenciasTexto ? [advertenciasTexto.split('.')[0]] : [],
    lupa: lupa.aciona && !lupa.vedada ? lupa.nutrientes.map((n) => LUPA_SELO[n]) : [],
    pesoLiquido: dados.pesoLiquido,
  }), [textoExistente, dados, ingredientesTexto, advertenciasTexto, lupa]);

  const baixar = (nome: string, blob: Blob) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nome; a.click();
    URL.revokeObjectURL(a.href);
  };
  const baixarPng = () => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width * 3; c.height = img.height * 3;
      c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((b) => b && baixar('rotulo-frente-verso.png', b), 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  };
  const imprimirPdf = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html><head><title>Rótulo — ${produtoNome}</title></head><body>${svg}<p style="font-family:Arial;font-size:11px">Arte de referência gerada pelo sistema — conferir dimensões, fonte mínima e área da lupa na arte final. Quem confere e assina é a RT.</p><script>window.print()</script></body></html>`);
    w.document.close();
  };

  const campoTexto = (campo: keyof DadosRotuloGuiado, rotulo: string, placeholder = '') => (
    <div>
      <label className={labelClass} htmlFor={`rg-${campo}`}>{rotulo}</label>
      <input id={`rg-${campo}`} className={inputClass} value={String(dados[campo])} placeholder={placeholder}
        onChange={(e) => set(campo, e.target.value)} />
    </div>
  );

  return (
    <section aria-labelledby="rotulo-guiado-titulo" className="space-y-3">
      <h2 id="rotulo-guiado-titulo" className="text-xl font-semibold text-[#1B3A2E] flex items-center gap-2">
        <MessageCircleQuestion className="w-5 h-5 text-[#B07A63]" /> Criar rótulo — passo a passo
      </h2>
      <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-5">
        <p className="text-sm text-[#6E5E52]">
          Eu pergunto, você responde — a tabela, a lupa, os ingredientes e os
          alérgicos já vêm calculados da ficha técnica. Nada sai aprovado sem
          você conferir e assinar.
        </p>
        {proxima ? (
          <div className="p-4 rounded-md bg-white border border-[#CDA08C]" role="status">
            <p className="font-semibold text-[#1B3A2E]">{proxima.pergunta}</p>
            <p className="text-xs text-[#8C7B6E] mt-1">{proxima.porque}</p>
          </div>
        ) : (
          <p className="text-sm text-[#4A7A60] flex items-center gap-2"><CheckCircle2 className="w-4 h-4" /> Todas as perguntas respondidas — confira a prévia e o checklist.</p>
        )}
        <ol className="flex flex-wrap gap-1.5" aria-label="Progresso do rótulo">
          {passos.map((p, i) => (
            <li key={p.id} className={`text-xs px-2 py-1 rounded-full ${p.feito ? 'bg-[#4A7A60] text-white' : 'bg-[#EFE4D6] text-[#6E5E52]'}`}>
              {i + 1}. {p.id}
            </li>
          ))}
        </ol>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {campoTexto('denominacao', 'Denominação de venda')}
          {campoTexto('marca', 'Marca / nome fantasia')}
          {campoTexto('pesoLiquido', 'Peso líquido', 'Ex.: 500 g')}
          {campoTexto('pesoDrenado', 'Peso drenado (se houver)', 'Ex.: 400 g')}
          {campoTexto('fabricante', 'Fabricante (razão social)')}
          {campoTexto('cnpjFabricante', 'CNPJ do fabricante')}
          {campoTexto('enderecoFabricante', 'Endereço do fabricante')}
          <div>
            <label className={labelClass} htmlFor="rg-jurisdicao">Inspeção / jurisdição</label>
            <select id="rg-jurisdicao" className={inputClass} value={dados.jurisdicao} onChange={(e) => set('jurisdicao', e.target.value)}>
              <option value="">Selecionar…</option>
              <option value="SIM">SIM (municipal)</option>
              <option value="SISBI">SIM com SISBI</option>
              <option value="SIE">SIE (estadual)</option>
              <option value="SIF">SIF (federal)</option>
              <option value="vigilancia">Vigilância sanitária</option>
            </select>
          </div>
          {campoTexto('registroInspecao', 'Nº de registro / carimbo')}
          {campoTexto('validade', 'Validade', 'Ex.: 30 dias refrigerado')}
          {campoTexto('lote', 'Lote', 'Ou "impresso na embalagem"')}
          {campoTexto('conservacao', 'Conservação', 'Ex.: Manter refrigerado de 0 a 7 °C')}
          {campoTexto('instrucoesUso', 'Instruções de uso (se houver)')}
          {campoTexto('larguraMm', 'Largura do rótulo (mm)')}
          {campoTexto('alturaMm', 'Altura do rótulo (mm)')}
        </div>

        <div>
          <h3 className="font-semibold text-[#1B3A2E] mb-2">Prévia frente e verso ({dados.larguraMm}×{dados.alturaMm} mm)</h3>
          <div className="overflow-x-auto bg-white border border-[#E8D5CC] rounded-md p-3"
            dangerouslySetInnerHTML={{ __html: svg }} />
          <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={exportacaoFinal} onChange={(e) => setExportacaoFinal(e.target.checked)} /> Exportação final (sem tarja)</label>
          {exportacaoFinal && !podeExportarRotuloFinal(dados) && <p className="mt-2 text-sm text-[#8F2D2D]">Bloqueado: falta identificação — {identificacaoRotuloFaltante(dados).join(', ')}. Exporte como rascunho com tarja ou complete os campos.</p>}
          <div className="flex flex-wrap gap-2 mt-3">
            <button type="button" disabled={exportacaoFinal && !podeExportarRotuloFinal(dados)} onClick={() => baixar('rotulo-frente-verso.svg', new Blob([svg], { type: 'image/svg+xml' }))}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-white"><Download className="w-3.5 h-3.5" /> SVG p/ gráfica</button>
            <button type="button" disabled={exportacaoFinal && !podeExportarRotuloFinal(dados)} onClick={baixarPng}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-white"><Download className="w-3.5 h-3.5" /> PNG</button>
            <button type="button" disabled={exportacaoFinal && !podeExportarRotuloFinal(dados)} onClick={imprimirPdf}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-white"><Printer className="w-3.5 h-3.5" /> PDF (imprimir)</button>
          </div>
          <p className="text-xs text-[#8C7B6E] mt-2">Arte de referência nas dimensões informadas — a gráfica confere fonte mínima, contraste e área da lupa na arte final.</p>
        </div>

        <div>
          <h3 className="font-semibold text-[#1B3A2E] mb-2">Checklist de conferência</h3>
          <ul className="space-y-1.5 text-sm">
            {checklist.map((c) => (
              <li key={c.item} className="flex gap-2">
                <span aria-hidden>{c.status === 'ok' ? '✅' : c.status === 'pendente' ? '⬜' : '🔎'}</span>
                <span><strong>{c.item}</strong> <span className="text-xs text-[#8C7B6E]">({c.norma})</span> — {c.detalhe}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-[#1B3A2E] mb-2 flex items-center gap-2"><ScanSearch className="w-4 h-4" /> Validar rótulo existente</h3>
          <label className={labelClass} htmlFor="rg-texto-existente">Cole o texto do rótulo atual (ou o texto lido da foto)</label>
          <textarea id="rg-texto-existente" className={inputClass} rows={5} value={textoExistente}
            onChange={(e) => setTextoExistente(e.target.value)}
            placeholder="Denominação, ingredientes, alérgicos, tabela…" />
          {divergencias && (divergencias.length === 0
            ? <p className="text-sm text-[#4A7A60] mt-2">Nenhuma divergência encontrada contra a ficha — confira mesmo assim antes de assinar.</p>
            : <ul className="mt-2 space-y-1 text-sm text-[#8F2D2D]">{divergencias.map((d, i) => <li key={i}>• {d.detalhe}</li>)}</ul>)}
          {textoExistente.trim() !== '' && verificarRotulo2(textoExistente).length > 0 && (
            <div className="mt-3">
              <h4 className="text-sm font-semibold text-[#1B3A2E]">Verificador 2.0 — alegações (IN 75/2020) e gordura trans (RDC 459/2020)</h4>
              <ul className="mt-1 space-y-1 text-sm">
                {verificarRotulo2(textoExistente).map((a, i) => (
                  <li key={i} className={a.severidade === 'erro' ? 'text-[#8F2D2D]' : 'text-[#8A5641]'}>
                    • {a.detalhe} <span className="text-xs">({a.norma})</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
