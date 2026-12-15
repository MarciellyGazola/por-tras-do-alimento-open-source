import test from 'node:test';
import assert from 'node:assert/strict';

import { calcularPrecoPacote, calcularPrecoServico, formatarBRL } from './precificacaoLogic';

// Números reais da v17 (backup da v17, coleção `precos`, registro de
// premissas id 'premissas'): hora 150, horaDesl 60, horaDoc 90, km 1,2,
// margem 40, imposto 6, desconto 10. Serviços (coleção `precos`, tipo
// 'servico'): Diagnóstico sanitário (th 2, tdesl 1, km 40, tdoc 1);
// Implantação de BPF e manual (th 12, tdesl 2, km 80, tdoc 6);
// Revisão de rótulo (th 3, tdesl 0, km 0, tdoc 2); Treinamento da
// equipe (th 4, tdesl 1, km 40, tdoc 1).
// Fórmula da v17 (ver precificacaoLogic.ts): custo = th×hora +
// tdesl×horaDesl + km×km + tdoc×horaDoc; precoTabela = custo × 1,40;
// precoComImposto = precoTabela ÷ 0,94 (gross-up); preço final =
// teto para a dezena de real; desconto só em pacote (aplicarDesconto).
const PREMISSAS_V17 = {
  hora: 150,
  horaDesl: 60,
  horaDoc: 90,
  km: 1.2,
  margem: 40,
  imposto: 6,
  desconto: 10,
};

test('Diagnóstico sanitário: custoDireto 498,00', () => {
  const r = calcularPrecoServico(
    { th: 2, tdesl: 1, km: 40, tdoc: 1 },
    PREMISSAS_V17,
  );
  // 2×150 + 1×60 + 40×1,2 + 1×90 = 300 + 60 + 48 + 90
  assert.equal(r.custoDireto, 498);
});

test('Implantação de BPF: custoDireto 2.556,00', () => {
  const r = calcularPrecoServico(
    { th: 12, tdesl: 2, km: 80, tdoc: 6 },
    PREMISSAS_V17,
  );
  // 12×150 + 2×60 + 80×1,2 + 6×90 = 1800 + 120 + 96 + 540
  assert.equal(r.custoDireto, 2556);
});

test('Revisão de rótulo: custoDireto 630,00', () => {
  const r = calcularPrecoServico(
    { th: 3, tdesl: 0, km: 0, tdoc: 2 },
    PREMISSAS_V17,
  );
  // 3×150 + 0 + 0 + 2×90 = 450 + 180
  assert.equal(r.custoDireto, 630);
});

test('Treinamento da equipe: custoDireto 798,00', () => {
  const r = calcularPrecoServico(
    { th: 4, tdesl: 1, km: 40, tdoc: 1 },
    PREMISSAS_V17,
  );
  // 4×150 + 1×60 + 40×1,2 + 1×90 = 600 + 60 + 48 + 90
  assert.equal(r.custoDireto, 798);
});

test('Diagnóstico sanitário: encadeamento completo sem desconto', () => {
  const r = calcularPrecoServico(
    { th: 2, tdesl: 1, km: 40, tdoc: 1 },
    PREMISSAS_V17,
  );
  assert.equal(r.custoDireto, 498);
  // tabela: 498 × 1,40 = 697,20; margem: 697,20 − 498 = 199,20
  assert.equal(r.margemValor, 199.2);
  assert.equal(r.precoTabela, 697.2);
  // gross-up: 697,20 ÷ 0,94 = 741,70; imposto: 741,70 − 697,20 = 44,50
  assert.equal(r.precoComImposto, 741.7);
  assert.equal(r.impostoValor, 44.5);
  // serviço avulso: sem desconto
  assert.equal(r.descontoValor, 0);
  // teto para a dezena: 741,70 → 750
  assert.equal(r.precoFinal, 750);
});

test('Implantação de BPF: encadeamento completo sem desconto', () => {
  const r = calcularPrecoServico(
    { th: 12, tdesl: 2, km: 80, tdoc: 6 },
    PREMISSAS_V17,
  );
  assert.equal(r.custoDireto, 2556);
  assert.equal(r.margemValor, 1022.4);
  assert.equal(r.precoTabela, 3578.4);
  // 3578,40 ÷ 0,94 = 3806,81
  assert.equal(r.precoComImposto, 3806.81);
  assert.equal(r.impostoValor, 228.41);
  assert.equal(r.descontoValor, 0);
  // 3806,81 → 3810
  assert.equal(r.precoFinal, 3810);
});

