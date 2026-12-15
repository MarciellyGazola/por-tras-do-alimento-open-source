/**
 * §85 — Rótulo guiado (experiência tipo "IA que pergunta passo a passo",
 * sem IA externa: determinístico, custo zero, decisão da RT).
 * Lógica pura: passos conversacionais, checklist norma a norma,
 * validador de rótulo existente (texto colado) e SVG frente/verso
 * exportável para a gráfica. Nenhum valor é inventado: campo vazio
 * vira [preencher] e item de checklist pendente.
 * Normas citadas já conferidas no módulo (rotulagemLogic/dadosRotulagem):
 * RDC 429/2020 + IN 75/2020 (tabela/lupa), RDC 727/2022 (geral),
 * Lei 10.674/2003 (glúten), RDC 259/2002 substituída — não afirmar
 * além do que o sistema já registra com fonte+data.
 */

import { DADOS_RT } from './dadosRt';

export interface DadosRotuloGuiado {
  denominacao: string;
  marca: string;
  pesoLiquido: string;
  pesoDrenado: string;
  fabricante: string;
  cnpjFabricante: string;
  enderecoFabricante: string;
  jurisdicao: 'SIM' | 'SIE' | 'SIF' | 'SISBI' | 'vigilancia' | '';
  registroInspecao: string;
  validade: string;
  lote: string;
  conservacao: string;
  instrucoesUso: string;
  responsavelTecnico: string;
  larguraMm: number;
  alturaMm: number;
}

export const DADOS_ROTULO_VAZIO: DadosRotuloGuiado = {
  denominacao: '', marca: '', pesoLiquido: '', pesoDrenado: '',
  fabricante: '', cnpjFabricante: '', enderecoFabricante: '', jurisdicao: '',
  registroInspecao: '', validade: '', lote: '', conservacao: '',
  instrucoesUso: '', responsavelTecnico: `${DADOS_RT.nome} — Médica Veterinária — ${DADOS_RT.crmv}`,
  larguraMm: 100, alturaMm: 70,
};

export interface PassoGuiado {
  id: string;
  pergunta: string;
  porque: string;
  campo: keyof DadosRotuloGuiado | null;
  feito: boolean;
}

/** Perguntas na ordem em que uma consultora montaria o rótulo. */
export function passosGuiados(d: DadosRotuloGuiado): PassoGuiado[] {
  const defs: Array<[string, string, string, keyof DadosRotuloGuiado]> = [
    ['denominacao', 'Qual a denominação de venda do produto?', 'É o nome regulamentado (RTIQ/catálogo), não o nome fantasia. Sem ela o rótulo não identifica o produto.', 'denominacao'],
    ['marca', 'Qual a marca/nome fantasia que vai na frente?', 'Vai no painel principal, sem induzir a erro sobre a natureza do produto.', 'marca'],
    ['peso', 'Qual o peso líquido (e drenado/glaciado, se houver)?', 'Conteúdo líquido é obrigatório no painel principal; pescado glaciado exige líquido × drenado.', 'pesoLiquido'],
    ['fabricante', 'Quem fabrica (razão social) e onde?', 'Identificação do fabricante/fracionador com endereço é obrigatória.', 'fabricante'],
    ['jurisdicao', 'Sob qual inspeção ele é vendido: SIM, SIE, SIF, SISBI ou vigilância?', 'A jurisdição decide carimbo, registro e o que pode ser declarado — regra de SIF não se impõe a SIM sem SISBI.', 'jurisdicao'],
    ['registro', 'Qual o nº de registro/carimbo da inspeção?', 'Produto de origem animal só circula com o carimbo do serviço competente.', 'registroInspecao'],
    ['validade', 'Qual a validade e como ela é expressa?', 'Prazo de validade + lote permitem rastreabilidade e recall.', 'validade'],
    ['conservacao', 'Como conservar antes e depois de abrir?', 'Condição de conservação é informação obrigatória e protege o consumidor.', 'conservacao'],
    ['dimensoes', 'Qual o tamanho do rótulo na embalagem (mm)?', 'Define área do painel principal, tamanho da lupa e fonte mínima legível.', 'larguraMm'],
  ];
  return defs.map(([id, pergunta, porque, campo]) => ({
    id, pergunta, porque, campo,
    feito: campo === 'larguraMm' ? d.larguraMm > 0 && d.alturaMm > 0 : String(d[campo]).trim() !== '',
  }));
}

