// §87 — fila pós §77b: PAC simplificado, auto de infração com alerta,
// antimicrobianos por lote (carência calculada, NUNCA dose), indicadores
// BEA mensuráveis, verificador de rótulo 2.0, dossiê GRSC como tela e
// fichas de doenças de notificação (IN MAPA 50/2013).
//
// Quarentena normativa: valor/prazo legal só com fonte oficial + data.
// - IN 50/2013 (24/09/2013): notificação obrigatória ao SVO; suspeita/
//   ocorrência das listas imediatas em até 24h do conhecimento (art. 2º).
//   Lista suína conferida em gov.br/agricultura (sanidade suídea) e texto
//   integral em defesa.agricultura.sp.gov.br — conferido 2026-12-11.
//   A lista COMPLETA é o Anexo da IN; aqui só fichas dos relevantes aos
//   clientes da RT, rotuladas como recorte.
// - IN 75/2020 Anexos XIX (termos autorizados), XX (critérios) e XXI
//   (aminoácidos); RDC 459/2020 (gordura trans industrial) — DOU
//   09/10/2020, conferido 2026-12-11. RDC 54/2012 revogada (§77b):
//   alegação hoje é IN 75/2020, nunca RDC 54.
// - Portaria SDA/MAPA 1.358/2025 GRSC vigente no monitor (fonte+data §77).
// - BEA: IN 113/2020 (suínos) citada onde vale; indicador sem limite
//   legal conferido nasce como meta da RT/boa prática, nunca NC legal.
// Nenhuma dose, diagnóstico ou escore privado é gerado aqui (§77b).

import type { OperacaoRegistro, Pac } from '../types/domain';
import { dadoNumero, dadoTexto, diasAte } from './operacaoLogic';

const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

function somarDias(dataISO: string, dias: number): string | null {
  const t = Date.parse(`${dataISO}T00:00:00Z`);
  if (Number.isNaN(t)) return null;
  return new Date(t + dias * 86_400_000).toISOString().slice(0, 10);
}

// ===========================================================================
// 1. PAC simplificado (pequeno porte) — modo no cliente
// ===========================================================================
// Pequeno porte não dispensa autocontrole: dispensa burocracia. O modo
// simplificado agrupa os PACs do cliente em 8 blocos essenciais, mostra
// o que falta e gera o documento único enxuto (1 PAC por bloco, registro
// simples). O que é exigência × boa prática depende da jurisdição do
// cliente (SIM/SIE/SIF/vigilância) — o texto gerado manda conferir.

export interface BlocoPacSimplificado {
  id: string;
  titulo: string;
  /** O que o bloco precisa responder, em linguagem de chão de fábrica. */
  pergunta: string;
  registroSimples: string;
  palavrasChave: string[];
}

export const PAC_SIMPLIFICADO_BLOCOS: BlocoPacSimplificado[] = [
  { id: 'agua', titulo: 'Água', pergunta: 'De onde vem a água, como é tratada e como sabe que está boa?', registroSimples: 'Análise de potabilidade arquivada + cloro residual quando aplicável', palavrasChave: ['agua', 'potabilidade', 'cloracao'] },
  { id: 'higienizacao', titulo: 'Higienização', pergunta: 'O que limpa, com o quê, quando e quem confere?', registroSimples: 'F05 por área/equipamento', palavrasChave: ['higieniz', 'limpeza', 'sanitiz', 'ppho'] },
  { id: 'pragas', titulo: 'Controle de pragas', pergunta: 'Onde estão as iscas/armadilhas e o que apareceu nelas?', registroSimples: 'Mapa de iscas + inspeção registrada', palavrasChave: ['praga', 'isca', 'roedor', 'inseto'] },
  { id: 'manipuladores', titulo: 'Manipuladores', pergunta: 'Quem manipula, está treinado e com saúde acompanhada?', registroSimples: 'Capacitação + validade do ASO (só a data, LGPD)', palavrasChave: ['manipulador', 'treinamento', 'saude do', 'higiene pessoal'] },
  { id: 'recebimento', titulo: 'Recebimento e fornecedores', pergunta: 'De quem compra, o que confere na chegada e o que recusa?', registroSimples: 'F04 por entrega', palavrasChave: ['recebimento', 'fornecedor', 'materia-prima', 'materia prima'] },
  { id: 'processo', titulo: 'Processo e temperaturas', pergunta: 'Quais temperaturas/tempos mandam no produto e onde anota?', registroSimples: 'F01 entrada/saída (2×/dia, §80)', palavrasChave: ['temperatura', 'processo', 'coccao', 'congelamento', 'refrigeracao', 'appcc'] },
  { id: 'rastreabilidade', titulo: 'Rastreabilidade e recolhimento', pergunta: 'Se der problema num lote, sabe de onde veio e para onde foi?', registroSimples: 'Lote um passo atrás/à frente + mock recall anual (padrão do sistema)', palavrasChave: ['rastreab', 'recolhimento', 'recall', 'lote'] },
  { id: 'residuos', titulo: 'Resíduos e manutenção', pergunta: 'Para onde vai o resíduo e o que quebra é consertado como?', registroSimples: 'Destino registrado + manutenção/calibração em dia', palavrasChave: ['residuo', 'manutencao', 'calibracao', 'dejeto'] },
];