test('Revisão de rótulo: encadeamento completo sem desconto', () => {
  const r = calcularPrecoServico(
    { th: 3, tdesl: 0, km: 0, tdoc: 2 },
    PREMISSAS_V17,
  );
  assert.equal(r.custoDireto, 630);
  assert.equal(r.margemValor, 252);
  assert.equal(r.precoTabela, 882);
  // 882 ÷ 0,94 = 938,30
  assert.equal(r.precoComImposto, 938.3);
  assert.equal(r.impostoValor, 56.3);
  assert.equal(r.descontoValor, 0);
  // 938,30 → 940
  assert.equal(r.precoFinal, 940);
});

test('Diagnóstico sanitário: com desconto de pacote (aplicarDesconto)', () => {
  const r = calcularPrecoServico(
    { th: 2, tdesl: 1, km: 40, tdoc: 1 },
    PREMISSAS_V17,
    { aplicarDesconto: true },
  );
  // desconto: 741,70 × 10% = 74,17; base: 741,70 − 74,17 = 667,53 → 670
  assert.equal(r.descontoValor, 74.17);
  assert.equal(r.precoFinal, 670);
});

test('Implantação de BPF: com desconto de pacote (aplicarDesconto)', () => {
  const r = calcularPrecoServico(
    { th: 12, tdesl: 2, km: 80, tdoc: 6 },
    PREMISSAS_V17,
    { aplicarDesconto: true },
  );
  // desconto: 3806,81 × 10% = 380,68; base: 3426,13 → 3430
  assert.equal(r.descontoValor, 380.68);
  assert.equal(r.precoFinal, 3430);
});

test('Imposto é gross-up (divisor), não multiplicador', () => {
  // Com imposto 6%, o preço com imposto é tabela ÷ 0,94 — maior do que
  // tabela × 1,06 seria (697,20 × 1,06 = 739,03 ≠ 741,70).
  const r = calcularPrecoServico(
    { th: 2, tdesl: 1, km: 40, tdoc: 1 },
    PREMISSAS_V17,
  );
  assert.ok(r.precoComImposto > 697.2 * 1.06);
  assert.equal(r.precoComImposto, 741.7);
});

test('Imposto zero: preço com imposto é igual ao preço de tabela', () => {
  const r = calcularPrecoServico(
    { th: 2, tdesl: 1, km: 40, tdoc: 1 },
    { ...PREMISSAS_V17, imposto: 0 },
  );
  assert.equal(r.precoComImposto, r.precoTabela);
  assert.equal(r.impostoValor, 0);
});

test('Imposto 100%: divisor travado em 0,01 (como na v17)', () => {
  const r = calcularPrecoServico(
    { th: 2, tdesl: 1, km: 40, tdoc: 1 },
    { ...PREMISSAS_V17, imposto: 100 },
  );
  // 697,20 ÷ 0,01 = 69720,00
  assert.equal(r.precoComImposto, 69720);
  assert.equal(r.impostoValor, 69022.8);
});

test('Preço final é sempre múltiplo de 10', () => {
  const casos = [
    { th: 2, tdesl: 1, km: 40, tdoc: 1 },
    { th: 12, tdesl: 2, km: 80, tdoc: 6 },
    { th: 3, tdesl: 0, km: 0, tdoc: 2 },
    { th: 4, tdesl: 1, km: 40, tdoc: 1 },
    { th: 1, tdesl: 0, km: 0, tdoc: 0 },
  ];
  for (const servico of casos) {
    const r = calcularPrecoServico(servico, PREMISSAS_V17);
    assert.equal(r.precoFinal % 10, 0, JSON.stringify(servico));
    assert.ok(r.precoFinal >= r.precoComImposto);
  }
});

