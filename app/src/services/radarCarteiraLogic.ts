// Radar de risco da carteira (incremento de concorrentes, 13/12/2026).
//
// O que é: consolidação POR CLIENTE dos sinais que o sistema já
// deriva em lugares separados (exigência vencida, NC com prazo
// vencido, documento vencido, PAC desatualizado, checklist faltante,
// tempo sem visita concluída), para a RT decidir QUEM atender
// primeiro sem abrir cliente por cliente.
//
// Regras honestas (sem score único):
// - NÃO existe nota/pontuação de risco. Cada cliente lista os sinais
//   com quantidade, data mais antiga e ação sugerida; a ordenação é
//   lexicográfica e declarada (exigências vencidas → NCs vencidas →
//   documentos vencidos → PACs desatualizados → dias sem visita),
//   nunca um número que esconda o motivo.
// - Sinal só nasce de registro existente: prazo/validade/status já
//   gravados. Data inválida ou ausente não vira vencimento inventado
//   (exigência sem prazo não entra; NC sem prazo não entra).
// - "Sem visita recente" usa janela OPERACIONAL configurável
//   (padrão 45 dias) — não é norma, limite legal nem frequência
//   contratual; o texto diz isso. Cliente sem nenhuma visita
//   concluída aparece como "sem visita concluída registrada", sem
//   presumir que nunca foi visitado fora do sistema.
// - Cliente arquivado fica fora. Cliente sem sinal não é declarado
//   "regular/saudável": é só "sem sinal nos critérios atuais".
// - Nada aqui conclui laudo, PAC ou rótulo, nem fecha NC/exigência:
//   o radar só aponta onde olhar; a decisão é da RT.

import type {
  Anexo,
  ChecklistItem,
  Estab,
  Exigencia,
  Pac,
  Visita,
} from '../types/domain';
import { formatDateBR } from '../utils/date';
import { statusEfetivoPlano } from './planoAcaoLogic';

export type TipoSinalRadar =
  | 'exigencia-vencida'
  | 'nc-vencida'
  | 'nc-critica-aberta'
  | 'documento-vencido'
  | 'pac-desatualizado'
  | 'pac-em-revisao'
  | 'checklist-faltante'
  | 'sem-visita-recente';

export interface SinalRadar {
  tipo: TipoSinalRadar;
  rotulo: string;
  quantidade: number;
  /** Data mais antiga do sinal (YYYY-MM-DD); null quando não há data. */
  desde: string | null;
  detalhe: string;
  acaoSugerida: string;
}

export interface ClienteRadar {
  estabId: string;
  nome: string;
  sinais: SinalRadar[];
  ultimaVisitaConcluida: string | null;
  /** Dias desde a última visita concluída; null sem visita/data válida. */
  diasSemVisita: number | null;
}

export interface RadarCarteira {
  hoje: string;
  janelaSemVisitaDias: number;
  /** Clientes com ≥1 sinal, na ordem declarada (sem score). */
  clientes: ClienteRadar[];
  /** Ativos sem nenhum sinal nos critérios atuais (≠ "regular"). */
  clientesSemSinal: number;
  /** Totais por tipo de sinal em toda a carteira ativa. */
  totaisPorSinal: Record<TipoSinalRadar, number>;
  textoResumo: string;
}

export interface DadosRadarCarteira {
  estabs: ReadonlyArray<Pick<Estab, 'id' | 'nome' | 'arquivado'>>;
  visitas: ReadonlyArray<Pick<Visita, 'estabId' | 'data' | 'status' | 'ncs'>>;
  exigencias: ReadonlyArray<
    Pick<Exigencia, 'estabId' | 'prazo' | 'status'>
  >;
  anexos: ReadonlyArray<Pick<Anexo, 'estabId' | 'validade'>>;
  checklist: ReadonlyArray<
    Pick<ChecklistItem, 'estabId' | 'status' | 'validade'>
  >;
  pacs: ReadonlyArray<Pick<Pac, 'estabId' | 'status'>>;
}

const ROTULOS: Record<TipoSinalRadar, string> = {
  'exigencia-vencida': 'Exigência com prazo vencido',
  'nc-vencida': 'NC com prazo vencido',
  'nc-critica-aberta': 'NC alta/crítica aberta',
  'documento-vencido': 'Documento vencido',
  'pac-desatualizado': 'PAC desatualizado',
  'pac-em-revisao': 'PAC em revisão',
  'checklist-faltante': 'Item de checklist faltante',
  'sem-visita-recente': 'Sem visita concluída recente',
};

