// ============================================================================
// Precificação de serviços — lógica pura e determinística (sem acesso a
// banco). CONTRATO (v1.5) §3 regra 10: cálculos regulamentados são 100%
// determinísticos, nunca por IA; preço de serviço é fórmula de gestão,
// sem norma, com exemplo conferido (testes abaixo com os números da v17).
//
// FÓRMULA — a fórmula da v17, usada pela Marci desde nov/2026:
//   Fonte: código da v17 (`~/workspace/user/files/claude-historico/
//   por-tras-do-alimento/por-tras-do-alimento-codigo-completo.txt`,
//   linhas 2127, 2162–2164 e 2176–2179), construído com o Claude em
//   22–24/11/2026, e backup da v17 (coleção `precos`, 5 serviços +
//   1 registro de premissas). Texto da própria v17 na tela de preços:
//   "Preço sugerido = custo × (1 + margem) ÷ (1 − impostos),
//   arredondado para R$ 10."
//     PREM_DEF = { hora: 150, horaDesl: 60, km: 1.2, horaDoc: 90,
//                  margem: 40, imposto: 6, desconto: 10 }
//     custo  = th×hora + tdesl×horaDesl + km×km + tdoc×horaDoc
//     fator  = (1 + margem/100) / Math.max(0.01, 1 − imposto/100)
//     preco  = Math.ceil((custo × fator) / 10) × 10
//   E o desconto, rótulo da v17: "Desconto em pacote com mais de um
//   serviço (%)" — só no total do pacote com mais de um serviço:
//     total do pacote = Math.round((total × (1 − desconto/100)) / 10) × 10
//
// DIVERGÊNCIA EM RELAÇÃO AO BRIEF ORIGINAL DA ONDA 2C — a fórmula do
// brief NÃO foi usada; a da v17 (dela) prevalece, por decisão delegada
// pela Marci em 10/12/2026 ("pesquisa e faz conforme tem que ser").
// O brief dizia:
//   precoTabela    = custo × (1 + margem/100)
//   precoComImposto = precoTabela × (1 + imposto/100)   [multiplicador]
//   precoFinal     = precoComImposto × (1 − desconto/100) [sempre]
//   arredondamento de cada etapa para 2 casas
// A v17 difere em três pontos:
//   1. IMPOSTO É GROSS-UP (divisor), não multiplicador:
//      precoComImposto = precoTabela ÷ (1 − imposto/100). Com
//      imposto 6%, o preço com imposto é MAIOR do que o do brief
//      (÷ 0,94 em vez de × 1,06).
//   2. DESCONTO SÓ EM PACOTE com mais de um serviço: no serviço avulso
//      o desconto NÃO se aplica (descontoValor = 0). Para aplicar o
//      desconto, passe { aplicarDesconto: true } — é o caso do total
//      do pacote (que na v17 arredonda para a dezena mais próxima,
//      Math.round; aqui o serviço avulso mantém o teto da v17).
//   3. PREÇO FINAL ARREDONDADO PARA CIMA para a dezena de real
//      (Math.ceil para R$ 10), não para 2 casas. As etapas
//      intermediárias seguem arredondadas para 2 casas (meio para cima).
// Os campos de `CalculoPreco` do brief foram mantidos: custoDireto,
// margemValor (= precoTabela − custoDireto), precoTabela,
// impostoValor (= precoComImposto − precoTabela), precoComImposto,
// descontoValor, precoFinal — todos em R$.
//
// Nenhum valor é inventado: tudo vem das premissas e dos serviços do
// banco (`precos`). Valores ausentes (null) contam como 0. Enquanto as
// premissas não estiverem confirmadas (`precos.confirmadas = false`),
// os preços calculados são sugestões com os valores da v17 — a
// confirmação é da Marci (CONTRATO §3 regra 5).
// ============================================================================

export interface ServicoPrecoInput {
  th: number | null;
  tdesl: number | null;
  km: number | null;
  tdoc: number | null;
}