export interface AvaliacaoPacSimplificado {
  blocos: Array<{ bloco: BlocoPacSimplificado; pacs: Pac[]; coberto: boolean }>;
  cobertos: number;
  total: number;
  pct: number;
  faltando: string[];
}

export function avaliarPacSimplificado(pacs: Pac[]): AvaliacaoPacSimplificado {
  const vigentes = pacs.filter((p) => p.status !== 'desatualizado');
  const blocos = PAC_SIMPLIFICADO_BLOCOS.map((bloco) => {
    const doBloco = vigentes.filter((p) => {
      const texto = norm(`${p.numero} ${p.titulo} ${p.descricao ?? ''} ${p.campoAplicacao ?? ''}`);
      return bloco.palavrasChave.some((k) => texto.includes(k));
    });
    return { bloco, pacs: doBloco, coberto: doBloco.length > 0 };
  });
  const cobertos = blocos.filter((b) => b.coberto).length;
  return {
    blocos,
    cobertos,
    total: blocos.length,
    pct: Math.round((cobertos / blocos.length) * 100),
    faltando: blocos.filter((b) => !b.coberto).map((b) => b.bloco.titulo),
  };
}

/** Documento único enxuto: rascunho [preencher], nunca final automático. */
export function gerarTextoPacSimplificado(
  clienteNome: string,
  pacs: Pac[],
  jurisdicao: string,
): string {
  const av = avaliarPacSimplificado(pacs);
  const linhas = [
    `PAC SIMPLIFICADO — ${clienteNome || '[preencher: cliente]'}`,
    `Jurisdição: ${jurisdicao || '[preencher: SIM/SIE/SIF/vigilância — conferir o que o serviço exige; regra de outra jurisdição não se impõe]'}`,
    `Responsável técnica: Marcielly Borba Gazola — Médica Veterinária — CRMV-RS 25629`,
    `Cobertura atual: ${av.cobertos}/${av.total} blocos (${av.pct}%)${av.faltando.length ? ` — faltando: ${av.faltando.join(', ')}` : ''}`,
    '',
  ];
  for (const { bloco, pacs: doBloco, coberto } of av.blocos) {
    linhas.push(`## ${bloco.titulo}`);
    linhas.push(`Pergunta que o procedimento responde: ${bloco.pergunta}`);
    linhas.push(`Registro simples: ${bloco.registroSimples}.`);
    linhas.push(
      coberto
        ? `Procedimento(s) do cliente: ${doBloco.map((p) => `${p.numero} — ${p.titulo}`).join('; ')}.`
        : 'Procedimento: [preencher — bloco sem PAC vigente; elaborar antes de afirmar conformidade].',
    );
    linhas.push('Responsável: [____] · Frequência: [____] · O que fazer quando sai do padrão: [____]', '');
  }
  linhas.push(
    'Nota: rascunho de organização para pequeno porte. Não dispensa o que a norma da jurisdição exige; conferir fonte oficial vigente antes de protocolar/apresentar.',
  );
  return linhas.join('\n');
}

// ===========================================================================
// 2. Auto de infração — registro com alerta de prazo
// ===========================================================================
// Prazo é o impresso no auto/norma do órgão (modelo §77b): o sistema
// nunca inventa prazo legal. Alerta interno: metade do prazo e 2 dias
// antes (gestão da RT, rotulado assim).

export type EstadoAutoInfracao =
  | 'sem-prazo'
  | 'em-prazo'
  | 'metade'
  | 'critico'
  | 'vencido'
  | 'protocolado';

export interface AvaliacaoAutoInfracao {
  estado: EstadoAutoInfracao;
  prazoDefesa: string | null;
  diasRestantes: number | null;
  leitura: string;
}