const ACOES: Record<TipoSinalRadar, string> = {
  'exigencia-vencida': 'Responder/prorrogar junto ao órgão e registrar',
  'nc-vencida': 'Cobrar evidência da correção ou reagendar com registro',
  'nc-critica-aberta': 'Priorizar verificação em campo',
  'documento-vencido': 'Renovar e anexar a nova validade',
  'pac-desatualizado': 'Revisar o PAC e registrar a nova versão',
  'pac-em-revisao': 'Concluir a revisão e aprovar a versão',
  'checklist-faltante': 'Solicitar o documento ao estabelecimento',
  'sem-visita-recente': 'Agendar visita de rotina',
};

const ORDEM_SINAIS: TipoSinalRadar[] = [
  'exigencia-vencida',
  'nc-vencida',
  'nc-critica-aberta',
  'documento-vencido',
  'pac-desatualizado',
  'pac-em-revisao',
  'checklist-faltante',
  'sem-visita-recente',
];

function dataValida(data: string | null | undefined): data is string {
  return (
    typeof data === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(data) &&
    !Number.isNaN(Date.parse(`${data}T00:00:00Z`))
  );
}

function diasEntre(de: string, ate: string): number {
  return Math.round(
    (Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) /
      86_400_000
  );
}

function plural(n: number, singular: string, pluralForma: string): string {
  return n === 1 ? singular : pluralForma;
}

