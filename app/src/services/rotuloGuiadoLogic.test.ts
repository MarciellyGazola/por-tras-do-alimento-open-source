import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DADOS_ROTULO_VAZIO, checklistConferencia, gerarSvgRotulo,
  passosGuiados, proximaPergunta, validarRotuloExistente,
} from './rotuloGuiadoLogic';

const cheio = { ...DADOS_ROTULO_VAZIO, denominacao: 'Linguiça frescal', marca: 'Sabor da Casa', pesoLiquido: '500 g', fabricante: 'Embutidos Exemplo LTDA', enderecoFabricante: 'Rua A, 1 — FW/RS', jurisdicao: 'SIM' as const, registroInspecao: '0001/123', validade: '30 dias', conservacao: 'Manter refrigerado' };


  test('pergunta passo a passo e aponta a próxima', () => {
    assert.equal(proximaPergunta(DADOS_ROTULO_VAZIO)?.id, 'denominacao');
    assert.ok(passosGuiados(cheio).every((p) => p.feito));
    assert.equal(proximaPergunta(cheio), null);
  });
  test('checklist marca pendente sem inventar', () => {
    const c = checklistConferencia(DADOS_ROTULO_VAZIO, { temTabela: false, lupaAciona: false, lupaVedada: false, temIngredientes: false, temAdvertencias: false, avisosTabela: 0 });
    assert.ok(c.filter((i) => i.status === 'pendente').length > 5);
    assert.ok(c.every((i) => i.norma.length > 0));
  });
  test('validador acha divergências e aceita rótulo coerente', () => {
    const esp = { denominacao: 'Linguiça frescal', ingredientes: ['carne suína', 'sal'], alergenicos: ['CONTÉM DERIVADOS DE SOJA'], lupa: ['ALTO EM SÓDIO'], pesoLiquido: '500 g' };
    const ruim = validarRotuloExistente('LINGUIÇA sal, carne suína INFORMAÇÃO NUTRICIONAL', esp);
    assert.ok(ruim.map((d) => d.tipo).includes('ordem-ingredientes'));
    assert.ok(ruim.map((d) => d.tipo).includes('lupa-ausente'));
    assert.ok(ruim.map((d) => d.tipo).includes('gluten'));
    const bom = validarRotuloExistente('Linguiça frescal 500 g INGREDIENTES: carne suína, sal. ALÉRGICOS: CONTÉM DERIVADOS DE SOJA. CONTÉM GLÚTEN. ALTO EM SÓDIO INFORMAÇÃO NUTRICIONAL', esp);
    assert.deepEqual(bom, []);
  });
  test('SVG frente/verso com lupa, tabela e escape', () => {
    const svg = gerarSvgRotulo({ ...cheio, marca: 'A<B' }, { linhas: [{ rotulo: 'Sódio (mg)', por100: '800', porcao: '400', vd: '20' }], porcaoTexto: 'Porção: 50 g', ingredientes: 'carne suína, sal', advertencias: 'CONTÉM GLÚTEN.', lupaSelos: ['ALTO EM SÓDIO'], notaRodape: '*Percentual de valores diários.' });
    assert.ok(svg.includes('INFORMAÇÃO NUTRICIONAL'));
    assert.ok(svg.includes('SÓDIO'));
    assert.ok(svg.includes('A&lt;B'));
    assert.ok(!svg.includes('Quali AC'));
  });
import { identificacaoRotuloFaltante, podeExportarRotuloFinal } from './rotuloGuiadoLogic';
test('§104: sem identificação tarja rascunho e final bloqueado', () => {
  assert.equal(podeExportarRotuloFinal(DADOS_ROTULO_VAZIO), false);
  assert.ok(identificacaoRotuloFaltante(DADOS_ROTULO_VAZIO).includes('CNPJ'));
  const svg = gerarSvgRotulo(DADOS_ROTULO_VAZIO, { linhas: [], porcaoTexto: '', ingredientes: '', advertencias: '', lupaSelos: [], notaRodape: '' });
  assert.match(svg, /RASCUNHO — NÃO USAR/);
  const completo = { ...cheio, cnpjFabricante: '00.000.000/0001-00' };
  assert.equal(podeExportarRotuloFinal(completo), true);
});