export function avaliarAutoInfracao(
  dados: Record<string, unknown>,
  hojeISO: string,
): AvaliacaoAutoInfracao {
  const prazo = dadoTexto(dados, 'prazoDefesa');
  if (dadoTexto(dados, 'protocoloDefesa') || dadoTexto(dados, 'dataProtocolo')) {
    return { estado: 'protocolado', prazoDefesa: prazo, diasRestantes: prazo ? diasAte(prazo, hojeISO) : null, leitura: 'Defesa protocolada — acompanhar decisão e prazo de recurso do órgão.' };
  }
  if (!prazo) {
    return { estado: 'sem-prazo', prazoDefesa: null, diasRestantes: null, leitura: 'Prazo de defesa não registrado — conferir no auto e na norma do órgão hoje; sem prazo registrado não há alerta.' };
  }
  const dias = diasAte(prazo, hojeISO);
  if (dias === null) return { estado: 'sem-prazo', prazoDefesa: prazo, diasRestantes: null, leitura: 'Data do prazo inválida — corrigir o registro.' };
  if (dias < 0) return { estado: 'vencido', prazoDefesa: prazo, diasRestantes: dias, leitura: `Prazo vencido há ${Math.abs(dias)} dia(s) sem protocolo registrado — verificar recurso/efeito na norma do órgão.` };
  if (dias <= 2) return { estado: 'critico', prazoDefesa: prazo, diasRestantes: dias, leitura: `Faltam ${dias} dia(s) para o prazo de defesa — protocolar pelo canal oficial e guardar comprovante.` };
  const recebimento = dadoTexto(dados, 'dataRecebimento');
  if (recebimento) {
    const total = diasAte(prazo, recebimento);
    if (total !== null && total > 0 && dias <= total / 2) {
      return { estado: 'metade', prazoDefesa: prazo, diasRestantes: dias, leitura: `Metade do prazo já passou (${dias} dia(s) restantes) — defesa em elaboração, evidências juntadas?` };
    }
  }
  return { estado: 'em-prazo', prazoDefesa: prazo, diasRestantes: dias, leitura: `${dias} dia(s) até o prazo de defesa.` };
}

// ===========================================================================
// 3. Antimicrobianos por lote — carência calculada, sem dose
// ===========================================================================
// O sistema registra o que foi aplicado (produto, princípio ativo, lote,
// datas, responsável, carência da bula/receita) e calcula a liberação.
// Dose, indicação e escolha de produto são do médico-veterinário
// prescritor: campo de dose é recusado na validação.

export interface AvaliacaoCarencia {
  estado: 'sem-dados' | 'em-carencia' | 'liberado' | 'destino-antes-da-liberacao';
  dataLiberacao: string | null;
  diasRestantes: number | null;
  leitura: string;
}

export function calcularCarencia(
  dados: Record<string, unknown>,
  hojeISO: string,
): AvaliacaoCarencia {
  const ultima = dadoTexto(dados, 'dataUltimaAplicacao') ?? dadoTexto(dados, 'dataAplicacao');
  const carenciaDias = dadoNumero(dados, 'carenciaDias');
  if (!ultima || carenciaDias === null || carenciaDias < 0) {
    return { estado: 'sem-dados', dataLiberacao: null, diasRestantes: null, leitura: 'Informe data da última aplicação e carência (dias, da bula/receita) para calcular a liberação.' };
  }
  const liberacao = somarDias(ultima, Math.ceil(carenciaDias));
  if (!liberacao) return { estado: 'sem-dados', dataLiberacao: null, diasRestantes: null, leitura: 'Data de aplicação inválida — corrigir o registro.' };
  const destino = dadoTexto(dados, 'dataDestinoPrevista');
  if (destino && destino < liberacao) {
    return { estado: 'destino-antes-da-liberacao', dataLiberacao: liberacao, diasRestantes: diasAte(liberacao, hojeISO), leitura: `Destino previsto (${destino}) ANTES da liberação pós-carência (${liberacao}) — não abater/coleta/entregar antes da liberação.` };
  }
  const dias = diasAte(liberacao, hojeISO);
  if (dias !== null && dias > 0) {
    return { estado: 'em-carencia', dataLiberacao: liberacao, diasRestantes: dias, leitura: `Em carência: liberação em ${liberacao} (faltam ${dias} dia(s)). Lote identificado e segregado do destino.` };
  }
  return { estado: 'liberado', dataLiberacao: liberacao, diasRestantes: dias, leitura: `Carência cumprida: liberado desde ${liberacao} (conferir bula/receita e registro antes do destino).` };
}

// ===========================================================================
// 4. Indicadores BEA mensuráveis (checklists granja/abate/leiteira)
// ===========================================================================
// Medir, não opinar (§77b módulo 14): cada indicador tem como medir e
// frequência; meta é da RT/cliente ou da norma citada — sem limite
// legal inventado. Valor fora da meta = plano de ação, não NC automática.

export interface IndicadorBea {
  id: string;
  segmento: 'granja-aves' | 'granja-suinos' | 'propriedade-leiteira' | 'abate';
  indicador: string;
  comoMedir: string;
  frequencia: string;
  fonte: string;
}

