import test from 'node:test';
import assert from 'node:assert/strict';

import * as XLSX from 'xlsx';

import { calcularCustoProduto } from '../services/custoProdutoLogic';
import {
  montarPlanilhaFichaProduto,
  montarPlanilhaTemperatura,
  type Planilha,
} from '../services/planilhaLogic';
import {
  XLSX_MIME_TYPE,
  gerarXlsx,
  montarWorkbook,
} from './xlsxGenerator';
import type { Produto, ProdutoInsumo, TempReferenciaLocal } from '../types/domain';

// Onda 3D — gerador .xlsx (PLANO-ONDA3 §3.4; DECISOES-ONDA2 §29 Q10).
// Gera o buffer com a lib `xlsx`, relê com a mesma lib e confere nomes
// das abas e células. `baixarXlsx` não é testado aqui — depende de DOM
// (document/window), como o `baixarDocx` do gerador .docx.

const DATA = new Date('2026-12-10T12:00:00Z');

function planilhaFicha(registroSim: string | null = null): Planilha {
  const produto: Produto = {
    id: 'produto-teste-linguica',
    estabId: 'estab-teste',
    nome: 'Linguiça',
    tipoProduto: 'linguica',
    descricao: null,
    rendimento: 998,
    unidadeRendimento: 'g',
    status: 'rascunho',
    obs: null,
    custoEmbalagem: 0,
    custoMaoObra: 0,
    custoEnergia: 0,
    custoCalculado: null,
    precoSugerido: null,
    precoConfirmado: null,
    registroSim,
    linguicaSubtipo: 'frescal',
    linguicaTipoEspecial: null,
    produtoPadraoId: null,
    criadoEm: '2026-12-10T00:00:00.000Z',
    atualizadoEm: '2026-12-10T00:00:00.000Z',
  };
  const insumos = [
    { id: 'insumo-pernil', nome: 'Pernil suíno', custoUnitario: 0.028 },
    { id: 'insumo-toucinho', nome: 'Toucinho', custoUnitario: 0.012 },
    { id: 'insumo-sal', nome: 'Sal refinado', custoUnitario: 0.004 },
    { id: 'insumo-alho', nome: 'Alho', custoUnitario: 0.03 },
    { id: 'insumo-pimenta', nome: 'Pimenta-do-reino moída', custoUnitario: 0.08 },
    { id: 'insumo-agua', nome: 'Água/gelo', custoUnitario: 0 },
  ];
  const brutas = [850, 100, 20, 6, 3, 70];
  const liquidas = [800, 100, 20, 5, 3, 70];
  const itens: ProdutoInsumo[] = insumos.map((insumo, i) => ({
    id: `pi-0${i + 1}`,
    produtoId: produto.id,
    insumoId: insumo.id,
    quantidadeBruta: brutas[i],
    quantidadeLiquida: liquidas[i],
    fatorCorrecao: 1,
    ordem: i + 1,
    obs: null,
    criadoEm: '2026-12-10T00:00:00.000Z',
    atualizadoEm: '2026-12-10T00:00:00.000Z',
  }));
  const insumosCompletos = insumos.map((insumo) => ({
    ...insumo,
    estabId: null,
    unidade: 'g' as const,
    fornecedor: null,
    fonteNutricional: 'taco' as const,
    fonteDetalhe: 'TACO 4ª ed. 2011',
    categoria: null,
    nutricao: null,
    alergenicos: [],
    contemGluten: null,
    lactoseMgPor100g: null,
    obs: null,
    criadoEm: '2026-12-10T00:00:00.000Z',
    atualizadoEm: '2026-12-10T00:00:00.000Z',
  }));
  const custo = calcularCustoProduto(
    {
      custoInsumos: 25.5,
      custoEmbalagem: 0,
      custoMaoObra: 0,
      custoEnergia: 0,
      rendimento: 998,
      unidadeRendimento: 'g',
      somaLiquida: 998,
    },
    { margem: 40, imposto: 6, arredondamento: 'psicologico-90' },
  );
  return montarPlanilhaFichaProduto(produto, itens, insumosCompletos, custo, DATA);
}