export function proximaPergunta(d: DadosRotuloGuiado): PassoGuiado | null {
  return passosGuiados(d).find((p) => !p.feito) ?? null;
}

export interface ItemChecklistRotulo {
  item: string;
  norma: string;
  status: 'ok' | 'pendente' | 'conferir';
  detalhe: string;
}

export function checklistConferencia(
  d: DadosRotuloGuiado,
  ctx: { temTabela: boolean; lupaAciona: boolean; lupaVedada: boolean; temIngredientes: boolean; temAdvertencias: boolean; avisosTabela: number },
): ItemChecklistRotulo[] {
  const ok = (v: string) => v.trim() !== '';
  return [
    { item: 'Denominação de venda', norma: 'RDC 727/2022; RTIQ do produto', status: ok(d.denominacao) ? 'conferir' : 'pendente', detalhe: ok(d.denominacao) ? `"${d.denominacao}" — conferir contra o RTIQ/catálogo vigente.` : 'Não informada.' },
    { item: 'Tabela nutricional (100 g, porção, %VD)', norma: 'RDC 429/2020 + IN 75/2020', status: !ctx.temTabela ? 'pendente' : ctx.avisosTabela > 0 ? 'conferir' : 'ok', detalhe: ctx.avisosTabela > 0 ? `${ctx.avisosTabela} aviso(s) de cálculo para a RT revisar.` : 'Calculada da ficha técnica.' },
    { item: 'Rotulagem frontal (lupa)', norma: 'RDC 429/2020, arts. 18–19; IN 75/2020, Anexos XV/XVI', status: 'conferir', detalhe: ctx.lupaVedada ? 'Vedada para este alimento (Anexo XVI) — não veicular.' : ctx.lupaAciona ? 'Aciona: selo no painel principal, área conforme a embalagem.' : 'Não aciona pelos limites do Anexo XV.' },
    { item: 'Lista de ingredientes em ordem decrescente', norma: 'RDC 727/2022', status: ctx.temIngredientes ? 'ok' : 'pendente', detalhe: 'Gerada das quantidades da ficha; aditivos com função.' },
    { item: 'Alérgicos, glúten e lactose', norma: 'RDC 727/2022; Lei 10.674/2003', status: ctx.temAdvertencias ? 'conferir' : 'pendente', detalhe: 'Conferir "contém/pode conter" contra a planta real.' },
    { item: 'Conteúdo líquido / drenado', norma: 'RDC 727/2022; metrologia legal (Inmetro)', status: ok(d.pesoLiquido) ? 'conferir' : 'pendente', detalhe: ok(d.pesoDrenado) ? `Líquido ${d.pesoLiquido}, drenado ${d.pesoDrenado}.` : 'Declarar peso líquido; drenado quando houver líquido de cobertura/glaciamento.' },
    { item: 'Fabricante, CNPJ e endereço', norma: 'RDC 727/2022', status: ok(d.fabricante) && ok(d.cnpjFabricante) && ok(d.enderecoFabricante) ? 'ok' : 'pendente', detalhe: 'Razão social, CNPJ e endereço do estabelecimento.' },
    { item: 'Inspeção e carimbo (jurisdição)', norma: 'SIM/SIE/SIF/SISBI conforme o caso', status: ok(d.jurisdicao) && ok(d.registroInspecao) ? 'conferir' : 'pendente', detalhe: 'Carimbo do serviço competente; não impor regra de outra jurisdição.' },
    { item: 'Validade, lote e conservação', norma: 'RDC 727/2022', status: ok(d.validade) && ok(d.conservacao) ? 'ok' : 'pendente', detalhe: 'Lote pode ser impresso na embalagem; validade e conservação no rótulo.' },
    { item: 'Instruções de uso (quando aplicável)', norma: 'RDC 727/2022', status: ok(d.instrucoesUso) ? 'ok' : 'conferir', detalhe: ok(d.instrucoesUso) ? 'Declaradas no verso do SVG.' : 'Vazio: confirmar se é N.A. ou preencher (preparo/uso após abrir).' },
    { item: 'Legibilidade (fonte, contraste, área da lupa)', norma: 'IN 75/2020 (modelos e dimensões)', status: 'conferir', detalhe: `Rótulo ${d.larguraMm}×${d.alturaMm} mm — conferir fonte mínima e área do selo na arte final da gráfica.` },
  ];
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();

export interface DivergenciaRotulo { tipo: string; detalhe: string }

/** Validador de rótulo existente: compara texto colado (OCR/manual)
 *  com o esperado calculado. Aponta, nunca corrige sozinho. */
export function validarRotuloExistente(
  texto: string,
  esperado: { denominacao: string; ingredientes: string[]; alergenicos: string[]; lupa: string[]; pesoLiquido: string },
): DivergenciaRotulo[] {
  const t = norm(texto);
  const out: DivergenciaRotulo[] = [];
  if (!t) return [{ tipo: 'vazio', detalhe: 'Nenhum texto colado para validar.' }];
  if (esperado.denominacao && !t.includes(norm(esperado.denominacao)))
    out.push({ tipo: 'denominacao', detalhe: `Denominação esperada "${esperado.denominacao}" não encontrada no texto.` });
  for (const ing of esperado.ingredientes)
    if (ing && !t.includes(norm(ing)))
      out.push({ tipo: 'ingrediente-ausente', detalhe: `Ingrediente "${ing}" da ficha não aparece no rótulo.` });
  // ordem decrescente: posições crescentes no texto
  const pos = esperado.ingredientes.map((i) => t.indexOf(norm(i))).filter((p) => p >= 0);
  if (pos.some((p, i) => i > 0 && p < pos[i - 1]))
    out.push({ tipo: 'ordem-ingredientes', detalhe: 'Ingredientes fora da ordem decrescente da ficha.' });
  for (const a of esperado.alergenicos)
    if (a && !t.includes(norm(a)))
      out.push({ tipo: 'alergenico-ausente', detalhe: `Advertência de "${a}" não encontrada — risco de autuação.` });
  for (const l of esperado.lupa)
    if (!t.includes(norm(l)))
      out.push({ tipo: 'lupa-ausente', detalhe: `Selo frontal "${l}" não encontrado no texto.` });
  if (esperado.lupa.length === 0 && /alto em/.test(t))
    out.push({ tipo: 'lupa-indevida', detalhe: 'Texto traz "ALTO EM" mas a avaliação não aciona a lupa.' });
  if (esperado.pesoLiquido && !t.includes(norm(esperado.pesoLiquido)))
    out.push({ tipo: 'peso', detalhe: `Peso líquido "${esperado.pesoLiquido}" não encontrado.` });
  if (!/informacao nutricional/.test(t))
    out.push({ tipo: 'tabela', detalhe: '"INFORMAÇÃO NUTRICIONAL" não encontrada.' });
  if (!/(contem|nao contem) gluten/.test(t))
    out.push({ tipo: 'gluten', detalhe: 'Declaração de glúten (CONTÉM/NÃO CONTÉM GLÚTEN) não encontrada.' });
  return out;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export interface LinhaSvg { rotulo: string; por100: string; porcao: string; vd: string }

/** Largura estimada (mm) de texto Arial — conservadora p/ não transbordar. */
const larguraTexto = (s: string, size: number, bold = false) =>
  s.length * size * (bold ? 0.58 : 0.54);
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Quebra em linhas que cabem em maxW (mm); palavra maior que a linha é
 *  partida por caracteres — nunca transborda a largura do rótulo. */
function quebrarLinhas(txt: string, maxW: number, size: number, bold = false): string[] {
  const maxChars = Math.max(4, Math.floor(maxW / (size * (bold ? 0.58 : 0.54))));
  const linhas: string[] = [];
  let cur = '';
  for (const palavra of txt.split(/\s+/).filter(Boolean)) {
    const partes: string[] = [];
    for (let i = 0; i < palavra.length; i += maxChars) partes.push(palavra.slice(i, i + maxChars));
    for (const parte of partes) {
      if (!cur) cur = parte;
      else if ((cur + ' ' + parte).length <= maxChars) cur += ' ' + parte;
      else { linhas.push(cur); cur = parte; }
    }
  }
  if (cur) linhas.push(cur);
  return linhas.length ? linhas : [''];
}

/** Bloco de texto com quebra; devolve o SVG e a altura ocupada (mm). */
function blocoTexto(
  txt: string, x: number, y: number, maxW: number, size: number,
  opts: { bold?: boolean; anchor?: 'start' | 'middle'; fill?: string } = {},
): { svg: string; altura: number } {
  const linhas = quebrarLinhas(txt, maxW, size, opts.bold);
  const passo = size + 1;
  const svg = linhas.map((l, i) =>
    `<text x="${r1(x)}" y="${r1(y + i * passo)}" font-size="${r1(size)}" font-family="Arial"${opts.bold ? ' font-weight="bold"' : ''}${opts.anchor ? ` text-anchor="${opts.anchor}"` : ''}${opts.fill ? ` fill="${opts.fill}"` : ''}>${esc(l)}</text>`,
  ).join('');
  return { svg, altura: linhas.length * passo };
}

/** Fonte que faz o texto caber numa linha só. §104 blindagem: o
 *  piso é preferência de legibilidade, não limite — texto extremo
 *  (valor de tabela/selo longo em rótulo mínimo) encolhe abaixo do
 *  piso até caber, nunca transborda o painel. Fonte mínima legal
 *  segue item de conferência na arte final (checklist), não aqui. */
function fonteQueCabe(txt: string, maxW: number, size: number, bold = false, _piso = 1.8): number {
  let s = size;
  while (s > 0.8 && larguraTexto(txt, s, bold) > maxW) s -= 0.1;
  return Math.max(0.8, r1(s));
}

/** SVG frente+verso nas dimensões reais (mm) — arte de referência
 *  para a gráfica, não arte final aprovada.
 *  §104 restante: layout dinâmico — frente quebra/encolhe marca,
 *  denominação e peso; selos da lupa cabem na largura; verso empilha
 *  tabela → nota → ingredientes → advertências → instruções →
 *  identificação sem sobrepor nem transbordar (a altura cresce). */
export function gerarSvgRotulo(
  d: DadosRotuloGuiado,
  ctx: { linhas: LinhaSvg[]; porcaoTexto: string; ingredientes: string; advertencias: string; lupaSelos: string[]; notaRodape: string },
): string {
  const W = Math.max(40, d.larguraMm), H = Math.max(30, d.alturaMm);
  const margem = 3, utilW = W - margem * 2;

  // ---- Frente ----
  const nSelos = ctx.lupaSelos.length;
  const seloW = nSelos ? Math.min(22, (utilW - (nSelos - 1) * 2) / nSelos) : 0;
  const seloH = seloW ? Math.max(8, 14 * (seloW / 22)) : 0;
  const selos = ctx.lupaSelos.map((s, i) => {
    const nut = s.replace(/^ALTO EM /, '');
    const f1 = fonteQueCabe('ALTO EM', seloW - 2, 2.6, true, 1.4);
    const f2 = fonteQueCabe(nut, seloW - 2, 2.4, true, 1.4);
    return `<g transform="translate(${r1(margem + i * (seloW + 2))},${r1(H - margem - seloH)})"><rect width="${r1(seloW)}" height="${r1(seloH)}" fill="#000"/><text x="${r1(seloW / 2)}" y="${r1(seloH * 0.42)}" font-size="${f1}" fill="#fff" text-anchor="middle" font-family="Arial" font-weight="bold">ALTO EM</text><text x="${r1(seloW / 2)}" y="${r1(seloH * 0.78)}" font-size="${f2}" fill="#fff" text-anchor="middle" font-family="Arial" font-weight="bold">${esc(nut)}</text></g>`;
  }).join('');

  const pesoTxt = `Peso líq.: ${d.pesoLiquido.trim() || '[preencher]'}${d.pesoDrenado ? ` · Drenado: ${d.pesoDrenado}` : ''}`;
  const frenteBlocos = (fator: number) => [
    { txt: d.marca.trim() || d.denominacao.trim() || '[preencher]', size: 6 * fator, bold: true },
    { txt: d.denominacao.trim() || '[preencher]', size: 4.5 * fator, bold: false },
    { txt: pesoTxt, size: 4 * fator, bold: false },
  ].map((b) => ({ ...b, linhas: quebrarLinhas(b.txt, utilW, b.size, b.bold).length }));
  let fator = 1;
  const alturaFrente = (f: number) =>
    frenteBlocos(f).reduce((acc, b) => acc + b.linhas * (b.size + 1) + 2, 0);
  const disponivelFrente = H - margem * 2 - (seloH ? seloH + 2 : 0);
  while (fator > 0.45 && alturaFrente(fator) > disponivelFrente) fator -= 0.05;
  let yFrente = margem + 5;
  const frenteSvg = frenteBlocos(fator).map((b) => {
    const bloco = blocoTexto(b.txt, W / 2, yFrente, utilW, b.size, { bold: b.bold, anchor: 'middle' });
    yFrente += bloco.altura + 2;
    return bloco.svg;
  }).join('');

  // Tarja de rascunho dentro da frente (ângulo reduzido se preciso).
  let tarja = '';
  if (identificacaoRotuloFaltante(d).length) {
    const tw = W - 4, th = 12;
    let ang = 18;
    const cabe = (a: number) => {
      const rad = (a * Math.PI) / 180;
      return tw * Math.cos(rad) + th * Math.sin(rad) <= W - 1
        && tw * Math.sin(rad) + th * Math.cos(rad) <= H - 1;
    };
    while (ang > 0 && !cabe(ang)) ang -= 2;
    const fonte = fonteQueCabe('RASCUNHO — NÃO USAR', tw - 4, 7, true, 2.4);
    tarja = `<g transform="rotate(${-ang} ${W / 2} ${H / 2})"><rect x="2" y="${r1(H / 2 - th / 2)}" width="${r1(tw)}" height="${th}" fill="#B91C1C" opacity="0.88"/><text x="${W / 2}" y="${r1(H / 2 + fonte * 0.36)}" font-size="${fonte}" fill="#fff" text-anchor="middle" font-family="Arial" font-weight="bold">RASCUNHO — NÃO USAR</text></g>`;
  }

  // ---- Verso (empilhado, altura dinâmica) ----
  const valW = Math.max(9, W * 0.14);
  const colVd = W - margem, colPorc = colVd - valW, col100 = colPorc - valW;
  const rotuloMaxW = Math.max(8, col100 - valW - margem - 1);
  let y = margem + 3;
  const partes: string[] = [];
  const empilha = (txt: string, size: number, bold = false, gap = 1.5) => {
    if (!txt.trim()) return;
    const bloco = blocoTexto(txt, margem, y, utilW, size, { bold });
    partes.push(bloco.svg);
    y += bloco.altura + gap;
  };
  empilha('INFORMAÇÃO NUTRICIONAL', fonteQueCabe('INFORMAÇÃO NUTRICIONAL', utilW, 4, true), true, 0.5);
  empilha(ctx.porcaoTexto, 2.8, false, 0.5);
  const cab = (txt: string, x: number) =>
    `<text x="${r1(x)}" y="${r1(y + 2.6)}" font-size="${fonteQueCabe(txt, valW, 2.6)}" font-family="Arial" text-anchor="end">${esc(txt)}</text>`;
  partes.push(cab('100 g', col100) + cab('Porção', colPorc) + cab('%VD*', colVd));
  y += 4;
  for (const l of ctx.linhas) {
    const fRot = fonteQueCabe(l.rotulo, rotuloMaxW, 3);
    const cel = (txt: string, x: number) =>
      `<text x="${r1(x)}" y="${r1(y + 3)}" font-size="${fonteQueCabe(txt, valW, 3)}" font-family="Arial" text-anchor="end">${esc(txt)}</text>`;
    partes.push(
      `<text x="${margem}" y="${r1(y + 3)}" font-size="${fRot}" font-family="Arial">${esc(l.rotulo)}</text>`
      + cel(l.por100, col100) + cel(l.porcao, colPorc) + cel(l.vd, colVd)
      + `<line x1="2" y1="${r1(y + 4.2)}" x2="${W - 2}" y2="${r1(y + 4.2)}" stroke="#999" stroke-width="0.2"/>`,
    );
    y += 4.2;
  }
  y += 1.5;
  empilha(ctx.notaRodape, 2.4);
  empilha('INGREDIENTES: ' + ctx.ingredientes, 2.8);
  empilha(ctx.advertencias, 2.8);
  if (d.instrucoesUso.trim()) empilha('Instruções de uso: ' + d.instrucoesUso.trim(), 2.8);
  empilha(
    `Fabricante: ${d.fabricante || '[preencher]'} · CNPJ: ${d.cnpjFabricante || '[preencher]'} · ${d.enderecoFabricante || '[preencher]'} · Inspeção: ${d.jurisdicao || '[preencher]'} ${d.registroInspecao} · Validade: ${d.validade || '[preencher]'} · Lote: ${d.lote || '[impresso]'} · Conservação: ${d.conservacao || '[preencher]'} · RT: ${d.responsavelTecnico}`,
    2.4,
  );
  const alturaVerso = Math.max(H, r1(y + margem));
  const totalW = W * 2 + 8;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}mm" height="${alturaVerso}mm" viewBox="0 0 ${totalW} ${alturaVerso}">
<rect x="0" y="0" width="${W}" height="${H}" fill="#fff" stroke="#000" stroke-width="0.4"/>
${frenteSvg}
${selos}
${tarja}
<g transform="translate(${W + 8},0)">
<rect x="0" y="0" width="${W}" height="${alturaVerso}" fill="#fff" stroke="#000" stroke-width="0.4"/>
${partes.join('\n')}
</g></svg>`;
}

/** §104: identificação mínima p/ arte final; sem ela só rascunho com tarja. */
export function identificacaoRotuloFaltante(d: DadosRotuloGuiado): string[] {
  const faltam: string[] = [];
  if (!d.denominacao.trim()) faltam.push('denominação');
  if (!d.pesoLiquido.trim()) faltam.push('peso líquido');
  if (!d.fabricante.trim()) faltam.push('fabricante');
  if (!d.cnpjFabricante.trim()) faltam.push('CNPJ');
  if (!d.enderecoFabricante.trim()) faltam.push('endereço');
  if (!d.jurisdicao) faltam.push('jurisdição');
  if (d.jurisdicao && d.jurisdicao !== 'vigilancia' && !d.registroInspecao.trim()) faltam.push('registro/carimbo');
  if (!d.validade.trim()) faltam.push('validade');
  if (!d.conservacao.trim()) faltam.push('conservação');
  return faltam;
}
export function podeExportarRotuloFinal(d: DadosRotuloGuiado): boolean {
  return identificacaoRotuloFaltante(d).length === 0;
}
