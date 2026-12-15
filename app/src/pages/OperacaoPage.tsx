// Onda §75 — página de Operação do dia a dia do cliente (auditoria
// §74: A13–A17). Uma coleção tipada, abas por tipo: manipuladores
// (só metadados — ASO em si nunca entra, LGPD), instrumentos e
// calibração, iscas de pragas, fornecedores homologados, lotes e
// rastreabilidade, mock recall. Contratos recorrentes vivem no
// Financeiro (geram cobranças), não aqui.
import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, X } from 'lucide-react';
import {
  OPERACAO_TIPO_LABEL,
  type Estab,
  type OperacaoRegistro,
  type OperacaoRegistroInput,
  type OperacaoTipo,
} from '../types/domain';
import {
  JANELA_ALERTA_CERTIFICADO_FORNECEDOR_DIAS,
  PERIODICIDADE_MOCK_RECALL_ROTULO,
  alertasMockRecall,
  alertasOperacao,
  avaliarCertificadoFornecedor,
  calcularMockRecall,
  conferirLote,
  dadoNumero,
  dadoTexto,
} from '../services/operacaoLogic';
import { formatDateBR, toISODateLocal } from '../utils/date';
import { ritoRecolhimentoSugerido } from '../services/escoposNormativos';
import { AVISO_LGPD_TREINAMENTO } from '../services/avisosLgpd';
import { RegistrosDiarios } from './RegistrosDiarios';
import { gerarSvgQr } from '../services/qrEquipamentoLogic';
import {
  AVISO_FICHAS_IN50,
  INDICADORES_BEA,
  alertasFilaPos87,
  avaliarAutoInfracao,
  avaliarGrsc,
  buscarFichasIn50,
  calcularCarencia,
} from '../services/filaPos87Logic';
import {
  dadosCertificado,
  limitesTemperatura,
  parseParticipantesTexto,
  payloadQrCertificado,
  participantesParaTexto,
  participantesTreinamento,
  textoCertificado,
  textoListaPresenca,
  type SegmentoTemperatura,
} from '../services/dossieLogic';
import {
  CATEGORIAS_AMOSTRAGEM,
  FONTE_IN161,
  avaliarEstudoAppcc,
  categoriaAmostragem,
  documentoEstudoAppcc,
  documentoPlanoAmostragem,
} from '../services/appccLogic';

const ABAS: OperacaoTipo[] = [
  'manipulador',
  'instrumento',
  'isca-pragas',
  'fornecedor',
  'lote',
  'mock-recall',
  'treinamento-ministrado',
  'auto-infracao',
  'antimicrobiano-lote',
  'grsc-dossie',
  'estudo-appcc',
  'plano-amostragem',
];

interface CampoForm {
  chave: string;
  rotulo: string;
  tipo: 'texto' | 'data' | 'numero' | 'hora' | 'sim-nao' | 'textarea';
  /** true = grava em `vencimento` do registro (alerta principal). */
  vencimento?: boolean;
  ajuda?: string;
}