export function montarRadarCarteira(
  dados: DadosRadarCarteira,
  hoje: string,
  janelaSemVisitaDias = 45
): RadarCarteira {
  const janela =
    Number.isFinite(janelaSemVisitaDias) && janelaSemVisitaDias > 0
      ? Math.floor(janelaSemVisitaDias)
      : 45;
  const ativos = dados.estabs.filter((e) => !e.arquivado);
  const totaisPorSinal = Object.fromEntries(
    ORDEM_SINAIS.map((t) => [t, 0])
  ) as Record<TipoSinalRadar, number>;

  const clientes: ClienteRadar[] = [];
  let clientesSemSinal = 0;

  for (const estab of ativos) {
    const brutos = new Map<TipoSinalRadar, { qtd: number; desde: string | null }>();
    const somar = (tipo: TipoSinalRadar, desde: string | null = null) => {
      const atual = brutos.get(tipo) ?? { qtd: 0, desde: null };
      atual.qtd += 1;
      if (desde && (!atual.desde || desde < atual.desde)) atual.desde = desde;
      brutos.set(tipo, atual);
    };

    for (const ex of dados.exigencias) {
      if (ex.estabId !== estab.id || ex.status === 'encerrada') continue;
      if (dataValida(ex.prazo) && ex.prazo < hoje) {
        somar('exigencia-vencida', ex.prazo);
      }
    }

    let ultimaVisita: string | null = null;
    for (const visita of dados.visitas) {
      if (visita.estabId !== estab.id) continue;
      if (visita.status === 'Concluída' && dataValida(visita.data)) {
        if (!ultimaVisita || visita.data > ultimaVisita) {
          ultimaVisita = visita.data;
        }
      }
      for (const nc of visita.ncs ?? []) {
        if (statusEfetivoPlano(nc, visita.data) === 'verificada-eficaz') {
          continue;
        }
        if (dataValida(nc.prazo) && nc.prazo < hoje) {
          somar('nc-vencida', nc.prazo);
        }
        if (nc.criticidade === 'alta' || nc.criticidade === 'critica') {
          somar('nc-critica-aberta', dataValida(visita.data) ? visita.data : null);
        }
      }
    }

    for (const anexo of dados.anexos) {
      if (anexo.estabId !== estab.id) continue;
      if (dataValida(anexo.validade) && anexo.validade < hoje) {
        somar('documento-vencido', anexo.validade);
      }
    }
    for (const item of dados.checklist) {
      if (item.estabId !== estab.id) continue;
      if (item.status === 'falta') somar('checklist-faltante');
      if (
        item.status !== 'n.a.' &&
        dataValida(item.validade) &&
        item.validade < hoje
      ) {
        somar('documento-vencido', item.validade);
      }
    }

    for (const pac of dados.pacs) {
      if (pac.estabId !== estab.id) continue;
      if (pac.status === 'desatualizado') somar('pac-desatualizado');
      if (pac.status === 'em_revisao') somar('pac-em-revisao');
    }

    const diasSemVisita =
      ultimaVisita && dataValida(hoje) ? diasEntre(ultimaVisita, hoje) : null;
    if (!ultimaVisita || (diasSemVisita !== null && diasSemVisita > janela)) {
      somar('sem-visita-recente', ultimaVisita);
    }

    if (brutos.size === 0) {
      clientesSemSinal += 1;
      continue;
    }

    const sinais: SinalRadar[] = ORDEM_SINAIS.filter((t) =>
      brutos.has(t)
    ).map((tipo) => {
      const { qtd, desde } = brutos.get(tipo)!;
      totaisPorSinal[tipo] += qtd;
      let detalhe: string;
      if (tipo === 'sem-visita-recente') {
        detalhe = ultimaVisita
          ? `Última visita concluída em ${formatDateBR(ultimaVisita)} (${diasSemVisita} dias; janela operacional de ${janela} dias, não é norma)`
          : 'Sem visita concluída registrada no sistema';
      } else {
        detalhe =
          `${qtd} ${plural(qtd, 'registro', 'registros')}` +
          (desde ? `, mais antigo de ${formatDateBR(desde)}` : '');
      }
      return {
        tipo,
        rotulo: ROTULOS[tipo],
        quantidade: qtd,
        desde,
        detalhe,
        acaoSugerida: ACOES[tipo],
      };
    });

    clientes.push({
      estabId: estab.id,
      nome: estab.nome,
      sinais,
      ultimaVisitaConcluida: ultimaVisita,
      diasSemVisita,
    });
  }

  // Ordenação declarada, sem score: exigências vencidas, depois NCs
  // vencidas, documentos vencidos, PACs desatualizados, dias sem
  // visita (sem visita registrada primeiro), nome como desempate.
  const qtd = (c: ClienteRadar, tipo: TipoSinalRadar) =>
    c.sinais.find((s) => s.tipo === tipo)?.quantidade ?? 0;
  clientes.sort(
    (a, b) =>
      qtd(b, 'exigencia-vencida') - qtd(a, 'exigencia-vencida') ||
      qtd(b, 'nc-vencida') - qtd(a, 'nc-vencida') ||
      qtd(b, 'documento-vencido') - qtd(a, 'documento-vencido') ||
      qtd(b, 'pac-desatualizado') - qtd(a, 'pac-desatualizado') ||
      (b.diasSemVisita ?? Number.MAX_SAFE_INTEGER) -
        (a.diasSemVisita ?? Number.MAX_SAFE_INTEGER) ||
      a.nome.localeCompare(b.nome, 'pt-BR')
  );

  const textoResumo =
    clientes.length === 0
      ? `Radar da carteira (${formatDateBR(hoje)}): nenhum sinal nos critérios atuais em ${ativos.length} ${plural(ativos.length, 'cliente ativo', 'clientes ativos')} — isso não declara regularidade, só ausência de sinal registrado.`
      : `Radar da carteira (${formatDateBR(hoje)}): ${clientes.length} de ${ativos.length} ${plural(ativos.length, 'cliente ativo', 'clientes ativos')} com sinal; ordem por exigências vencidas → NCs vencidas → documentos vencidos → PACs desatualizados → dias sem visita (sem nota única).`;

  return {
    hoje,
    janelaSemVisitaDias: janela,
    clientes,
    clientesSemSinal,
    totaisPorSinal,
    textoResumo,
  };
}

/** Texto puro do radar (paridade tela/impressão/pacote). */
export function textoRadarCarteira(radar: RadarCarteira): string {
  const linhas = [radar.textoResumo];
  for (const cliente of radar.clientes) {
    linhas.push(`\n${cliente.nome}`);
    for (const sinal of cliente.sinais) {
      linhas.push(
        `- ${sinal.rotulo}: ${sinal.detalhe}. Ação sugerida: ${sinal.acaoSugerida}.`
      );
    }
  }
  if (radar.clientesSemSinal > 0) {
    linhas.push(
      `\n${radar.clientesSemSinal} ${plural(radar.clientesSemSinal, 'cliente ativo', 'clientes ativos')} sem sinal nos critérios atuais (não é declaração de regularidade).`
    );
  }
  return linhas.join('\n');
}
