/**
 * Lógica pura do Bloco 2A — Financeiro + Recibos, Agenda/Rotina, Controle de Tempo.
 *
 * CONTRATO §3 regra 4 (Financeiro e recibos):
 * - O número do recibo (`REC-AAAA-NNNN`) só é gerado ao marcar o lançamento
 *   como pago. A atribuição acontece no repository, nunca no formulário:
 *   o formulário de criação nem sequer recebe `pago`, `numero` ou `pagoEm`
 *   (ver `FinanceiroInput` em types/domain.ts).
 * - O contador (`contadores.n`) nunca diminui nem reutiliza número.
 * - Aceitar ponto OU vírgula como separador decimal (`350.50` = R$ 350,50).
 *
 * Campos do recibo "a confirmar com o contador": nenhum recibo real deve ser
 * emitido antes dessa confirmação (CONTRATO §9 — Onda 2A).
 *
 * Este arquivo é lógica pura: não importa React nem Supabase — só tipos do
 * domínio. Não há formatador BRL em `utils/format.ts`, por isso
 * `formatarValorBRL` usa `Intl.NumberFormat` diretamente.
 */

const BRL_FORMATTER = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

/**
 * Maior NNNN já usado em números `REC-<ano>-*` no ano informado.
 * Números de outros anos ou fora do formato são ignorados.
 * Mesma regra do repository: o contador nunca reutiliza número.
 */
export function maiorNumeroReciboNoAno(
  numeros: (string | null | undefined)[],
  ano: number
): number {
  const prefixo = `REC-${ano}-`;
  let maior = 0;
  for (const numero of numeros) {
    if (typeof numero !== 'string' || !numero.startsWith(prefixo)) continue;
    const n = Number(numero.slice(prefixo.length));
    if (Number.isFinite(n) && Math.floor(n) > maior) maior = Math.floor(n);
  }
  return maior;
}

/**
 * Prévia somente-leitura do próximo número de recibo, para exibir no
 * diálogo de confirmação antes de marcar como pago (bug 1 da
 * simulação). NÃO avança o contador nem reserva o número: o número só
 * é gerado em `marcarFinanceiroPago`, no ato da confirmação — um
 * diálogo aberto e cancelado não queima número nenhum. O número
 * exibido é uma previsão: se o contador avançar entre a abertura do
 * diálogo e a confirmação, o número efetivo é o da confirmação
 * (mostrado no toast).
 */
export function preverProximoNumeroRecibo(
  contadorAtual: number,
  ano: number,
  numerosExistentes: (string | null | undefined)[] = []
): string {
  return proximoNumeroRecibo(
    contadorAtual,
    ano,
    maiorNumeroReciboNoAno(numerosExistentes, ano)
  ).numero;
}

/**
 * Valida a forma de pagamento informada no ato de marcar como pago:
 * obrigatória (bug 4 da simulação — sem ela o recibo sai sem a forma
 * de pagamento e o lançamento pago não pode ser editado depois para
 * completar). Retorna a mensagem de erro, ou null quando válida.
 */
export function validarFormaPagamentoNoPagamento(
  formaPagamento: string | null | undefined
): string | null {
  return formaPagamento && formaPagamento.trim()
    ? null
    : 'Informe a forma de pagamento.';
}

/**
 * Formata o número do recibo como `REC-AAAA-NNNN`, com NNNN zerado à
 * esquerda com 4 dígitos (n > 9999 cresce naturalmente: REC-2026-12345).
 */
export function formatarNumeroRecibo(ano: number, n: number): string {
  return `REC-${ano}-${String(Math.max(0, Math.floor(n))).padStart(4, '0')}`;
}

/**
 * Calcula o próximo número de recibo a partir do contador atual e do maior
 * número já existente no ano. A guarda do `max` impede reutilização mesmo
 * se o contador estiver dessincronizado (menor que o maior número em uso).
 * Entradas negativas viram 0. O contador nunca diminui: `novoContador`
 * é sempre >= contadorAtual e >= maiorNumeroExistenteNoAno.
 */