const CAMPOS: Record<OperacaoTipo, CampoForm[]> = {
  manipulador: [
    { chave: 'funcao', rotulo: 'Função/setor', tipo: 'texto' },
    { chave: 'asoValidade', rotulo: 'Validade do ASO (só a data)', tipo: 'data', ajuda: 'O ASO em si é dado de saúde: não anexe aqui; fica "a revisar" no Anexe.' },
    { chave: 'capacitacaoValidade', rotulo: 'Validade da capacitação', tipo: 'data' },
    { chave: 'capacitacaoHoras', rotulo: 'Carga horária da capacitação (h)', tipo: 'numero' },
  ],
  instrumento: [
    { chave: 'instrumento', rotulo: 'Instrumento (termômetro, balança…)', tipo: 'texto' },
    { chave: 'identificacao', rotulo: 'Identificação/código', tipo: 'texto' },
    { chave: 'ultimaCalibracao', rotulo: 'Última calibração', tipo: 'data' },
    { chave: 'vencimento', rotulo: 'Vencimento da calibração', tipo: 'data', vencimento: true },
    { chave: 'certificado', rotulo: 'Nº do certificado', tipo: 'texto' },
  ],
  'isca-pragas': [
    { chave: 'local', rotulo: 'Local do ponto (mapa de iscas)', tipo: 'texto' },
    { chave: 'tipoArmadilha', rotulo: 'Tipo (porta-isca, armadilha luminosa…)', tipo: 'texto' },
    { chave: 'ultimaInspecao', rotulo: 'Última inspeção', tipo: 'data' },
    { chave: 'proximaInspecao', rotulo: 'Próxima inspeção', tipo: 'data', vencimento: true },
    { chave: 'ocorrencia', rotulo: 'Ocorrência (consumo, captura, sem ocorrência)', tipo: 'texto' },
  ],
  fornecedor: [
    { chave: 'produto', rotulo: 'Produto/serviço fornecido', tipo: 'texto' },
    { chave: 'registroInspecao', rotulo: 'Registro de inspeção (SIM/SIE/SIF/SISBI nº)', tipo: 'texto' },
    { chave: 'documento', rotulo: 'Certificado/documento de homologação (ex.: registro SISBI, alvará sanitário, certificado de qualidade)', tipo: 'texto' },
    { chave: 'certificadoNumero', rotulo: 'Nº do certificado', tipo: 'texto' },
    { chave: 'certificadoEmissor', rotulo: 'Emissor do certificado (órgão/certificadora)', tipo: 'texto' },
    { chave: 'vencimento', rotulo: 'Vencimento do certificado', tipo: 'data', vencimento: true, ajuda: `Gera alerta aqui e na Início ${JANELA_ALERTA_CERTIFICADO_FORNECEDOR_DIAS} dias antes (a renovação depende do fornecedor/emissor). Sem esta data, não há alerta.` },
    { chave: 'status', rotulo: 'Status (homologado, em avaliação, suspenso)', tipo: 'texto', ajuda: 'Suspenso não gera alerta de vencimento — ele já está fora da homologação.' },
  ],
  lote: [
    { chave: 'produto', rotulo: 'Produto', tipo: 'texto' },
    { chave: 'codigoLote', rotulo: 'Código do lote', tipo: 'texto' },
    { chave: 'fornecedorNome', rotulo: 'Origem/fornecedor (um passo atrás)', tipo: 'texto' },
    { chave: 'loteOrigem', rotulo: 'Lote de origem (reembalagem)', tipo: 'texto' },
    { chave: 'dataProducao', rotulo: 'Data de produção/reembalagem', tipo: 'data' },
    { chave: 'validade', rotulo: 'Validade', tipo: 'data', vencimento: true },
    { chave: 'quantidade', rotulo: 'Quantidade', tipo: 'numero' },
    { chave: 'unidade', rotulo: 'Unidade (pacotes, kg, caixas)', tipo: 'texto' },
    { chave: 'destinos', rotulo: 'Destinos/clientes (um passo à frente)', tipo: 'texto' },
  ],
  'mock-recall': [
    { chave: 'data', rotulo: 'Data do simulado', tipo: 'data' },
    { chave: 'codigoLote', rotulo: 'Lote simulado', tipo: 'texto' },
    { chave: 'quantidadeTotal', rotulo: 'Quantidade total do lote', tipo: 'numero' },
    { chave: 'quantidadeRecuperada', rotulo: 'Quantidade localizada/recuperada', tipo: 'numero' },
    { chave: 'horaInicio', rotulo: 'Hora de início', tipo: 'hora' },
    { chave: 'horaFim', rotulo: 'Hora de término', tipo: 'hora' },
    { chave: 'destinosIdentificados', rotulo: 'Todos os destinos identificados?', tipo: 'sim-nao' },
    { chave: 'jurisdicao', rotulo: 'Jurisdição (SIF/SISBI, SIE, SIM/municipal, vigilância/Anvisa)', tipo: 'texto', ajuda: 'Separa o rito: Anvisa/Solicita (RDC 655/2022) × POA sob SIF (RIISPOA/DIPOA) × serviço local SIM/SIE [confirmar rito local].' },
    { chave: 'conclusao', rotulo: 'Conclusão/ações (plano de recolhimento do rito aplicável)', tipo: 'texto' },
  ],
  'contrato-recorrente': [],
  // §76: tipos dos registros diários vivem em RegistrosDiarios.tsx;
  // aqui só satisfazem o Record (não são abas de cadastro).
  equipamento: [],
  'registro-temperatura': [],
  'registro-recebimento': [],
  'registro-higienizacao': [],
  'registro-estoque': [],
  'registro-expedicao': [],
  'registro-maos': [],
  'registro-potabilidade': [],
  'proposta-nc': [],
  // §76 (A12): curso ministrado pela RT. Participantes: uma linha
  // por pessoa ("Nome — Função"), sem CPF (LGPD).
  'treinamento-ministrado': [
    { chave: 'escopo', rotulo: 'Escopo (ex.: agroindústria de pescado sob SIM; serviço de alimentação)', tipo: 'texto', ajuda: 'Define a base normativa citável no certificado (SUSAF × SES 799/2023).' },
    { chave: 'cargaHoraria', rotulo: 'Carga horária (h)', tipo: 'numero' },
    { chave: 'dataInicio', rotulo: 'Data de início', tipo: 'data' },
    { chave: 'dataFim', rotulo: 'Data de término', tipo: 'data' },
    { chave: 'conteudoProgramatico', rotulo: 'Conteúdo programático', tipo: 'textarea' },
    { chave: 'participantesTexto', rotulo: 'Participantes (um por linha: Nome — Função; sem CPF)', tipo: 'textarea' },
  ],
  // §87: prazo é o do auto/órgão — sistema alerta, nunca inventa prazo.
  'auto-infracao': [
    { chave: 'orgao', rotulo: 'Órgão autuante (SIM/SIE/SIF/vigilância…)', tipo: 'texto' },
    { chave: 'numeroAuto', rotulo: 'Nº do auto', tipo: 'texto' },
    { chave: 'dataRecebimento', rotulo: 'Data do recebimento/ciência', tipo: 'data' },
    { chave: 'prazoDefesa', rotulo: 'Prazo de defesa (o impresso no auto)', tipo: 'data', vencimento: true, ajuda: 'Confira no auto e na norma do órgão. Alerta interno: metade do prazo e 2 dias antes.' },
    { chave: 'fundamento', rotulo: 'Fundamento legal citado / fato descrito', tipo: 'textarea' },
    { chave: 'correcaoImediata', rotulo: 'Correção imediata do fato (se procedente)', tipo: 'textarea' },
    { chave: 'protocoloDefesa', rotulo: 'Protocolo da defesa (nº/canal)', tipo: 'texto' },
    { chave: 'dataProtocolo', rotulo: 'Data do protocolo', tipo: 'data' },
  ],
  // §87: sem dose — produto, lote, datas e carência da bula/receita.
  'antimicrobiano-lote': [
    { chave: 'codigoLote', rotulo: 'Código do lote tratado', tipo: 'texto' },
    { chave: 'produto', rotulo: 'Produto (nome comercial)', tipo: 'texto' },
    { chave: 'principioAtivo', rotulo: 'Princípio ativo', tipo: 'texto' },
    { chave: 'motivo', rotulo: 'Motivo do tratamento', tipo: 'texto' },
    { chave: 'responsavel', rotulo: 'Responsável pela aplicação/prescrição', tipo: 'texto' },
    { chave: 'dataAplicacao', rotulo: 'Data da primeira aplicação', tipo: 'data' },
    { chave: 'dataUltimaAplicacao', rotulo: 'Data da última aplicação', tipo: 'data' },
    { chave: 'carenciaDias', rotulo: 'Carência (dias, da bula/receita)', tipo: 'numero', ajuda: 'O sistema calcula a liberação; dose não é registrada nem sugerida.' },
    { chave: 'dataDestinoPrevista', rotulo: 'Destino previsto (abate/coleta/entrega)', tipo: 'data' },
  ],
  // §87: dossiê GRSC — evidência organizada; certificado é do órgão.
  'grsc-dossie': [
    { chave: 'certificadoNumero', rotulo: 'Nº do certificado GRSC', tipo: 'texto' },
    { chave: 'validadeCertificado', rotulo: 'Validade do certificado', tipo: 'data', vencimento: true },
    { chave: 'proximaAuditoria', rotulo: 'Próxima auditoria prevista', tipo: 'data' },
    { chave: 'itensTexto', rotulo: 'Evidências prontas (ids separados por vírgula — ver lista abaixo)', tipo: 'textarea', ajuda: 'Ex.: certificado, biosseguridade, art, agua, contingencia, vacinacao, antimicrobianos, limpeza, pragas-carcaças, indicadores, vestiario, quarentena, cerca-acesso, barreiras, agua-racao' },
  ],
  // §89 APPCC: etapas uma por linha, campos separados por " | ".
  'estudo-appcc': [
    { chave: 'produtoNome', rotulo: 'Produto', tipo: 'texto' },
    { chave: 'jurisdicao', rotulo: 'Jurisdição (SIF/SIE/SIM/vigilância)', tipo: 'texto', ajuda: 'O exigido (plano formal × PACs) depende da jurisdição — regra de SIF não se impõe a SIM sem SISBI.' },
    { chave: 'versao', rotulo: 'Versão/revisão', tipo: 'texto' },
    { chave: 'equipe', rotulo: 'Equipe APPCC (nomes/funções, sem CPF)', tipo: 'textarea' },
    { chave: 'descricaoProduto', rotulo: 'Descrição do produto (composição, processo, embalagem, validade, conservação)', tipo: 'textarea' },
    { chave: 'usoPretendido', rotulo: 'Uso pretendido e público (incl. vulneráveis)', tipo: 'textarea' },
    { chave: 'fluxogramaModelo', rotulo: 'Fluxograma (§72: variante do segmento)', tipo: 'texto', ajuda: 'Ex.: fluxograma-carnes-embutidos, fluxograma-pescado, fluxograma-leite-queijos.' },
    { chave: 'fluxogramaConfirmadoEm', rotulo: 'Fluxograma confirmado in loco em', tipo: 'data' },
    { chave: 'etapasTexto', rotulo: 'Perigos por etapa (uma por linha: etapa | perigo | PCC/PPRO | limite crítico | fonte do limite | monitoramento | ação corretiva | verificação | registro)', tipo: 'textarea', ajuda: 'Limite sem fonte = quarentena: não se cobra. Decisão pela árvore: etapa elimina? pode exceder? etapa posterior elimina?' },
    { chave: 'verificacaoPlano', rotulo: 'Verificação do plano (revisão, calibração, análises)', tipo: 'textarea' },
    { chave: 'registrosPlano', rotulo: 'Registros e arquivamento (quais, onde, prazo)', tipo: 'textarea' },
    { chave: 'revisaoPrevista', rotulo: 'Revisão prevista do estudo', tipo: 'data', vencimento: true },
  ],
  // §89 amostragem IN 161/2022: categoria do recorte conferido.
  'plano-amostragem': [
    { chave: 'produtoNome', rotulo: 'Produto', tipo: 'texto' },
    { chave: 'categoriaId', rotulo: 'Categoria IN 161/2022 (id do recorte abaixo: 5a…9e, 21a, 22b, anexo2)', tipo: 'texto', ajuda: 'Fora do recorte: deixar vazio e descrever em categoriaTexto — conferir no texto oficial vigente.' },
    { chave: 'categoriaTexto', rotulo: 'Categoria (se fora do recorte)', tipo: 'texto' },
    { chave: 'frequencia', rotulo: 'Frequência de coleta (decisão da RT/jurisdição)', tipo: 'texto', ajuda: 'A IN fixa n/c/m/M; a frequência da empresa é decisão da RT/jurisdição.' },
    { chave: 'laboratorio', rotulo: 'Laboratório e método', tipo: 'texto' },
    { chave: 'acaoInaceitavel', rotulo: 'Ação se resultado inaceitável', tipo: 'textarea' },
  ],
};