export interface PremissasPrecoInput {
  hora: number | null;
  horaDesl: number | null;
  horaDoc: number | null;
  km: number | null;
  margem: number | null;
  imposto: number | null;
  desconto: number | null;
}

export interface CalculoPreco {
  custoDireto: number;
  margemValor: number;
  precoTabela: number;
  impostoValor: number;
  precoComImposto: number;
  descontoValor: number;
  precoFinal: number;
  /**
   * Quanto o arredondamento para a dezena somou ao preço final
   * (precoFinal − base antes do arredondamento; F07): é a linha que
   * faz a soma do card fechar (ex.: 741,70 + 8,30 = 750,00). No
   * serviço avulso a base é o preço com imposto; em pacote, o preço
   * com imposto menos o desconto. Nunca muda o preço — só o explica.
   */
  arredondamentoValor: number;
}

export interface CalcularPrecoOpcoes {
  /** true quando o serviço faz parte de um pacote com mais de um serviço
   *  (v17: "Desconto em pacote com mais de um serviço (%)"). Serviço
   *  avulso: false (padrão) — o desconto não se aplica. */
  aplicarDesconto?: boolean;
}

/** Arredonda para 2 casas decimais, meio para cima (determinístico).
 *  Valores negativos são tratados como 0 pelo chamador. */
function arredondar2(valor: number): number {
  return Math.round(valor * 100) / 100;
}

/** Valor numérico seguro: null/undefined/NaN vira 0; negativos viram 0. */
function num(valor: number | null | undefined): number {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return 0;
  return Math.max(0, valor);
}

export function calcularPrecoServico(
  servico: ServicoPrecoInput,
  premissas: PremissasPrecoInput,
  opcoes: CalcularPrecoOpcoes = {},
): CalculoPreco {
  const th = num(servico.th);
  const tdesl = num(servico.tdesl);
  const km = num(servico.km);
  const tdoc = num(servico.tdoc);
  const hora = num(premissas.hora);
  const horaDesl = num(premissas.horaDesl);
  const horaDoc = num(premissas.horaDoc);
  const kmTarifa = num(premissas.km);
  const margem = num(premissas.margem);
  const imposto = num(premissas.imposto);
  const desconto = num(premissas.desconto);

  // Custo direto: horas de trabalho + deslocamento + documentação.
  const custoDireto = arredondar2(
    th * hora + tdesl * horaDesl + km * kmTarifa + tdoc * horaDoc,
  );

  // Tabela: custo com margem.
  const margemValor = arredondar2((custoDireto * margem) / 100);
  const precoTabela = arredondar2(custoDireto + margemValor);

  // Imposto por gross-up (v17): o preço com imposto é o preço de tabela
  // dividido por (1 − imposto/100). O divisor é travado em 0,01 no
  // mínimo, como na v17 (Math.max(0.01, 1 − imposto/100)).
  const divisorImposto = Math.max(0.01, 1 - imposto / 100);
  const precoComImposto = arredondar2(precoTabela / divisorImposto);
  const impostoValor = arredondar2(precoComImposto - precoTabela);

  // Desconto só em pacote com mais de um serviço (v17). Serviço avulso:
  // descontoValor = 0 e o preço final parte do preço com imposto.
  const aplicarDesconto = opcoes.aplicarDesconto === true;
  const descontoValor = aplicarDesconto
    ? arredondar2((precoComImposto * desconto) / 100)
    : 0;
  const baseFinal = arredondar2(precoComImposto - descontoValor);

  // Preço final da v17: arredondado PARA CIMA para a dezena de real.
  const precoFinal = Math.ceil(baseFinal / 10) * 10;

  // Quanto o arredondamento somou (F07): a diferença entre o preço
  // final exibido e a base antes do arredondamento. É só explicação —
  // o preço final não muda.
  const arredondamentoValor = arredondar2(precoFinal - baseFinal);

  return {
    custoDireto,
    margemValor,
    precoTabela,
    impostoValor,
    precoComImposto,
    descontoValor,
    precoFinal,
    arredondamentoValor,
  };
}

