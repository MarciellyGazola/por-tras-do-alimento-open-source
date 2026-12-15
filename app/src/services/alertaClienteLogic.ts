// Onda §79 (frente A) — alerta de vencimento para o cliente.
//
// A partir dos vencimentos que o sistema já deriva (alvará §76,
// ASO/calibração §75, ART §74, exigência e prazo de NC), gera uma
// mensagem pronta por cliente — WhatsApp e e-mail — agrupada e em
// tom profissional. A RT revisa e envia: aqui só nascem texto e
// links pré-preenchidos (wa.me/mailto). NUNCA há envio automático.
//
// LGPD: ASO é só metadado de validade (§75) e a mensagem fala apenas
// "exame ocupacional vence em ..." — sem nome do manipulador, sem
// resultado, sem dado de saúde. CPF é removido de qualquer texto
// livre reaproveitado (título de exigência, descrição de NC).
//
// Lógica pura: hoje injetado, nenhum acesso a banco/rede.

import type {
  Art,
  Estab,
  Exigencia,
  OperacaoRegistro,
  Visita,
} from '../types/domain';
import { sanitizarTextoRelatorio } from './auditoriasLogic';
import { statusEfetivoPlano } from './planoAcaoLogic';
import { dadoTexto, diasAte } from './operacaoLogic';
import { DADOS_RT } from './dadosRt';

export type CategoriaVencimentoCliente =
  | 'alvara'
  | 'aso'
  | 'capacitacao'
  | 'calibracao'
  | 'art'
  | 'exigencia'
  | 'nc';

export interface VencimentoCliente {
  estabId: string;
  clienteNome: string;
  categoria: CategoriaVencimentoCliente;
  /** Rótulo pronto para a mensagem (já sanitizado). */
  rotulo: string;
  data: string; // YYYY-MM-DD
  dias: number; // negativo = vencido há X dias
  estado: 'vencido' | 'vencendo';
}

export interface FontesVencimentoCliente {
  estabs: Estab[];
  operacao?: OperacaoRegistro[];
  arts?: Art[];
  exigencias?: Exigencia[];
  visitas?: Visita[];
  /** NCs já fechadas (verificação eficaz §59) — fora do alerta. */
  ncIdsFechadas?: Iterable<string>;
}

export interface OpcoesColetaVencimentos {
  /** Janela "vencendo" em dias (padrão 30, como §74/§75/§76). */
  janelaDias?: number;
  /** Restringe categorias (ex.: painel da semana sem NC/exigência). */
  categorias?: CategoriaVencimentoCliente[];
}

function fmtData(iso: string): string {
  const [ano, mes, dia] = iso.split('-');
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : iso;
}

/**
 * Coleta vencidos + vencendo na janela, por cliente ativo.
 * ASO/capacitação são agregados por cliente+data (contagem, sem
 * nomes): "3 exames ocupacionais vencem em ..." — metadado mínimo.
 */