const TITULO_AJUDA: Partial<Record<OperacaoTipo, string>> = {
  manipulador: 'Nome do manipulador (sem CPF — LGPD)',
  instrumento: 'Nome do instrumento',
  'isca-pragas': 'Identificação do ponto (ex.: Isca 03)',
  fornecedor: 'Nome do fornecedor',
  lote: 'Identificação do lote (ex.: Lote T-001)',
  'mock-recall': 'Identificação do simulado (ex.: Mock recall dez/2026)',
  'treinamento-ministrado': 'Tema do curso ministrado',
  'auto-infracao': 'Identificação do auto (ex.: Auto SIM 123/2026)',
  'antimicrobiano-lote': 'Lote tratado (ex.: Lote suínos T-04)',
  'grsc-dossie': 'Granja de reprodutores (dossiê GRSC)',
  'estudo-appcc': 'Estudo APPCC (ex.: APPCC linguiça frescal)',
  'plano-amostragem': 'Plano de amostragem (ex.: Filé de tilápia congelado)',
};

interface OperacaoPageProps {
  operacao: OperacaoRegistro[];
  estabs: Estab[];
  loading: boolean;
  tableMissing: boolean;
  onCreate: (input: OperacaoRegistroInput) => Promise<void>;
  onUpdate: (id: string, patch: Partial<OperacaoRegistroInput>) => Promise<void>;
}