export const INDICADORES_BEA: IndicadorBea[] = [
  { id: 'aves-mortalidade', segmento: 'granja-aves', indicador: 'Mortalidade acumulada do lote (%)', comoMedir: 'Mortas acumuladas ÷ alojadas × 100, por galpão/lote', frequencia: 'Diária (registro) e fechamento do lote', fonte: 'Boa prática/meta da RT — sem limite legal afirmado' },
  { id: 'aves-cama', segmento: 'granja-aves', indicador: 'Cama seca e friável (% de pontos secos)', comoMedir: 'Pontos fixos do galpão avaliados seco/úmido/molhado na visita', frequencia: 'Por visita/lote', fonte: 'Boa prática/meta da RT' },
  { id: 'aves-lesoes', segmento: 'granja-aves', indicador: 'Aves com lesão grave sem atendimento (nº)', comoMedir: 'Contagem na inspeção do galpão; toda lesão grave tem destino registrado', frequencia: 'Diária pela equipe, conferida na visita', fonte: 'Boa prática/meta da RT' },
  { id: 'suinos-caudofagia', segmento: 'granja-suinos', indicador: 'Baías com caudofagia ativa (%)', comoMedir: 'Baías com mordedura de cauda em curso ÷ baías avaliadas × 100', frequencia: 'Por visita/fase', fonte: 'IN MAPA 113/2020 (BEA suínos) — conferir exigência no texto vigente' },
  { id: 'suinos-lesoes', segmento: 'granja-suinos', indicador: 'Animais com lesão/claudicação grave (nº)', comoMedir: 'Contagem por fase; destino (tratamento/baia hospitalar/eutanásia) registrado', frequencia: 'Diária pela equipe, conferida na visita', fonte: 'IN MAPA 113/2020 — conferir texto vigente' },
  { id: 'suinos-enriquecimento', segmento: 'granja-suinos', indicador: 'Baías com enriquecimento funcional (%)', comoMedir: 'Baías com material manipulável acessível e em uso ÷ avaliadas × 100', frequencia: 'Por visita', fonte: 'IN MAPA 113/2020 — conferir texto vigente' },
  { id: 'leiteira-claudicacao', segmento: 'propriedade-leiteira', indicador: 'Vacas com claudicação visível (%)', comoMedir: 'Vacas claudicando ao caminhar ÷ vacas avaliadas × 100', frequencia: 'Mensal/por visita', fonte: 'Boa prática/meta da RT' },
  { id: 'leiteira-escore', segmento: 'propriedade-leiteira', indicador: 'Vacas fora da faixa de escore corporal da fase (%)', comoMedir: 'Escore por fase (lactação/gestação) contra a faixa definida pela RT', frequencia: 'Mensal/por visita', fonte: 'Meta da RT — faixa não é limite legal' },
  { id: 'leiteira-mastite', segmento: 'propriedade-leiteira', indicador: 'Mastite clínica no mês (%) e CCS do tanque', comoMedir: 'Casos novos ÷ vacas em lactação × 100; CCS da análise do leite', frequencia: 'Mensal', fonte: 'IN MAPA 76/2018 (qualidade do leite) para CCS — conferir padrão vigente' },
  { id: 'abate-insensibilizacao', segmento: 'abate', indicador: 'Sinais de insensibilização eficaz (%)', comoMedir: 'Animais sem sinais de consciência após o método ÷ avaliados × 100, com ação imediata nos demais', frequencia: 'Por turno/lote auditado', fonte: 'Conferir norma de abate humanitário vigente da jurisdição antes de cobrar' },
  { id: 'abate-lesoes', segmento: 'abate', indicador: 'Lesões de transporte/manejo (nº por lote)', comoMedir: 'Contagem na recepção/abate por lote e origem', frequencia: 'Por lote', fonte: 'Boa prática/meta da RT; GTA e condições de transporte registradas' },
];

export function indicadoresBeaDoSegmento(segmento: IndicadorBea['segmento']): IndicadorBea[] {
  return INDICADORES_BEA.filter((i) => i.segmento === segmento);
}

/** Leitura contra a meta DA RT (nunca limite legal inventado). */
export function avaliarIndicadorBea(
  valor: number | null,
  metaRt: number | null,
  sentido: 'maximo' | 'minimo',
): { estado: 'sem-dados' | 'dentro-da-meta' | 'fora-da-meta'; leitura: string } {
  if (valor === null || metaRt === null) {
    return { estado: 'sem-dados', leitura: 'Sem valor medido ou sem meta da RT — medir primeiro, concluir depois.' };
  }
  const dentro = sentido === 'maximo' ? valor <= metaRt : valor >= metaRt;
  return dentro
    ? { estado: 'dentro-da-meta', leitura: `${valor} dentro da meta da RT (${metaRt}) — manter monitoramento.` }
    : { estado: 'fora-da-meta', leitura: `${valor} fora da meta da RT (${metaRt}) — plano de ação com prazo e responsável; não é NC legal automática.` };
}