export function coletarVencimentosCliente(
  fontes: FontesVencimentoCliente,
  hojeISO: string,
  opcoes: OpcoesColetaVencimentos = {}
): VencimentoCliente[] {
  const janela = opcoes.janelaDias ?? 30;
  const categorias = opcoes.categorias
    ? new Set(opcoes.categorias)
    : null;
  const quer = (c: CategoriaVencimentoCliente) =>
    categorias === null || categorias.has(c);

  const clientes = new Map(
    fontes.estabs.filter((e) => !e.arquivado).map((e) => [e.id, e])
  );
  const vencimentos: VencimentoCliente[] = [];
  const empurrar = (
    estabId: string | null,
    categoria: CategoriaVencimentoCliente,
    rotulo: string,
    data: string | null
  ) => {
    if (!estabId || !data || !quer(categoria)) return;
    const cliente = clientes.get(estabId);
    if (!cliente) return;
    const dias = diasAte(data, hojeISO);
    if (dias === null || dias > janela) return;
    vencimentos.push({
      estabId,
      clienteNome: cliente.nome,
      categoria,
      rotulo: sanitizarTextoRelatorio(rotulo),
      data,
      dias,
      estado: dias < 0 ? 'vencido' : 'vencendo',
    });
  };

  // Alvará sanitário (§76, cadastro estruturado).
  for (const e of clientes.values()) {
    empurrar(
      e.id,
      'alvara',
      e.alvaraNumero
        ? `Alvará sanitário ${e.alvaraNumero}`
        : 'Alvará sanitário',
      e.alvaraValidade ?? null
    );
  }

  // Operação (§75): ASO/capacitação agregados; calibração por instrumento.
  const agregados = new Map<string, { n: number; estabId: string; categoria: 'aso' | 'capacitacao'; data: string }>();
  for (const r of fontes.operacao ?? []) {
    if (!r.ativo || !r.estabId) continue;
    if (r.tipo === 'manipulador') {
      const campos: Array<['aso' | 'capacitacao', string]> = [
        ['aso', 'asoValidade'],
        ['capacitacao', 'capacitacaoValidade'],
      ];
      for (const [categoria, chave] of campos) {
        const data = dadoTexto(r.dados, chave);
        if (!data || !quer(categoria)) continue;
        const chaveAgregado = `${r.estabId}|${categoria}|${data}`;
        const atual = agregados.get(chaveAgregado);
        if (atual) atual.n += 1;
        else agregados.set(chaveAgregado, { n: 1, estabId: r.estabId, categoria, data });
      }
    } else if (r.tipo === 'instrumento') {
      empurrar(r.estabId, 'calibracao', `Calibração — ${r.titulo}`, r.vencimento);
    }
  }
  for (const agregado of agregados.values()) {
    const rotulo =
      agregado.categoria === 'aso'
        ? agregado.n === 1
          ? 'Exame ocupacional de manipulador'
          : `${agregado.n} exames ocupacionais de manipuladores`
        : agregado.n === 1
          ? 'Capacitação de manipulador'
          : `Capacitação de ${agregado.n} manipuladores`;
    empurrar(agregado.estabId, agregado.categoria, rotulo, agregado.data);
  }

  // ART (§74): só a do cliente, fora baixada/cancelada.
  for (const art of fontes.arts ?? []) {
    if (art.status === 'baixada' || art.status === 'cancelada') continue;
    empurrar(
      art.estabId,
      'art',
      art.numero ? `ART ${art.numero}` : 'ART (responsabilidade técnica)',
      art.dataValidade
    );
  }

  // Exigências abertas com prazo.
  for (const exigencia of fontes.exigencias ?? []) {
    if (exigencia.status === 'encerrada') continue;
    const titulo = exigencia.titulo?.trim() || exigencia.numero?.trim();
    empurrar(
      exigencia.estabId,
      'exigencia',
      titulo ? `Exigência — ${titulo}` : 'Exigência do órgão de inspeção',
      exigencia.prazo
    );
  }

  // Prazos de ação corretiva de NC (fechadas §59 fora, se informadas).
  const fechadas = new Set(fontes.ncIdsFechadas ?? []);
  for (const visita of fontes.visitas ?? []) {
    for (const nc of visita.ncs) {
      if (fechadas.has(nc.id)) continue;
      // Onda 3: verificada/aguardando verificação não cobra prazo da ação ao cliente.
      const plano = statusEfetivoPlano(nc, visita.data);
      if (plano === 'verificada-eficaz' || plano === 'aguardando-verificacao') continue;
      empurrar(
        visita.estabId,
        'nc',
        `Ação corretiva (${nc.setor}) — ${nc.descricao}`,
        nc.prazo
      );
    }
  }

  return vencimentos.sort(
    (a, b) =>
      a.dias - b.dias ||
      a.clienteNome.localeCompare(b.clienteNome, 'pt-BR') ||
      a.rotulo.localeCompare(b.rotulo, 'pt-BR')
  );
}

// ---------------------------------------------------------------------------
// Mensagem por cliente (revisar e enviar — nunca automático)
// ---------------------------------------------------------------------------

export interface AlertaClienteMensagem {
  estabId: string;
  clienteNome: string;
  itens: VencimentoCliente[];
  vencidos: number;
  vencendo: number;
  /** Texto WhatsApp (formatação leve com *negrito*). */
  mensagemWhatsapp: string;
  assuntoEmail: string;
  corpoEmail: string;
  /** Link wa.me pré-preenchido; null sem telefone reconhecível. */
  linkWhatsapp: string | null;
  /** Link mailto pré-preenchido; null sem e-mail reconhecível. */
  linkEmail: string | null;
}

