import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  History,
  Info,
  Save,
  ShieldAlert,
  Stamp,
} from 'lucide-react';
import type {
  Alergenico,
  AvaliacaoLupa,
  Insumo,
  NutrienteLupa,
  NutricaoPor100g,
  Produto,
  ProdutoInsumo,
  Rotulo,
  RotuloStatus,
  TabelaNutricional,
} from '../types/domain';
import {
  ALERGENICOS_ANEXO_III,
  ALIMENTOS_LUPA_VEDADA_ANEXO_XVI,
  FONTE_PORCOES,
  LIMITES_LUPA_ANEXO_XV,
  PORCOES_ANEXO_V_GRUPO_V,
} from '../services/dadosRotulagem';
import {
  avaliarFormatoRegistroSim,
  avaliarLupa,
  calcularCentesimalPor100g,
  calcularNumeroPorcoes,
  calcularTabelaNutricional,
  formatarValorComUnidade,
  gerarAdvertencias,
  gerarInstrucoesCarneCrua,
  gerarListaIngredientes,
  quantidadeEmGramas,
  validarCentesimalRTIQ,
  validarCMSRotulagem,
  valorDeclaradoPor100g,
  vereditoEnergia,
  type AlergenicoDeclarado,
  type ItemRotulagem,
} from '../services/rotulagemLogic';
import { calcularTeoresRTIQ } from '../services/fichaTecnicaLogic';
import { parseValorDecimal } from '../services/financeiroLogic';
import { PescadoRotulagemPanel } from './PescadoRotulagemPanel';
import { RotuloGuiadoPanel } from './RotuloGuiadoPanel';

interface RotulagemProdutoTabProps {
  produto: Produto;
  insumos: Insumo[];
  itens: ProdutoInsumo[];
  rotulos: Rotulo[];
  rotulosTableMissing?: boolean;
  rotulosLoading?: boolean;
  rotulosError?: string | null;
  onRetryLoadRotulos: () => void;
  onSaveRotulo: (rotulo: Rotulo) => Promise<void>;
  onAprovarRotulo: (rotuloId: string, aprovadoPor: string) => Promise<void>;
  onSaveRegistroSim: (registroSim: string | null) => Promise<void>;
}

export const ROTULO_STATUS_LABEL: Record<RotuloStatus, string> = {
  rascunho: 'Rascunho',
  revisado: 'Revisado',
  aprovado: 'Aprovado',
};

const ROTULO_STATUS_CLASS: Record<RotuloStatus, string> = {
  rascunho: 'bg-[#F6ECE6] text-[#8A5641]',
  revisado: 'bg-[#EFE4D6] text-[#6E5E52]',
  aprovado: 'bg-[#4A7A60] text-[#FAF7F1]',
};

const LUPA_SELO: Record<NutrienteLupa, string> = {
  acucaresAdicionados: 'ALTO EM AÇÚCAR ADICIONADO',
  gordurasSaturadas: 'ALTO EM GORDURA SATURADA',
  sodio: 'ALTO EM SÓDIO',
};

const LUPA_NUTRIENTE_LABEL: Record<NutrienteLupa, string> = {
  acucaresAdicionados: 'Açúcares adicionados',
  gordurasSaturadas: 'Gorduras saturadas',
  sodio: 'Sódio',
};

const LUPA_NUTRIENTE_UNIDADE: Record<NutrienteLupa, 'g' | 'mg'> = {
  acucaresAdicionados: 'g',
  gordurasSaturadas: 'g',
  sodio: 'mg',
};

/** Item da ficha enriquecido com os dados de rotulagem do insumo
 *  (alergênicos, glúten e lactose não entram em ItemRotulagem — a
 *  lógica pura só precisa da composição nutricional). */
interface ItemRotulagemCompleto extends ItemRotulagem {
  /** Id da linha produto_insumos (não o id do insumo — a ficha pode
   *  ter o mesmo insumo em mais de uma linha). */
  itemId: string;
  insumoId: string;
  /** Categoria do insumo (RTIQ — para o teor de CMS da ficha). */
  categoria: string | null;
  lactoseMgPor100g: number | null;
  alergenicos: Alergenico[];
  contemGluten: boolean | null;
}

const CHAVES_NUTRICAO: Array<keyof NutricaoPor100g> = [
  'energiaKcal',
  'carboidratos',
  'acucaresTotais',
  'acucaresAdicionados',
  'proteinas',
  'gordurasTotais',
  'gordurasSaturadas',
  'gordurasTrans',
  'fibras',
  'sodio',
  'umidade',
  'calcio',
];

/** "12,5" — pt-BR, até 2 casas. */
function formatNumero(valor: number, maxCasas = 2): string {
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: maxCasas });
}

// Valores com unidade ("100 g", "50 g") usam formatarValorComUnidade
// (rotulagemLogic.ts) — RETIFICAÇÃO da IN 75/2020 (DOU 02/05/2024,
// republicada em 17/05/2024): espaço obrigatório entre número e
// unidade nos títulos/subtítulos da tabela nutricional.

function formatData(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('pt-BR');
}

/** Glúten do produto final (Lei 10.674/2003): qualquer insumo com
 *  glúten — ou com o alergênico trigo/centeio/cevada/aveia — faz o
 *  produto conter glúten; null quando algum insumo não declarou. */
function derivarGluten(itens: ItemRotulagemCompleto[]): {
  gluten: 'contem' | 'nao-contem' | null;
  porTrigo: boolean;
} {
  const porTrigo = itens.some((i) =>
    i.alergenicos.includes('trigo-centeio-cevada-aveia'),
  );
  if (porTrigo || itens.some((i) => i.contemGluten === true)) {
    return { gluten: 'contem', porTrigo };
  }
  if (itens.some((i) => i.contemGluten === null)) {
    return { gluten: null, porTrigo: false };
  }
  return { gluten: 'nao-contem', porTrigo: false };
}

/** Lactose do produto final em mg/100 g (RDC 727/2022, art. 18):
 *  média ponderada pelas quantidades líquidas. Qualquer insumo sem
 *  dado de lactose → null (não dá para afirmar o total). */
function lactoseFinal(
  itens: ItemRotulagemCompleto[],
  rendimentoGramas: number,
): { valor: number | null; semDados: string[] } {
  const semDados = itens
    .filter((i) => i.lactoseMgPor100g === null)
    .map((i) => i.nome);
  if (semDados.length > 0) return { valor: null, semDados };
  let total = 0;
  for (const item of itens) {
    // Mesma conversão de rotulagemLogic.ts ('un' sem peso lança Error,
    // mas é bloqueio antes do cálculo; 'ml' ≈ 1 g).
    total += (quantidadeEmGramas(item, []) * (item.lactoseMgPor100g ?? 0)) / 100;
  }
  return { valor: (total / rendimentoGramas) * 100, semDados: [] };
}

type PreviewCalculado = {
  tabela: TabelaNutricional;
  lupa: AvaliacaoLupa;
  por100g: Pick<
    NutricaoPor100g,
    'acucaresAdicionados' | 'gordurasSaturadas' | 'sodio'
  >;
  ingredientesTexto: string;
  advertenciasTexto: string;
  advertenciasAvisos: string[];
  instrucoesPreparo: string[] | null;
  centesimal: ReturnType<typeof calcularCentesimalPor100g> | null;
  rtiqAvisos: string[];
  numeroPorcoesTexto: string | null;
  lactoseSemDados: string[];
  glutenPorTrigo: boolean;
  /** Glúten do produto final: null = algum insumo não declarou. */
  gluten: 'contem' | 'nao-contem' | null;
  /** Veredito da divergência de energia (RDC 429/2020, art. 33, I). */
  vereditoEnergiaTexto: string | null;
};

type Preview = { erro: string } | PreviewCalculado;

function temDadosAusentes(tabela: TabelaNutricional): boolean {
  return tabela.avisos.some((a) => a.startsWith('Dado ausente'));
}

/**
 * Onda 3C — aba "Rotulagem" da ficha do produto.
 * Pré-visualização da tabela nutricional no formato oficial
 * (RDC 429/2020 + IN 75/2020), lupa frontal, lista de ingredientes,
 * advertências (alergênicos, glúten, lactose), instruções de carne
 * crua (RDC 727/2022, art. 34), validação centesimal do RTIQ da
 * linguiça e fluxo de status rascunho → revisado → aprovado.
 * Nada é "aprovado" sem ação explícita da RT (DECISOES-ONDA2 §29 Q13).
 * Nenhum valor nutricional é inventado: null vira aviso, nunca número.
 */