// ===========================================================================
// 5. Verificador de rótulo 2.0 — alegações IN 75/2020 + RDC 459/2020
// ===========================================================================

export interface AchadoRotulo2 {
  tipo: string;
  severidade: 'erro' | 'conferir';
  detalhe: string;
  norma: string;
}

const TERMOS_ALEGACAO: Array<[RegExp, string]> = [
  [/\b(baixo|pouco|leve) (em|teor de)\b/, 'baixo'],
  [/\bmuito baixo em\b/, 'muito baixo'],
  [/\b(nao contem|livre de|zero|sem|isento de)\b[^.]{0,40}\b(acucar|gordura|sodio|sal|caloria|colesterol)\b/, 'não contém'],
  [/\bsem adicao de\b|\bzero adicao\b/, 'sem adição'],
  [/\b(alto conteudo|rico|alto teor)\b/, 'alto conteúdo'],
  [/\b(fonte de|com|contem)\b[^.]{0,30}\b(fibra|proteina|vitamina|ferro|calcio|omega)\b/, 'fonte'],
  [/\b(reduzido|menos|menor teor|light)\b/, 'reduzido/light'],
  [/\b(aumentado|mais)\b[^.]{0,30}\b(fibra|proteina|vitamina|ferro|calcio)\b/, 'aumentado'],
];

const ALEGACAO_SAUDE_PROIBIDA =
  /\b(cura|previne|trata|combate|emagrece|perda de peso|detox|anti-?inflamatorio|fortalece a imunidade|baixa o colesterol|controla a diabetes)\b/;

/**
 * Segunda camada sobre o validador §85: alegações nutricionais só com
 * termo autorizado (Anexo XIX) E critério de composição (Anexo XX);
 * gordura trans industrial é RDC 459/2020; alegação de saúde/doença
 * não é alegação nutricional. Aponta para conferir — quem conclui é a RT
 * com a tabela calculada na mão.
 */
export function verificarRotulo2(texto: string): AchadoRotulo2[] {
  const t = norm(texto);
  const out: AchadoRotulo2[] = [];
  if (!t) return out;
  if (/rdc (n[ºo.]? ?)?54\/?2012/.test(t)) {
    out.push({ tipo: 'norma-revogada', severidade: 'erro', detalhe: 'Cita RDC 54/2012, revogada — alegações nutricionais hoje seguem IN 75/2020 (Anexos XIX–XXI).', norma: 'IN 75/2020; RDC 54/2012 revogada (§77b)' });
  }
  const saude = t.match(ALEGACAO_SAUDE_PROIBIDA);
  if (saude) {
    out.push({ tipo: 'alegacao-saude', severidade: 'erro', detalhe: `Expressão "${saude[0]}" é alegação de saúde/doença, não alegação nutricional autorizada — retirar ou submeter ao rito próprio.`, norma: 'RDC 429/2020; IN 75/2020, Anexos XIX–XX' });
  }
  for (const [re, atributo] of TERMOS_ALEGACAO) {
    const m = t.match(re);
    if (m) {
      out.push({ tipo: 'alegacao-nutricional', severidade: 'conferir', detalhe: `Alegação "${m[0]}" (atributo: ${atributo}) — termo precisa estar no Anexo XIX e o produto precisa cumprir o critério do Anexo XX na porção/100 g; conferir com a tabela calculada.`, norma: 'IN 75/2020, Anexos XIX e XX' });
    }
  }
  if (/\b(zero|livre de|sem|nao contem)\b[^.]{0,30}\bgordura(s)? trans\b/.test(t)) {
    out.push({ tipo: 'gordura-trans', severidade: 'conferir', detalhe: 'Declaração sobre gordura trans: conferir limite de gordura trans industrial e a declaração na tabela antes de veicular "zero/sem".', norma: 'RDC 459/2020; IN 75/2020' });
  }
  if (/\bgordura(s)? (parcialmente )?hidrogenada/.test(t)) {
    out.push({ tipo: 'gordura-hidrogenada', severidade: 'conferir', detalhe: 'Ingrediente com gordura hidrogenada na lista — conferir restrição de gordura trans industrial e declaração correspondente.', norma: 'RDC 459/2020' });
  }
  if (/\blight\b/.test(t) && !/\b(reduzido|menos|menor)\b/.test(t)) {
    out.push({ tipo: 'light-sem-referencia', severidade: 'conferir', detalhe: '"Light" exige redução comparada a alimento de referência com declaração do atributo reduzido — conferir Anexo XX.', norma: 'IN 75/2020, Anexo XX' });
  }
  return out;
}

// ===========================================================================
// 6. Dossiê GRSC como tela (Portaria SDA/MAPA 1.358/2025)
// ===========================================================================

export interface ItemGrsc {
  id: string;
  grupo: 'documental' | 'in-loco';
  item: string;
}