export function OperacaoPage({
  operacao,
  estabs,
  loading,
  tableMissing,
  onCreate,
  onUpdate,
}: OperacaoPageProps) {
  const [modo, setModo] = useState<'cadastros' | 'registros'>('registros');
  const [aba, setAba] = useState<OperacaoTipo>('manipulador');
  const [filtroCliente, setFiltroCliente] = useState<string>('');
  const [formAberto, setFormAberto] = useState(false);
  const [editando, setEditando] = useState<OperacaoRegistro | null>(null);
  const [titulo, setTitulo] = useState('');
  const [estabId, setEstabId] = useState('');
  const [valores, setValores] = useState<Record<string, string>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [impressao, setImpressao] = useState<{ titulo: string; texto: string } | null>(null);
  const [segmentoTemp, setSegmentoTemp] = useState<SegmentoTemperatura>('servicos-alimentacao');
  const [salvando, setSalvando] = useState(false);
  const [buscaFicha, setBuscaFicha] = useState('');

  const hoje = toISODateLocal(new Date());
  const nomeCliente = (id: string | null) =>
    id ? (estabs.find((e) => e.id === id)?.nome ?? 'Cliente') : 'Sem cliente (RT)';

  const registrosAba = useMemo(
    () =>
      operacao.filter(
        (r) => r.tipo === aba && (!filtroCliente || r.estabId === filtroCliente)
      ),
    [operacao, aba, filtroCliente]
  );

  const alertas = useMemo(
    () => [...alertasOperacao(operacao, hoje), ...alertasMockRecall(operacao, hoje), ...alertasFilaPos87(operacao, hoje)],
    [operacao, hoje]
  );

  // Fornecedor ativo sem validade do certificado: nenhuma data p/
  // alertar na Início — sinaliza aqui, onde o cadastro é corrigido.
  const fornecedoresSemValidade = useMemo(
    () =>
      operacao.filter(
        (r) =>
          r.tipo === 'fornecedor' &&
          avaliarCertificadoFornecedor(r, hoje).estado === 'sem-validade'
      ),
    [operacao, hoje]
  );

  const abrirNovo = () => {
    setEditando(null);
    setTitulo('');
    setEstabId(filtroCliente);
    setValores({});
    setErro(null);
    setFormAberto(true);
  };

  const abrirEdicao = (r: OperacaoRegistro) => {
    setEditando(r);
    setTitulo(r.titulo);
    setEstabId(r.estabId ?? '');
    const v: Record<string, string> = {};
    for (const campo of CAMPOS[r.tipo]) {
      if (campo.chave === 'participantesTexto') {
        v[campo.chave] = participantesParaTexto(participantesTreinamento(r.dados));
      } else if (campo.chave === 'itensTexto') {
        const itens = (r.dados['itens'] ?? {}) as Record<string, unknown>;
        v[campo.chave] = Object.keys(itens).filter((k) => itens[k] === true).join(', ');
      } else if (campo.vencimento) {
        v[campo.chave] = r.vencimento ?? '';
      } else {
        const bruto = r.dados[campo.chave];
        v[campo.chave] =
          bruto === true ? 'sim' : bruto === false ? 'nao' : bruto != null ? String(bruto) : '';
      }
    }
    setValores(v);
    setErro(null);
    setFormAberto(true);
  };

  const salvar = async () => {
    setSalvando(true);
    setErro(null);
    try {
      const dados: Record<string, unknown> = { ...(editando?.dados ?? {}) };
      let vencimento: string | null = editando?.vencimento ?? null;
      for (const campo of CAMPOS[aba]) {
        const bruto = (valores[campo.chave] ?? '').trim();
        if (campo.chave === 'participantesTexto') {
          dados['participantes'] = parseParticipantesTexto(bruto);
          continue;
        }
        if (campo.chave === 'itensTexto') {
          const itens: Record<string, boolean> = {};
          for (const id of bruto.split(',').map((x) => x.trim()).filter(Boolean)) itens[id] = true;
          dados['itens'] = itens;
          continue;
        }
        if (campo.vencimento) {
          vencimento = bruto || null;
          continue;
        }
        if (!bruto) {
          delete dados[campo.chave];
        } else if (campo.tipo === 'numero') {
          const n = Number(bruto.replace(',', '.'));
          dados[campo.chave] = Number.isFinite(n) ? n : bruto;
        } else if (campo.tipo === 'sim-nao') {
          dados[campo.chave] = bruto === 'sim';
        } else {
          dados[campo.chave] = bruto;
        }
      }
      // Vencimento principal também espelha a validade mais próxima
      // dos tipos sem campo vencimento próprio (manipulador/lote/isca).
      if (aba === 'manipulador') vencimento = dadoTexto(dados, 'asoValidade');
      if (aba === 'lote') vencimento = dadoTexto(dados, 'validade');
      if (aba === 'isca-pragas') vencimento = dadoTexto(dados, 'proximaInspecao');
      if (aba === 'auto-infracao') vencimento = dadoTexto(dados, 'prazoDefesa');
      if (aba === 'grsc-dossie') vencimento = dadoTexto(dados, 'validadeCertificado');
      const input: OperacaoRegistroInput = {
        estabId: estabId || null,
        tipo: aba,
        titulo,
        dados,
        vencimento,
        ativo: editando?.ativo ?? true,
      };
      if (editando) await onUpdate(editando.id, input);
      else await onCreate(input);
      setFormAberto(false);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível salvar.');
    } finally {
      setSalvando(false);
    }
  };

  const alternarAtivo = async (r: OperacaoRegistro) => {
    try {
      await onUpdate(r.id, { ativo: !r.ativo });
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível atualizar.');
    }
  };

  const resumoRegistro = (r: OperacaoRegistro): string[] => {
    const linhas: string[] = [];
    for (const campo of CAMPOS[r.tipo]) {
      if (campo.chave === 'participantesTexto') continue;
      const valor = campo.vencimento
        ? r.vencimento
        : campo.tipo === 'numero'
          ? dadoNumero(r.dados, campo.chave)?.toLocaleString('pt-BR')
          : campo.tipo === 'sim-nao'
            ? r.dados[campo.chave] === true
              ? 'Sim'
              : r.dados[campo.chave] === false
                ? 'Não'
                : null
            : dadoTexto(r.dados, campo.chave);
      if (valor) {
        linhas.push(
          `${campo.rotulo}: ${campo.tipo === 'data' ? formatDateBR(valor) : valor}`
        );
      }
    }
    if (r.tipo === 'treinamento-ministrado') {
      const n = participantesTreinamento(r.dados).length;
      linhas.push(`Participantes: ${n}`);
    }
    return linhas;
  };

  // §76: visão imprimível (lista de presença / certificado) em janela
  // própria — imprimir/salvar PDF pelo navegador. Sem CPF, sem preço.
  // extraHtml: só SVG gerado pelo próprio sistema (QR do certificado,
  // payload = hash, sem dado pessoal) — nunca HTML de usuário.
  const imprimir = (titulo: string, texto: string, extraHtml = '') => {
    const w = window.open('', '_blank');
    if (w) w.opener = null; // §83: sem acesso à janela mãe
    if (!w) {
      setImpressao({ titulo, texto });
      return;
    }
    const tituloEscapado = titulo.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const escapado = texto
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    w.document.write(
      `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${tituloEscapado}</title>` +
        '<style>body{font-family:Georgia,serif;margin:2.5cm;line-height:1.6;color:#1a1a18}pre{white-space:pre-wrap;font:inherit}</style>' +
        `</head><body><pre>${escapado}</pre>${extraHtml}</body></html>`
    );
    w.document.close();
    w.focus();
    w.print();
  };

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold text-[#1B3A2E]">Operação do cliente</h1>
        <p className="text-sm text-[#5C554D]">
          Registros diários F01/F04/F05 (temperatura, recebimento, higienização)
          e cadastros da operação — manipuladores, calibração, iscas,
          fornecedores, lotes, mock recall e treinamentos ministrados.
          Alertas aqui e na Início.
        </p>
      </header>

      {tableMissing && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          A tabela de operação ainda não foi criada no Supabase (migrações 036/037).
          Os registros aparecem quando ela for aplicada.
        </div>
      )}

      <div className="flex gap-2" role="tablist" aria-label="Modo da operação">
        {(
          [
            { id: 'registros', rotulo: 'Registros diários (F01–F21)' },
            { id: 'cadastros', rotulo: 'Cadastros da operação' },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setModo(m.id)}
            className={`rounded-lg px-4 py-3 text-base font-medium min-h-[48px] ${
              modo === m.id
                ? 'bg-[#1B3A2E] text-white'
                : 'bg-white text-[#1B3A2E] border border-[#D8D2C4]'
            }`}
          >
            {m.rotulo}
          </button>
        ))}
      </div>

      {modo === 'registros' ? (
        <RegistrosDiarios
          operacao={operacao}
          estabs={estabs}
          onCreate={onCreate}
          onUpdate={onUpdate}
        />
      ) : (
        <>

      {alertas.length > 0 && (
        <section className="rounded-lg border border-red-200 bg-red-50 p-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-red-900">
            <AlertTriangle size={16} /> Vencimentos da operação ({alertas.length})
          </h2>
          <ul className="mt-2 space-y-1 text-sm text-red-900">
            {alertas.slice(0, 10).map((a) => (
              <li key={`${a.registroId}-${a.item}`}>
                {a.item} — {a.titulo} ({nomeCliente(a.estabId)}):{' '}
                {a.estado === 'vencido'
                  ? `vencido há ${Math.abs(a.dias)} dia(s)`
                  : `vence em ${a.dias} dia(s)`}{' '}
                ({formatDateBR(a.data)})
              </li>
            ))}
          </ul>
        </section>
      )}

      {fornecedoresSemValidade.length > 0 && (
        <section className="rounded-lg border border-amber-300 bg-amber-50 p-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <AlertTriangle size={16} /> Fornecedor sem validade do certificado ({fornecedoresSemValidade.length})
          </h2>
          <ul className="mt-2 space-y-1 text-sm text-amber-900">
            {fornecedoresSemValidade.map((r) => (
              <li key={r.id}>
                {r.titulo} ({nomeCliente(r.estabId)}) — sem data registrada, o
                vencimento do certificado não alerta. Edite o fornecedor e
                informe o vencimento do certificado.
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {ABAS.map((tipo) => (
          <button
            key={tipo}
            type="button"
            onClick={() => setAba(tipo)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              aba === tipo
                ? 'bg-[#1B3A2E] text-white'
                : 'bg-white text-[#1B3A2E] border border-[#D8D2C4]'
            }`}
          >
            {OPERACAO_TIPO_LABEL[tipo]} (
            {operacao.filter((r) => r.tipo === tipo && r.ativo).length})
          </button>
        ))}
        <select
          value={filtroCliente}
          onChange={(e) => setFiltroCliente(e.target.value)}
          className="ml-auto rounded-lg border border-[#D8D2C4] bg-white px-2 py-1.5 text-sm"
          aria-label="Filtrar por cliente"
        >
          <option value="">Todos os clientes</option>
          {estabs
            .filter((e) => !e.arquivado)
            .map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
        </select>
        <button
          type="button"
          onClick={abrirNovo}
          className="flex items-center gap-1 rounded-lg bg-[#1B3A2E] px-3 py-1.5 text-sm font-medium text-white"
        >
          <Plus size={16} /> Novo registro
        </button>
      </div>

      {erro && !formAberto && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
          {erro}
        </div>
      )}

      {aba === 'mock-recall' && (
        <div className="rounded-lg border border-[#CDA08C] bg-[#FAF7F1] p-3 text-sm text-[#5C4F44]">
          <strong className="text-[#1B3A2E]">Ritos do recolhimento — não misturar:</strong>{' '}
          Anvisa/Solicita (RDC 655/2022, comunicação à Anvisa e relatórios no
          Solicita) × POA sob SIF (RIISPOA/DIPOA) × serviço local SIM/SIE
          (rito da norma local [confirmar]). Declare a jurisdição em cada
          simulado; regra de SIF não se impõe a SIM/municipal sem SISBI.
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#5C554D]">Carregando…</p>
      ) : registrosAba.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[#D8D2C4] bg-white p-4 text-sm text-[#5C554D]">
          Nenhum registro de {OPERACAO_TIPO_LABEL[aba].toLowerCase()} ainda.
          Cadastre o primeiro em “Novo registro”.
        </p>
      ) : (
        <ul className="space-y-2">
          {registrosAba.map((r) => {
            const mock = r.tipo === 'mock-recall' ? calcularMockRecall(r.dados) : null;
            const lote = r.tipo === 'lote' ? conferirLote(r.dados) : null;
            const leituraFornecedor =
              r.tipo === 'fornecedor'
                ? avaliarCertificadoFornecedor(r, hoje).leitura
                : null;
            const leitura87 =
              r.tipo === 'auto-infracao'
                ? avaliarAutoInfracao(r.dados, hoje).leitura
                : r.tipo === 'antimicrobiano-lote'
                  ? calcularCarencia(r.dados, hoje).leitura
                  : r.tipo === 'grsc-dossie'
                    ? `${avaliarGrsc(r.dados, hoje).pct}% da evidência — ${avaliarGrsc(r.dados, hoje).leitura}`
                    : null;
            return (
              <li
                key={r.id}
                className={`rounded-lg border border-[#E3DCCB] bg-white p-3 ${r.ativo ? '' : 'opacity-60'}`}
              >
                <div className="flex flex-wrap items-baseline gap-2">
                  <strong className="text-[#1B3A2E]">{r.titulo}</strong>
                  <span className="text-xs text-[#5C554D]">{nomeCliente(r.estabId)}</span>
                  {!r.ativo && <span className="text-xs font-medium text-[#8C7B6E]">inativo</span>}
                  <span className="ml-auto flex gap-2">
                    <button
                      type="button"
                      onClick={() => abrirEdicao(r)}
                      className="text-sm font-medium text-[#1B3A2E] underline"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => void alternarAtivo(r)}
                      className="text-sm font-medium text-[#5C554D] underline"
                    >
                      {r.ativo ? 'Desativar' : 'Reativar'}
                    </button>
                  </span>
                </div>
                <ul className="mt-1 grid gap-x-4 text-sm text-[#3E3831] sm:grid-cols-2">
                  {resumoRegistro(r).map((linha) => (
                    <li key={linha}>{linha}</li>
                  ))}
                </ul>
                {leitura87 && (
                  <p className="mt-2 rounded-md border border-[#CDA08C] bg-[#FAF7F1] p-2 text-sm text-[#5C4F44]">
                    {leitura87}
                  </p>
                )}
                {leituraFornecedor && (
                  <p className="mt-2 rounded-md border border-[#CDA08C] bg-[#FAF7F1] p-2 text-sm text-[#5C4F44]">
                    {leituraFornecedor}
                  </p>
                )}
                {r.tipo === 'estudo-appcc' && (() => {
                  const av = avaliarEstudoAppcc(r.dados);
                  return (
                    <div className="mt-2 rounded-md border border-[#CDA08C] bg-[#FAF7F1] p-2 text-sm text-[#5C4F44]">
                      {av.pct}% das seções · {av.pccs} PCC · {av.ppros} PPRO
                      {av.problemas.map((prob) => (
                        <span key={prob} className="block text-amber-800">⚠ {prob}</span>
                      ))}
                      <button type="button" onClick={() => imprimir('Estudo APPCC', documentoEstudoAppcc(r.titulo, r.dados))} className="mt-1 rounded-lg border border-[#1B3A2E] px-2.5 py-1 text-sm font-medium text-[#1B3A2E]">
                        Documento do estudo imprimível
                      </button>
                    </div>
                  );
                })()}
                {r.tipo === 'plano-amostragem' && (() => {
                  const cat = categoriaAmostragem(dadoTexto(r.dados, 'categoriaId') ?? '');
                  return (
                    <div className="mt-2 rounded-md border border-[#CDA08C] bg-[#FAF7F1] p-2 text-sm text-[#5C4F44]">
                      {cat ? (
                        <ul>{cat.parametros.map((prm) => (
                          <li key={prm.parametro}>{prm.parametro} — n={prm.n}, c={prm.c}, m={prm.m}, M={prm.M}</li>
                        ))}</ul>
                      ) : 'Categoria fora do recorte — conferir n/c/m/M no texto oficial vigente antes de cobrar.'}
                      {cat?.nota && <span className="block text-xs">{cat.nota}</span>}
                      <button type="button" onClick={() => imprimir('Plano de amostragem', documentoPlanoAmostragem(r.titulo, r.dados))} className="mt-1 rounded-lg border border-[#1B3A2E] px-2.5 py-1 text-sm font-medium text-[#1B3A2E]">
                        Documento do plano imprimível
                      </button>
                    </div>
                  );
                })()}
                {r.tipo === 'treinamento-ministrado' && (
                  <p className="mt-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">
                    {AVISO_LGPD_TREINAMENTO}
                  </p>
                )}
                {r.tipo === 'treinamento-ministrado' && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => imprimir('Lista de presença', textoListaPresenca(r, nomeCliente(r.estabId)))}
                      className="rounded-lg border border-[#1B3A2E] px-2.5 py-1 text-sm font-medium text-[#1B3A2E]"
                    >
                      Lista de presença imprimível
                    </button>
                    {participantesTreinamento(r.dados).map((part) => (
                      <button
                        key={part.nome}
                        type="button"
                        onClick={() => {
                          const dados = dadosCertificado(r, part, nomeCliente(r.estabId));
                          imprimir(
                            `Certificado — ${part.nome}`,
                            textoCertificado(dados),
                            // §104: QR só com o hash de verificação.
                            `<div style="margin-top:1cm">${gerarSvgQr(payloadQrCertificado(dados), { modulo: 4 })}</div>`
                          );
                        }}
                        className="rounded-lg bg-[#1B3A2E] px-2.5 py-1 text-sm font-medium text-white"
                      >
                        Certificado: {part.nome}
                      </button>
                    ))}
                  </div>
                )}
                {r.tipo === 'mock-recall' && (
                  <p className="text-xs text-[#5C554D]">{PERIODICIDADE_MOCK_RECALL_ROTULO}</p>
                )}
                {mock && (
                  <p className="mt-2 flex items-start gap-1 text-sm text-[#1B3A2E]">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
                    {mock.pctRecuperado.toLocaleString('pt-BR')}% recuperado
                    {mock.tempoMinutos !== null ? ` em ${mock.tempoMinutos} min` : ''} —{' '}
                    {mock.leitura}
                  </p>
                )}
                {r.tipo === 'mock-recall' && (
                  <p className="mt-1 text-xs text-[#5C554D]">
                    {ritoRecolhimentoSugerido(dadoTexto(r.dados, 'jurisdicao')).rotulo} —{' '}
                    {ritoRecolhimentoSugerido(dadoTexto(r.dados, 'jurisdicao')).descricao}
                  </p>
                )}
                {lote && !lote.completo && (
                  <p className="mt-2 flex items-start gap-1 text-sm text-amber-800">
                    <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                    Rastreabilidade incompleta — falta: {lote.faltando.join(', ')}.
                  </p>
                )}
                {lote?.completo && (
                  <p className="mt-2 flex items-start gap-1 text-sm text-[#1B3A2E]">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
                    Rastreabilidade completa (um passo atrás e um à frente).
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* §76 (A22): limites de temperatura de referência por segmento.
          Só número com fonte vigente conferida; resto [confirmar]. */}
      <section className="rounded-lg border border-[#E3DCCB] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold text-[#1B3A2E]">
            Limites de temperatura de referência
          </h2>
          <select
            value={segmentoTemp}
            onChange={(e) => setSegmentoTemp(e.target.value as SegmentoTemperatura)}
            className="ml-auto rounded-lg border border-[#D8D2C4] bg-white px-2 py-1.5 text-sm"
            aria-label="Segmento dos limites de temperatura"
          >
            <option value="servicos-alimentacao">Serviços de alimentação</option>
            <option value="pescado">Pescado</option>
            <option value="carnes-embutidos">Carnes e embutidos</option>
            <option value="leite">Leite</option>
            <option value="ovos">Ovos</option>
            <option value="mel">Mel</option>
            <option value="mercado-varejo">Mercado / varejo</option>
          </select>
        </div>
        <ul className="mt-3 space-y-2 text-sm">
          {limitesTemperatura(segmentoTemp).map((l) => (
            <li key={l.id} className="border-b border-[#EFE9DA] pb-2 last:border-0">
              <strong className="text-[#1B3A2E]">{l.contexto}:</strong>{' '}
              {l.limite ?? <span className="font-medium text-amber-800">[confirmar]</span>}
              <span className="block text-xs text-[#5C554D]">
                Fonte: {l.fonte}
                {l.observacao ? ` — ${l.observacao}` : ''}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-[#5C554D]">
          Referência para o POP/F01: limite sem fonte conferida (com data) fica
          [confirmar] — a RT adota o valor no POP com a fonte, nunca por chute.
        </p>
      </section>

      {impressao && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-4 sm:rounded-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#1B3A2E]">{impressao.titulo}</h2>
              <button type="button" onClick={() => setImpressao(null)} aria-label="Fechar">
                <X size={20} />
              </button>
            </div>
            <pre className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{impressao.texto}</pre>
            <p className="mt-2 text-xs text-[#5C554D]">
              A janela de impressão foi bloqueada pelo navegador — copie o texto
              ou libere pop-ups para imprimir/salvar em PDF.
            </p>
          </div>
        </div>
      )}

      {formAberto && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-4 sm:rounded-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#1B3A2E]">
                {editando ? 'Editar' : 'Novo'} — {OPERACAO_TIPO_LABEL[aba]}
              </h2>
              <button type="button" onClick={() => setFormAberto(false)} aria-label="Fechar">
                <X size={20} />
              </button>
            </div>
            <div className="mt-3 space-y-3">
              <label className="block text-sm">
                <span className="font-medium">{TITULO_AJUDA[aba] ?? 'Título'}</span>
                <input
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8D2C4] px-2 py-1.5"
                />
              </label>
              <label className="block text-sm">
                <span className="font-medium">Cliente</span>
                <select
                  value={estabId}
                  onChange={(e) => setEstabId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8D2C4] px-2 py-1.5"
                >
                  <option value="">Sem cliente (RT)</option>
                  {estabs
                    .filter((e) => !e.arquivado)
                    .map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.nome}
                      </option>
                    ))}
                </select>
              </label>
              {CAMPOS[aba].map((campo) => (
                <label key={campo.chave} className="block text-sm">
                  <span className="font-medium">{campo.rotulo}</span>
                  {campo.tipo === 'sim-nao' ? (
                    <select
                      value={valores[campo.chave] ?? ''}
                      onChange={(e) =>
                        setValores((v) => ({ ...v, [campo.chave]: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-[#D8D2C4] px-2 py-1.5"
                    >
                      <option value="">Não informado</option>
                      <option value="sim">Sim</option>
                      <option value="nao">Não</option>
                    </select>
                  ) : campo.tipo === 'textarea' ? (
                    <textarea
                      rows={4}
                      value={valores[campo.chave] ?? ''}
                      onChange={(e) =>
                        setValores((v) => ({ ...v, [campo.chave]: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-[#D8D2C4] px-2 py-1.5"
                    />
                  ) : (
                    <input
                      type={
                        campo.tipo === 'data'
                          ? 'date'
                          : campo.tipo === 'hora'
                            ? 'time'
                            : campo.tipo === 'numero'
                              ? 'number'
                              : 'text'
                      }
                      value={valores[campo.chave] ?? ''}
                      onChange={(e) =>
                        setValores((v) => ({ ...v, [campo.chave]: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-[#D8D2C4] px-2 py-1.5"
                    />
                  )}
                  {campo.ajuda && (
                    <span className="mt-0.5 block text-xs text-[#5C554D]">{campo.ajuda}</span>
                  )}
                </label>
              ))}
              {erro && <p className="text-sm text-red-700">{erro}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setFormAberto(false)}
                  className="rounded-lg border border-[#D8D2C4] px-3 py-1.5 text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={salvando}
                  onClick={() => void salvar()}
                  className="rounded-lg bg-[#1B3A2E] px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
                >
                  {salvando ? 'Salvando…' : 'Salvar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
        </>
      )}

      {/* §89: recorte IN 161/2022 */}
      {aba === 'plano-amostragem' && (
        <section className="rounded-lg border border-[#E3DCCB] bg-white p-4">
          <h2 className="text-base font-semibold text-[#1B3A2E]">Categorias do recorte — IN 161/2022</h2>
          <p className="mt-1 text-xs text-[#5C554D]">{FONTE_IN161}. Recorte dos clientes da RT; fora dele, conferir no texto oficial.</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {CATEGORIAS_AMOSTRAGEM.map((cat) => (
              <li key={cat.id} className="rounded-md border border-[#E3DCCB] bg-[#FAF7F1] p-2 text-sm">
                <strong className="text-[#1B3A2E]">{cat.id}</strong> · {cat.titulo}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* §87: referência rápida — fichas IN 50/2013 e indicadores BEA */}
      <section className="rounded-lg border border-[#E3DCCB] bg-white p-4">
        <h2 className="text-base font-semibold text-[#1B3A2E]">
          Doenças de notificação obrigatória — IN MAPA 50/2013
        </h2>
        <p className="mt-1 text-xs text-[#5C554D]">{AVISO_FICHAS_IN50}</p>
        <input
          value={buscaFicha}
          onChange={(e) => setBuscaFicha(e.target.value)}
          placeholder="Buscar doença ou espécie (ex.: suína, aves, aftosa)"
          className="mt-2 w-full rounded-lg border border-[#D8D2C4] px-3 py-2 text-sm"
          aria-label="Buscar ficha de notificação"
        />
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {buscarFichasIn50(buscaFicha).map((f) => (
            <li key={f.doenca} className="rounded-md border border-[#E3DCCB] bg-[#FAF7F1] p-2 text-sm">
              <strong className="text-[#1B3A2E]">{f.doenca}</strong>{' '}
              <span className="text-xs text-[#5C554D]">({f.especies} · Lista {f.lista} · {f.prazo})</span>
              <br />Sinais que disparam: {f.sinaisQueDisparam}
              <br />Conduta: {f.conduta}
            </li>
          ))}
        </ul>
        <h3 className="mt-4 text-sm font-semibold text-[#1B3A2E]">Indicadores de bem-estar animal mensuráveis (§87)</h3>
        <ul className="mt-1 grid gap-2 sm:grid-cols-2">
          {INDICADORES_BEA.map((i) => (
            <li key={i.id} className="rounded-md border border-[#E3DCCB] bg-[#FAF7F1] p-2 text-sm">
              <strong className="text-[#1B3A2E]">{i.indicador}</strong>{' '}
              <span className="text-xs text-[#5C554D]">({i.segmento})</span>
              <br />Como medir: {i.comoMedir} · {i.frequencia}
              <br /><span className="text-xs text-[#5C554D]">{i.fonte}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
