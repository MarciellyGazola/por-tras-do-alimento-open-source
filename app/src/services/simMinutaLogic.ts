// ============================================================================
// Módulo SIM — validação de minuta anonimizada + minuta EXEMPLO da RNC 001/2026
//
// `validarMinutaAnonimizada(minuta, contexto)` verifica, antes de qualquer
// minuta virar rascunho, os critérios do fluxo-sim.md §4:
//   (a) nenhum CNPJ/CPF/e-mail/nome real vaza;
//   (b) a minuta separa o item resolvido ("c") dos itens com pedido de
//       prazo ("a"/"b");
//   (c) cita SOMENTE normas presentes no contexto — nada de artigo
//       inventado (as normas da RNC 001/2026 são citadas SEM número de
//       artigo, porque o documento não traz; ou marca "base legal a
//       confirmar pela RT");
//   (d) contém o marcador "a confirmar pela RT" onde o contexto do
//       estabelecimento falta;
//   (e) usa só o código do cliente.
//
// A minuta EXEMPLO abaixo é FICTÍCIA: foi escrita à mão seguindo o
// prompt (sim-module/apps-script/prompt-minuta.md) a partir da fixture
// anonimizada (simRnc001Anonimizada.ts). Ela NÃO é saída do Gemini —
// serve de referência do que a minuta gerada deve parecer e do que ela
// NÃO sabe (ver o teste: a justificativa da transição NÃO aparece como
// fato, só como ponto a conferir).
// ============================================================================

import { detectarIdentificadores } from './simAnonimizacao';
import { RNC001_ANONIMIZADA } from './simRnc001Anonimizada';

export interface ContextoMinuta {
  /** Código anonimizado, ex.: 'Cliente A — pescado, Rio dos Índios/RS'. */
  clienteCodigo: string;
  /** Normas que a minuta pode citar, ex.: ['Lei Municipal nº 1.132/2017', ...]. */
  normasPermitidas: string[];
  /**
   * Artigos que a minuta pode citar (ex.: ['art. 74']). Vazio por padrão:
   * qualquer "art. N" é tratado como artigo inventado.
   */
  artigosPermitidos?: string[];
  /** Itens já resolvidos, ex.: ['c']. */
  itensResolvidos: string[];
  /** Itens com pedido de prazo, ex.: ['a', 'b']. */
  itensComPrazo: string[];
  /**
   * Nomes reais (ou stand-ins fictícios, nos testes) que NÃO podem aparecer.
   * O validador não conhece nomes reais — quem chama passa a lista.
   */
  nomesReais?: string[];
}

export interface ResultadoValidacaoMinuta {
  ok: boolean;
  erros: string[];
  avisos: string[];
}

const MARCADOR_CONFIRMAR = 'a confirmar pela RT';

function numerosDeNorma(norma: string): string[] {
  return norma.match(/\d[\d.]*\/\d{4}/g) ?? [];
}

function extrairMencoesNorma(minuta: string): string[] {
  const re =
    /(?:Lei|Decreto|Portaria|RDC|Resolução|Instrução Normativa|IN)\b[^.\n;]{0,100}/gi;
  return minuta.match(re) ?? [];
}

function secaoEntre(
  minuta: string,
  inicio: RegExp,
  fim?: RegExp,
): string | null {
  const mInicio = minuta.match(inicio);
  if (!mInicio || mInicio.index === undefined) return null;
  const comeco = mInicio.index + mInicio[0].length;
  const resto = minuta.slice(comeco);
  if (!fim) return resto;
  const mFim = resto.match(fim);
  return mFim && mFim.index !== undefined ? resto.slice(0, mFim.index) : resto;
}