test('§104 restante: SVG sem overflow/sobreposição com texto longo, rótulo pequeno e 3 selos', () => {
  const longo = {
    ...cheio, cnpjFabricante: '00.000.000/0001-00',
    marca: 'Marca Fantasia Muito Comprida de Alimentos Artesanais da Serra',
    denominacao: 'Linguiça frescal de carne suína com tempero caseiro especial',
    pesoLiquido: '500 g', pesoDrenado: '450 g',
    larguraMm: 40, alturaMm: 30,
    instrucoesUso: 'Manter refrigerado, consumir em até 3 dias após aberto e cozinhar bem antes do consumo.',
  };
  const svg = gerarSvgRotulo(longo, {
    linhas: [
      { rotulo: 'Carboidratos totais (g)', por100: '12,5', porcao: '6,3', vd: '2' },
      { rotulo: 'Sódio (mg)', por100: '800', porcao: '400', vd: '20' },
    ],
    porcaoTexto: 'Porção: 50 g (1 unidade) — porções por embalagem: cerca de 10',
    ingredientes: 'carne suína, toucinho, sal, alho, pimenta-do-reino, páprica defumada, conservador nitrito de sódio, antioxidante eritorbato de sódio, realçador de sabor glutamato monossódico e cultura starter selecionada',
    advertencias: 'ALÉRGICOS: PODE CONTER DERIVADOS DE SOJA E LEITE. NÃO CONTÉM GLÚTEN.',
    lupaSelos: ['ALTO EM AÇÚCAR ADICIONADO', 'ALTO EM GORDURA SATURADA', 'ALTO EM SÓDIO'],
    notaRodape: '*Percentual de valores diários fornecidos pela porção.',
  });
  const [, totalW, totalH] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)!.map(Number);
  assert.equal(totalW, 88);
  // Nenhuma linha de texto estimada mais larga que o painel (40 mm).
  for (const m of svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)" font-size="([\d.]+)"[^>]*>([^<]*)<\/text>/g)) {
    const [, , y, size, txt] = m;
    const largura = txt.length * Number(size) * 0.58;
    assert.ok(largura <= 40, `linha transborda (${largura.toFixed(1)}mm): ${txt}`);
    assert.ok(Number(y) <= totalH, `texto fora da altura: ${txt}`);
  }
  // Selos cabem na frente: translate x + largura do rect <= 40.
  for (const m of svg.matchAll(/<g transform="translate\(([\d.]+),([\d.]+)\)"><rect width="([\d.]+)"/g)) {
    assert.ok(Number(m[1]) + Number(m[3]) <= 40.1, 'selo transborda a frente');
    assert.ok(Number(m[2]) >= 0, 'selo acima da frente');
  }
  // Verso empilhado: fabricante depois dos ingredientes, sem sobrepor.
  const yDe = (trecho: string) => {
    const m = [...svg.matchAll(/<text x="3" y="([\d.]+)"[^>]*>([^<]*)<\/text>/g)]
      .find((t) => t[2].includes(trecho));
    assert.ok(m, `sem ${trecho}`);
    return Number(m[1]);
  };
  assert.ok(yDe('INGREDIENTES') < yDe('ALÉRGICOS'));
  assert.ok(yDe('ALÉRGICOS') < yDe('Instruções de uso'));
  assert.ok(yDe('Instruções de uso') < yDe('Fabricante'));
  assert.ok(svg.includes('Instruções de uso:'));
  // Tarja de rascunho dentro da frente (antes: x=-10, largura W+20).
  const rascunho = gerarSvgRotulo({ ...DADOS_ROTULO_VAZIO, larguraMm: 40, alturaMm: 30 },
    { linhas: [], porcaoTexto: '', ingredientes: '', advertencias: '', lupaSelos: [], notaRodape: '' });
  const tarja = rascunho.match(/<rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)" height="12" fill="#B91C1C"/)!;
  assert.ok(Number(tarja[1]) >= 0 && Number(tarja[1]) + Number(tarja[2]) <= 40);
});

test('§104 blindagem: valor/selo extremos em rótulo mínimo não transbordam', () => {
  const svg = gerarSvgRotulo(
    { ...cheio, cnpjFabricante: '00.000.000/0001-00', larguraMm: 40, alturaMm: 30 },
    {
      linhas: [{ rotulo: 'Carboidratos totais disponíveis (g)', por100: '123456,789', porcao: '98765,432', vd: '100' }],
      porcaoTexto: 'Porção: 50 g', ingredientes: 'sal', advertencias: 'CONTÉM GLÚTEN.',
      lupaSelos: ['ALTO EM AÇÚCAR ADICIONADO', 'ALTO EM GORDURA SATURADA', 'ALTO EM SÓDIO'],
      notaRodape: '*VD.',
    },
  );
  for (const m of svg.matchAll(/<text x="([\d.]+)" y="[\d.]+" font-size="([\d.]+)"[^>]*>([^<]*)<\/text>/g)) {
    const largura = m[3].length * Number(m[2]) * 0.58;
    assert.ok(largura <= 40.5, `transborda (${largura.toFixed(1)}mm): ${m[3]}`);
  }
});