export function proximoNumeroRecibo(
  contadorAtual: number,
  ano: number,
  maiorNumeroExistenteNoAno = 0
): { numero: string; novoContador: number } {
  const contador = Number.isFinite(contadorAtual) ? Math.max(0, Math.floor(contadorAtual)) : 0;
  const maiorExistente = Number.isFinite(maiorNumeroExistenteNoAno)
    ? Math.max(0, Math.floor(maiorNumeroExistenteNoAno))
    : 0;
  const n = Math.max(contador, maiorExistente) + 1;
  return { numero: formatarNumeroRecibo(ano, n), novoContador: n };
}

/**
 * Interpreta um valor decimal digitado, aceitando ponto OU vírgula como
 * separador decimal (CONTRATO §3.4 — `350.50` = R$ 350,50).
 *
 * Regra documentada:
 * - '.' e ',' presentes → '.' é milhar e ',' é decimal (`1.234,56` → 1234.56);
 * - só ',' → decimal (`350,50` → 350.5);
 * - só '.' → decimal (`350.50` → 350.5);
 * - sem separador → inteiro (`350` → 350).
 *
 * Aceita espaços e `R$` no início (ex.: `R$ 1.200,00` → 1200).
 * Retorna null para vazio, inválido ou negativo.
 */
export function parseValorDecimal(input: string): number | null {
  if (typeof input !== 'string') return null;
  let text = input.trim().replace(/^R\$\s*/i, '').trim().replace(/\s+/g, '');
  if (!text) return null;

  const hasDot = text.includes('.');
  const hasComma = text.includes(',');

  if (hasDot && hasComma) {
    // '.' é separador de milhar, ',' é decimal.
    text = text.replace(/\./g, '').replace(',', '.');
  } else if (hasComma) {
    text = text.replace(',', '.');
  }
  // Só '.' (ou nenhum separador): '.' já é o decimal.

  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const value = Number(text);
  if (!Number.isFinite(value) || value < 0) return null;
  return value;
}

/** Formata um valor em reais, ex.: 350.5 → 'R$ 350,50'. */
export function formatarValorBRL(valor: number): string {
  const safe = Number.isFinite(valor) ? valor : 0;
  // Intl usa espaço não separável (U+00A0) após "R$"; normalizar para espaço
  // comum para a string bater com o texto esperado em comparações e na UI.
  return BRL_FORMATTER.format(safe).replace(/\u00A0/g, ' ');
}

/**
 * Subtítulo do formulário de lançamento financeiro (auditoria de UX,
 * achado novo da onda de aprimoramento — o texto era fixo: "O número do
 * recibo só é gerado ao marcar o lançamento como pago.", errado para
 * "A receber", que é o tipo padrão do formulário). O texto segue o tipo
 * escolhido — e, ao editar um lançamento já pago, lembra que ele não pode
 * ser editado. Só texto; nenhuma regra de numeração muda.
 */
export function subtituloReciboForm(
  tipo: 'receber' | 'pagar',
  editing: boolean
): string {
  if (editing) return 'Lançamentos pagos não podem ser editados.';
  if (tipo === 'receber') {
    return 'O número do recibo só é gerado ao marcar o lançamento como recebido.';
  }
  return 'Contas a pagar não geram recibo.';
}

/**
 * Formata o custo unitário de um insumo para exibição (F04/F20, onda de
 * correção de UX, 10/12/2026): o valor de 2 casas de `formatarValorBRL`
 * fazia a conta parecer errada na ficha e na lista de insumos — ex.:
 * pernil R$ 0,028/g aparecia como "R$ 0,03/g" e 850 g × R$ 0,03 não dá
 * o parcial de R$ 23,80; sal R$ 0,004/g aparecia como "R$ 0,00/g" com
 * parcial de R$ 0,08. Regra: unidade pequena (g, ml) mostra 4 casas
 * decimais — a multiplicação visível na tela reproduz o parcial — e
 * unidade maior (kg, L, un, porção) mostra 2 casas, como a RT compra.
 * Zero de verdade vira "R$ 0,00/<un> (sem custo)" (ex.: água sem
 * custo — onda de aprimoramento geral w2, 10/12/2026): o "R$ 0,00/g"
 * sozinho lia-se como "faltou preencher" na lista de insumos e na
 * ficha (F20 residual — o sal já tinha sido corrigido para 4 casas,
 * mas a água continuava "R$ 0,00/g"). Valor maior que zero NUNCA
 * aparece como "R$ 0,00". Não muda nenhum cálculo — só a exibição
 * do valor que já existe no cadastro.
 */