function linhaItem(item: VencimentoCliente): string {
  const plural = /^\d+ /.test(item.rotulo) || /de \d+ manipuladores$/.test(item.rotulo);
  const quando =
    item.dias < 0
      ? `${plural ? 'venceram' : 'venceu'} em ${fmtData(item.data)}`
      : item.dias === 0
        ? `${plural ? 'vencem' : 'vence'} hoje (${fmtData(item.data)})`
        : `${plural ? 'vencem' : 'vence'} em ${fmtData(item.data)}`;
  // ASO: a frase é só o metadado de validade, nada além disso.
  return `${item.rotulo} ${quando}`;
}

/** Telefone do contato livre → dígitos wa.me (55 + DDD + número). */
export function telefoneWhatsapp(contato: string | null | undefined): string | null {
  if (!contato || contato.includes('@')) return null;
  const digitos = contato.replace(/\D/g, '');
  if (digitos.length === 10 || digitos.length === 11) return `55${digitos}`;
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith('55')) {
    return digitos;
  }
  return null;
}

export function emailContato(contato: string | null | undefined): string | null {
  if (!contato) return null;
  const match = /[^\s@]+@[^\s@]+\.[^\s@]+/.exec(contato);
  return match ? match[0] : null;
}

/**
 * Agrupa os vencimentos por cliente e monta as mensagens prontas.
 * `contatoPorCliente` (estabId → contato livre do cadastro) alimenta
 * os links; sem contato reconhecível, a mensagem sai para copiar.
 */
export function montarAlertasCliente(
  vencimentos: VencimentoCliente[],
  contatoPorCliente: Record<string, string | null | undefined> = {}
): AlertaClienteMensagem[] {
  const porCliente = new Map<string, VencimentoCliente[]>();
  for (const item of vencimentos) {
    const lista = porCliente.get(item.estabId) ?? [];
    lista.push(item);
    porCliente.set(item.estabId, lista);
  }

  const alertas: AlertaClienteMensagem[] = [];
  for (const [estabId, itens] of porCliente) {
    const ordenados = [...itens].sort((a, b) => a.dias - b.dias);
    const clienteNome = ordenados[0].clienteNome;
    const vencidos = ordenados.filter((i) => i.estado === 'vencido').length;
    const vencendo = ordenados.length - vencidos;

    const abertura =
      `Olá, equipe ${clienteNome}. Aqui é a ${DADOS_RT.nome}, ` +
      `responsável técnica (${DADOS_RT.crmv}). ` +
      (vencidos > 0
        ? 'Identifiquei itens vencidos e próximos do vencimento que precisam de providência:'
        : 'Passando para lembrar dos itens próximos do vencimento:');
    const fechamento =
      'Podemos alinhar as providências na próxima visita ou por aqui mesmo. ' +
      'Fico à disposição. Obrigada!';

    const mensagemWhatsapp = [
      abertura,
      '',
      ...ordenados.map((item) => `• ${linhaItem(item)}`),
      '',
      fechamento,
    ].join('\n');

    const assuntoEmail = `Vencimentos — ${clienteNome}`;
    const corpoEmail = [
      abertura,
      '',
      ...ordenados.map((item) => `- ${linhaItem(item)}`),
      '',
      fechamento,
      '',
      'Atenciosamente,',
      DADOS_RT.nome,
      DADOS_RT.crmv,
      `${DADOS_RT.telefone} · ${DADOS_RT.email}`,
    ].join('\n');

    const contato = contatoPorCliente[estabId];
    const telefone = telefoneWhatsapp(contato);
    const email = emailContato(contato);

    alertas.push({
      estabId,
      clienteNome,
      itens: ordenados,
      vencidos,
      vencendo,
      mensagemWhatsapp,
      assuntoEmail,
      corpoEmail,
      linkWhatsapp: telefone
        ? `https://wa.me/${telefone}?text=${encodeURIComponent(mensagemWhatsapp)}`
        : null,
      linkEmail: email
        ? `mailto:${email}?subject=${encodeURIComponent(assuntoEmail)}&body=${encodeURIComponent(corpoEmail)}`
        : null,
    });
  }

  return alertas.sort(
    (a, b) =>
      b.vencidos - a.vencidos ||
      a.itens[0].dias - b.itens[0].dias ||
      a.clienteNome.localeCompare(b.clienteNome, 'pt-BR')
  );
}