export function RotulagemProdutoTab({
  produto,
  insumos,
  itens,
  rotulos,
  rotulosTableMissing,
  rotulosLoading,
  rotulosError,
  onRetryLoadRotulos,
  onSaveRotulo,
  onAprovarRotulo,
  onSaveRegistroSim,
}: RotulagemProdutoTabProps) {
  // TODOS os hooks antes de qualquer early return (lição da
  // divergência AI Studio × GitHub, DECISOES-ONDA2 §30).
  const [porcaoSelecao, setPorcaoSelecao] = useState('');
  const [porcaoManualTexto, setPorcaoManualTexto] = useState('');
  const [medidaCaseiraTexto, setMedidaCaseiraTexto] = useState('');
  const [pesoEmbalagemTexto, setPesoEmbalagemTexto] = useState('');
  const [formaLupa, setFormaLupa] = useState<'solido' | 'liquido'>('solido');
  const [anexoXVI, setAnexoXVI] = useState('');
  const [nutrientesAlterados, setNutrientesAlterados] = useState<NutrienteLupa[]>([]);
  const [podeConter, setPodeConter] = useState<Alergenico[]>([]);
  const [especiesCrustaceos, setEspeciesCrustaceos] = useState('');
  const [carneCrua, setCarneCrua] = useState(false);
  const [conservacaoCarne, setConservacaoCarne] = useState<'refrigerado' | 'congelado'>(
    'refrigerado',
  );
  const [pesoPorUnidade, setPesoPorUnidade] = useState<Record<string, string>>({});
  const [aditivoInfo, setAditivoInfo] = useState<
    Record<string, { funcao: string; ins: string }>
  >({});
  const [aprovadoPor, setAprovadoPor] = useState('');
  const [registroSimTexto, setRegistroSimTexto] = useState(produto.registroSim ?? '');
  const [rotuloSelecionadoId, setRotuloSelecionadoId] = useState<string | null>(null);
  const [savingRascunho, setSavingRascunho] = useState(false);
  const [savingRevisadoId, setSavingRevisadoId] = useState<string | null>(null);
  const [aprovandoId, setAprovandoId] = useState<string | null>(null);
  const [savingRegistro, setSavingRegistro] = useState(false);
  const [acaoError, setAcaoError] = useState<string | null>(null);
  const porcaoRestauradaRef = useRef(false);

  // O registro do SIM pode mudar fora da aba (modal do produto) —
  // sincroniza o campo quando a prop muda (só então, sem sobrescrever
  // o que a RT está digitando).
  useEffect(() => {
    setRegistroSimTexto(produto.registroSim ?? '');
  }, [produto.registroSim]);

  // Continua de onde parou: quando os rótulos carregam, restaura a
  // porção do rótulo mais recente (só se a RT ainda não escolheu uma).
  useEffect(() => {
    if (porcaoRestauradaRef.current || rotulos.length === 0) return;
    porcaoRestauradaRef.current = true;
    const recente = [...rotulos].sort((a, b) =>
      b.criadoEm.localeCompare(a.criadoEm),
    )[0];
    if (!recente) return;
    if (recente.porcaoOrigem === 'manual') {
      setPorcaoSelecao('manual');
      setPorcaoManualTexto(String(recente.porcaoGramas).replace('.', ','));
      setMedidaCaseiraTexto(recente.tabela.medidaCaseira ?? '');
    } else if (recente.porcaoItem) {
      const item = PORCOES_ANEXO_V_GRUPO_V.find(
        (p) => p.produto === recente.porcaoItem && p.porcaoGramas !== null,
      );
      if (item) {
        setPorcaoSelecao(`anexo:${item.produto}`);
        setMedidaCaseiraTexto(recente.tabela.medidaCaseira ?? item.medidaCaseira);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rotulos]);

  const insumoMap = useMemo(
    () => new Map(insumos.map((i) => [i.id, i])),
    [insumos],
  );

  const itensOrdenados = useMemo(
    () => [...itens].sort((a, b) => a.ordem - b.ordem || a.id.localeCompare(b.id)),
    [itens],
  );

  // Rendimento em gramas: a rotulagem calcula sobre o peso final. 'kg'
  // converte; qualquer outra unidade (porções, unidades) não tem
  // conversão — bloqueia com mensagem clara.
  const rendimentoGramas = useMemo(() => {
    if (produto.rendimento === null || produto.rendimento <= 0) return null;
    const unidade = (produto.unidadeRendimento ?? '').trim().toLowerCase();
    if (unidade === '' || unidade === 'g' || unidade === 'grama' || unidade === 'gramas') {
      return produto.rendimento;
    }
    if (unidade === 'kg' || unidade === 'quilo' || unidade === 'quilos') {
      return produto.rendimento * 1000;
    }
    return null;
  }, [produto.rendimento, produto.unidadeRendimento]);

  const itensCompletos = useMemo<ItemRotulagemCompleto[]>(
    () =>
      itensOrdenados.map((item) => {
        const insumo = insumoMap.get(item.insumoId);
        const aditivo = aditivoInfo[item.id] ?? { funcao: '', ins: '' };
        return {
          nome: insumo ? insumo.nome : 'Insumo não localizado',
          unidade: insumo ? insumo.unidade : 'g',
          quantidadeLiquida: item.quantidadeLiquida,
          pesoPorUnidade: parseValorDecimal(pesoPorUnidade[item.id] ?? '') ?? null,
          nutricao: insumo ? insumo.nutricao : null,
          ehAditivo: insumo?.categoria === 'aditivo',
          funcaoAditivo: aditivo.funcao.trim() || null,
          insAditivo: aditivo.ins.trim() || null,
          itemId: item.id,
          insumoId: item.insumoId,
          categoria: insumo?.categoria ?? null,
          lactoseMgPor100g: insumo ? insumo.lactoseMgPor100g : null,
          alergenicos: insumo ? insumo.alergenicos : [],
          contemGluten: insumo ? insumo.contemGluten : null,
        };
      }),
    [itensOrdenados, insumoMap, pesoPorUnidade, aditivoInfo],
  );

  // Insumos sem composição nutricional cadastrada (null ou os 12
  // nutrientes null) — listados nominalmente, nunca inventados.
  const insumosSemDados = useMemo(
    () =>
      itensCompletos
        .filter(
          (item) =>
            item.nutricao === null ||
            CHAVES_NUTRICAO.every((chave) => item.nutricao?.[chave] === null),
        )
        .map((item) => item.nome),
    [itensCompletos],
  );

  const itensUnSemPeso = useMemo(
    () =>
      itensCompletos.filter(
        (item) =>
          item.unidade === 'un' &&
          (item.pesoPorUnidade === null ||
            item.pesoPorUnidade === undefined ||
            item.pesoPorUnidade <= 0),
      ),
    [itensCompletos],
  );

  const itensAditivos = useMemo(
    () => itensCompletos.filter((item) => item.ehAditivo),
    [itensCompletos],
  );

  const porcaoEscolhida = useMemo(() => {
    if (porcaoSelecao === '') return null;
    if (porcaoSelecao === 'manual') {
      const gramas = parseValorDecimal(porcaoManualTexto);
      if (gramas === null || gramas <= 0) return null;
      return { gramas, origem: 'manual' as const, item: null as string | null };
    }
    const nome = porcaoSelecao.replace(/^anexo:/, '');
    const item = PORCOES_ANEXO_V_GRUPO_V.find((p) => p.produto === nome);
    if (!item || item.porcaoGramas === null) return null;
    return { gramas: item.porcaoGramas, origem: 'anexo-v' as const, item: item.produto };
  }, [porcaoSelecao, porcaoManualTexto]);

  // Bloqueios duros: sem eles não há cálculo nem pré-visualização.
  const bloqueiosDuros = useMemo(() => {
    const lista: string[] = [];
    if (rendimentoGramas === null) {
      lista.push(
        produto.rendimento === null || produto.rendimento <= 0
          ? 'Sem rendimento: informe o rendimento do produto na ficha (edite o produto).'
          : `Rendimento em unidade não conversível para gramas (${produto.unidadeRendimento ?? 'sem unidade'}): informe o rendimento em g ou kg na ficha do produto.`,
      );
    }
    if (itensOrdenados.length === 0) {
      lista.push(
        'Sem itens na ficha: adicione os ingredientes do produto na aba “Ficha técnica”.',
      );
    }
    if (itensUnSemPeso.length > 0) {
      lista.push(
        `Item(ns) em unidades (“un”) sem peso por unidade: ${itensUnSemPeso.map((i) => i.nome).join(', ')} — informe o peso de 1 unidade em gramas abaixo.`,
      );
    }
    if (!porcaoEscolhida) {
      lista.push(
        'Porção não escolhida: selecione uma porção do Anexo V ou informe uma porção manual.',
      );
    }
    return lista;
  }, [
    rendimentoGramas,
    produto.rendimento,
    produto.unidadeRendimento,
    itensOrdenados.length,
    itensUnSemPeso,
    porcaoEscolhida,
  ]);

  const alergenicosUniao = useMemo(() => {
    const ids = new Set<Alergenico>();
    for (const item of itensCompletos) {
      for (const a of item.alergenicos) ids.add(a);
    }
    return ALERGENICOS_ANEXO_III.filter((a) => ids.has(a.id)).map((a) => a.id);
  }, [itensCompletos]);

  const temCrustaceos = useMemo(
    () =>
      alergenicosUniao.includes('crustaceos') || podeConter.includes('crustaceos'),
    [alergenicosUniao, podeConter],
  );

  const preview: Preview | null = useMemo(() => {
    if (bloqueiosDuros.length > 0 || !porcaoEscolhida || rendimentoGramas === null) {
      return null;
    }
    try {
      const tabela = calcularTabelaNutricional(
        itensCompletos,
        rendimentoGramas,
        porcaoEscolhida.gramas,
        {
          porcaoOrigem: porcaoEscolhida.origem,
          porcaoItem: porcaoEscolhida.item,
          medidaCaseira: medidaCaseiraTexto.trim() || null,
        },
      );
      // Valores crus por 100 g vêm da tabela calculada (lupa aplica
      // os limiares do Anexo XV sobre eles — RDC 429/2020, art. 19).
      const por100g = tabela.por100gCru;
      const anexoXVIItem = anexoXVI === '' ? null : Number(anexoXVI);
      const lupa = avaliarLupa(por100g, {
        forma: formaLupa,
        anexoXVIItem,
        nutrientesAlteradosPorAdicao: nutrientesAlterados,
      });
      const ingredientesTexto = gerarListaIngredientes(itensCompletos);
      const lactose = lactoseFinal(itensCompletos, rendimentoGramas);
      const gluten = derivarGluten(itensCompletos);
      const declarados: AlergenicoDeclarado[] = alergenicosUniao.map((a) => ({
        alergenico: a,
        forma: 'contem' as const,
      }));
      const advertencias = gerarAdvertencias({
        alergenicos: declarados,
        podeConter,
        especiesCrustaceos: especiesCrustaceos
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        gluten: gluten.gluten,
        lactoseMgPor100g: lactose.valor,
      });
      const centesimal =
        produto.tipoProduto === 'linguica'
          ? calcularCentesimalPor100g(itensCompletos, rendimentoGramas)
          : null;
      // O subtipo vem da ficha (Produto.linguicaSubtipo, persistido);
      // sem ele não há validação centesimal — avisar, nunca assumir.
      const rtiqAvisosCentensimal = centesimal
        ? produto.linguicaSubtipo
          ? validarCentesimalRTIQ(produto.linguicaSubtipo, centesimal)
          : [
              'Subtipo da linguiça não informado — informe no cadastro do produto (frescal, cozida ou dessecada) para validar os limites centesimais do RTIQ (IN MAPA 4/2000).',
            ]
        : [];
      // CMS no rótulo (correção de normas, Rodada 6 — IN MAPA 4/2000,
      // Anexo III, 4.2.3): proibida em frescal/dessecada, até 20% em
      // cozida com declaração obrigatória no rótulo. O teor vem das
      // quantidades líquidas da ficha (calcularTeoresRTIQ) — a ficha
      // não tem campo próprio de teor de CMS.
      const teoresRTIQ =
        produto.tipoProduto === 'linguica'
          ? calcularTeoresRTIQ(
              itensCompletos.map((item) => ({
                categoria: item.categoria,
                quantidadeLiquida: item.quantidadeLiquida,
              })),
            )
          : { teorCMS: null, teorProteinaNaoCarnea: null };
      const rtiqAvisos =
        produto.tipoProduto === 'linguica'
          ? [
              ...rtiqAvisosCentensimal,
              ...validarCMSRotulagem(
                produto.linguicaSubtipo,
                produto.linguicaTipoEspecial,
                teoresRTIQ.teorCMS,
                teoresRTIQ.teorCMS !== null,
              ),
            ]
          : [];
      const pesoEmbalagem = parseValorDecimal(pesoEmbalagemTexto);
      const numeroPorcoesTexto =
        pesoEmbalagem !== null && pesoEmbalagem > 0
          ? calcularNumeroPorcoes(pesoEmbalagem, porcaoEscolhida.gramas).texto
          : null;
      const instrucoesPreparo = carneCrua
        ? gerarInstrucoesCarneCrua(conservacaoCarne)
        : null;
      return {
        tabela,
        lupa,
        por100g,
        ingredientesTexto,
        advertenciasTexto: advertencias.texto,
        advertenciasAvisos: advertencias.avisos,
        instrucoesPreparo,
        centesimal,
        rtiqAvisos,
        numeroPorcoesTexto,
        lactoseSemDados: lactose.semDados,
        glutenPorTrigo: gluten.porTrigo,
        gluten: gluten.gluten,
        vereditoEnergiaTexto:
          tabela.energiaChecagemKcalPor100g !== null
            ? vereditoEnergia(
                valorDeclaradoPor100g(tabela, 'valorEnergetico') ?? 0,
                tabela.energiaChecagemKcalPor100g,
              ).texto
            : null,
      };
    } catch (err) {
      return {
        erro:
          err instanceof Error
            ? err.message
            : 'Não foi possível calcular a rotulagem.',
      };
    }
  }, [
    bloqueiosDuros,
    porcaoEscolhida,
    rendimentoGramas,
    itensCompletos,
    medidaCaseiraTexto,
    formaLupa,
    anexoXVI,
    nutrientesAlterados,
    alergenicosUniao,
    podeConter,
    especiesCrustaceos,
    produto.tipoProduto,
    produto.linguicaSubtipo,
    pesoEmbalagemTexto,
    carneCrua,
    conservacaoCarne,
  ]);

  const rotulosOrdenados = useMemo(
    () => [...rotulos].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)),
    [rotulos],
  );

  const rotuloSelecionado = useMemo(
    () =>
      rotuloSelecionadoId
        ? rotulosOrdenados.find((r) => r.id === rotuloSelecionadoId) ?? null
        : null,
    [rotuloSelecionadoId, rotulosOrdenados],
  );

  const rotuloRecente = rotulosOrdenados[0] ?? null;

  const handleSalvarRascunho = async () => {
    if (!preview || 'erro' in preview || !porcaoEscolhida || savingRascunho) return;
    setAcaoError(null);
    setSavingRascunho(true);
    try {
      const agora = new Date().toISOString();
      const novo: Rotulo = {
        id:
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `rotulo-${Date.now()}`,
        produtoId: produto.id,
        porcaoGramas: porcaoEscolhida.gramas,
        porcaoOrigem: porcaoEscolhida.origem,
        porcaoItem: porcaoEscolhida.item,
        tabela: preview.tabela,
        lupa: preview.lupa,
        ingredientesTexto: preview.ingredientesTexto,
        advertenciasTexto: preview.advertenciasTexto,
        instrucoesPreparo: preview.instrucoesPreparo,
        status: 'rascunho',
        aprovadoPor: null,
        aprovadoEm: null,
        criadoEm: agora,
        atualizadoEm: agora,
      };
      await onSaveRotulo(novo);
      setRotuloSelecionadoId(novo.id);
    } catch (err) {
      setAcaoError(
        err instanceof Error ? err.message : 'Erro ao salvar o rascunho do rótulo.',
      );
    } finally {
      setSavingRascunho(false);
    }
  };

  const handleMarcarRevisado = async (rotulo: Rotulo) => {
    if (savingRevisadoId) return;
    setAcaoError(null);
    setSavingRevisadoId(rotulo.id);
    try {
      await onSaveRotulo({ ...rotulo, status: 'revisado' });
    } catch (err) {
      setAcaoError(
        err instanceof Error ? err.message : 'Erro ao marcar o rótulo como revisado.',
      );
    } finally {
      setSavingRevisadoId(null);
    }
  };

  const handleAprovar = async (rotulo: Rotulo) => {
    const nome = aprovadoPor.trim();
    if (!nome || aprovandoId) return;
    setAcaoError(null);
    setAprovandoId(rotulo.id);
    try {
      await onAprovarRotulo(rotulo.id, nome);
      setAprovadoPor('');
    } catch (err) {
      setAcaoError(
        err instanceof Error ? err.message : 'Erro ao aprovar o rótulo.',
      );
    } finally {
      setAprovandoId(null);
    }
  };

  const handleSalvarRegistro = async () => {
    if (savingRegistro) return;
    setAcaoError(null);
    setSavingRegistro(true);
    try {
      await onSaveRegistroSim(registroSimTexto.trim() || null);
    } catch (err) {
      setAcaoError(
        err instanceof Error
          ? err.message
          : 'Erro ao salvar o registro do SIM.',
      );
    } finally {
      setSavingRegistro(false);
    }
  };

  const handlePorcaoChange = (valor: string) => {
    setPorcaoSelecao(valor);
    if (valor.startsWith('anexo:')) {
      const item = PORCOES_ANEXO_V_GRUPO_V.find(
        (p) => p.produto === valor.replace(/^anexo:/, ''),
      );
      setMedidaCaseiraTexto(item?.medidaCaseira ?? '');
    } else if (valor === 'manual') {
      setMedidaCaseiraTexto('');
    }
  };

  const toggleNutrienteAlterado = (nutriente: NutrienteLupa) => {
    setNutrientesAlterados((prev) =>
      prev.includes(nutriente)
        ? prev.filter((n) => n !== nutriente)
        : [...prev, nutriente],
    );
  };

  const togglePodeConter = (alergenico: Alergenico) => {
    setPodeConter((prev) =>
      prev.includes(alergenico)
        ? prev.filter((a) => a !== alergenico)
        : [...prev, alergenico],
    );
  };

  const inputClass =
    'w-full px-3 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70';
  const labelClass = 'block text-sm font-medium text-[#1B3A2E] mb-1';
  // Rodada 8 — onda de normas municipais: aviso SUAVE de formato do
  // registro do SIM (nunca bloqueia o salvamento). Avalia o texto
  // digitado, não só o salvo, para avisar antes de salvar.
  const avaliacaoRegistroSim = avaliarFormatoRegistroSim(registroSimTexto);
  const limitesLupa = LIMITES_LUPA_ANEXO_XV[formaLupa];
  const anexoXVISelecionado =
    anexoXVI === ''
      ? null
      : ALIMENTOS_LUPA_VEDADA_ANEXO_XVI.find((i) => i.item === Number(anexoXVI)) ?? null;
  // Porções com número oficial — o item "Ovo" do Anexo V traz
  // literalmente "x gramas" no texto oficial (sem número) e NÃO é
  // oferecido como porção numérica.
  const porcoesComNumero = PORCOES_ANEXO_V_GRUPO_V.filter(
    (p) => p.porcaoGramas !== null,
  );

  return (
    <div className="space-y-6">
      {rotulosTableMissing && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#8A5641]"
        >
          <p className="font-semibold">Tabela de rótulos ainda não criada no Supabase</p>
          <p className="text-xs leading-relaxed mt-1">
            Execute a migração{' '}
            <code className="font-mono">supabase/migrations/013_onda3c_rotulagem.sql</code>{' '}
            no SQL Editor do Supabase para salvar rótulos deste produto. A
            pré-visualização abaixo continua funcionando sem a tabela.
          </p>
        </div>
      )}

      {acaoError && (
        <div
          role="alert"
          className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]"
        >
          {acaoError}
        </div>
      )}

      {/* Registro / carimbo do SIM */}
      <section aria-labelledby="registro-sim-titulo" className="space-y-3">
        <h2
          id="registro-sim-titulo"
          className="text-xl font-semibold text-[#1B3A2E] flex items-center gap-2"
        >
          <Stamp className="w-5 h-5 text-[#B07A63]" />
          Registro do SIM
        </h2>
        <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-3">
          {produto.registroSim ? (
            <p className="text-sm text-[#1A1A18]">
              Carimbo/registro do SIM:{' '}
              <strong className="text-[#1B3A2E]">{produto.registroSim}</strong>
            </p>
          ) : (
            <div
              role="alert"
              className="p-3 rounded-md bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#8A5641] flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>
                <strong>Registro do SIM não informado.</strong> O carimbo do
                SIM aparece no rótulo — informe o registro abaixo ou no
                formulário do produto.
              </p>
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1 max-w-md">
              <label htmlFor="registro-sim" className={labelClass}>
                Registro/carimbo do SIM
              </label>
              <input
                id="registro-sim"
                type="text"
                value={registroSimTexto}
                onChange={(e) => setRegistroSimTexto(e.target.value)}
                placeholder="Ex.: SIM/FW 123/2024"
                className={inputClass}
              />
            </div>
            <button
              type="button"
              onClick={() => void handleSalvarRegistro()}
              disabled={savingRegistro}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingRegistro ? 'Salvando...' : 'Salvar registro do SIM'}</span>
            </button>
          </div>
          <p className="text-xs text-[#8C7B6E] leading-relaxed flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              Formato esperado: 4 dígitos sequenciais do produto + nº de
              registro do estabelecimento (ex.: 0001/123; sem registro,{' '}
              0000/XXX) — Rio dos Índios, Decreto 028/2024, art. 83;
              Frederico Westphalen, Decreto 020/2023, art. 99.
            </span>
          </p>
          {avaliacaoRegistroSim.aviso && (
            <div
              role="status"
              className="p-3 rounded-md bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#8A5641] flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>{avaliacaoRegistroSim.aviso}</p>
            </div>
          )}
        </div>
      </section>

      {/* Bloqueios */}
      {(bloqueiosDuros.length > 0 || insumosSemDados.length > 0) && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#8A5641] space-y-2"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Antes de gerar o rótulo</p>
              <ul className="text-xs leading-relaxed list-disc pl-4 space-y-0.5">
                {bloqueiosDuros.map((b) => (
                  <li key={b}>{b}</li>
                ))}
                {insumosSemDados.length > 0 && (
                  <li>
                    {insumosSemDados.length === 1 ? 'Insumo sem dados nutricionais:' : 'Insumos sem dados nutricionais:'} {insumosSemDados.join(', ')} —
                    a composição por 100 g não foi cadastrada (a pré-visualização
                    considera 0 e avisa, mas o rótulo só pode ser revisado ou
                    aprovado depois de completar os dados).
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Porção */}
      <section aria-labelledby="porcao-titulo" className="space-y-3">
        <h2 id="porcao-titulo" className="text-xl font-semibold text-[#1B3A2E]">
          Porção
        </h2>
        <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="rotulagem-porcao" className={labelClass}>
                Porção do Anexo V, Grupo V <span className="text-[#8F2D2D]">*</span>
              </label>
              <select
                id="rotulagem-porcao"
                value={porcaoSelecao}
                onChange={(e) => handlePorcaoChange(e.target.value)}
                className={inputClass}
              >
                <option value="">Selecione a porção...</option>
                {porcoesComNumero.map((p) => (
                  <option key={p.produto} value={`anexo:${p.produto}`}>
                    {p.produto} — {formatarValorComUnidade(p.porcaoGramas ?? 0, 'g')} (
                    {p.medidaCaseira})
                  </option>
                ))}
                <option value="manual">Porção manual (fora do Anexo V)</option>
              </select>
              <p className="text-xs text-[#8C7B6E] mt-1">
                Fonte: {FONTE_PORCOES}. O item “Ovo” do Anexo V não tem porção
                oficial (“x gramas”) e não é oferecido como porção numérica —
                use a porção manual nesse caso.
              </p>
            </div>
            <div>
              <label htmlFor="rotulagem-medida-caseira" className={labelClass}>
                Medida caseira
              </label>
              <input
                id="rotulagem-medida-caseira"
                type="text"
                value={medidaCaseiraTexto}
                onChange={(e) => setMedidaCaseiraTexto(e.target.value)}
                placeholder="Ex.: 1 unidade, 2 fatias"
                className={inputClass}
              />
            </div>
          </div>

          {porcaoSelecao === 'manual' && (
            <div className="space-y-3">
              <div
                role="alert"
                className="p-3 rounded-md bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#8A5641] flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <p>
                  <strong>Porção manual — fora da lista oficial.</strong> A
                  porção não está no Anexo V da IN 75/2020: conferir a
                  RDC 429/2020, art. 9º, VIII/IX — usar a porção de alimento
                  comparável ou a energia média do grupo.
                </p>
              </div>
              <div className="max-w-xs">
                <label htmlFor="rotulagem-porcao-manual" className={labelClass}>
                  Porção manual (g) <span className="text-[#8F2D2D]">*</span>
                </label>
                <input
                  id="rotulagem-porcao-manual"
                  type="text"
                  inputMode="decimal"
                  value={porcaoManualTexto}
                  onChange={(e) => setPorcaoManualTexto(e.target.value)}
                  placeholder="Ex.: 60"
                  className={inputClass}
                />
              </div>
            </div>
          )}

          <div className="max-w-xs">
            <label htmlFor="rotulagem-peso-embalagem" className={labelClass}>
              Peso da embalagem (g) — opcional
            </label>
            <input
              id="rotulagem-peso-embalagem"
              type="text"
              inputMode="decimal"
              value={pesoEmbalagemTexto}
              onChange={(e) => setPesoEmbalagemTexto(e.target.value)}
              placeholder="Ex.: 1000"
              className={inputClass}
            />
            <p className="text-xs text-[#8C7B6E] mt-1">
              Para calcular o nº de porções por embalagem (IN 75/2020, Anexo VI).
            </p>
          </div>

          {itensUnSemPeso.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-[#1B3A2E]">
                Peso por unidade — itens em “un”
              </p>
              <p className="text-xs text-[#8C7B6E]">
                A tabela nutricional precisa do peso de 1 unidade em gramas
                para cada ingrediente em unidades — sem ele o cálculo é
                bloqueado.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {itensUnSemPeso.map((item) => (
                  <div key={item.itemId}>
                    <label
                      htmlFor={`rotulagem-peso-un-${item.itemId}`}
                      className={labelClass}
                    >
                      Peso de 1 unidade de {item.nome} (g)
                    </label>
                    <input
                      id={`rotulagem-peso-un-${item.itemId}`}
                      type="text"
                      inputMode="decimal"
                      value={pesoPorUnidade[item.itemId] ?? ''}
                      onChange={(e) =>
                        setPesoPorUnidade((prev) => ({
                          ...prev,
                          [item.itemId]: e.target.value,
                        }))
                      }
                      placeholder="Ex.: 25"
                      className={inputClass}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {itensAditivos.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-[#1B3A2E]">
                Aditivos — função tecnológica e INS (opcional)
              </p>
              <p className="text-xs text-[#8C7B6E]">
                Na lista de ingredientes, o aditivo é declarado após os demais
                ingredientes, por função + nome ou INS (RDC 727/2022, art. 12).
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {itensAditivos.map((item) => (
                  <div
                    key={item.itemId}
                    className="p-3 rounded-md bg-[#FAF7F1] border border-[#E8D5CC] space-y-2"
                  >
                    <p className="text-sm font-medium text-[#1B3A2E]">{item.nome}</p>
                    <div>
                      <label
                        htmlFor={`rotulagem-aditivo-funcao-${item.itemId}`}
                        className={labelClass}
                      >
                        Função tecnológica
                      </label>
                      <input
                        id={`rotulagem-aditivo-funcao-${item.itemId}`}
                        type="text"
                        value={aditivoInfo[item.itemId]?.funcao ?? ''}
                        onChange={(e) =>
                          setAditivoInfo((prev) => ({
                            ...prev,
                            [item.itemId]: {
                              funcao: e.target.value,
                              ins: prev[item.itemId]?.ins ?? '',
                            },
                          }))
                        }
                        placeholder="Ex.: conservante"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`rotulagem-aditivo-ins-${item.itemId}`}
                        className={labelClass}
                      >
                        INS (nº, sem o prefixo)
                      </label>
                      <input
                        id={`rotulagem-aditivo-ins-${item.itemId}`}
                        type="text"
                        value={aditivoInfo[item.itemId]?.ins ?? ''}
                        onChange={(e) =>
                          setAditivoInfo((prev) => ({
                            ...prev,
                            [item.itemId]: {
                              funcao: prev[item.itemId]?.funcao ?? '',
                              ins: e.target.value,
                            },
                          }))
                        }
                        placeholder="Ex.: 250"
                        className={inputClass}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Lupa frontal e advertências — opções */}
      <section aria-labelledby="lupa-opcoes-titulo" className="space-y-3">
        <h2 id="lupa-opcoes-titulo" className="text-xl font-semibold text-[#1B3A2E]">
          Rotulagem frontal e advertências
        </h2>
        <div className="p-5 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="rotulagem-forma" className={labelClass}>
                Forma do alimento (lupa)
              </label>
              <select
                id="rotulagem-forma"
                value={formaLupa}
                onChange={(e) =>
                  setFormaLupa(e.target.value as 'solido' | 'liquido')
                }
                className={inputClass}
              >
                <option value="solido">Sólido (limites por 100 g)</option>
                <option value="liquido">Líquido (limites por 100 ml)</option>
              </select>
              <p className="text-xs text-[#8C7B6E] mt-1">
                Limites do Anexo XV (IN 75/2020): açúcares adicionados ≥{' '}
                {formatarValorComUnidade(limitesLupa.acucaresAdicionados, 'g')}; gorduras
                saturadas ≥ {formatarValorComUnidade(limitesLupa.gordurasSaturadas, 'g')};
                sódio ≥ {formatarValorComUnidade(limitesLupa.sodio, 'mg')}.
              </p>
            </div>
            {/* Anexo XVI recolhido num expansível (auditoria de UX,
              F27): a lista de 18 itens não precisa ocupar a tela — o
              resumo mostra a seleção atual. */}
            <details className="rounded-md border border-[#E8D5CC] bg-[#FAF7F1] px-3 py-2">
              <summary className="cursor-pointer text-sm font-medium text-[#1B3A2E]">
                Anexo XVI — rotulagem frontal vedada{' '}
                <span className="font-normal text-[#8C7B6E]">
                  (
                  {anexoXVI === ''
                    ? 'não se enquadra'
                    : `item ${anexoXVI} — ${anexoXVISelecionado?.descricao ?? ''}`}
                  )
                </span>
              </summary>
              <div className="mt-2">
                <label htmlFor="rotulagem-anexo-xvi" className={labelClass}>
                  Anexo XVI — rotulagem frontal vedada
                </label>
                <select
                  id="rotulagem-anexo-xvi"
                  value={anexoXVI}
                  onChange={(e) => {
                    setAnexoXVI(e.target.value);
                    setNutrientesAlterados([]);
                  }}
                  className={inputClass}
                >
                  <option value="">Não se enquadra (lupa avaliada normalmente)</option>
                  {ALIMENTOS_LUPA_VEDADA_ANEXO_XVI.map((item) => (
                    <option key={item.item} value={String(item.item)}>
                      Item {item.item} — {item.descricao}
                      {item.condicional ? ' (condicional)' : ' (vedação absoluta)'}
                    </option>
                  ))}
                </select>
              </div>
            </details>
          </div>

          {anexoXVISelecionado?.condicional && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-[#1B3A2E]">
                Nutrientes alterados por adição de ingredientes
              </p>
              <p className="text-xs text-[#8C7B6E]">
                Anexo XVI, itens 1–6 (RDC 429/2020, art. 18, §2º): com adição,
                a lupa se aplica SÓ aos nutrientes alterados. Sem adição, a
                rotulagem frontal é vedada.
              </p>
              <div className="flex flex-wrap gap-4">
                {(Object.keys(LUPA_NUTRIENTE_LABEL) as NutrienteLupa[]).map((n) => (
                  <label
                    key={n}
                    className="inline-flex items-center gap-2 text-sm text-[#1A1A18]"
                  >
                    <input
                      type="checkbox"
                      checked={nutrientesAlterados.includes(n)}
                      onChange={() => toggleNutrienteAlterado(n)}
                      className="w-4 h-4 accent-[#1B3A2E]"
                    />
                    {LUPA_NUTRIENTE_LABEL[n]}
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-sm font-medium text-[#1B3A2E]">
              “Pode conter” — contaminação cruzada (opcional)
            </p>
            <p className="text-xs text-[#8C7B6E]">
              A advertência “PODE CONTER” exige Programa de Controle de
              Alergênicos (RDC 727/2022, art. 14, §1º) — confirmar com a RT.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2">
              {ALERGENICOS_ANEXO_III.map((a) => (
                <label
                  key={a.id}
                  className="inline-flex items-center gap-2 text-sm text-[#1A1A18]"
                >
                  <input
                    type="checkbox"
                    checked={podeConter.includes(a.id)}
                    onChange={() => togglePodeConter(a.id)}
                    className="w-4 h-4 accent-[#1B3A2E]"
                  />
                  {a.nomeFrase}
                </label>
              ))}
            </div>
          </div>

          {temCrustaceos && (
            <div className="max-w-md">
              <label htmlFor="rotulagem-especies" className={labelClass}>
                Espécies de crustáceos (nomes comuns)
              </label>
              <input
                id="rotulagem-especies"
                type="text"
                value={especiesCrustaceos}
                onChange={(e) => setEspeciesCrustaceos(e.target.value)}
                placeholder="Ex.: camarão, siri"
                className={inputClass}
              />
              <p className="text-xs text-[#8C7B6E] mt-1">
                Obrigatório quando há crustáceos (RDC 727/2022, art. 13,
                parágrafo único).
              </p>
            </div>
          )}

          <div className="space-y-2">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-[#1B3A2E]">
              <input
                type="checkbox"
                checked={carneCrua}
                onChange={(e) => setCarneCrua(e.target.checked)}
                className="w-4 h-4 accent-[#1B3A2E]"
              />
              Carne suína crua ou carne de aves cruas (RDC 727/2022, art. 34)
            </label>
            {carneCrua && (
              <div className="max-w-xs">
                <label htmlFor="rotulagem-conservacao" className={labelClass}>
                  Conservação
                </label>
                <select
                  id="rotulagem-conservacao"
                  value={conservacaoCarne}
                  onChange={(e) =>
                    setConservacaoCarne(e.target.value as 'refrigerado' | 'congelado')
                  }
                  className={inputClass}
                >
                  <option value="refrigerado">Refrigerado</option>
                  <option value="congelado">Congelado</option>
                </select>
              </div>
            )}
          </div>

          {produto.tipoProduto === 'linguica' && (
            <div className="max-w-xs">
              <p className="text-sm">
                <span className="font-semibold">Subtipo da linguiça: </span>
                {produto.linguicaSubtipo === 'frescal' && 'Frescal'}
                {produto.linguicaSubtipo === 'cozida' && 'Cozida'}
                {produto.linguicaSubtipo === 'dessecada' && 'Dessecada'}
                {produto.linguicaSubtipo === null && 'Não informado'}
              </p>
              <p className="text-xs text-[#8C7B6E] mt-1">
                {produto.linguicaSubtipo
                  ? `Limites centesimais do RTIQ (IN MAPA 4/2000, Anexo III) para linguiça ${produto.linguicaSubtipo}.`
                  : 'Informe o subtipo no cadastro do produto para validar os limites centesimais do RTIQ.'}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Pré-visualização */}
      <section aria-labelledby="preview-titulo" className="space-y-3">
        <h2 id="preview-titulo" className="text-xl font-semibold text-[#1B3A2E]">
          Pré-visualização do rótulo
        </h2>
        {preview === null ? (
          <div className="p-6 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] text-sm text-[#8C7B6E]">
            Resolva os itens acima para gerar a pré-visualização da tabela
            nutricional, da lupa e dos textos do rótulo.
          </div>
        ) : 'erro' in preview ? (
          <div
            role="alert"
            className="p-4 rounded-lg bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]"
          >
            {preview.erro}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Avisos do cálculo — ANTES da pré-visualização (auditoria
              de UX, F05): a RT vê o que falta antes de ler a tabela. */}
            {preview.tabela.avisos.length > 0 && (
              <div
                role="note"
                className="p-4 rounded-lg bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#8A5641]"
              >
                <div className="flex items-start gap-3">
                  <Info className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold">Avisos do cálculo — revisar antes de salvar</p>
                    <ul className="text-xs leading-relaxed list-disc pl-4 space-y-0.5">
                      {preview.tabela.avisos.map((aviso) => (
                        <li key={aviso}>{aviso}</li>
                      ))}
                      {preview.advertenciasAvisos.map((aviso) => (
                        <li key={aviso}>{aviso}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Carimbo do SIM na pré-visualização (auditoria de UX,
              F05): o rótulo sai com o carimbo — ou com "a informar". */}
            <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-5">
              <h3 className="text-lg font-semibold text-[#1B3A2E]">Carimbo do SIM</h3>
              <p className="text-sm text-[#1A1A18] mt-1">
                {produto.registroSim ? (
                  <>
                    Carimbo/registro do SIM: <strong>{produto.registroSim}</strong>
                  </>
                ) : (
                  'Carimbo do SIM: a informar — registre o número na seção "Registro do SIM" acima.'
                )}
              </p>
            </div>

            {/* Tabela nutricional — formato oficial */}
            <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-semibold text-[#1B3A2E]">
                  Tabela de informação nutricional
                </h3>
                {preview.tabela.avisos.filter((a) => a.startsWith('Dado ausente')).length > 0 && (
                  <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#F6ECE6] text-[#8A5641]">
                    Rascunho —{' '}
                    {preview.tabela.avisos.filter((a) => a.startsWith('Dado ausente')).length}{' '}
                    dados nutricionais ausentes (considerados 0)
                  </span>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <caption className="text-left text-xs text-[#8C7B6E] pb-2">
                    Porção de {formatarValorComUnidade(preview.tabela.porcaoGramas, 'g')}
                    {preview.tabela.medidaCaseira
                      ? ` (${preview.tabela.medidaCaseira})`
                      : ''}
                    {preview.tabela.porcaoOrigem === 'manual'
                      ? ' — porção manual, fora do Anexo V'
                      : ''}
                  </caption>
                  <thead>
                    <tr className="border-b-2 border-[#1B3A2E]">
                      <th className="text-left py-2 pr-2 font-semibold text-[#1B3A2E]">
                        Informação nutricional
                      </th>
                      <th className="text-right py-2 px-2 font-semibold text-[#1B3A2E]">
                        Por 100 g
                      </th>
                      <th className="text-right py-2 px-2 font-semibold text-[#1B3A2E]">
                        Porção de {formatarValorComUnidade(preview.tabela.porcaoGramas, 'g')}
                      </th>
                      <th className="text-right py-2 pl-2 font-semibold text-[#1B3A2E]">
                        %VD
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.tabela.linhas.map((linha) => (
                      <tr
                        key={linha.nutriente}
                        className="border-b border-[#E8D5CC]"
                      >
                        <td className="py-1.5 pr-2 text-[#1A1A18]">
                          {linha.rotulo}
                          {linha.naoSignificativo && (
                            <span className="text-xs text-[#8C7B6E]"> *</span>
                          )}
                        </td>
                        <td className="py-1.5 px-2 text-right tabular-nums text-[#1A1A18]">
                          {formatarValorComUnidade(linha.por100g, linha.unidade)}
                        </td>
                        <td className="py-1.5 px-2 text-right tabular-nums text-[#1A1A18]">
                          {formatarValorComUnidade(linha.porcao, linha.unidade)}
                        </td>
                        <td className="py-1.5 pl-2 text-right tabular-nums text-[#1A1A18]">
                          {linha.vdPercentual === null
                            ? '—'
                            : `${linha.vdPercentual}%`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-[#8C7B6E]">{preview.tabela.notaRodape}</p>
              {preview.tabela.naoSignificativos.length > 0 && (
                <p className="text-xs text-[#8C7B6E]">
                  * Não contém quantidades significativas de{' '}
                  {preview.tabela.naoSignificativos.join(', ').toLowerCase()}.
                </p>
              )}
              {preview.vereditoEnergiaTexto && (
                <p className="text-xs text-[#8C7B6E]">
                  Conferência da RT: {preview.vereditoEnergiaTexto}
                </p>
              )}
              {preview.numeroPorcoesTexto && (
                <p className="text-xs text-[#1A1A18]">
                  {preview.numeroPorcoesTexto}
                </p>
              )}
            </div>

            {/* Lupa frontal */}
            <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-5 space-y-3">
              <h3 className="text-lg font-semibold text-[#1B3A2E]">
                Rotulagem nutricional frontal (lupa)
              </h3>
              {preview.lupa.vedada ? (
                <div
                  role="note"
                  className="p-3 rounded-md bg-[#F6ECE6] border border-[#CDA08C] text-sm text-[#8A5641] flex items-start gap-2"
                >
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>
                    <strong>Rotulagem frontal vedada.</strong>{' '}
                    {preview.lupa.motivoVedacao}
                  </p>
                </div>
              ) : preview.lupa.aciona ? (
                <div className="space-y-2">
                  {preview.lupa.nutrientes.map((n) => (
                    <div
                      key={n}
                      className="flex flex-wrap items-center gap-2 p-3 rounded-md bg-[#1A1A18] text-[#FAF7F1]"
                    >
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full border-2 border-[#FAF7F1] text-xs font-bold shrink-0">
                        !
                      </span>
                      <span className="text-sm font-bold tracking-wide">
                        {LUPA_SELO[n]}
                      </span>
                      <span className="text-xs text-[#EFE4D6]">
                        {LUPA_NUTRIENTE_LABEL[n]}:{' '}
                        {formatarValorComUnidade(
                          // Auditoria de UX (F17): a lupa mostra o MESMO
                          // valor declarado da tabela — os limiares do
                          // Anexo XV continuam sobre o valor cru.
                          valorDeclaradoPor100g(preview.tabela, n) ?? 0,
                          LUPA_NUTRIENTE_UNIDADE[n],
                        )}{' '}
                        por 100 g
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#4A7A60] flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  Sem advertência de lupa para este produto.
                </p>
              )}
            </div>

            {/* Ingredientes e advertências */}
            <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-5 space-y-3">
              <h3 className="text-lg font-semibold text-[#1B3A2E]">
                Ingredientes e advertências
              </h3>
              <p className="text-sm leading-relaxed text-[#1A1A18]">
                {preview.ingredientesTexto}
              </p>
              {preview.gluten === null && (
                <p className="text-sm font-medium text-[#8A5641]">
                  Glúten: a declarar — dado ausente. Algum insumo não declarou
                  o glúten (Lei 10.674/2003); confira antes de aprovar.
                </p>
              )}
              {preview.advertenciasTexto ? (
                <p className="text-sm leading-relaxed font-semibold text-[#1A1A18] whitespace-pre-line">
                  {preview.advertenciasTexto}
                </p>
              ) : preview.gluten !== null ? (
                <p className="text-sm text-[#8C7B6E]">
                  Nenhuma advertência de alergênicos, glúten ou lactose para
                  este produto.
                </p>
              ) : null}
              {preview.glutenPorTrigo && (
                <p className="text-xs text-[#8C7B6E]">
                  Glúten declarado como “contém” porque há trigo (ou
                  centeio/cevada/aveia) entre os alergênicos.
                </p>
              )}
              {preview.lactoseSemDados.length > 0 && (
                <p className="text-xs text-[#8A5641]">
                  Lactose não informada para: {preview.lactoseSemDados.join(', ')} —
                  conferir se o produto tem mais de 100 mg por 100 g
                  (RDC 727/2022, art. 18).
                </p>
              )}
            </div>

            {/* Instruções de carne crua */}
            {preview.instrucoesPreparo && (
              <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-5 space-y-3">
                <h3 className="text-lg font-semibold text-[#1B3A2E]">
                  Instruções de preparo, uso e conservação
                </h3>
                <p className="text-xs text-[#8C7B6E]">
                  RDC 727/2022, art. 34 e Anexo IV — carne suína crua e aves.
                </p>
                <ul className="text-sm leading-relaxed text-[#1A1A18] space-y-1">
                  {preview.instrucoesPreparo.map((linha, i) => (
                    <li key={linha} className={i === 0 ? 'font-bold' : ''}>
                      {linha}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Validação centesimal RTIQ */}
            {produto.tipoProduto === 'linguica' && preview.centesimal && (
              <div
                role="status"
                className={`rounded-lg border p-5 space-y-3 ${
                  preview.rtiqAvisos.length === 0
                    ? 'bg-[#4A7A60] border-[#4A7A60] text-[#FAF7F1]'
                    : 'bg-[#F6ECE6] border-[#CDA08C] text-[#8A5641]'
                }`}
              >
                <h3 className="text-lg font-semibold flex items-start gap-2">
                  {preview.rtiqAvisos.length === 0 ? (
                    <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                  )}
                  Validação centesimal do RTIQ da linguiça{' '}
                  {produto.linguicaSubtipo ?? 'subtipo não informado'} (IN MAPA
                  4/2000)
                </h3>
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                  <div>
                    <dt className="text-xs opacity-80">Umidade</dt>
                    <dd className="font-semibold tabular-nums">
                      {preview.centesimal.umidade === null
                        ? '—'
                        : `${formatNumero(preview.centesimal.umidade, 1)}%`}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs opacity-80">Gordura</dt>
                    <dd className="font-semibold tabular-nums">
                      {preview.centesimal.gordura === null
                        ? '—'
                        : `${formatNumero(preview.centesimal.gordura, 1)}%`}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs opacity-80">Proteína</dt>
                    <dd className="font-semibold tabular-nums">
                      {preview.centesimal.proteina === null
                        ? '—'
                        : `${formatNumero(preview.centesimal.proteina, 1)}%`}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs opacity-80">Cálcio (base seca)</dt>
                    <dd className="font-semibold tabular-nums">
                      {preview.centesimal.calcioBaseSeca === null
                        ? '—'
                        : `${formatNumero(preview.centesimal.calcioBaseSeca, 3)}%`}
                    </dd>
                  </div>
                </dl>
                {preview.rtiqAvisos.length > 0 && (
                  <ul className="text-xs leading-relaxed list-disc pl-4 space-y-0.5">
                    {preview.rtiqAvisos.map((aviso) => (
                      <li key={aviso}>{aviso}</li>
                    ))}
                  </ul>
                )}
                <p className="text-xs opacity-80">
                  Avisos, nunca bloqueio — a RT decide.
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleSalvarRascunho()}
                disabled={savingRascunho}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{savingRascunho ? 'Salvando...' : 'Salvar rascunho'}</span>
              </button>
              <p className="text-xs text-[#8C7B6E]">
                O rascunho guarda esta pré-visualização como está. Revisão e
                aprovação acontecem no histórico abaixo — nada é aprovado sem
                a RT.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* §85 — fluxo guiado, prévia visual, exportação e validador */}
      {preview && !('erro' in preview) && (
        <RotuloGuiadoPanel
          produtoNome={produto.nome}
          registroSim={produto.registroSim}
          tabela={preview.tabela}
          lupa={preview.lupa}
          ingredientesTexto={preview.ingredientesTexto}
          advertenciasTexto={preview.advertenciasTexto}
        />
      )}

      {/* Histórico de rótulos */}
      <section aria-labelledby="historico-titulo" className="space-y-3">
        <h2
          id="historico-titulo"
          className="text-xl font-semibold text-[#1B3A2E] flex items-center gap-2"
        >
          <History className="w-5 h-5 text-[#B07A63]" />
          Histórico de rótulos
        </h2>
        {rotulosLoading ? (
          <div className="p-6 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] text-sm text-[#8C7B6E]">
            Carregando rótulos salvos...
          </div>
        ) : rotulosError ? (
          <div
            role="alert"
            className="p-4 rounded-lg bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <p>Erro ao carregar os rótulos: {rotulosError}</p>
            <button
              type="button"
              onClick={onRetryLoadRotulos}
              className="px-3.5 py-2 text-xs font-medium rounded-md bg-[#8F2D2D] text-[#FAF7F1] hover:bg-[#752323] whitespace-nowrap"
            >
              Tentar novamente
            </button>
          </div>
        ) : rotulosOrdenados.length === 0 ? (
          <div className="p-6 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] text-sm text-[#8C7B6E] space-y-2">
            <p>Nenhum rótulo salvo para este produto.</p>
            <p className="font-medium text-[#1B3A2E]">
              Para aprovar um rótulo: 1. Salve o rascunho → 2. Revise a
              pré-visualização acima → 3. Aprove no histórico. Nada é
              aprovado sem a RT.
            </p>
          </div>
        ) : (
          <div className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] divide-y divide-[#E8D5CC]">
            {rotulosOrdenados.map((rotulo) => {
              const selecionado = rotuloSelecionadoId === rotulo.id;
              const ehRecente = rotuloRecente?.id === rotulo.id;
              const comDadosAusentes = temDadosAusentes(rotulo.tabela);
              return (
                <div key={rotulo.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setRotuloSelecionadoId(selecionado ? null : rotulo.id)
                      }
                      className="flex flex-wrap items-center gap-2 text-left"
                    >
                      <FileText className="w-4 h-4 text-[#B07A63]" />
                      <span className="text-sm font-semibold text-[#1B3A2E]">
                        Rótulo — porção de{' '}
                        {formatarValorComUnidade(rotulo.porcaoGramas, 'g')}
                        {rotulo.porcaoItem ? ` (${rotulo.porcaoItem})` : ' (manual)'}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded font-medium ${ROTULO_STATUS_CLASS[rotulo.status]}`}
                      >
                        {ROTULO_STATUS_LABEL[rotulo.status]}
                      </span>
                      {ehRecente && (
                        <span className="text-xs px-2 py-0.5 rounded font-medium bg-[#1B3A2E] text-[#FAF7F1]">
                          Mais recente
                        </span>
                      )}
                    </button>
                    <span className="text-xs text-[#8C7B6E]">
                      Salvo em {formatData(rotulo.criadoEm)}
                      {rotulo.status === 'aprovado' && rotulo.aprovadoPor && (
                        <>
                          {' · '}Aprovado por {rotulo.aprovadoPor}
                          {rotulo.aprovadoEm ? ` em ${formatData(rotulo.aprovadoEm)}` : ''}
                        </>
                      )}
                    </span>
                  </div>

                  {comDadosAusentes && rotulo.status !== 'aprovado' && (
                    <p className="text-xs text-[#8A5641] flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      Este rótulo foi salvo com dados nutricionais ausentes —
                      complete os dados dos insumos antes de revisar ou aprovar.
                    </p>
                  )}

                  {selecionado && (
                    <div className="space-y-4 pt-2">
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm border-collapse">
                          <thead>
                            <tr className="border-b-2 border-[#1B3A2E]">
                              <th className="text-left py-2 pr-2 font-semibold text-[#1B3A2E]">
                                Informação nutricional
                              </th>
                              <th className="text-right py-2 px-2 font-semibold text-[#1B3A2E]">
                                Por 100 g
                              </th>
                              <th className="text-right py-2 px-2 font-semibold text-[#1B3A2E]">
                                Porção de{' '}
                                {formatarValorComUnidade(rotulo.porcaoGramas, 'g')}
                              </th>
                              <th className="text-right py-2 pl-2 font-semibold text-[#1B3A2E]">
                                %VD
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {rotulo.tabela.linhas.map((linha) => (
                              <tr
                                key={linha.nutriente}
                                className="border-b border-[#E8D5CC]"
                              >
                                <td className="py-1.5 pr-2 text-[#1A1A18]">
                                  {linha.rotulo}
                                </td>
                                <td className="py-1.5 px-2 text-right tabular-nums text-[#1A1A18]">
                                  {formatarValorComUnidade(linha.por100g, linha.unidade)}
                                </td>
                                <td className="py-1.5 px-2 text-right tabular-nums text-[#1A1A18]">
                                  {formatarValorComUnidade(linha.porcao, linha.unidade)}
                                </td>
                                <td className="py-1.5 pl-2 text-right tabular-nums text-[#1A1A18]">
                                  {linha.vdPercentual === null
                                    ? '—'
                                    : `${linha.vdPercentual}%`}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="text-xs text-[#8C7B6E]">{rotulo.tabela.notaRodape}</p>
                      {rotulo.lupa.vedada ? (
                        <p className="text-sm text-[#8A5641]">
                          Rotulagem frontal vedada: {rotulo.lupa.motivoVedacao}
                        </p>
                      ) : rotulo.lupa.aciona ? (
                        <div className="flex flex-wrap gap-2">
                          {rotulo.lupa.nutrientes.map((n) => (
                            <span
                              key={n}
                              className="px-3 py-1.5 rounded-md bg-[#1A1A18] text-[#FAF7F1] text-xs font-bold tracking-wide"
                            >
                              {LUPA_SELO[n]}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-[#4A7A60]">
                          Sem advertência de lupa para este produto.
                        </p>
                      )}
                      <p className="text-sm leading-relaxed text-[#1A1A18]">
                        {rotulo.ingredientesTexto}
                      </p>
                      {rotulo.advertenciasTexto && (
                        <p className="text-sm leading-relaxed font-semibold text-[#1A1A18] whitespace-pre-line">
                          {rotulo.advertenciasTexto}
                        </p>
                      )}
                      {rotulo.instrucoesPreparo && (
                        <ul className="text-sm leading-relaxed text-[#1A1A18] space-y-1">
                          {rotulo.instrucoesPreparo.map((linha, i) => (
                            <li key={linha} className={i === 0 ? 'font-bold' : ''}>
                              {linha}
                            </li>
                          ))}
                        </ul>
                      )}

                      {/* Fluxo de status */}
                      <div className="pt-3 border-t border-[#E8D5CC] space-y-3">
                        {rotulo.status === 'rascunho' && (
                          <div className="flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={() => void handleMarcarRevisado(rotulo)}
                              disabled={
                                savingRevisadoId === rotulo.id || comDadosAusentes
                              }
                              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-60"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>
                                {savingRevisadoId === rotulo.id
                                  ? 'Marcando...'
                                  : 'Marcar como revisado'}
                              </span>
                            </button>
                            {comDadosAusentes && (
                              <p className="text-xs text-[#8A5641]">
                                Complete os dados nutricionais ausentes antes de
                                revisar.
                              </p>
                            )}
                          </div>
                        )}
                        {rotulo.status === 'revisado' && (
                          <div className="space-y-2">
                            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                              <div className="flex-1 max-w-xs">
                                <label
                                  htmlFor={`rotulagem-aprovado-por-${rotulo.id}`}
                                  className={labelClass}
                                >
                                  Aprovado por (nome de quem aprova)
                                </label>
                                <input
                                  id={`rotulagem-aprovado-por-${rotulo.id}`}
                                  type="text"
                                  value={aprovadoPor}
                                  onChange={(e) => setAprovadoPor(e.target.value)}
                                  placeholder="Ex.: Marcielly Gazola"
                                  className={inputClass}
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => void handleAprovar(rotulo)}
                                disabled={
                                  aprovandoId === rotulo.id ||
                                  aprovadoPor.trim() === '' ||
                                  comDadosAusentes
                                }
                                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] disabled:opacity-60 whitespace-nowrap shrink-0"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>
                                  {aprovandoId === rotulo.id ? 'Aprovando...' : 'Aprovar'}
                                </span>
                              </button>
                            </div>
                            {aprovadoPor.trim() === '' && (
                              <p className="text-xs text-[#8C7B6E]">
                                Informe o nome de quem aprova para habilitar o
                                botão — a aprovação exige o nome da RT.
                              </p>
                            )}
                            {comDadosAusentes && (
                              <p className="text-xs text-[#8A5641]">
                                Complete os dados nutricionais ausentes antes de
                                aprovar.
                              </p>
                            )}
                          </div>
                        )}
                        {rotulo.status === 'aprovado' && (
                          <p className="text-sm text-[#4A7A60] flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                            Aprovado por {rotulo.aprovadoPor ?? '—'}
                            {rotulo.aprovadoEm
                              ? ` em ${formatData(rotulo.aprovadoEm)}`
                              : ''}
                            .
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* §76 (A11): pescado — denominação/glaciamento/origem */}
      <PescadoRotulagemPanel
        denominacaoInicial={produto.nome}
        inspecaoInicial={produto.registroSim}
      />
    </div>
  );
}