export const GRSC_ITENS: ItemGrsc[] = [
  { id: 'certificado', grupo: 'documental', item: 'Certificado GRSC vigente (nº e validade registrados)' },
  { id: 'biosseguridade', grupo: 'documental', item: 'Plano de biosseguridade vigente e assinado' },
  { id: 'art', grupo: 'documental', item: 'ART do responsável técnico' },
  { id: 'agua', grupo: 'documental', item: 'Laudo de água dentro da validade exigida [conferir prazo no texto oficial]' },
  { id: 'contingencia', grupo: 'documental', item: 'Plano de contingência e procedimento de eutanásia' },
  { id: 'vacinacao', grupo: 'documental', item: 'Programa de vacinação registrado por lote' },
  { id: 'antimicrobianos', grupo: 'documental', item: 'Antimicrobianos por lote com carência e liberação calculada (sem dose sugerida)' },
  { id: 'limpeza', grupo: 'documental', item: 'Limpeza/desinfecção: produtos, diluição e tempo de contato' },
  { id: 'pragas-carcaças', grupo: 'documental', item: 'Controle de pragas e destino de carcaças/dejetos' },
  { id: 'indicadores', grupo: 'documental', item: 'Indicadores: mortalidade, descarte, positividade de monitoramentos (fonte e período)' },
  { id: 'vestiario', grupo: 'in-loco', item: 'Vestiário com separação área limpa/suja e fluxo de pessoas' },
  { id: 'quarentena', grupo: 'in-loco', item: 'Quarentena e origem dos reprodutores' },
  { id: 'cerca-acesso', grupo: 'in-loco', item: 'Cercamento e controle de veículos/visitantes com registro entrada/saída' },
  { id: 'barreiras', grupo: 'in-loco', item: 'Barreiras sanitárias funcionando, não só instaladas' },
  { id: 'agua-racao', grupo: 'in-loco', item: 'Água protegida/reservatório identificado; ração sem acesso de pragas' },
];

export interface AvaliacaoGrsc {
  feitos: number;
  total: number;
  pct: number;
  faltando: string[];
  validadeCertificado: string | null;
  leitura: string;
}

/** `dados.itens` = { [id]: true } marcado na tela; nunca emite certificado. */
export function avaliarGrsc(
  dados: Record<string, unknown>,
  hojeISO: string,
): AvaliacaoGrsc {
  const marcados =
    dados['itens'] && typeof dados['itens'] === 'object'
      ? (dados['itens'] as Record<string, unknown>)
      : {};
  const faltando = GRSC_ITENS.filter((i) => marcados[i.id] !== true).map((i) => i.item);
  const feitos = GRSC_ITENS.length - faltando.length;
  const validade = dadoTexto(dados, 'validadeCertificado');
  const dias = validade ? diasAte(validade, hojeISO) : null;
  const leitura =
    dias !== null && dias < 0
      ? `Certificado vencido há ${Math.abs(dias)} dia(s) — renovação é do órgão certificador; o sistema só organiza a evidência.`
      : dias !== null && dias <= 90
        ? `Certificado vence em ${dias} dia(s) — agendar auditoria/renovação com antecedência.`
        : faltando.length
          ? `${feitos}/${GRSC_ITENS.length} itens de evidência prontos; faltando ${faltando.length}.`
          : 'Evidência completa para a auditoria — certificação é ato do órgão, não do sistema.';
  return {
    feitos,
    total: GRSC_ITENS.length,
    pct: Math.round((feitos / GRSC_ITENS.length) * 100),
    faltando,
    validadeCertificado: validade,
    leitura,
  };
}

// ===========================================================================
// 7. Fichas de doenças de notificação — IN MAPA 50/2013 (recorte)
// ===========================================================================

export interface FichaNotificacao {
  doenca: string;
  especies: string;
  /** Lista do Anexo da IN 50/2013. */
  lista: 1 | 2 | 3 | 4;
  prazo: string;
  sinaisQueDisparam: string;
  conduta: string;
}

const CONDUTA_IMEDIATA =
  'Notificar o Serviço Veterinário Oficial (e-SISBRAVET/órgão estadual) em até 24h do conhecimento, isolar o lote, suspender movimentação e não coletar/descartar sem orientação oficial.';
const CONDUTA_CONFIRMADO =
  'Caso confirmado: notificar o Serviço Veterinário Oficial em até 24h do diagnóstico, isolar e seguir o programa oficial da doença.';