export function validarMinutaAnonimizada(
  minuta: string,
  contexto: ContextoMinuta,
): ResultadoValidacaoMinuta {
  const erros: string[] = [];
  const avisos: string[] = [];
  const texto = minuta || '';

  // (a) Nenhum CNPJ/CPF/e-mail vaza; nenhum nome real vaza.
  for (const achado of detectarIdentificadores(texto)) {
    erros.push(`(a) Identificador vazando na minuta: ${achado.tipo} ${achado.valor}.`);
  }
  for (const nome of contexto.nomesReais ?? []) {
    if (nome && texto.toLowerCase().includes(nome.toLowerCase())) {
      erros.push(`(a) Nome real vazando na minuta: "${nome}".`);
    }
  }

  // (e) Usa só o código do cliente.
  if (!texto.includes(contexto.clienteCodigo)) {
    erros.push('(e) A minuta não usa o código do cliente.');
  }
  const codigosUsados = texto.match(/Cliente\s+[A-Z]/g) ?? [];
  const codigoEsperado = `Cliente ${contexto.clienteCodigo.replace(/^Cliente\s+/, '').charAt(0)}`;
  for (const codigo of new Set(codigosUsados)) {
    if (codigo !== codigoEsperado) {
      erros.push(`(e) Código de cliente diferente do contexto: "${codigo}".`);
    }
  }

  // (b) Separa item resolvido de itens com pedido de prazo.
  const secaoResolvidos = secaoEntre(
    texto,
    /1\.\s*Ações Imediatas/i,
    /2\.\s*Plano de Adequação/i,
  );
  const secaoPrazo = secaoEntre(
    texto,
    /2\.\s*Plano de Adequação/i,
    /PONTOS A CONFERIR/i,
  );
  if (secaoResolvidos === null) {
    erros.push('(b) Falta a seção "1. Ações Imediatas (Concluídas)".');
  } else {
    for (const letra of contexto.itensResolvidos) {
      if (!new RegExp(`"${letra}"`).test(secaoResolvidos)) {
        erros.push(`(b) Item resolvido "${letra}" não aparece em "Ações Imediatas".`);
      }
    }
    if (/prorroga/i.test(secaoResolvidos)) {
      erros.push('(b) "Ações Imediatas" pede prorrogação — item resolvido não tem prazo.');
    }
    if (
      contexto.itensResolvidos.includes('c') &&
      !/cartaz/i.test(secaoResolvidos)
    ) {
      avisos.push('(b) Item "c" sem menção ao cartaz em "Ações Imediatas".');
    }
    if (!/foto|registro|anexo/i.test(secaoResolvidos)) {
      avisos.push('(b) "Ações Imediatas" não cita evidência (foto/registro) do item resolvido.');
    }
  }
  if (secaoPrazo === null) {
    erros.push('(b) Falta a seção "2. Plano de Adequação e Solicitação de Prazo".');
  } else {
    // A checagem é na NARRATIVA da seção (antes da tabela do plano de ação):
    // a tabela repete os itens e mascararia a falta de um deles no texto.
    const narrativaPrazo = secaoPrazo.split(/PLANO DE AÇÃO/i)[0];
    for (const letra of contexto.itensComPrazo) {
      if (!new RegExp(`"${letra}"`).test(narrativaPrazo)) {
        erros.push(`(b) Item com pedido de prazo "${letra}" não aparece em "Plano de Adequação".`);
      }
    }
    if (!/prorroga/i.test(narrativaPrazo)) {
      erros.push('(b) "Plano de Adequação" não pede prorrogação para os itens pendentes.');
    }
  }

  // (c) Cita SOMENTE normas presentes no contexto; nada de artigo inventado.
  const numerosPermitidos = new Set(
    contexto.normasPermitidas.flatMap(numerosDeNorma),
  );
  for (const mencao of extrairMencoesNorma(texto)) {
    const numeros = numerosDeNorma(mencao);
    for (const numero of numeros) {
      if (!numerosPermitidos.has(numero)) {
        erros.push(`(c) Norma fora do contexto citada: "${mencao.trim()}" (nº ${numero}).`);
      }
    }
  }
  const artigosPermitidos = new Set(
    (contexto.artigosPermitidos ?? []).map((a) => a.toLowerCase().replace(/\s+/g, ' ').trim()),
  );
  for (const m of texto.match(/art\.\s*\d+(?:º)?/gi) ?? []) {
    const normalizado = m.toLowerCase().replace(/\s+/g, ' ').trim();
    if (!artigosPermitidos.has(normalizado)) {
      erros.push(`(c) Artigo inventado (não consta do contexto): "${m}".`);
    }
  }
  if (/legislação vigente/i.test(texto)) {
    erros.push('(c) "Conforme legislação vigente" sem dizer qual norma — citar a norma do contexto.');
  }

  // (d) Marcador "a confirmar pela RT" onde o contexto do estabelecimento falta.
  if (!texto.toLowerCase().includes(MARCADOR_CONFIRMAR.toLowerCase())) {
    erros.push('(d) Falta o marcador "a confirmar pela RT" para o contexto do estabelecimento.');
  }
  const secaoConferir = secaoEntre(texto, /PONTOS A CONFERIR/i);
  if (secaoConferir === null || secaoConferir.trim().length === 0) {
    erros.push('(d) Falta a seção "PONTOS A CONFERIR PELA RT".');
  } else if (!secaoConferir.toLowerCase().includes(MARCADOR_CONFIRMAR.toLowerCase())) {
    erros.push('(d) "PONTOS A CONFERIR PELA RT" não marca o que falta confirmar.');
  }

  return { ok: erros.length === 0, erros, avisos };
}