test('Valores ausentes (null) contam como 0', () => {
  const r = calcularPrecoServico(
    { th: null, tdesl: null, km: null, tdoc: null },
    {
      hora: null,
      horaDesl: null,
      horaDoc: null,
      km: null,
      margem: null,
      imposto: null,
      desconto: null,
    },
  );
  assert.deepEqual(r, {
    custoDireto: 0,
    margemValor: 0,
    precoTabela: 0,
    impostoValor: 0,
    precoComImposto: 0,
    descontoValor: 0,
    precoFinal: 0,
    arredondamentoValor: 0,
  });
});

test('Serviço com parte dos campos null conta só o que existe', () => {
  const r = calcularPrecoServico(
    { th: 2, tdesl: null, km: null, tdoc: null },
    PREMISSAS_V17,
  );
  // só th: 2×150 = 300; tabela 420; com imposto 420 ÷ 0,94 = 446,81 → 450
  assert.equal(r.custoDireto, 300);
  assert.equal(r.precoTabela, 420);
  assert.equal(r.precoComImposto, 446.81);
  assert.equal(r.precoFinal, 450);
});

test('formatarBRL formata em pt-BR com R$', () => {
  assert.equal(formatarBRL(750), 'R$ 750,00');
  assert.equal(formatarBRL(498), 'R$ 498,00');
  assert.equal(formatarBRL(3806.81), 'R$ 3.806,81');
  assert.equal(formatarBRL(0), 'R$ 0,00');
});

// ============================================================================
// Preço de pacote (bug 2 da simulação, 10/12/2026): o valor em pacote
// (ex.: Diagnóstico R$ 670) só existia nestes testes — agora a UI o
// exibe por serviço e o Simulador totaliza pacotes. Regra da v17:
// desconto só no TOTAL do pacote com mais de um serviço; total
// arredondado para a dezena mais próxima (Math.round, não o teto do
// avulso). Serviços fictícios com os números da v17.
// ============================================================================

const DIAGNOSTICO = { nome: 'Diagnóstico sanitário', th: 2, tdesl: 1, km: 40, tdoc: 1 };
const REVISAO_ROTULO = { nome: 'Revisão de rótulo', th: 3, tdesl: 0, km: 0, tdoc: 2 };
const TREINAMENTO = { nome: 'Treinamento da equipe', th: 4, tdesl: 1, km: 40, tdoc: 1 };
const IMPLANTACAO_BPF = { nome: 'Implantação de BPF e manual', th: 12, tdesl: 2, km: 80, tdoc: 6 };

test('Preço em pacote por serviço: Diagnóstico 670, Revisão de rótulo 850', () => {
  // O valor exibido ao lado do avulso na tela de Precificação.
  const diagnostico = calcularPrecoServico(DIAGNOSTICO, PREMISSAS_V17, {
    aplicarDesconto: true,
  });
  assert.equal(diagnostico.precoFinal, 670);
  const revisao = calcularPrecoServico(REVISAO_ROTULO, PREMISSAS_V17, {
    aplicarDesconto: true,
  });
  // 938,30 − 93,83 = 844,47 → teto para a dezena: 850
  assert.equal(revisao.precoFinal, 850);
});

test('Pacote Diagnóstico + Revisão de rótulo: total 1.520 com desconto', () => {
  const r = calcularPrecoPacote([DIAGNOSTICO, REVISAO_ROTULO], PREMISSAS_V17);
  assert.deepEqual(r.itens, [
    { nome: 'Diagnóstico sanitário', precoComImposto: 741.7, precoFinalAvulso: 750, precoEmPacote: 670 },
    { nome: 'Revisão de rótulo', precoComImposto: 938.3, precoFinalAvulso: 940, precoEmPacote: 850 },
  ]);
  // F01 — total sem desconto é a soma dos preços finais EXIBIDOS
  // (750 + 940), não dos preços com imposto não arredondados.
  assert.equal(r.totalSemDesconto, 1690);
  // desconto é a diferença entre os dois totais exibidos: 1690 − 1520
  assert.equal(r.descontoValor, 170);
  assert.equal(r.descontoAplicado, true);
  // total do pacote é a soma dos "Em pacote" dos cards: 670 + 850
  assert.equal(r.totalPacote, 1520);
  assert.equal(r.totalPacote, 670 + 850);
  assert.equal(r.totalSemDesconto - r.descontoValor, r.totalPacote);
});