export function formatarCustoUnitario(
  valor: number,
  unidade: string,
): string {
  const safe = Number.isFinite(valor) ? Math.max(0, valor) : 0;
  // Zero de verdade (ex.: água sem custo): diz "sem custo" junto —
  // o "R$ 0,00" sozinho parecia dado faltando (F20 residual).
  if (safe === 0) return `R$ 0,00/${unidade} (sem custo)`;
  const unidadePequena = unidade === 'g' || unidade === 'ml';
  const casas = unidadePequena ? 4 : 2;
  return `R$ ${safe.toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  })}/${unidade}`;
}

/**
 * Valor do tempo registrado: horas * valorHora + km * valorKm, arredondado
 * para 2 casas decimais. Entradas negativas viram 0.
 */
export function calcularValorTempo(
  horas: number,
  km: number,
  valorHora: number,
  valorKm: number
): number {
  const h = Number.isFinite(horas) ? Math.max(0, horas) : 0;
  const k = Number.isFinite(km) ? Math.max(0, km) : 0;
  const vh = Number.isFinite(valorHora) ? Math.max(0, valorHora) : 0;
  const vk = Number.isFinite(valorKm) ? Math.max(0, valorKm) : 0;
  return Math.round((h * vh + k * vk) * 100) / 100;
}

/**
 * Valor do tempo registrado a partir das premissas de serviços (decisão
 * da Marci em 10/12/2026, §52 — "Sim, calcula automático das premissas"):
 * horas × premissas.hora (hora técnica) + km × premissas.km (valor do
 * km). É a mesma fórmula da v17 que o `calcularValorTempo` já tinha
 * (horas × valorHora + km × valorKm) — aqui a fonte dos dois valores
 * passa a ser o registro único de premissas (`precos`, id 'premissas'),
 * não a digitação manual. Premissas ausentes (null) contam como 0, como
 * nas demais fórmulas de precificação; sem registro de premissas o
 * valor é 0 e o formulário avisa em vez de salvar um valor inventado.
 * Registros antigos mantêm o valor que foi salvo na época: o cálculo
 * só acontece ao criar ou ao salvar uma edição.
 */
export function calcularValorTempoDePremissas(
  horas: number,
  km: number,
  premissas: { hora: number | null; km: number | null } | null
): number {
  if (!premissas) return 0;
  return calcularValorTempo(
    horas,
    km,
    premissas.hora ?? 0,
    premissas.km ?? 0
  );
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2150 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day
  );
}

/**
 * Valida o formulário de lançamento financeiro. Retorna a lista de erros
 * (vazia quando válido). Não valida `estabId`/`tipo` aqui: o formulário
 * já os garante (cliente selecionado, tipo escolhido entre receber/pagar).
 */
export function validarFinanceiroInput(input: {
  descricao: string;
  valor: number;
  vencimento: string | null;
}): string[] {
  const erros: string[] = [];

  if (!input.descricao || !input.descricao.trim()) {
    erros.push('Descrição é obrigatória.');
  }

  if (!Number.isFinite(input.valor) || input.valor < 0) {
    erros.push('Valor deve ser um número maior ou igual a zero.');
  }

  if (input.vencimento !== null && input.vencimento !== undefined) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.vencimento.trim());
    if (!match || !isValidCalendarDate(Number(match[1]), Number(match[2]), Number(match[3]))) {
      erros.push('Vencimento deve ser uma data válida no formato AAAA-MM-DD.');
    }
  }

  return erros;
}