/** Contexto de validação da RNC 001/2026, derivado da fixture anonimizada. */
export function contextoMinutaRnc001(): ContextoMinuta {
  const rnc = RNC001_ANONIMIZADA;
  return {
    clienteCodigo: rnc.clienteCodigo,
    normasPermitidas: [...rnc.baseLegal],
    artigosPermitidos: [],
    itensResolvidos: [rnc.respostaRealAnonimizada.itemResolvido.letra],
    itensComPrazo: rnc.respostaRealAnonimizada.itensComPrazo.map((i) => i.letra),
  };
}

// ---------------------------------------------------------------------------
// MINUTA EXEMPLO (fictícia, escrita à mão a partir da fixture anonimizada)
// ---------------------------------------------------------------------------

export const MINUTA_EXEMPLO_RNC001 = `RESPOSTA AO RELATÓRIO DE NÃO CONFORMIDADE — RNC nº 001/2026

Na qualidade de Responsável Técnica do estabelecimento Cliente A — pescado, Rio dos Índios/RS, venho por meio deste apresentar as ações corretivas tomadas e o plano de adequação para as pendências apontadas na RNC nº 001/2026, de 06/07/2026, com base na Lei Municipal nº 1.132/2017 e no Decreto Municipal nº 028/2024.

1. Ações Imediatas (Concluídas)

Item "c" — pia de higienização sem cartaz ilustrativo na barreira sanitária: cartaz ilustrativo impresso e afixado em local visível na barreira sanitária, junto à pia de higienização. Evidência: foto do cartaz afixado (a anexar).

2. Plano de Adequação e Solicitação de Prazo

Item "a" — piso da sala de embalagem com lajotas quebradas; Item "b" — porta de expedição com pontos oxidados: as adequações exigem contratação de mão de obra e execução de obra e manutenção, não concluíveis no prazo de devolução de 5 dias úteis. Solicita-se prorrogação de 60 dias para a execução das correções dos itens "a" e "b". Justificativa do prazo: contexto do estabelecimento a confirmar pela RT — a minuta não afirma o motivo, que não consta do documento da exigência.

Comprometo-me com a segurança dos alimentos e com a regularização do estabelecimento, e coloco-me à disposição para vistoria conjunta.

Médica Veterinária — Responsável Técnica – Cliente A — CRMV/RS 25.629
Rio dos Índios/RS, 13/07/2026.

PLANO DE AÇÃO

| Item | Ação | Responsável | Prazo | Evidência a anexar |
| "c" | Afixar cartaz ilustrativo na barreira sanitária | Responsável Técnica | Concluído | Foto do cartaz afixado |
| "a" | Corrigir o piso da sala de embalagem (lajotas quebradas) | Estabelecimento | 60 dias (a confirmar pela RT) | Foto/registro da obra |
| "b" | Corrigir a porta de expedição (pontos oxidados) | Estabelecimento | 60 dias (a confirmar pela RT) | Foto/registro da manutenção |

PONTOS A CONFERIR PELA RT
- Justificativa da prorrogação de 60 dias dos itens "a" e "b": contexto do estabelecimento a confirmar pela RT.
- Base legal: Lei Municipal nº 1.132/2017 e Decreto Municipal nº 028/2024, sem número de artigo — base legal a confirmar pela RT quanto ao enquadramento de cada item.
- Evidência do item "c": confirmar a foto do cartaz afixado antes do envio.
- Assinatura e data: preencher com os dados da RT no ato da aprovação.`;