export const FICHAS_NOTIFICACAO_IN50: FichaNotificacao[] = [
  // Suínos — lista conferida em gov.br/agricultura (sanidade suídea).
  { doenca: 'Peste suína africana (PSA)', especies: 'Suínos', lista: 1, prazo: 'Imediata (≤24h), caso suspeito', sinaisQueDisparam: 'Febre alta, mortalidade súbita, hemorragias, cianose de extremidades', conduta: CONDUTA_IMEDIATA },
  { doenca: 'Peste suína clássica (PSC)', especies: 'Suínos', lista: 2, prazo: 'Imediata (≤24h), caso suspeito', sinaisQueDisparam: 'Febre, apatia, diarreia/constipação, mortalidade em leitões', conduta: CONDUTA_IMEDIATA },
  { doenca: 'Doença de Aujeszky', especies: 'Suínos (e outras)', lista: 2, prazo: 'Imediata (≤24h), caso suspeito', sinaisQueDisparam: 'Sinais nervosos em leitões, abortos, mortalidade neonatal', conduta: CONDUTA_IMEDIATA },
  { doenca: 'Síndrome reprodutiva e respiratória suína (PRRS)', especies: 'Suínos', lista: 1, prazo: 'Imediata (≤24h), caso suspeito', sinaisQueDisparam: 'Falhas reprodutivas + quadro respiratório em creche/terminação', conduta: CONDUTA_IMEDIATA },
  { doenca: 'Brucelose (Brucella suis)', especies: 'Suínos', lista: 3, prazo: 'Imediata (≤24h), caso confirmado', sinaisQueDisparam: 'Abortos, orquite, sorologia positiva', conduta: CONDUTA_CONFIRMADO },
  // Aves.
  { doenca: 'Influenza aviária', especies: 'Aves', lista: 1, prazo: 'Imediata (≤24h), caso suspeito', sinaisQueDisparam: 'Mortalidade súbita alta, sinais respiratórios/nervosos, queda de postura', conduta: CONDUTA_IMEDIATA },
  { doenca: 'Doença de Newcastle', especies: 'Aves', lista: 2, prazo: 'Imediata (≤24h), caso suspeito', sinaisQueDisparam: 'Sinais respiratórios, nervosos e digestivos com mortalidade', conduta: CONDUTA_IMEDIATA },
  { doenca: 'Salmoneloses (S. enteritidis, gallinarum, pullorum, typhimurium)', especies: 'Aves', lista: 3, prazo: 'Imediata (≤24h), caso confirmado', sinaisQueDisparam: 'Isolamento laboratorial em monitoramento oficial', conduta: CONDUTA_CONFIRMADO },
  { doenca: 'Micoplasmoses (M. gallisepticum, meleagridis, synoviae)', especies: 'Aves', lista: 3, prazo: 'Imediata (≤24h), caso confirmado', sinaisQueDisparam: 'Diagnóstico laboratorial em plantel de reprodução', conduta: CONDUTA_CONFIRMADO },
  // Bovinos/bubalinos e múltiplas espécies.
  { doenca: 'Febre aftosa', especies: 'Bovinos, suínos e outros biungulados', lista: 2, prazo: 'Imediata (≤24h), caso suspeito', sinaisQueDisparam: 'Vesículas/erosões em boca, tetos e cascos, salivação, claudicação', conduta: CONDUTA_IMEDIATA },
  { doenca: 'Raiva', especies: 'Múltiplas espécies', lista: 2, prazo: 'Imediata (≤24h), caso suspeito', sinaisQueDisparam: 'Alteração de comportamento, paralisia, agressividade ou apatia', conduta: CONDUTA_IMEDIATA },
  { doenca: 'Antraz (carbúnculo hemático)', especies: 'Múltiplas espécies', lista: 2, prazo: 'Imediata (≤24h), caso suspeito', sinaisQueDisparam: 'Morte súbita com sangue escuro sem coagular — NÃO abrir a carcaça', conduta: CONDUTA_IMEDIATA },
  { doenca: 'Estomatite vesicular', especies: 'Bovinos, equídeos, suínos', lista: 2, prazo: 'Imediata (≤24h), caso suspeito', sinaisQueDisparam: 'Vesículas em boca/tetos semelhantes às da aftosa', conduta: CONDUTA_IMEDIATA },
  { doenca: 'Encefalopatia espongiforme bovina (EEB)', especies: 'Bovinos', lista: 2, prazo: 'Imediata (≤24h), caso suspeito', sinaisQueDisparam: 'Sinais nervosos progressivos em bovino adulto', conduta: CONDUTA_IMEDIATA },
  { doenca: 'Brucelose (Brucella abortus)', especies: 'Bovinos e bubalinos', lista: 3, prazo: 'Imediata (≤24h), caso confirmado', sinaisQueDisparam: 'Aborto no terço final, retenção de placenta, sorologia positiva', conduta: CONDUTA_CONFIRMADO },
  { doenca: 'Tuberculose bovina', especies: 'Bovinos e bubalinos', lista: 3, prazo: 'Imediata (≤24h), caso confirmado', sinaisQueDisparam: 'Teste tuberculínico positivo, lesões em abate', conduta: CONDUTA_CONFIRMADO },
  { doenca: 'Língua azul', especies: 'Ovinos, bovinos e outros ruminantes', lista: 2, prazo: 'Imediata (≤24h), caso suspeito', sinaisQueDisparam: 'Febre, edema de face/língua, erosões orais, claudicação', conduta: CONDUTA_IMEDIATA },
  { doenca: 'Scrapie', especies: 'Ovinos e caprinos', lista: 2, prazo: 'Imediata (≤24h), caso suspeito', sinaisQueDisparam: 'Prurido intenso, sinais nervosos progressivos', conduta: CONDUTA_IMEDIATA },
];

