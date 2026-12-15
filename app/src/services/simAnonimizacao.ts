// ============================================================================
// Módulo SIM — anonimização de texto (LGPD, CONTRATO.md §5, portão (e))
//
// Porte para TypeScript puro da função `anonimizar` de
// sim-module/apps-script/Code.gs, fiel ao original:
//   1. substituição por mapa de códigos ({ real, codigo });
//   2. CNPJ formatado  -> '[CNPJ REMOVIDO]';
//   3. CPF formatado   -> '[CPF REMOVIDO]';
//   4. e-mail          -> '[E-MAIL REMOVIDO]'.
//
// EXTENSÃO (fechamento do módulo SIM, 10/12/2026): CNPJ/CPF SEM formatação
// (só dígitos) também são mascarados — MAS só quando passam na validação
// do dígito verificador. Sem essa condição, um número de protocolo de 14
// dígitos, uma data ou outro número longo seria mascarado por engano.
// Ver os testes em simAnonimizacao.test.ts (casos válidos × NÃO-casos).
//
// LIMITAÇÃO CONHECIDA (fluxo-sim.md §6.2): se o documento da exigência
// trouxer o NOME do estabelecimento impresso no texto, esse nome NÃO é
// mascarado por regex — regex não cobre nomes. O mapa de códigos só
// funciona quando o app o envia preenchido, e o app envia `[]` (vazio)
// por regra de LGPD. A RT revisa o texto extraído e a minuta no app
// antes de aprovar — nada sai sem ela. Não há como resolver isso em
// código sem uma lista de nomes, que por si só seria dado identificável
// fora do app.
// ============================================================================

export interface MapaCodigo {
  real: string;
  codigo: string;
}

/** Remove tudo que não é dígito. */
function soDigitos(valor: string): string {
  return valor.replace(/\D/g, '');
}

function todosDigitosIguais(digitos: string): boolean {
  return /^(\d)\1+$/.test(digitos);
}

/**
 * Valida um CPF (11 dígitos) pelo dígito verificador.
 * Aceita com ou sem formatação. Rejeita sequências de dígitos iguais
 * (ex.: 000.000.000-00), que passam na conta mas não são CPFs válidos.
 */
export function validarCpf(cpf: string): boolean {
  const d = soDigitos(cpf);
  if (d.length !== 11 || todosDigitosIguais(d)) return false;
  const nums = d.split('').map(Number);
  const dv = (ate: number, pesoInicial: number): number => {
    let soma = 0;
    for (let i = 0; i < ate; i++) soma += nums[i] * (pesoInicial - i);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  return dv(9, 10) === nums[9] && dv(10, 11) === nums[10];
}

/**
 * Valida um CNPJ (14 dígitos) pelo dígito verificador.
 * Aceita com ou sem formatação. Rejeita sequências de dígitos iguais.
 */
export function validarCnpj(cnpj: string): boolean {
  const d = soDigitos(cnpj);
  if (d.length !== 14 || todosDigitosIguais(d)) return false;
  const nums = d.split('').map(Number);
  const dv = (digitos: number[], pesos: number[]): number => {
    const soma = digitos.reduce((acc, n, i) => acc + n * pesos[i], 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const pesos2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  return (
    dv(nums.slice(0, 12), pesos1) === nums[12] &&
    dv(nums.slice(0, 13), pesos2) === nums[13]
  );
}

const REGEX_CNPJ_FORMATADO = /\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/g;
const REGEX_CPF_FORMATADO = /\d{3}\.\d{3}\.\d{3}-\d{2}/g;
const REGEX_EMAIL =
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
/** 14 dígitos isolados (não parte de um número maior). */
const REGEX_CNPJ_SEM_FORMATACAO = /(?<!\d)\d{14}(?!\d)/g;
/** 11 dígitos isolados (não parte de um número maior). */
const REGEX_CPF_SEM_FORMATACAO = /(?<!\d)\d{11}(?!\d)/g;

export interface IdentificadorEncontrado {
  tipo: 'CNPJ' | 'CPF' | 'e-mail';
  valor: string;
}

/**
 * Lista os identificadores presentes num texto (CNPJ/CPF formatados ou
 * sem formatação — estes últimos só quando o dígito verificador é válido
 * — e e-mails). Usado pela validação de minuta (simMinutaLogic.ts):
 * uma minuta aprovada tem que devolver lista vazia.
 */
export function detectarIdentificadores(texto: string): IdentificadorEncontrado[] {
  const achados: IdentificadorEncontrado[] = [];
  const fonte = texto || '';
  for (const m of fonte.matchAll(REGEX_CNPJ_FORMATADO)) {
    achados.push({ tipo: 'CNPJ', valor: m[0] });
  }
  for (const m of fonte.matchAll(REGEX_CPF_FORMATADO)) {
    achados.push({ tipo: 'CPF', valor: m[0] });
  }
  for (const m of fonte.matchAll(REGEX_CNPJ_SEM_FORMATACAO)) {
    if (validarCnpj(m[0])) achados.push({ tipo: 'CNPJ', valor: m[0] });
  }
  for (const m of fonte.matchAll(REGEX_CPF_SEM_FORMATACAO)) {
    if (validarCpf(m[0])) achados.push({ tipo: 'CPF', valor: m[0] });
  }
  for (const m of fonte.matchAll(REGEX_EMAIL)) {
    achados.push({ tipo: 'e-mail', valor: m[0] });
  }
  return achados;
}

/**
 * Remove identificadores de cliente de um texto (LGPD — antes de enviar
 * à IA). Porte fiel de `anonimizar` (Code.gs), com a extensão dos
 * CNPJs/CPFs sem formatação validados pelo dígito verificador.
 *
 * Ordem (a mesma do original, com a extensão no meio): mapa de códigos
 * → CNPJ formatado → CPF formatado → CNPJ sem formatação (validado) →
 * CPF sem formatação (validado) → e-mail.
 *
 * NÃO mascarado por desenho (ver testes): número de protocolo, datas,
 * número de documento (ex.: RNC 001/2026) e prazos — nenhum deles passa
 * na validação de CNPJ/CPF nem casa com os regex formatados.
 */
export function anonimizar(texto: string, mapaCodigos?: MapaCodigo[]): string {
  let out = texto || '';
  (mapaCodigos || []).forEach((par) => {
    // par = { real: '...', codigo: 'Cliente A' } — igual ao Code.gs.
    if (par.real) out = out.split(par.real).join(par.codigo);
  });
  // CNPJs, CPFs e e-mails que porventura estejam no texto extraído.
  out = out.replace(REGEX_CNPJ_FORMATADO, '[CNPJ REMOVIDO]');
  out = out.replace(REGEX_CPF_FORMATADO, '[CPF REMOVIDO]');
  // Extensão: sem formatação, só com dígito verificador válido.
  out = out.replace(REGEX_CNPJ_SEM_FORMATACAO, (m) =>
    validarCnpj(m) ? '[CNPJ REMOVIDO]' : m,
  );
  out = out.replace(REGEX_CPF_SEM_FORMATACAO, (m) =>
    validarCpf(m) ? '[CPF REMOVIDO]' : m,
  );
  out = out.replace(REGEX_EMAIL, '[E-MAIL REMOVIDO]');
  return out;
}