test('Pacote de 1 serviço: sem desconto, total é o preço avulso', () => {
  const r = calcularPrecoPacote([DIAGNOSTICO], PREMISSAS_V17);
  // F01 — mesmo com 1 serviço, o total sem desconto é o preço final
  // exibido (750), não o preço com imposto (741,70).
  assert.equal(r.totalSemDesconto, 750);
  assert.equal(r.descontoValor, 0);
  assert.equal(r.descontoAplicado, false);
  assert.equal(r.totalPacote, 750);
});

test('Pacote vazio: tudo zero', () => {
  const r = calcularPrecoPacote([], PREMISSAS_V17);
  assert.deepEqual(r.itens, []);
  assert.equal(r.totalSemDesconto, 0);
  assert.equal(r.descontoValor, 0);
  assert.equal(r.totalPacote, 0);
  assert.equal(r.descontoAplicado, false);
});

test('Pacote de 3 serviços: total é a soma dos "Em pacote" dos cards', () => {
  const r = calcularPrecoPacote([DIAGNOSTICO, REVISAO_ROTULO, TREINAMENTO], PREMISSAS_V17);
  // F01 — total sem desconto: 750 + 940 + 1.190 = 2.880,00 (preços
  // finais exibidos, não os preços com imposto 741,70 + 938,30 +
  // 1.188,51 = 2.868,51).
  assert.equal(r.totalSemDesconto, 2880);
  // desconto é a diferença: 2880 − 2590 = 290
  assert.equal(r.descontoValor, 290);
  assert.equal(r.descontoAplicado, true);
  // total do pacote é a soma dos "Em pacote": 670 + 850 + 1.070 = 2.590
  assert.equal(r.totalPacote, 2590);
  assert.equal(r.totalPacote, 670 + 850 + 1070);
  assert.equal(r.totalSemDesconto - r.descontoValor, r.totalPacote);
});

test('F01 — Diagnóstico + Implantação: total 4.100, como a soma dos cards', () => {
  const r = calcularPrecoPacote([DIAGNOSTICO, IMPLANTACAO_BPF], PREMISSAS_V17);
  // total sem desconto: 750 + 3.810 = 4.560 (preços finais exibidos)
  assert.equal(r.totalSemDesconto, 4560);
  // desconto: 4560 − 4100 = 460
  assert.equal(r.descontoValor, 460);
  // total do pacote: 670 + 3.430 = 4.100 — o mesmo número que a soma
  // dos "Em pacote" dos cards (antes: 4.090, do cálculo sobre valores
  // não arredondados).
  assert.equal(r.totalPacote, 4100);
  assert.equal(r.totalPacote, 670 + 3430);
  assert.equal(r.totalSemDesconto - r.descontoValor, r.totalPacote);
});

test('F07 — arredondamentoValor: quanto o teto para a dezena somou', () => {
  // Diagnóstico avulso: 741,70 → 750,00 (arredondamento +8,30)
  const avulso = calcularPrecoServico(DIAGNOSTICO, PREMISSAS_V17);
  assert.equal(avulso.precoComImposto, 741.7);
  assert.equal(avulso.precoFinal, 750);
  assert.equal(avulso.arredondamentoValor, 8.3);
  // Diagnóstico em pacote: 667,53 → 670,00 (arredondamento +2,47)
  const pacote = calcularPrecoServico(DIAGNOSTICO, PREMISSAS_V17, {
    aplicarDesconto: true,
  });
  assert.equal(pacote.precoFinal, 670);
  assert.equal(pacote.arredondamentoValor, 2.47);
  // Implantação avulsa: 3.806,81 → 3.810,00 (arredondamento +3,19)
  const impl = calcularPrecoServico(IMPLANTACAO_BPF, PREMISSAS_V17);
  assert.equal(impl.precoComImposto, 3806.81);
  assert.equal(impl.precoFinal, 3810);
  assert.equal(impl.arredondamentoValor, 3.19);
  // A soma do card fecha: custo + margem + imposto + arredondamento
  // = preço final (498 + 199,20 + 44,50 + 8,30 = 750,00).
  assert.equal(
    avulso.custoDireto + avulso.margemValor + avulso.impostoValor + avulso.arredondamentoValor,
    avulso.precoFinal,
  );
});