export function formatarBRL(valor: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
    .format(valor)
    .replace(' ', ' ');
}

// ============================================================================
// Preço de pacote (bug 2 da simulação; regra redefinida pela onda de
// correção de UX, F01, 10/12/2026): o total do pacote é a SOMA DOS
// PREÇOS EXIBIDOS — nunca um cálculo paralelo sobre valores não
// arredondados, que a usuária não vê. Regra única, escrita na tela
// sob o total do Simulador:
//   total sem desconto = Σ preço final avulso exibido nos cards
//   total do pacote    = Σ preço "Em pacote" exibido nos cards
//   desconto           = total sem desconto − total do pacote
// A fórmula POR SERVIÇO não mudou (gross-up, desconto de 10% sobre o
// preço com imposto, teto para a dezena — v17, ver cabeçalho); o que
// mudou é só o total do pacote, que agora soma os valores arredondados
// que a RT vê, em vez de aplicar o desconto sobre o total não
// arredondado e arredondar uma só vez (que dava 4.090 onde os cards
// somavam 4.100). Com 1 serviço não há desconto e o total é o preço
// final avulso dele; sem serviço, tudo zero.
// O preço "em pacote" de UM serviço isolado (ex.: Diagnóstico R$ 670)
// é calcularPrecoServico(servico, premissas, { aplicarDesconto: true })
// — ele só vale dentro de um pacote com mais de um serviço.
// ============================================================================

export interface ServicoPacoteInput extends ServicoPrecoInput {
  nome: string;
}

export interface ItemPacoteCalculado {
  nome: string;
  precoComImposto: number;
  precoFinalAvulso: number;
  /**
   * Preço do serviço com o desconto aplicado, como exibido no card
   * "Em pacote" (teto para a dezena). Só vale dentro de um pacote
   * com mais de um serviço — com 1 serviço o desconto não se aplica
   * e o total do pacote é o preço final avulso.
   */
  precoEmPacote: number;
}

export interface CalculoPacote {
  itens: ItemPacoteCalculado[];
  totalSemDesconto: number;
  descontoValor: number;
  totalPacote: number;
  descontoAplicado: boolean;
}

export function calcularPrecoPacote(
  servicos: ServicoPacoteInput[],
  premissas: PremissasPrecoInput,
): CalculoPacote {
  const itens: ItemPacoteCalculado[] = servicos.map((servico) => {
    const calculo = calcularPrecoServico(servico, premissas);
    const calculoEmPacote = calcularPrecoServico(servico, premissas, {
      aplicarDesconto: true,
    });
    return {
      nome: servico.nome,
      precoComImposto: calculo.precoComImposto,
      precoFinalAvulso: calculo.precoFinal,
      precoEmPacote: calculoEmPacote.precoFinal,
    };
  });

  // F01 — total sem desconto é a soma dos preços finais EXIBIDOS
  // (avulsos), não dos preços com imposto não arredondados.
  const totalSemDesconto = arredondar2(
    itens.reduce((acc, item) => acc + item.precoFinalAvulso, 0),
  );

  // Desconto só com mais de um serviço (v17).
  const descontoAplicado = itens.length > 1;

  // Pacote de 1 serviço: sem desconto, o total é o preço final avulso.
  // Pacote de 2+ serviços: o total é a soma dos "Em pacote" exibidos
  // nos cards, e o desconto é a diferença entre os dois totais — as
  // três linhas fecham na soma que a RT faz de cabeça.
  const totalPacote =
    itens.length === 0
      ? 0
      : itens.length === 1
        ? itens[0].precoFinalAvulso
        : arredondar2(
            itens.reduce((acc, item) => acc + item.precoEmPacote, 0),
          );
  const descontoValor = descontoAplicado
    ? arredondar2(totalSemDesconto - totalPacote)
    : 0;

  return {
    itens,
    totalSemDesconto,
    descontoValor,
    totalPacote,
    descontoAplicado,
  };
}