/** Conteúdo da aba como matriz (célula vazia vira null). */
function lerAba(wb: XLSX.WorkBook, nomeAba: string): (string | number | null)[][] {
  const ws = wb.Sheets[nomeAba];
  assert.ok(ws, `aba "${nomeAba}" não encontrada`);
  return XLSX.utils.sheet_to_json(ws, {
    header: 1,
    defval: null,
    blankrows: true,
  }) as (string | number | null)[][];
}

test('gerarXlsx: devolve ArrayBuffer não vazio com o MIME de .xlsx', () => {
  const buffer = gerarXlsx(planilhaFicha());
  assert.ok(buffer instanceof ArrayBuffer);
  assert.ok(buffer.byteLength > 0);
  assert.equal(
    XLSX_MIME_TYPE,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
});

test('gerarXlsx: relê as abas "Ficha técnica" e "Custo e preço" com os valores', () => {
  const buffer = gerarXlsx(planilhaFicha());
  const wb = XLSX.read(buffer, { type: 'array' });
  assert.deepEqual(wb.SheetNames, ['Ficha técnica', 'Custo e preço']);

  const ficha = lerAba(wb, 'Ficha técnica');
  assert.ok(ficha.some((linha) => linha.includes('Pernil suíno')));
  const total = ficha.find((linha) => linha[0] === 'Total');
  assert.ok(total);
  assert.equal(total[2], 1049);
  assert.equal(total[3], 998);
  assert.equal(total[7], 25.5);

  const custo = lerAba(wb, 'Custo e preço');
  const precoFinal = custo.find((linha) => linha[0] === 'Preço final');
  assert.ok(precoFinal);
  assert.equal(precoFinal[1], 38.9);
  const custoDireto = custo.find((linha) => linha[0] === 'Custo direto');
  assert.ok(custoDireto);
  assert.equal(custoDireto[1], 25.5);
});

test('gerarXlsx: células vazias (null) não viram 0 no arquivo', () => {
  const referencias: TempReferenciaLocal[] = [
    {
      id: 'ref-1',
      local: 'Câmara fria — Resfriados',
      operador: '<=',
      limiteRef: null,
      normaOrigem: null,
      confirmada: false,
    },
  ];
  const planilha = montarPlanilhaTemperatura(referencias, 3, DATA);
  const buffer = gerarXlsx(planilha);
  const wb = XLSX.read(buffer, { type: 'array' });
  assert.deepEqual(wb.SheetNames, ['Registro de temperatura']);
  const linhas = lerAba(wb, 'Registro de temperatura');
  const cabecalho = linhas.findIndex((linha) => linha[0] === 'Data');
  assert.notEqual(cabecalho, -1);
  const brancas = linhas.slice(cabecalho + 1, cabecalho + 4);
  assert.equal(brancas.length, 3);
  for (const linha of brancas) {
    assert.deepEqual(linha, [null, null, null, null, null]);
  }
  const ref = linhas.find((linha) => linha[0] === 'Câmara fria — Resfriados');
  assert.ok(ref);
  assert.equal(ref[2], null); // limite sem valor → célula vazia, não 0
  assert.equal(ref[3], null); // norma sem valor → célula vazia
});

test('montarWorkbook: aplica larguras de coluna e negrito no cabeçalho', () => {
  const wb = montarWorkbook(planilhaFicha());
  const ws = wb.Sheets['Ficha técnica'];
  assert.ok(ws['!cols']);
  assert.deepEqual(
    ws['!cols'].map((col) => col?.wch),
    [8, 28, 12, 13, 9, 8, 18, 12, 17, 20, 28],
  );
  // O cabeçalho é a linha do "Ordem" (índice 6, após a linha
  // "Registro/carimbo do SIM" da Rodada 8): células com negrito.
  const cabecalho = ws['A7'];
  assert.ok(cabecalho);
  assert.equal(cabecalho.s?.font?.bold, true);
});

test('montarWorkbook: nome de aba inválido é sanitizado (31 caracteres, sem []:*?/\\)', () => {
  const planilha: Planilha = {
    nomeArquivo: 'teste.xlsx',
    abas: [
      {
        nome: 'Aba: inválida * com / nome muito longo para o Excel 1234567890',
        linhas: [['a']],
      },
    ],
  };
  const wb = montarWorkbook(planilha);
  assert.equal(wb.SheetNames.length, 1);
  assert.ok(wb.SheetNames[0].length <= 31);
  assert.ok(!/[:*?/\\[\]]/.test(wb.SheetNames[0]));
});

// Rodada 8 — onda de normas municipais: o registro/carimbo do SIM vai
// para a ficha técnica exportada (.xlsx). Null vira "não informado" —
// nunca se inventa número de registro.
test('gerarXlsx: ficha traz o registro/carimbo do SIM quando preenchido', () => {
  const buffer = gerarXlsx(planilhaFicha('SIM/FW 123/2024'));
  const wb = XLSX.read(buffer, { type: 'array' });
  const ficha = lerAba(wb, 'Ficha técnica');
  const registro = ficha.find((linha) => linha[0] === 'Registro/carimbo do SIM');
  assert.ok(registro);
  assert.equal(registro[1], 'SIM/FW 123/2024');
});

test('gerarXlsx: ficha sem registro mostra "não informado" sem quebrar', () => {
  const buffer = gerarXlsx(planilhaFicha(null));
  const wb = XLSX.read(buffer, { type: 'array' });
  const ficha = lerAba(wb, 'Ficha técnica');
  const registro = ficha.find((linha) => linha[0] === 'Registro/carimbo do SIM');
  assert.ok(registro);
  assert.equal(registro[1], 'não informado');
});

// §88 — resíduo de segurança: o `xlsx@0.18.5` do npm tinha 2 CVEs high
// sem fix (CVE-2023-30533 prototype pollution, corrigido em 0.19.3;
// CVE-2024-22363 ReDoS, corrigido em 0.20.2). A lib vem do tarball
// oficial do CDN do SheetJS (0.20.3, Apache-2.0). Este teste trava um
// downgrade acidental para versão vulnerável.
test('§88: SheetJS em versão sem os CVEs do 0.18.5 (>= 0.20.2)', () => {
  const [maior, menor, patch] = XLSX.version.split('.').map(Number);
  const versao = maior * 10000 + menor * 100 + patch;
  assert.ok(
    versao >= 2002,
    `xlsx ${XLSX.version} é vulnerável — usar o tarball oficial >= 0.20.2`,
  );
});

// §83/§88 — anti-fórmula continua valendo após a troca da lib: string
// começando com =, +, -, @ é escrita como texto escapado, nunca como
// fórmula executável no Excel de quem abrir.
test('§88: célula começando com = não vira fórmula no .xlsx gerado', () => {
  const planilha: Planilha = {
    nomeArquivo: 'teste.xlsx',
    abas: [
      {
        nome: 'Teste',
        linhas: [['=2+2'], ['+SOMA(A1:A2)'], ['@import'], ['-texto'], ['normal']],
      },
    ],
  };
  const wb = XLSX.read(gerarXlsx(planilha), { type: 'array' });
  const ws = wb.Sheets['Teste'];
  for (const endereco of ['A1', 'A2', 'A3', 'A4']) {
    const celula = ws[endereco];
    assert.ok(celula, `célula ${endereco} ausente`);
    assert.equal(celula.f, undefined, `${endereco} virou fórmula`);
    assert.equal(celula.t, 's', `${endereco} não é texto`);
    assert.ok(
      String(celula.v).startsWith("'"),
      `${endereco} sem escape anti-fórmula: ${String(celula.v)}`,
    );
  }
  assert.equal(ws['A5']?.v, 'normal');
});