export const AVISO_FICHAS_IN50 =
  'Recorte das fichas relevantes aos clientes da RT. A lista completa e vigente é o Anexo da IN MAPA 50/2013 (conferida em fonte oficial em 2026-12-11); doença exótica/emergente fora da lista também se notifica de imediato (art. 2º, §3º). Ficha não é diagnóstico.';

export function buscarFichasIn50(termo: string): FichaNotificacao[] {
  const t = norm(termo);
  if (!t) return FICHAS_NOTIFICACAO_IN50;
  return FICHAS_NOTIFICACAO_IN50.filter((f) =>
    norm(`${f.doenca} ${f.especies}`).includes(t),
  );
}

// ===========================================================================
// Validação dos novos tipos (operacao_registros)
// ===========================================================================

export function validarFilaPos87(input: {
  tipo: string;
  dados: Record<string, unknown>;
}): string | null {
  for (const chave of Object.keys(input.dados)) {
    if (/dose|dosagem|posologia/i.test(chave)) {
      return 'Dose não é registrada nem sugerida pelo sistema — prescrição é do médico-veterinário responsável; registre produto, lote, datas e carência da bula/receita.';
    }
  }
  if (input.tipo === 'auto-infracao' && !dadoTexto(input.dados, 'orgao')) {
    return 'Auto de infração precisa do órgão autuante (o prazo e o rito são os dele).';
  }
  if (input.tipo === 'antimicrobiano-lote') {
    if (!dadoTexto(input.dados, 'codigoLote')) return 'Antimicrobiano precisa do código do lote tratado.';
    const carencia = dadoNumero(input.dados, 'carenciaDias');
    if (carencia !== null && (carencia < 0 || carencia > 365)) {
      return 'Carência fora do plausível (0–365 dias) — conferir a bula/receita.';
    }
  }
  return null;
}

/** Alertas derivados §87 (Início/Operação): prazo de defesa e destino
 *  antes da liberação. Somem quando o registro muda (padrão §74). */
export function alertasFilaPos87(
  registros: OperacaoRegistro[],
  hojeISO: string,
): Array<{ registroId: string; estabId: string | null; tipo: string; titulo: string; item: string; data: string; estado: 'vencido' | 'vencendo'; dias: number }> {
  const out: ReturnType<typeof alertasFilaPos87> = [];
  for (const r of registros) {
    if (!r.ativo) continue;
    if (r.tipo === 'auto-infracao') {
      const av = avaliarAutoInfracao(r.dados, hojeISO);
      if ((av.estado === 'vencido' || av.estado === 'critico' || av.estado === 'metade') && av.prazoDefesa && av.diasRestantes !== null) {
        out.push({ registroId: r.id, estabId: r.estabId, tipo: r.tipo, titulo: r.titulo, item: 'Prazo de defesa (auto de infração)', data: av.prazoDefesa, estado: av.estado === 'vencido' ? 'vencido' : 'vencendo', dias: av.diasRestantes });
      }
    }
    if (r.tipo === 'antimicrobiano-lote') {
      const av = calcularCarencia(r.dados, hojeISO);
      if (av.estado === 'destino-antes-da-liberacao' && av.dataLiberacao) {
        out.push({ registroId: r.id, estabId: r.estabId, tipo: r.tipo, titulo: r.titulo, item: 'Destino antes da liberação pós-carência', data: av.dataLiberacao, estado: 'vencendo', dias: av.diasRestantes ?? 0 });
      }
    }
    if (r.tipo === 'grsc-dossie') {
      const av = avaliarGrsc(r.dados, hojeISO);
      if (av.validadeCertificado) {
        const dias = diasAte(av.validadeCertificado, hojeISO);
        if (dias !== null && dias <= 90) {
          out.push({ registroId: r.id, estabId: r.estabId, tipo: r.tipo, titulo: r.titulo, item: 'Validade do certificado GRSC', data: av.validadeCertificado, estado: dias < 0 ? 'vencido' : 'vencendo', dias });
        }
      }
    }
  }
  return out.sort((a, b) => a.dias - b.dias);
}
