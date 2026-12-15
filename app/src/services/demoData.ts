import type {
  Agenda,
  Anexo,
  Art,
  AssistenteAcao,
  AssistenteRecebido,
  Caso,
  ChecklistItem,
  ChecklistSetor,
  Doc,
  Estab,
  Exigencia,
  Financeiro,
  Insumo,
  Modelo,
  MonitorNorma,
  NutricaoPor100g,
  Auditoria,
  OperacaoRegistro,
  Pac,
  Perigo,
  PortfolioItem,
  Preco,
  Produto,
  ProdutoInsumo,
  ProdutoPadrao,
  Resposta,
  RevisaoClassificacao,
  Rotina,
  Rotulo,
  Tempo,
  Treinamento,
  TreinamentoProgresso,
  Verificacao,
  Versao,
  Visita,
} from '../types/domain';
import { COMPOSICAO_REFERENCIA } from './dadosRotulagem';
import { TREINAMENTOS_PILOTO } from './conteudoTreinamentos';
import { DEMO_PRODUTOS_PADRAO } from './demoProdutosPadrao';
import { DEMO_PERIGOS } from './demoPerigos';
import { MODELOS_RT_68 } from './demoModelosRt';
import { addDaysToISO } from '../utils/date';
import { montarItensAuditoria, prazoPadraoPlanoAcao } from './auditoriasLogic';

/**
 * Creates a minimal, standards-compliant single-page PDF Blob URL in the browser
 * so demo PDF attachments open inside the in-screen PDF reader.
 */
export function buildSamplePdfBlobUrl(title: string, subtitle: string, validadeText: string): string {
  const esc = (text: string) =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');

  const streamContent = [
    'BT',
    '/F1 18 Tf',
    '54 740 Td',
    `(${esc('POR TRAS DO ALIMENTO - DOCUMENTO TECNICO')}) Tj`,
    '/F1 13 Tf',
    '0 -32 Td',
    `(${esc(title)}) Tj`,
    '/F1 11 Tf',
    '0 -22 Td',
    `(${esc(subtitle)}) Tj`,
    '0 -22 Td',
    `(${esc(`Validade cadastrada: ${validadeText}`)}) Tj`,
    '0 -36 Td',
    `(${esc('Marcielly Borba Gazola - Medica Veterinaria | CRMV-RS 25.629')}) Tj`,
    '0 -18 Td',
    `(${esc('Frederico Westphalen/RS - Consultoria em Alimentos e RT')}) Tj`,
    '0 -34 Td',
    `(${esc('Arquivo demonstrativo gerado localmente para visualizacao em tela.')}) Tj`,
    'ET',
  ].join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  return URL.createObjectURL(blob);
}

export function buildSampleImageDataUrl(label: string, detail: string): string {
  const safeLabel = label.replace(/[<>&"]/g, '');
  const safeDetail = detail.replace(/[<>&"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600">
    <rect width="960" height="600" fill="#FAF7F1"/>
    <rect x="36" y="36" width="888" height="528" fill="#EFE4D6" stroke="#CDA08C" stroke-width="2" rx="12"/>
    <rect x="36" y="36" width="888" height="92" fill="#1B3A2E" rx="12"/>
    <text x="72" y="92" fill="#FAF7F1" font-family="Liberation Serif, Georgia, serif" font-size="26">Por Trás do Alimento — Registro Fotográfico</text>
    <text x="72" y="210" fill="#1A1A18" font-family="Liberation Serif, Georgia, serif" font-size="30">${safeLabel}</text>
    <text x="72" y="256" fill="#8C7B6E" font-family="Liberation Serif, Georgia, serif" font-size="20">${safeDetail}</text>
    <line x1="72" y1="304" x2="888" y2="304" stroke="#CDA08C" stroke-width="1"/>
    <text x="72" y="356" fill="#2F5240" font-family="Liberation Serif, Georgia, serif" font-size="18">Imagem demonstrativa comprimida (máx. 1600 px · JPEG 0,8)</text>
    <text x="72" y="392" fill="#8C7B6E" font-family="Liberation Serif, Georgia, serif" font-size="16">CRMV-RS 25.629 · Frederico Westphalen/RS</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function createDemoSeedData(now: Date = new Date()): {
  estab: Estab[];
  anexos: Anexo[];
  checklist: ChecklistItem[];
  revisoes: RevisaoClassificacao[];
  checklistSetor: ChecklistSetor[];
  // Onda §63 (migração 029): fila do "Anexe" + log sombra do assistente.
  recebidos: AssistenteRecebido[];
  acoes: AssistenteAcao[];
  visitas: Visita[];
  exigencias: Exigencia[];
  respostas: Resposta[];
  financeiro: Financeiro[];
  agenda: Agenda[];
  rotinas: Rotina[];
  tempo: Tempo[];
  contadorRecibos: number;
  modelos: Modelo[];
  docs: Doc[];
  versoes: Versao[];
  casos: Caso[];
  arts: Art[];
  pacs: Pac[];
  insumos: Insumo[];
  produtos: Produto[];
  produtoInsumos: ProdutoInsumo[];
  // Onda §60 (migração 028): catálogo de produtos padrão — espelho
  // do JSON curado, gerado por script (demoProdutosPadrao.ts).
  produtosPadrao: ProdutoPadrao[];
  // Onda §64 (migração 030): biblioteca de perigos — espelho do JSON
  // curado, gerado por script (demoPerigos.ts).
  perigos: Perigo[];
  rotulos: Rotulo[];
  precos: Preco[];
  monitor: MonitorNorma[];
  verificacoes: Verificacao[];
  portfolio: PortfolioItem[];
  treinamentos: Treinamento[];
  treinamentoProgresso: TreinamentoProgresso[];
  // Onda §75 (migração 036): operação do dia a dia do cliente.
  operacao: OperacaoRegistro[];
  auditorias: Auditoria[];
} {
  const isoNow = now.toISOString();
  const createdPast = new Date(now.getTime() - 90 * 86_400_000).toISOString();
  const archivedDate = new Date(now.getTime() - 25 * 86_400_000).toISOString();

  const estab: Estab[] = [
    {
      id: 'estab-balbinotti',
      nome: 'Pescados Balbinotti',
      razao: 'Balbinotti Indústria e Comércio de Pescados Ltda.',
      cnpj: '11.222.333/0001-81',
      segmento: 'Agroindústria de Pescados (SIM)',
      cidade: 'Rio dos Índios/RS',
      endereco: 'Linha São José, Km 4 — Zona Rural',
      responsavel: 'Carlos Balbinotti',
      contato: '(55) 99912-3401',
      situacao: 'Ativo',
      arquivado: false,
      arquivadoEm: null,
      obs: 'Acompanhamento mensal de BPF, controle de temperatura de câmaras frias e renovação de laudos de potabilidade.',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'estab-serra-alta',
      nome: 'Laticínios Serra Alta',
      razao: 'Cooperativa Láctea Serra Alta Ltda.',
      cnpj: '27.865.757/0001-02',
      segmento: 'Agroindústria de Laticínios',
      cidade: 'Seberi/RS',
      endereco: 'Rodovia BR-386, Km 51',
      responsavel: 'Helena Bortoluzzi',
      contato: '(55) 99844-1120',
      situacao: 'Em diagnóstico',
      arquivado: false,
      arquivadoEm: null,
      obs: 'Levantamento inicial de documentação para revisão do Manual de BPF e adequação de rotulagem nutricional.',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'estab-grao-dourado',
      nome: 'Padaria Artesanal Grão Dourado',
      razao: 'Grão Dourado Panificação e Confeitaria ME',
      cnpj: '04.252.011/0001-10',
      segmento: 'Serviço de Alimentação / Panificação',
      cidade: 'Frederico Westphalen/RS',
      endereco: 'Rua do Comércio, 412 — Centro',
      responsavel: 'Fernanda Siqueira',
      contato: '(55) 99603-8872',
      situacao: 'Ativo',
      arquivado: false,
      arquivadoEm: null,
      obs: 'Revisão trimestral de POPs de higienização e capacitação de manipuladores.',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'estab-acai-norte',
      nome: 'Açaí & Sabores do Norte',
      razao: 'Sabores do Norte Alimentos Ltda.',
      cnpj: '33.000.167/0001-01',
      segmento: 'Serviço de Alimentação',
      cidade: 'Taquaruçu do Sul/RS',
      endereco: 'Av. Brasil, 189 — Centro',
      responsavel: 'Lucas Mendes',
      contato: '(55) 99710-4590',
      situacao: 'Pausado',
      arquivado: false,
      arquivadoEm: null,
      obs: 'Reforma estrutural em andamento; retomada prevista após conclusão da área de manipulação.',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'estab-vale-sol',
      nome: 'Embutidos Vale do Sol',
      razao: 'Vale do Sol Produtos Coloniais Ltda.',
      cnpj: '45.997.418/0001-53',
      segmento: 'Agroindústria de Embutidos',
      cidade: 'Iraí/RS',
      endereco: 'Estrada Municipal Linha Progresso, s/n',
      responsavel: 'Roberto Dalmolin',
      contato: '(55) 99951-2084',
      situacao: 'Encerrado',
      arquivado: true,
      arquivadoEm: archivedDate,
      obs: 'Contrato de RT concluído em comum acordo. Histórico documental mantido arquivado.',
      criadoEm: createdPast,
      atualizadoEm: archivedDate,
    },
    {
      // F29 (onda de aprimoramento geral w2, 10/12/2026): cliente
      // fictício criado SÓ para a ficha técnica de demonstração da
      // linguiça — antes ela pertencia à Pescados Balbinotti
      // (indústria de pescado), o que quebrava a credibilidade do
      // demo. Nenhum dado real: nome, razão, CNPJ, endereço,
      // responsável e contato são fictícios, no mesmo padrão dos
      // outros clientes demo. Sem anexos, visitas ou financeiro.
      id: 'estab-frigorifico-exemplo',
      nome: 'Frigorífico Exemplo',
      razao: 'Frigorífico Exemplo Alimentos Ltda.',
      cnpj: '98.765.432/0001-10',
      segmento: 'Frigorífico / Agroindústria de Embutidos (SIM)',
      cidade: 'Frederico Westphalen/RS',
      endereco: 'Rua Exemplo, 100 — Distrito Industrial',
      responsavel: 'Responsável Demo',
      contato: '(55) 99900-0000',
      situacao: 'Ativo',
      arquivado: false,
      arquivadoEm: null,
      obs: 'Cliente fictício de demonstração — criado para a ficha técnica da linguiça (receita de referência).',
      // §76 (A7): cadastro estruturado FICTÍCIO de demonstração.
      alvaraNumero: 'ALV-DEMO-2026',
      alvaraValidade: addDaysToISO(now, 20),
      inspecaoTipo: 'SIM',
      inspecaoNumero: 'SIM-DEMO-001',
      cnaePrincipal: '00.00-0/00',
      responsavelLegal: 'Responsável Legal Demo',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  const anexos: Anexo[] = [
    {
      id: 'anexo-01',
      estabId: 'estab-balbinotti',
      visitaId: null,
      pasta: '1 · Cadastro e documentos legais',
      nome: 'Alvara_Sanitario_2026_Balbinotti.pdf',
      tipo: 'application/pdf',
      tamanho: 428_510,
      assetId: 'asset-balbinotti-alvara-2026',
      url: null,
      validade: addDaysToISO(now, -12),
      obs: 'Protocolo de renovação encaminhado à Vigilância Municipal.',
      enviadoEm: createdPast,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'anexo-02',
      estabId: 'estab-balbinotti',
      visitaId: null,
      pasta: '4 · Planilhas de controle',
      nome: 'Laudo_Potabilidade_Agua_Semestral.pdf',
      tipo: 'application/pdf',
      tamanho: 312_400,
      assetId: 'asset-balbinotti-agua-2026',
      url: null,
      validade: addDaysToISO(now, 14),
      obs: 'Coleta ponto pós-cloração e reservatório principal.',
      enviadoEm: createdPast,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'anexo-03',
      estabId: 'estab-balbinotti',
      visitaId: null,
      pasta: '1 · Cadastro e documentos legais',
      nome: 'ART_CRMV_RS_25629_Balbinotti.pdf',
      tipo: 'application/pdf',
      tamanho: 245_120,
      assetId: 'asset-balbinotti-art-2026',
      url: null,
      validade: addDaysToISO(now, 145),
      obs: 'Anotação de Responsabilidade Técnica homologada.',
      enviadoEm: createdPast,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'anexo-04',
      estabId: 'estab-balbinotti',
      visitaId: null,
      pasta: '3 · Manual de Boas Práticas e POPs',
      nome: 'Registro_Camara_Fria_01.jpg',
      tipo: 'image/jpeg',
      tamanho: 184_320,
      assetId: 'asset-balbinotti-camara-foto',
      url: null,
      validade: null,
      obs: 'Evidência fotográfica após adequação de termômetro calibrado.',
      enviadoEm: createdPast,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'anexo-05',
      estabId: 'estab-serra-alta',
      visitaId: null,
      pasta: '2 · Diagnóstico',
      nome: 'Certificado_Controle_Pragas_SerraAlta.pdf',
      tipo: 'application/pdf',
      tamanho: 519_800,
      assetId: 'asset-serraalta-pragas-2026',
      url: null,
      validade: addDaysToISO(now, 38),
      obs: 'Aplicação trimestral com mapa de iscas atualizado.',
      enviadoEm: createdPast,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'anexo-06',
      estabId: 'estab-grao-dourado',
      visitaId: null,
      pasta: '7 · Treinamentos',
      nome: 'ASO_Equipe_Manipuladores_2026.pdf',
      tipo: 'application/pdf',
      tamanho: 642_150,
      assetId: 'asset-graodourado-aso-2026',
      url: null,
      validade: addDaysToISO(now, -4),
      obs: '2 manipuladores com exame periódico pendente de atualização.',
      enviadoEm: createdPast,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'anexo-07',
      estabId: 'estab-grao-dourado',
      visitaId: null,
      pasta: '8 · Rotulagem',
      nome: 'Tabela_Nutricional_Pao_Integral.pdf',
      tipo: 'application/pdf',
      tamanho: 198_440,
      assetId: 'asset-graodourado-rotulo-01',
      url: null,
      validade: addDaysToISO(now, 54),
      obs: 'Revisão de lupa frontal e lista de alergênicos.',
      enviadoEm: createdPast,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'anexo-08',
      estabId: 'estab-vale-sol',
      visitaId: null,
      pasta: '5 · Relatórios de visita',
      nome: 'Relatorio_Encerramento_RT_ValeSol.pdf',
      tipo: 'application/pdf',
      tamanho: 276_900,
      assetId: 'asset-valesol-encerramento',
      url: null,
      validade: null,
      obs: 'Termo de baixa de responsabilidade técnica arquivado.',
      enviadoEm: archivedDate,
      criadoEm: archivedDate,
      atualizadoEm: archivedDate,
    },
  ];

  // Note: alvara_sanitario for Pescados Balbinotti is intentionally left UNLINKED
  // (a conferir) so the filename suggestion for
  // "Alvara_Sanitario_2026_Balbinotti.pdf" is immediately visible
  // without auto-marking "tem".
  const checklist: ChecklistItem[] = [
    {
      id: 'estab-balbinotti__art_rt',
      estabId: 'estab-balbinotti',
      key: 'art_rt',
      status: 'tem',
      anexoId: 'anexo-03',
      validade: addDaysToISO(now, 145),
      origemTem: 'automatico',
      temEm: createdPast,
      temArquivoId: 'anexo-03',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'estab-balbinotti__laudo_potabilidade_agua',
      estabId: 'estab-balbinotti',
      key: 'laudo_potabilidade_agua',
      status: 'tem',
      anexoId: 'anexo-02',
      validade: addDaysToISO(now, 18),
      origemTem: 'automatico',
      temEm: createdPast,
      temArquivoId: 'anexo-02',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'estab-balbinotti__appci_bombeiros',
      estabId: 'estab-balbinotti',
      key: 'appci_bombeiros',
      status: 'tem',
      anexoId: null,
      validade: addDaysToISO(now, 28),
      origemTem: 'confirmado_rt',
      temEm: createdPast,
      temArquivoId: null,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'estab-balbinotti__limpeza_caixa_agua',
      estabId: 'estab-balbinotti',
      key: 'limpeza_caixa_agua',
      status: 'falta',
      anexoId: null,
      validade: addDaysToISO(now, -6),
      origemTem: null,
      temEm: null,
      temArquivoId: null,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'estab-balbinotti__rotulagem_produtos',
      estabId: 'estab-balbinotti',
      key: 'rotulagem_produtos',
      status: 'n.a.',
      anexoId: null,
      validade: null,
      origemTem: null,
      temEm: null,
      temArquivoId: null,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'estab-grao-dourado__capacitacao_manipuladores',
      estabId: 'estab-grao-dourado',
      key: 'capacitacao_manipuladores',
      status: 'tem',
      anexoId: null,
      validade: addDaysToISO(now, 41),
      origemTem: null,
      temEm: null,
      temArquivoId: null,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  // Classificação de conteúdo do checklist (migração 011 — CONTRATO §3
  // regra 1): a fila de "a revisar" nasce VAZIA no modo demonstração. O
  // item fictício de calibração que existia aqui foi removido (auditoria
  // de UX, A7): uma pendência sem documento real não pertence à fila de
  // trabalho da RT. A calibração em si continua em
  // services/calibracaoClassificacao.ts (casos fictícios próprios).
  const revisoes: RevisaoClassificacao[] = [];

  // Extras por ramo do checklist (`checklist_setor`): espelham as
  // migrações 021 (SIM de Rio dos Índios/RS, Decreto Municipal nº 028/2024),
  // 022 (SIM de Frederico Westphalen/RS, Decreto Municipal nº 020/2023) e
  // 023 (indústria de alimentos — POA: Plano APPCC e PPHO/PSO, RDC ANVISA
  // 275/2002), extraídos norma a norma dos decretos no CESPRO. Todos entram como
  // 'a_conferir' (CONTRATO §3 regra 1 e §7) para que a RT possa conferir
  // e confirmar na tela "A revisar" (botão "Confirmar", Rodada 8).
  // Divergências de conteúdo FW × RI (§55, migração 022): em FW o
  // cronograma está nos arts. 135–138 (os arts. 110–115 são rotulagem);
  // o extra de rastreabilidade/recall de FW não deve ser lido como
  // exigência de programa de rastreabilidade para abatedouro (o art. 69
  // de FW só tem RECALL, em 5 de 6 categorias); o registro diário do
  // art. 26 de FW, lido literalmente, só obriga laticínios.
  const checklistSetor: ChecklistSetor[] = [
    {
      id: 'extra-sim-ri-documentos-projeto',
      segmento: 'SIM — Rio dos Índios/RS',
      checklistKey: 'sim_ri_documentos_projeto',
      normaSlug: 'decreto-municipal-rio-dos-indios-028-2024',
      status: 'a_conferir',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'extra-sim-ri-programas-autocontrole',
      segmento: 'SIM — Rio dos Índios/RS',
      checklistKey: 'sim_ri_programas_autocontrole',
      normaSlug: 'decreto-municipal-rio-dos-indios-028-2024',
      status: 'a_conferir',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'extra-sim-ri-cronograma-analises',
      segmento: 'SIM — Rio dos Índios/RS',
      checklistKey: 'sim_ri_cronograma_analises',
      normaSlug: 'decreto-municipal-rio-dos-indios-028-2024',
      status: 'a_conferir',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'extra-sim-ri-cloro-residual-diario',
      segmento: 'SIM — Rio dos Índios/RS',
      checklistKey: 'sim_ri_cloro_residual_diario',
      normaSlug: 'decreto-municipal-rio-dos-indios-028-2024',
      status: 'a_conferir',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'extra-sim-ri-rastreabilidade-recall',
      segmento: 'SIM — Rio dos Índios/RS',
      checklistKey: 'sim_ri_rastreabilidade_recall',
      normaSlug: 'decreto-municipal-rio-dos-indios-028-2024',
      status: 'a_conferir',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'extra-sim-ri-registro-diario',
      segmento: 'SIM — Rio dos Índios/RS',
      checklistKey: 'sim_ri_registro_diario',
      normaSlug: 'decreto-municipal-rio-dos-indios-028-2024',
      status: 'a_conferir',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'extra-sim-ri-renovacao-anual',
      segmento: 'SIM — Rio dos Índios/RS',
      checklistKey: 'sim_ri_renovacao_anual',
      normaSlug: 'decreto-municipal-rio-dos-indios-028-2024',
      status: 'a_conferir',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'extra-sim-fw-documentos-projeto',
      segmento: 'SIM — Frederico Westphalen/RS',
      checklistKey: 'sim_fw_documentos_projeto',
      normaSlug: 'decreto-municipal-frederico-westphalen-020-2023',
      status: 'a_conferir',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'extra-sim-fw-programas-autocontrole',
      segmento: 'SIM — Frederico Westphalen/RS',
      checklistKey: 'sim_fw_programas_autocontrole',
      normaSlug: 'decreto-municipal-frederico-westphalen-020-2023',
      status: 'a_conferir',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'extra-sim-fw-cronograma-analises',
      segmento: 'SIM — Frederico Westphalen/RS',
      checklistKey: 'sim_fw_cronograma_analises',
      normaSlug: 'decreto-municipal-frederico-westphalen-020-2023',
      status: 'a_conferir',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'extra-sim-fw-cloro-residual-diario',
      segmento: 'SIM — Frederico Westphalen/RS',
      checklistKey: 'sim_fw_cloro_residual_diario',
      normaSlug: 'decreto-municipal-frederico-westphalen-020-2023',
      status: 'a_conferir',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'extra-sim-fw-rastreabilidade-recall',
      segmento: 'SIM — Frederico Westphalen/RS',
      checklistKey: 'sim_fw_rastreabilidade_recall',
      normaSlug: 'decreto-municipal-frederico-westphalen-020-2023',
      status: 'a_conferir',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'extra-sim-fw-registro-diario',
      segmento: 'SIM — Frederico Westphalen/RS',
      checklistKey: 'sim_fw_registro_diario',
      normaSlug: 'decreto-municipal-frederico-westphalen-020-2023',
      status: 'a_conferir',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'extra-sim-fw-renovacao-anual',
      segmento: 'SIM — Frederico Westphalen/RS',
      checklistKey: 'sim_fw_renovacao_anual',
      normaSlug: 'decreto-municipal-frederico-westphalen-020-2023',
      status: 'a_conferir',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'extra-poa-plano-appcc',
      segmento: 'Indústria de alimentos (POA)',
      checklistKey: 'plano_appcc',
      normaSlug: 'rdc-anvisa-275-2002',
      status: 'a_conferir',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'extra-poa-ppho-pso',
      segmento: 'Indústria de alimentos (POA)',
      checklistKey: 'ppho_pso',
      normaSlug: 'rdc-anvisa-275-2002',
      status: 'a_conferir',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  const visitas: Visita[] = [
    {
      id: 'visita-balbinotti-01',
      estabId: 'estab-balbinotti',
      data: addDaysToISO(now, -5),
      tipo: 'Rotina',
      status: 'Concluída',
      setores: [
        'Recebimento',
        'Armazenamento e Câmaras Frias',
        'Manipulação e Produção',
        'Higienização e Controle de Pragas',
      ],
      itens: [
        {
          id: 'it-1',
          setor: 'Recebimento',
          descricao: 'Conferência de temperatura, integridade das embalagens e validade no recebimento',
          situacao: 'C',
          obs: 'Planilha preenchida na entrada dos lotes de tilápia.',
        },
        {
          id: 'it-2',
          setor: 'Armazenamento e Câmaras Frias',
          descricao: 'Organização PVPS (primeiro que vence, primeiro que sai), afastamento de pisos e paredes',
          situacao: 'C',
          obs: 'Estrados limpos e caixas identificadas por lote.',
        },
        {
          id: 'it-3',
          setor: 'Armazenamento e Câmaras Frias',
          descricao: 'Registros diários de temperatura em planilhas atualizadas e termômetros calibrados',
          situacao: 'NC',
          obs: 'Câmara de pescados frescos registrou 3,4 °C no momento da inspeção.',
        },
        {
          id: 'it-4',
          setor: 'Manipulação e Produção',
          descricao: 'Separação de fluxo entre área suja e área limpa evitando contaminação cruzada',
          situacao: 'C',
          obs: null,
        },
        {
          id: 'it-5',
          setor: 'Higienização e Controle de Pragas',
          descricao: 'Telas milimetradas íntegras, ralos sifonados e ausência de sinais de vetores/pragas',
          situacao: 'C',
          obs: 'Vedação das portas em bom estado.',
        },
      ],
      nc: 1,
      ncs: [
        {
          id: 'nc-1',
          setor: 'Armazenamento e Câmaras Frias',
          descricao: 'Variação de temperatura observada na câmara de pescados frescos (3,4 °C no momento da inspeção).',
          acaoCorretiva: 'Acionar manutenção preventiva da vedação da porta e regular termostato.',
          prazo: addDaysToISO(now, 7),
          responsavel: 'Carlos Balbinotti',
        },
      ],
      temps: [
        {
          id: 'tmp-1',
          local: 'Câmara fria — Pescados frescos',
          valorMedido: 3.4,
          operador: '<=',
          limiteRef: null,
          normaOrigem: null,
          confirmada: false,
          conforme: null,
          obs: 'Abertura frequente durante expedição matinal.',
        },
        {
          id: 'tmp-2',
          local: 'Câmara / Freezer — Congelados',
          valorMedido: -19.2,
          operador: '<=',
          limiteRef: null,
          normaOrigem: null,
          confirmada: false,
          conforme: null,
          obs: 'Termômetro digital conferido.',
        },
        {
          id: 'tmp-3',
          local: 'Sala de manipulação climatizada',
          valorMedido: 14.5,
          operador: '<=',
          limiteRef: null,
          normaOrigem: null,
          confirmada: false,
          conforme: null,
          obs: null,
        },
      ],
      obs: 'Equipe receptiva às orientações técnicas. Acompanhar ajuste do termostato da câmara de resfriados e renovação do laudo de potabilidade na próxima visita.',
      pct: 80,
      criadoEm: isoNow,
      atualizadoEm: isoNow,
    },
    {
      id: 'visita-grao-dourado-01',
      estabId: 'estab-grao-dourado',
      data: addDaysToISO(now, 4),
      tipo: 'Retorno / Verificação de NC',
      status: 'Rascunho',
      setores: [
        'Manipulação e Produção',
        'Vestiários, Sanitários e Manipuladores',
      ],
      itens: [
        {
          id: 'it-gd-1',
          setor: 'Manipulação e Produção',
          descricao: 'Separação de fluxo entre área suja e área limpa evitando contaminação cruzada',
          situacao: 'C',
          obs: null,
        },
        {
          id: 'it-gd-2',
          setor: 'Vestiários, Sanitários e Manipuladores',
          descricao: 'Uniformes limpos, toucas, higiene das mãos, ausência de adornos e ASOs em dia',
          situacao: 'NC',
          obs: 'Aguardando entrega de 2 ASOs renovados.',
        },
      ],
      nc: 1,
      ncs: [
        {
          id: 'nc-gd-1',
          setor: 'Vestiários, Sanitários e Manipuladores',
          descricao: '2 manipuladores com exame periódico (ASO) pendente de renovação.',
          acaoCorretiva: 'Agendar exames ocupacionais e arquivar comprovantes na pasta 7 · Treinamentos.',
          prazo: addDaysToISO(now, 15),
          responsavel: 'Fernanda Siqueira',
        },
      ],
      temps: [
        {
          id: 'tmp-gd-1',
          local: 'Balcão expositor refrigerado',
          valorMedido: 4.1,
          operador: '<=',
          limiteRef: null,
          normaOrigem: null,
          confirmada: false,
          conforme: null,
          obs: 'Vitrine de confeitaria fria.',
        },
      ],
      obs: 'Visita agendada para conferência dos ASOs e revisão de rotulagem.',
      pct: 50,
      criadoEm: isoNow,
      atualizadoEm: isoNow,
    },
  ];

  // Exigências de demonstração — espelham o protocolo de teste da RNC
  // 001/2026 (ver sim-module/fluxo-sim.md §4). Dados fictícios, só para
  // avaliar layout e fluxos no Modo Demonstração.
  const exigencias: Exigencia[] = [
    {
      id: 'exig-demo-001',
      estabId: 'estab-balbinotti',
      origem: 'SIM',
      numero: 'RNC nº 001/2026',
      titulo: 'RNC nº 001/2026 — adequações estruturais e cartaz de higienização',
      arquivoNome: 'RNC_001_2026.jpg',
      arquivoAssetId: 'asset-demo-rnc-001-2026',
      arquivoUrl: null,
      textoExtraido:
        'RELATÓRIO DE NÃO CONFORMIDADE nº 001/2026 — 06/07/2026.\n' +
        'Itens apontados: a) piso da sala de embalagem com lajotas quebradas; ' +
        'b) porta de expedição com pontos oxidados; ' +
        'c) pia de higienização sem cartaz ilustrativo.\n' +
        'Prazo de devolução: 5 dias úteis.',
      classificacao: 'RNC',
      prazo: addDaysToISO(now, 5),
      dataRecebimento: addDaysToISO(now, -2),
      status: 'rascunho_pronto',
      obs: 'Exemplo de demonstração — dados fictícios.',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'exig-demo-002',
      estabId: 'estab-serra-alta',
      origem: 'Vigilância Sanitária',
      numero: 'Ofício nº 014/2026',
      titulo: 'Ofício nº 014/2026 — solicitação de documentos do controle de pragas',
      arquivoNome: 'Oficio_014_2026.pdf',
      arquivoAssetId: 'asset-demo-oficio-014-2026',
      arquivoUrl: null,
      textoExtraido: null,
      classificacao: null,
      prazo: addDaysToISO(now, -1),
      dataRecebimento: addDaysToISO(now, -9),
      status: 'recebida',
      obs: null,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  const respostas: Resposta[] = [
    {
      id: 'resp-demo-001',
      exigenciaId: 'exig-demo-001',
      minuta:
        'RESPOSTA AO RELATÓRIO DE NÃO CONFORMIDADE (RNC nº 001/2026)\n\n' +
        'Na qualidade de Responsável Técnica do estabelecimento [CÓDIGO], venho por meio deste apresentar as ações corretivas tomadas e o plano de adequação para as pendências apontadas.\n\n' +
        '1. Ações Imediatas (Concluídas)\n' +
        'c) Cartaz ilustrativo de higienização das mãos impresso e afixado junto à pia — evidência fotográfica anexa.\n\n' +
        '2. Plano de Adequação e Solicitação de Prazo\n' +
        'a) e b) Piso da sala de embalagem e porta de expedição: solicitada prorrogação de 60 dias — base legal a confirmar pela RT.\n\n' +
        'PONTOS A CONFERIR PELA RT: base legal do pedido de prazo; contexto do estabelecimento a confirmar.',
      normasCitadas: 'Base legal a confirmar pela RT',
      planoAcao: 'c) cartaz — concluído | a) piso — 60 dias | b) porta — 60 dias',
      status: 'rascunho',
      geradaPor: 'gemini',
      aprovadoPor: null,
      aprovadoEm: null,
      enviadoEm: null,
      obs: null, // Auditoria de UX (#8): sem aviso de revisão no seed — o estado 'rascunho' já diz que falta revisar.
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  // Bloco 2A — Financeiro / Agenda / Rotina / Tempo (demonstração).
  // Valores fictícios, só para avaliar layout e fluxos no Modo Demonstração.
  // O contador começa em 1 porque o seed já contém o REC-2026-0001.
  const financeiro: Financeiro[] = [
    {
      id: 'fin-demo-001',
      estabId: 'estab-balbinotti',
      tipo: 'receber',
      descricao: 'Mensalidade de RT — novembro/2026',
      valor: 850,
      vencimento: addDaysToISO(now, -15),
      pago: true,
      pagoEm: addDaysToISO(now, -12),
      numero: 'REC-2026-0001',
      formaPagamento: 'Pix',
      cpfCnpjPagador: '11.222.333/0001-81',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'fin-demo-002',
      estabId: 'estab-serra-alta',
      tipo: 'receber',
      descricao: 'Diagnóstico inicial — levantamento documental',
      valor: 1200,
      vencimento: addDaysToISO(now, 20),
      pago: false,
      pagoEm: null,
      numero: null,
      formaPagamento: null,
      cpfCnpjPagador: null,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'fin-demo-003',
      estabId: 'estab-balbinotti',
      tipo: 'pagar',
      descricao: 'Combustível — deslocamento para visita técnica',
      valor: 180,
      vencimento: addDaysToISO(now, 8),
      pago: false,
      pagoEm: null,
      numero: null,
      formaPagamento: null,
      cpfCnpjPagador: null,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  const rotinas: Rotina[] = [
    {
      id: 'rotina-demo-001',
      titulo: 'Visita mensal de rotina',
      inicio: '09:00',
      area: 'Visita técnica',
      obs: 'Visita mensal de rotina aos clientes ativos — BPF, temperaturas e documentação.',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  const agenda: Agenda[] = [
    {
      id: 'agenda-demo-001',
      titulo: 'Visita técnica mensal — Pescados Balbinotti',
      dia: addDaysToISO(now, 6),
      inicio: '09:00',
      fim: '11:30',
      area: 'Visita técnica',
      obs: 'Conferir o ajuste do termostato da câmara de resfriados.',
      feito: false,
      rotinaId: 'rotina-demo-001',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'agenda-demo-002',
      titulo: 'Enviar relatório de visita — Laticínios Serra Alta',
      dia: addDaysToISO(now, -1),
      inicio: '14:00',
      fim: null,
      area: 'Documentos',
      obs: null,
      feito: true,
      rotinaId: null,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  const tempo: Tempo[] = [
    {
      id: 'tempo-demo-001',
      estabId: 'estab-balbinotti',
      data: addDaysToISO(now, -5),
      atividade: 'Visita técnica mensal — BPF e temperaturas',
      horas: 3.5,
      km: 42,
      // §52: valor calculado das premissas (3,5 h × R$ 150,00 + 42 km ×
      // R$ 1,20 = R$ 575,40); o valor antigo (R$ 350,00) divergia.
      valor: 575.4,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'tempo-demo-002',
      estabId: 'estab-serra-alta',
      data: addDaysToISO(now, -2),
      atividade: 'Levantamento documental e revisão do Manual de BPF',
      horas: 2,
      km: 0,
      // §52: valor calculado das premissas (2 h × R$ 150,00 = R$ 300,00);
      // o valor antigo (R$ 200,00) divergia.
      valor: 300,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  // Bloco 2B — Modelos / Docs / Versões / Casos / ARTs / PACs (demonstração).
  // Textos curtos inspirados nos modelos reais, só para avaliar layout e
  // fluxos no Modo Demonstração. Sem CNPJ, CPF, valores ou números de ART.
  const modelos: Modelo[] = [
    // §68: modelos-mãe de RT da Marci, sanitizados (seed gerado).
    ...MODELOS_RT_68,
    {
      id: 'demo-manual-bpf',
      titulo: 'Manual de Boas Práticas de Fabricação (demo)',
      categoria: 'Manual',
      corpo:
        'MANUAL DE BOAS PRÁTICAS DE FABRICAÇÃO\n' +
        'Estabelecimento: {{nome}} · Data: {{data}}\n' +
        'Responsável Técnica: {{responsavel_tecnico}}\n\n' +
        '1. OBJETIVO\n' +
        '2. HIGIENE PESSOAL DOS MANIPULADORES\n' +
        '3. HIGIENIZAÇÃO DE INSTALAÇÕES E EQUIPAMENTOS\n' +
        '4. CONTROLE DE TEMPERATURA\n' +
        '5. CONTROLE DE PRAGAS\n\n' +
        'Texto de demonstração — revisar antes de usar com cliente real.',
      pastaPadrao: '3 · Manual de Boas Práticas e POPs',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'demo-pop01',
      titulo: 'POP 01 — Higienização das mãos (demo)',
      categoria: 'POP',
      corpo:
        'PROCEDIMENTO OPERACIONAL PADRONIZADO — POP 01\n' +
        'Estabelecimento: {{nome}} · Data: {{data}}\n' +
        'Responsável: {{responsavel}}\n\n' +
        '1. OBJETIVO: padronizar a higienização das mãos dos manipuladores.\n' +
        '2. QUANDO: ao entrar na área de manipulação, após usar o sanitário, após tocar superfícies sujas.\n' +
        '3. COMO: molhar, ensaboar, esfregar por 20 segundos, enxaguar, secar com papel descartável.\n\n' +
        'Texto de demonstração — revisar antes de usar com cliente real.',
      pastaPadrao: '3 · Manual de Boas Práticas e POPs',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'demo-relatorio-visita',
      titulo: 'Relatório de visita técnica (demo)',
      categoria: 'Relatório',
      corpo:
        'RELATÓRIO DE VISITA TÉCNICA\n' +
        'Estabelecimento: {{nome}} · Data: {{data}}\n' +
        'Responsável Técnica: {{responsavel_tecnico}}\n\n' +
        '1. SETORES VERIFICADOS\n' +
        '2. NÃO CONFORMIDADES E AÇÕES CORRETIVAS\n' +
        '3. REGISTROS DE TEMPERATURA\n' +
        '4. ORIENTAÇÕES E PRÓXIMOS PASSOS\n\n' +
        'Texto de demonstração — revisar antes de usar com cliente real.',
      pastaPadrao: '5 · Relatórios de visita',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  const docs: Doc[] = [
    {
      id: 'doc-demo-001',
      estabId: 'estab-balbinotti',
      modeloId: 'demo-manual-bpf',
      titulo: 'Manual de Boas Práticas — rascunho em revisão',
      corpo:
        'MANUAL DE BOAS PRÁTICAS DE FABRICAÇÃO\n' +
        'Estabelecimento: Pescados Balbinotti · Data: ' +
        addDaysToISO(now, -3) +
        '\nResponsável Técnica: Marcielly Borba Gazola\n\n' +
        '1. OBJETIVO\n' +
        '2. HIGIENE PESSOAL DOS MANIPULADORES\n' +
        '3. HIGIENIZAÇÃO DE INSTALAÇÕES E EQUIPAMENTOS\n' +
        '4. CONTROLE DE TEMPERATURA\n' +
        '5. CONTROLE DE PRAGAS\n\n' +
        'Versão 2 — incluído o item de controle de pragas após a visita de rotina.',
      versao: 2,
      status: 'rascunho',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'doc-demo-002',
      estabId: 'estab-serra-alta',
      modeloId: null,
      titulo: 'Ata de reunião de diagnóstico inicial',
      corpo:
        'ATA DE REUNIÃO — DIAGNÓSTICO INICIAL\n' +
        'Data: ' +
        addDaysToISO(now, -9) +
        '\n\nPauta: levantamento inicial de documentação para revisão do Manual de BPF e adequação de rotulagem nutricional.\n\nDocumento avulso, sem modelo — texto de demonstração.',
      versao: 1,
      status: 'final',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  const versoes: Versao[] = [
    {
      id: 'versao-demo-001-v1',
      docId: 'doc-demo-001',
      versao: 1,
      titulo: 'Manual de Boas Práticas — rascunho em revisão',
      corpo:
        'MANUAL DE BOAS PRÁTICAS DE FABRICAÇÃO\n' +
        'Estabelecimento: Pescados Balbinotti\n\n' +
        '1. OBJETIVO\n' +
        '2. HIGIENE PESSOAL DOS MANIPULADORES\n' +
        '3. HIGIENIZAÇÃO DE INSTALAÇÕES E EQUIPAMENTOS\n' +
        '4. CONTROLE DE TEMPERATURA\n\n' +
        'Primeira versão do rascunho.',
      salvoEm: createdPast,
      criadoEm: createdPast,
      atualizadoEm: createdPast,
    },
    {
      id: 'versao-demo-001-v2',
      docId: 'doc-demo-001',
      versao: 2,
      titulo: 'Manual de Boas Práticas — rascunho em revisão',
      corpo:
        'MANUAL DE BOAS PRÁTICAS DE FABRICAÇÃO\n' +
        'Estabelecimento: Pescados Balbinotti · Data: ' +
        addDaysToISO(now, -3) +
        '\nResponsável Técnica: Marcielly Borba Gazola\n\n' +
        '1. OBJETIVO\n' +
        '2. HIGIENE PESSOAL DOS MANIPULADORES\n' +
        '3. HIGIENIZAÇÃO DE INSTALAÇÕES E EQUIPAMENTOS\n' +
        '4. CONTROLE DE TEMPERATURA\n' +
        '5. CONTROLE DE PRAGAS\n\n' +
        'Versão 2 — incluído o item de controle de pragas após a visita de rotina.',
      salvoEm: isoNow,
      criadoEm: isoNow,
      atualizadoEm: isoNow,
    },
  ];

  // Casos técnicos: sem nome de cliente (CONTRATO §3 regra 6).
  const casos: Caso[] = [
    {
      id: 'caso-demo-001',
      problema: 'Variação de temperatura na câmara de resfriados durante a expedição matinal.',
      setor: 'Armazenamento e Câmaras Frias',
      solucao:
        'Regular o termostato, revisar a vedação da porta e orientar a equipe a limitar o tempo de porta aberta durante a expedição; acompanhar os registros diários na visita seguinte.',
      status: 'em_andamento',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'caso-demo-002',
      problema: 'Manipuladores com exame periódico (ASO) vencido e sem comprovante arquivado.',
      setor: 'Vestiários, Sanitários e Manipuladores',
      solucao:
        'Agendar os exames ocupacionais, arquivar os comprovantes na pasta de treinamentos e incluir a validade dos ASOs na rotina de vencimentos.',
      status: 'resolvido',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  // ART de demonstração: numero null (rascunho) — número real só é
  // preenchido pela RT após a emissão; nunca inventar número de ART.
  const arts: Art[] = [
    {
      id: 'art-demo-001',
      estabId: 'estab-balbinotti',
      tomadorNome: null,
      tomadorCpfCnpj: null,
      numero: null,
      tipoArt: 'estabelecimento',
      subtipo: null,
      artTitularNumero: null,
      ramoAtividade: 'Agroindústria de pescados',
      atividade: 'Responsabilidade Técnica — agroindústria de pescados (BPF, POPs e controle de temperatura)',
      dataInicio: null,
      dataEmissao: null,
      dataValidade: null,
      dataHomologacao: null,
      localAtuacao: null,
      cargaHoraria: null,
      remuneracao: null,
      taxaValor: null,
      taxaStatus: null,
      taxaPagamentoEm: null,
      status: 'rascunho',
      motivoBaixa: null,
      dataBaixa: null,
      renovacaoDeId: null,
      anexoId: null,
      obs: 'Rascunho de demonstração — número, emissão e validade a preencher pela RT após a emissão.',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  const pacs: Pac[] = [
    {
      id: 'pac-demo-001',
      estabId: 'estab-balbinotti',
      numero: 'PAC 01',
      titulo: 'Higienização de instalações, equipamentos e utensílios',
      descricao:
        'Procedimento de higienização diária e semanal das áreas de manipulação, câmaras frias e utensílios, com registro em planilha de controle.',
      versao: '00',
      status: 'vigente',
      dataRevisao: addDaysToISO(now, -30),
      dataElaboracao: addDaysToISO(now, -120),
      frequenciaMonitoramento: 'Diário',
      frequenciaVerificacao: 'Mensal',
      responsavelMonitoramento: 'Responsável pela produção',
      campoAplicacao: 'Áreas de manipulação, câmaras frias e utensílios',
      prazoArquivamentoMeses: 12,
      anexoId: null,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'pac-demo-002',
      estabId: 'estab-balbinotti',
      numero: 'PAC 02',
      titulo: 'Controle de potabilidade da água',
      descricao:
        'Procedimento de controle da qualidade da água utilizada na produção, com coleta semestral e registro dos laudos.',
      versao: '00',
      status: 'vigente',
      dataRevisao: addDaysToISO(now, -30),
      dataElaboracao: addDaysToISO(now, -120),
      frequenciaMonitoramento: 'Semestral',
      frequenciaVerificacao: 'Anual',
      responsavelMonitoramento: 'Responsável técnica',
      campoAplicacao: 'Água utilizada na produção',
      prazoArquivamentoMeses: 12,
      anexoId: null,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  // Onda 3A — Insumos, produto (ficha técnica) e composição (demonstração).
  // TODOS os valores são FICTÍCIOS, só para avaliar layout e fluxos no Modo
  // Demonstração — nenhum dado real de cliente, nenhum custo real, nenhuma
  // ficha real. Os insumos são genéricos da RT (estabId null, sem cliente);
  // o produto fica vinculado ao cliente fictício 'Frigorífico Exemplo'
  // (estab-frigorifico-exemplo), criado só para esta ficha (F29, onda de
  // aprimoramento geral w2, 10/12/2026) — antes ele pertencia à Pescados
  // Balbinotti, indústria de pescado, o que não fazia sentido para uma
  // linguiça. A receita de referência NÃO mudou com a troca de cliente.
  // RECEITA DE REFERÊNCIA (DECISOES-ONDA2.md §29, adendo 10/12/2026),
  // dentro dos limites do RTIQ (IN MAPA 4/2000): total bruta 1.049 g,
  // líquida 998 g (≈ 1 kg final, rendimento 998 g). FC = quantidade_bruta
  // ÷ quantidade_liquida (≥ 1), com 4 casas decimais. Custo total de
  // ingredientes pela BRUTA: R$ 25,50 (850 × 0,028 + 100 × 0,012 +
  // 20 × 0,004 + 6 × 0,030 + 3 × 0,080 + 70 × 0,000).
  //
  // Onda 3C — nutrição dos 6 insumos (COMPOSICAO_REFERENCIA,
  // dadosRotulagem.ts — TBCA 7.3, USP/FoRC, 2025, conferida em
  // 10/12/2026; TACO 4ª ed. só p/ o pernil, sem entrada na TBCA):
  // os valores por 100 g vêm da tabela, sem invenção — null onde a
  // fonte não informa (ex.: gorduras trans e fibra do pernil;
  // açúcares totais do alho e da pimenta). Sal e água têm os zeros
  // POR DEFINIÇÃO química (NaCl puro; H2O pura), documentados em
  // dadosRotulagem.ts. Alergênicos, glúten e lactose: não declarados
  // na fonte consultada — alergenicos [] (nenhum declarado),
  // contemGluten null, lactoseMgPor100g null; a RT preenche quando
  // houver ficha do fornecedor.
  const nutricaoRef = (nomeReferencia: string): NutricaoPor100g | null => {
    const ref = COMPOSICAO_REFERENCIA.find((c) => c.nome === nomeReferencia);
    return ref ? ref.nutricao : null;
  };
  const insumos: Insumo[] = [
    {
      id: 'insumo-demo-pernil',
      estabId: null,
      nome: 'Pernil suíno',
      unidade: 'g',
      custoUnitario: 0.028, // R$ 28,00/kg (valor fictício de referência)
      fornecedor: 'Fornecedor Demo — Frigorífico Exemplo',
      fonteNutricional: 'taco',
      fonteDetalhe: 'TACO 4ª ed. 2011',
      categoria: 'carne',
      nutricao: nutricaoRef('Pernil suíno, cru'),
      alergenicos: [],
      contemGluten: null,
      lactoseMgPor100g: null,
      obs: 'Insumo genérico de demonstração.',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'insumo-demo-toucinho',
      estabId: null,
      nome: 'Toucinho',
      unidade: 'g',
      custoUnitario: 0.012, // R$ 12,00/kg (valor fictício de referência)
      fornecedor: 'Fornecedor Demo — Frigorífico Exemplo',
      fonteNutricional: 'tbca',
      fonteDetalhe: 'TBCA 7.3 (USP/FoRC, 2025)',
      categoria: 'gordura',
      nutricao: nutricaoRef('Toucinho suíno, cru'),
      alergenicos: [],
      contemGluten: null,
      lactoseMgPor100g: null,
      obs: 'Insumo genérico de demonstração.',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'insumo-demo-sal',
      estabId: null,
      nome: 'Sal refinado',
      unidade: 'g',
      custoUnitario: 0.004, // R$ 4,00/kg (valor fictício de referência)
      fornecedor: 'Fornecedor Demo — Salina Exemplo',
      fonteNutricional: 'tbca',
      fonteDetalhe: 'TBCA 7.3 (USP/FoRC, 2025)',
      categoria: 'sal',
      nutricao: nutricaoRef('Sal'),
      alergenicos: [],
      contemGluten: null,
      lactoseMgPor100g: null,
      obs: 'Insumo genérico de demonstração.',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'insumo-demo-alho',
      estabId: null,
      nome: 'Alho',
      unidade: 'g',
      custoUnitario: 0.03, // R$ 30,00/kg (valor fictício de referência)
      fornecedor: 'Fornecedor Demo — Hortifrúti Exemplo',
      fonteNutricional: 'tbca',
      fonteDetalhe: 'TBCA 7.3 (USP/FoRC, 2025)',
      categoria: 'condimento',
      nutricao: nutricaoRef('Alho, cru'),
      alergenicos: [],
      contemGluten: null,
      lactoseMgPor100g: null,
      obs: 'Insumo genérico de demonstração.',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'insumo-demo-pimenta',
      estabId: null,
      nome: 'Pimenta-do-reino moída',
      unidade: 'g',
      custoUnitario: 0.08, // R$ 80,00/kg (valor fictício de referência)
      fornecedor: 'Fornecedor Demo — Especiarias Exemplo',
      fonteNutricional: 'tbca',
      fonteDetalhe: 'TBCA 7.3 (USP/FoRC, 2025)',
      categoria: 'especiaria',
      nutricao: nutricaoRef('Pimenta-do-reino'),
      alergenicos: [],
      contemGluten: null,
      lactoseMgPor100g: null,
      obs: 'Insumo genérico de demonstração.',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'insumo-demo-agua',
      estabId: null,
      nome: 'Água/gelo',
      unidade: 'g',
      custoUnitario: 0, // água potável — sem custo (valor fictício de referência)
      fornecedor: null,
      fonteNutricional: 'tbca',
      fonteDetalhe: 'TBCA 7.3 (USP/FoRC, 2025)',
      categoria: 'agua',
      nutricao: nutricaoRef('Água / gelo'),
      alergenicos: [],
      contemGluten: null,
      lactoseMgPor100g: null,
      obs: 'Insumo genérico de demonstração.',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  const produtos: Produto[] = [
    {
      id: 'produto-demo-linguica',
      estabId: 'estab-frigorifico-exemplo',
      nome: 'Linguiça',
      tipoProduto: 'linguica',
      descricao:
        'Linguiça suína fresca — ficha técnica de demonstração com a receita de referência, dentro dos limites do RTIQ (IN MAPA 4/2000). Cliente fictício de demonstração (Frigorífico Exemplo).',
      rendimento: 998,
      unidadeRendimento: 'g',
      status: 'rascunho',
      obs: 'Produto fictício de demonstração — rascunho, aguardando revisão da RT.',
      // Onda 3B: custos ainda não calculados (null = sem preço sugerido
      // nem confirmado); extras zerados até a RT informar valores.
      custoEmbalagem: 0,
      custoMaoObra: 0,
      custoEnergia: 0,
      custoCalculado: null,
      precoSugerido: null,
      precoConfirmado: null,
      // Onda 3C: registro do SIM null — a RT preenche.
      registroSim: null,
      // Onda 3C (portão do coordenador): subtipo da linguiça — a
      // receita de referência é frescal (IN MAPA 4/2000).
      linguicaSubtipo: 'frescal',
      // Correção de normas (Rodada 6): tipo especial null — a receita
      // de referência é uma linguiça frescal genérica, sem tipo
      // especial declarado; a RT informa se for toscana, calabresa
      // etc. (a toscana proíbe CMS; os 5 tipos especiais proíbem
      // proteína não cárnea — IN SDA 33/2017).
      linguicaTipoEspecial: null,
      // Onda §60: único vínculo demo com o catálogo — a linguiça de
      // referência é o produto-padrão 'linguica' (IN SDA 4/2000).
      produtoPadraoId: 'linguica',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  const produtoInsumos: ProdutoInsumo[] = [
    {
      id: 'pi-demo-linguica-01',
      produtoId: 'produto-demo-linguica',
      insumoId: 'insumo-demo-pernil',
      quantidadeBruta: 850,
      quantidadeLiquida: 800,
      fatorCorrecao: 1.0625,
      ordem: 1,
      obs: 'Limpeza e retirada de aparas.',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'pi-demo-linguica-02',
      produtoId: 'produto-demo-linguica',
      insumoId: 'insumo-demo-toucinho',
      quantidadeBruta: 100,
      quantidadeLiquida: 100,
      fatorCorrecao: 1,
      ordem: 2,
      obs: null,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'pi-demo-linguica-03',
      produtoId: 'produto-demo-linguica',
      insumoId: 'insumo-demo-sal',
      quantidadeBruta: 20,
      quantidadeLiquida: 20,
      fatorCorrecao: 1,
      ordem: 3,
      obs: null,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'pi-demo-linguica-04',
      produtoId: 'produto-demo-linguica',
      insumoId: 'insumo-demo-alho',
      quantidadeBruta: 6,
      quantidadeLiquida: 5,
      fatorCorrecao: 1.2,
      ordem: 4,
      obs: 'Descascado e triturado.',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'pi-demo-linguica-05',
      produtoId: 'produto-demo-linguica',
      insumoId: 'insumo-demo-pimenta',
      quantidadeBruta: 3,
      quantidadeLiquida: 3,
      fatorCorrecao: 1,
      ordem: 5,
      obs: null,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'pi-demo-linguica-06',
      produtoId: 'produto-demo-linguica',
      insumoId: 'insumo-demo-agua',
      quantidadeBruta: 70,
      quantidadeLiquida: 70,
      fatorCorrecao: 1,
      ordem: 6,
      obs: 'Adicionada gelada, para manter a massa fria.',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  // Bloco 2C — Preços / Monitor / Verificações / Portfólio (demonstração).
  // `precos`: os 6 registros REAIS da v17 (backup-por-tras-do-alimento-
  // 2026-12-09.json, coleção `precos`) — valores exatos, nada inventado:
  // 5 serviços (ids da v17) + 1 premissas (id 'premissas'), MAIS 1
  // premissas do produto (id 'premissas_produto', Onda 3B — migração 010).
  // As premissas seguem NÃO confirmadas (confirmadas: false) até a RT confirmar
  // (CONTRATO §3 regra 5; migração 003).
  const precos: Preco[] = [
    {
      id: 'mwv8tghot57bdq',
      tipo: 'servico',
      nome: 'Diagnóstico sanitário',
      pacote: 'Diagnóstico',
      th: 2,
      tdesl: 1,
      km: 40,
      tdoc: 1,
      entrega: 'Relatório com não conformidades, base legal e prazos',
      hora: null,
      horaDesl: null,
      horaDoc: null,
      margem: null,
      imposto: null,
      desconto: null,
      arredondamento: null,
      contato: null,
      confirmadas: false,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'mwv8tghp22amvi',
      tipo: 'servico',
      nome: 'Responsabilidade técnica mensal',
      pacote: 'Rotina mensal',
      th: 2,
      tdesl: 1,
      km: 40,
      tdoc: 1,
      entrega: 'Visita, relatório e checklist atualizado',
      hora: null,
      horaDesl: null,
      horaDoc: null,
      margem: null,
      imposto: null,
      desconto: null,
      arredondamento: null,
      contato: null,
      confirmadas: false,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'mwv8tghp7j59hf',
      tipo: 'servico',
      nome: 'Implantação de BPF e manual',
      pacote: 'Implantação',
      th: 12,
      tdesl: 2,
      km: 80,
      tdoc: 6,
      entrega: 'Manual de Boas Práticas e POPs adaptados à unidade',
      hora: null,
      horaDesl: null,
      horaDoc: null,
      margem: null,
      imposto: null,
      desconto: null,
      arredondamento: null,
      contato: null,
      confirmadas: false,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'mwv8tghq545hn9',
      tipo: 'servico',
      nome: 'Treinamento da equipe',
      pacote: 'Treinamento',
      th: 4,
      tdesl: 1,
      km: 40,
      tdoc: 1,
      entrega: 'Aula presencial com registro de presença',
      hora: null,
      horaDesl: null,
      horaDoc: null,
      margem: null,
      imposto: null,
      desconto: null,
      arredondamento: null,
      contato: null,
      confirmadas: false,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'mwv8tghrgge7ij',
      tipo: 'servico',
      nome: 'Revisão de rótulo',
      pacote: 'Rotulagem',
      th: 3,
      tdesl: 0,
      km: 0,
      tdoc: 2,
      entrega: 'Conferência do rótulo conforme a legislação vigente',
      hora: null,
      horaDesl: null,
      horaDoc: null,
      margem: null,
      imposto: null,
      desconto: null,
      arredondamento: null,
      contato: null,
      confirmadas: false,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'premissas',
      tipo: 'premissas',
      nome: null,
      pacote: null,
      th: null,
      tdesl: null,
      km: 1.2,
      tdoc: null,
      entrega: null,
      hora: 150,
      horaDesl: 60,
      horaDoc: 90,
      margem: 40,
      imposto: 6,
      desconto: 10,
      arredondamento: null,
      contato: '',
      confirmadas: false,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      // Onda 3B — premissas de custo/preço do produto: valores iniciais
      // espelham as premissas de serviços da v17 e são exemplo não
      // confirmado (CONTRATO §3 regra 5).
      id: 'premissas_produto',
      tipo: 'premissas_produto',
      nome: null,
      pacote: null,
      th: null,
      tdesl: null,
      km: null,
      tdoc: null,
      entrega: null,
      hora: null,
      horaDesl: null,
      horaDoc: null,
      margem: 40,
      imposto: 6,
      desconto: null,
      arredondamento: 'psicologico-90',
      contato: null,
      confirmadas: false,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  // Monitor de legislação: 4 normas da lista priorizada do CONTRATO §8
  // (ordem em sim-module/base-conhecimento.md §3). As 3 primeiras seguem
  // com status 'a conferir' e urlFonte null — nada foi verificado; a RT
  // registra a fonte oficial na tela. Nenhuma URL inventada (a pesquisa
  // e verificação das URLs oficiais está com o trabalhador 1 da Onda 2C).
  // A 4ª (RDC ANVISA 727/2022) espelha a migração 009 do banco real:
  // URL oficial do DOU verificada em 10/12/2026, status 'a conferir'
  // (o status 'vigente' continua sendo decisão da RT pela tela de
  // Legislação). Sem verificação registrada → 'sem_verificacao'.
  // `ultimaTentativa`/`statusFonte` (migração 012, verificação diária)
  // são coerentes com as verificações demo abaixo: rdc-anvisa-216-2004
  // teve 'sem_mudanca' há 1 dia → 'em_dia'; riispoa não tem verificação →
  // 'sem_verificacao'. A portaria-sda-mapa-1712-2026 foi alinhada às
  // migrações 018/020 na onda §65 (URL do DOU + vigente; a demo estava
  // defasada). (O statusFonte guardado é o último estado
  // registrado — a fonte de verdade do alerta é o log `verificacoes`,
  // não esta coluna; ver legislacaoLogic.ts.)
  const monitor: MonitorNorma[] = [
    // Onda §75: normas fechadas em fonte oficial (frente B) — espelho
    // da migração 036. RDC 655/2022 (recolhimento, revoga RDC 24/2015),
    // IN MAPA 9/2009 (Listeria, Gabinete do Ministro), Portaria
    // SDA/MAPA 1.485/2025 (nomenclatura POA/DIPOA).
    {
      id: 'monitor-rdc-anvisa-655-2022',
      norma: 'rdc-anvisa-655-2022',
      urlFonte:
        'https://www.gov.br/anvisa/pt-br/centraisdeconteudo/publicacoes/certificacao-e-fiscalizacao/perguntas-e-respostas/perguntas-e-respostas-recolhimento-de-alimentos.pdf/@@download/file',
      hashConteudo: null,
      verificadaEm: '2026-12-12', // §103: DOU nº 61 de 30/03/2022 + Anvisa lista como vigente (docs/fontes/normas-103.md)
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-in-mapa-9-2009',
      norma: 'in-mapa-9-2009',
      urlFonte:
        'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao',
      hashConteudo: null,
      verificadaEm: '2026-12-11', // fonte oficial (página/lista), texto integral a conferir (§82)
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-portaria-sda-mapa-1485-2025',
      norma: 'portaria-sda-mapa-1485-2025',
      urlFonte:
        'https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=76&data=19/12/2025&captchafield=firstAccess',
      hashConteudo: null,
      verificadaEm: '2026-12-11', // fonte oficial (página/lista), texto integral a conferir (§82)
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-rdc-anvisa-56-2012',
      norma: 'rdc-anvisa-56-2012',
      urlFonte:
        'https://www.gov.br/anvisa/pt-br/setorregulado/regularizacao/alimentos/bisfenol-a',
      hashConteudo: null,
      verificadaEm: '2026-12-11', // conferida em fonte oficial (§75, mig. 036)
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-rdc-anvisa-589-2021',
      norma: 'rdc-anvisa-589-2021',
      urlFonte:
        'https://www.gov.br/anvisa/pt-br/setorregulado/regularizacao/alimentos/bisfenol-a',
      hashConteudo: null,
      verificadaEm: '2026-12-11', // conferida em fonte oficial (§75, mig. 036)
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    // §77: normas da pós conferidas vigentes nas frentes B/C
    // (espelho da migração 040).
    {
      id: 'monitor-in-mapa-56-2007',
      norma: 'in-mapa-56-2007',
      urlFonte:
        'https://www.gov.br/agricultura/pt-br/assuntos/sanidade-animal-e-vegetal/saude-animal/programas-de-saude-animal/pnsa/legislacoes',
      hashConteudo: null,
      verificadaEm: '2026-12-11', // §84 fonte oficial específica (docs/fontes/normas-84.md),
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-in-mapa-78-2003',
      norma: 'in-mapa-78-2003',
      urlFonte:
        'https://www.gov.br/agricultura/pt-br/assuntos/sanidade-animal-e-vegetal/saude-animal/programas-de-saude-animal/pnsa/in78-2003-alterada-2017-pt_en_rev-docx.pdf',
      hashConteudo: null,
      verificadaEm: '2026-12-11', // §84 fonte oficial específica (docs/fontes/normas-84.md),
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-in-mapa-113-2020',
      norma: 'in-mapa-113-2020',
      urlFonte:
        'https://www.in.gov.br/en/web/dou/-/instrucao-normativa-n-113-de-16-de-dezembro-de-2020-294915279',
      hashConteudo: null,
      verificadaEm: '2026-12-11', // §84 fonte oficial específica (docs/fontes/normas-84.md),
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-in-mapa-76-2018',
      norma: 'in-mapa-76-2018',
      urlFonte:
        'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/IN762018RTIQLeite.pdf',
      hashConteudo: null,
      verificadaEm: '2026-12-11', // §84 fonte oficial específica (docs/fontes/normas-84.md),
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-in-mapa-77-2018',
      norma: 'in-mapa-77-2018',
      urlFonte:
        'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/arquivos-publicacoes-dipoa/perguntas-e-respostas-in76-e-7718-2013-qualidade-do-leite.pdf',
      hashConteudo: null,
      verificadaEm: '2026-12-11', // §84 fonte oficial específica (docs/fontes/normas-84.md),
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-in-mapa-50-2013',
      norma: 'in-mapa-50-2013',
      urlFonte:
        'https://www.in.gov.br/materia/-/asset_publisher/Kujrw0TZC2Mb/content/id/31061237/do1-2013-09-25-instrucao-normativa-n-50-de-24-de-setembro-de-2013-31061233',
      hashConteudo: null,
      verificadaEm: '2026-12-11', // §84 fonte oficial específica (docs/fontes/normas-84.md),
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-portaria-sda-mapa-1712-2026',
      norma: 'portaria-sda-mapa-1712-2026',
      urlFonte:
        'https://www.in.gov.br/web/dou/-/portaria-sda/mapa-n-1.712-de-23-de-novembro-de-2026-745823636',
      hashConteudo: null,
      verificadaEm: null,
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    // §81: norma FICTÍCIA de demonstração da vigilância (vigência
    // futura + escopo) — não é norma real, nunca sai do demo.
    {
      id: 'monitor-norma-demo-vigencia-futura-2027',
      norma: 'norma-demo-vigencia-futura-2027',
      urlFonte: 'https://www.gov.br/anvisa/pt-br/assuntos/noticias',
      hashConteudo: null,
      verificadaEm: null,
      status: 'a conferir',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      vigenciaInicio: addDaysToISO(now, 45).slice(0, 10),
      escopoSegmentos: 'pescado, mercado',
      escopoJurisdicoes: 'SIM, SIF',
      resumoMudanca: 'Exemplo de demonstração: prazo de adequação fictício.',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    // Normas citadas nas anotações de aula/materiais da RT (§66,
    // migração 032). Onda 3 (13/12/2026): Portaria 210/1998 e
    // Portaria 365/2021 conferidas no PDF oficial MAPA → vigentes;
    // IN 10/2017 e IN 20/2016 seguem 'a conferir' (só espelho
    // estadual localizado, sem fonte oficial específica).
    {
      id: 'monitor-portaria-mapa-210-1998',
      norma: 'portaria-mapa-210-1998',
      urlFonte: 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port2101998abatedeaves.pdf',
      hashConteudo: null,
      verificadaEm: '2026-12-13', // onda3 fonte oficial (docs/fontes/rtiq-onda3.md)
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-portaria-mapa-365-2021',
      norma: 'portaria-mapa-365-2021',
      urlFonte: 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port3652021Abatehumanitrio.pdf',
      hashConteudo: null,
      verificadaEm: '2026-12-13', // onda3 fonte oficial (docs/fontes/rtiq-onda3.md)
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-in-sda-mapa-10-2017',
      norma: 'in-sda-mapa-10-2017',
      urlFonte:
        'https://www.gov.br/agricultura/pt-br/assuntos/sanidade-animal-e-vegetal/saude-animal/programas-de-saude-animal/pncebt/controle-e-erradicacao-da-brucelose-e-tuberculose-pncebt',
      hashConteudo: null,
      verificadaEm: '2026-12-13', // onda4 fonte oficial (docs/fontes/rtiq-onda4.md)
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-in-mapa-20-2016',
      norma: 'in-mapa-20-2016',
      urlFonte:
        'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/IN202016SalmonelaemavesPNCP.pdf',
      hashConteudo: null,
      verificadaEm: '2026-12-13', // onda4 fonte oficial (docs/fontes/rtiq-onda4.md)
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    // Onda 5 (13/12/2026): pescado da carteira ausente do monitor,
    // conferido no DOU/PDF oficial MAPA → vigente (genealogia em
    // docs/fontes/rtiq-onda5.md). Federal MPA/MAPA produção
    // primária/rotulagem — não é RTIQ; 310/2020 não alcança
    // barco-fábrica SIF nem aquicultura.
    {
      id: 'monitor-portaria-interministerial-mpa-mapa-54-2026',
      norma: 'portaria-interministerial-mpa-mapa-54-2026',
      urlFonte:
        'https://www.in.gov.br/en/web/dou/-/portaria-interministerial-mpa/mapa-n-54-de-9-de-abril-de-2026-698672163',
      hashConteudo: null,
      verificadaEm: '2026-12-13', // onda5 fonte oficial (docs/fontes/rtiq-onda5.md)
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-portaria-mpa-532-2025',
      norma: 'portaria-mpa-532-2025',
      urlFonte:
        'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port5322025MPApeixesnomescomunsecientficos.pdf',
      hashConteudo: null,
      verificadaEm: '2026-12-13', // onda5 fonte oficial (docs/fontes/rtiq-onda5.md)
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-portaria-sap-mapa-310-2020',
      norma: 'portaria-sap-mapa-310-2020',
      urlFonte:
        'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/copy_of_Port3102020Embarcaespesqueiras.pdf',
      hashConteudo: null,
      verificadaEm: '2026-12-13', // onda5 fonte oficial (docs/fontes/rtiq-onda5.md)
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-portaria-sda-mapa-1358-2025',
      norma: 'portaria-sda-mapa-1358-2025',
      urlFonte:
        'https://www.gov.br/agricultura/pt-br/assuntos/sanidade-animal-e-vegetal/saude-animal/programas-de-saude-animal/sanidade-suidea/granja-de-reprodutores-suideos-certificada-grsc',
      hashConteudo: null,
      verificadaEm: '2026-12-11', // §84 fonte oficial específica (docs/fontes/normas-84.md),
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-rdc-anvisa-216-2004',
      norma: 'rdc-anvisa-216-2004',
      urlFonte: 'https://bvsms.saude.gov.br/bvs/saudelegis/anvisa/2004/res0216_15_09_2004.html',
      hashConteudo: null,
      verificadaEm: '2026-12-13', // onda3 fonte oficial (docs/fontes/rtiq-onda3.md)
      status: 'vigente',
      por: null,
      ultimaTentativa: new Date(now.getTime() - 1 * 86_400_000).toISOString(),
      statusFonte: 'em_dia',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-riispoa-decreto-9013-2017',
      norma: 'riispoa-decreto-9013-2017',
      urlFonte: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/decreto/d9013.htm',
      hashConteudo: null,
      verificadaEm: '2026-12-13', // onda3 fonte oficial (docs/fontes/rtiq-onda3.md)
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-rdc-anvisa-727-2022',
      norma: 'rdc-anvisa-727-2022',
      urlFonte:
        'https://www.in.gov.br/en/web/dou/-/resolucao-rdc-n-727-de-1-de-julho-de-2022-413249279',
      hashConteudo: null,
      verificadaEm: '2026-12-13', // onda3 fonte oficial (docs/fontes/rtiq-onda3.md),
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    // Normas municipais vigentes do SIM (migração 019 — Rodada 8):
    // textos oficiais lidos no CESPRO (Rio dos Índios/RS e Frederico
    // Westphalen/RS). Sem verificação registrada no log → 'sem_verificacao'.
    {
      id: 'monitor-lei-municipal-rio-dos-indios-1132-2017',
      norma: 'lei-municipal-rio-dos-indios-1132-2017',
      urlFonte:
        'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7819&cdDiploma=20171132&NroLei=1.132&Word=1132&Word2=',
      hashConteudo: null,
      verificadaEm: null,
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-decreto-municipal-rio-dos-indios-028-2024',
      norma: 'decreto-municipal-rio-dos-indios-028-2024',
      urlFonte:
        'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7819&cdDiploma=202400028&NroLei=028&Word=28&Word2=',
      hashConteudo: null,
      verificadaEm: null,
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-lei-municipal-frederico-westphalen-4170-2015',
      norma: 'lei-municipal-frederico-westphalen-4170-2015',
      urlFonte:
        'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7527&cdDiploma=20154170&NroLei=4.170&Word=0&Word2=',
      hashConteudo: null,
      verificadaEm: null,
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-decreto-municipal-frederico-westphalen-020-2023',
      norma: 'decreto-municipal-frederico-westphalen-020-2023',
      urlFonte:
        'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7527&cdDiploma=202300020&NroLei=020&Word=0&Word2=',
      hashConteudo: null,
      verificadaEm: null,
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-decreto-municipal-frederico-westphalen-124-2024',
      norma: 'decreto-municipal-frederico-westphalen-124-2024',
      urlFonte:
        'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7527&cdDiploma=202400124&NroLei=124',
      hashConteudo: null,
      verificadaEm: null,
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    // Normas municipais revogadas do SIM (migração 019 — Rodada 8):
    // RI por revogação tácita (LINDB art. 2º, §1º); FW por revogação
    // expressa (Lei 4.170/2015, art. 30; Decreto 020/2023, art. 176).
    {
      id: 'monitor-lei-municipal-rio-dos-indios-1020-2014',
      norma: 'lei-municipal-rio-dos-indios-1020-2014',
      urlFonte:
        'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7819&cdDiploma=20141020&NroLei=1.020',
      hashConteudo: null,
      verificadaEm: null,
      status: 'revogada',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-lei-municipal-rio-dos-indios-823-2009',
      norma: 'lei-municipal-rio-dos-indios-823-2009',
      urlFonte:
        'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7819&cdDiploma=20090823&NroLei=823',
      hashConteudo: null,
      verificadaEm: null,
      status: 'revogada',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-lei-municipal-frederico-westphalen-1996-1995',
      norma: 'lei-municipal-frederico-westphalen-1996-1995',
      urlFonte:
        'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7527&cdDiploma=19951996&NroLei=1.996',
      hashConteudo: null,
      verificadaEm: null,
      status: 'revogada',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-decreto-municipal-frederico-westphalen-062-2015',
      norma: 'decreto-municipal-frederico-westphalen-062-2015',
      urlFonte:
        'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7527&cdDiploma=201500062&NroLei=062',
      hashConteudo: null,
      verificadaEm: null,
      status: 'revogada',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    // Varejo/alimentos de Frederico Westphalen (onda §65 — Mercado
    // Razia): Código de Posturas localizado no CESPRO (sistema de leis
    // do município), texto integral ainda não lido → 'a conferir'.
    // Genealogia localizada: LC 018/2025 (04/04/2025) alterada pela
    // LC 019/2025 (art. 260/vigência) e pela LC 024/2026 (arts. 2º, 5º,
    // 6º, 7º; revoga inciso XIX do art. 6º); o que a LC 018 revogou
    // segue a conferir no CESPRO. Lei 4.468/2017 (alvará por grau de
    // risco) localizada em PDF da prefeitura — confirmar no CESPRO.
    {
      id: 'monitor-lei-complementar-municipal-frederico-westphalen-018-2025',
      norma: 'lei-complementar-municipal-frederico-westphalen-018-2025',
      urlFonte:
        'https://fredericowestphalen.cespro.com.br/visualizarDiploma.php?cdMunicipio=7527&cdDiploma=20250018',
      hashConteudo: null,
      verificadaEm: '2026-12-12', // §103: texto consolidado CESPRO c/ LC 019/2025 e 024/2026
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-lei-complementar-municipal-frederico-westphalen-019-2025',
      norma: 'lei-complementar-municipal-frederico-westphalen-019-2025',
      urlFonte: null,
      hashConteudo: null,
      verificadaEm: null,
      status: 'a conferir',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-lei-complementar-municipal-frederico-westphalen-024-2026',
      norma: 'lei-complementar-municipal-frederico-westphalen-024-2026',
      urlFonte: null,
      hashConteudo: null,
      verificadaEm: null,
      status: 'a conferir',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'monitor-lei-municipal-frederico-westphalen-4468-2017',
      norma: 'lei-municipal-frederico-westphalen-4468-2017',
      urlFonte:
        'https://www.fredericowestphalen-rs.com.br/uploads/legislacao/6264/8MbUuRjheOGBiuUOfHLpxeq7gZSZAP6o.PDF',
      hashConteudo: null,
      verificadaEm: null,
      status: 'a conferir',
      por: null,
      ultimaTentativa: null,
      statusFonte: 'sem_verificacao',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  // Verificação de demonstração — coerente com o seed do monitor acima:
  // uma 'sem_mudanca' recente, por 'demo' (não exige link). A antiga
  // 'falha' da Portaria 1.712/2026 saiu na onda §65: o DOU foi
  // localizado e a norma entrou como vigente (migrações 018/020).
  const verificacoes: Verificacao[] = [
    {
      id: 'verif-demo-001',
      norma: 'rdc-anvisa-216-2004',
      resultado: 'sem_mudanca',
      detalhe: 'Nenhuma mudança detectada na fonte oficial desde a última verificação.',
      link: null,
      verificadoEm: new Date(now.getTime() - 1 * 86_400_000).toISOString(),
      por: 'demo',
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  // Portfólio de demonstração: títulos iguais aos 5 serviços da v17,
  // descrição = o campo `entrega` de cada um, area = o pacote.
  // SEM nomes de clientes e SEM preços — o portfólio nunca mostra preço.
  // Descrições conferidas no backup da v17 (coleção `precos`); nenhum
  // texto melhor foi encontrado em sim-module/base-conhecimento.md
  // (só lista POPs/manuais/PACs e a lista de normas, sem descrições de
  // serviços) — mantidas as descrições da v17.
  const portfolio: PortfolioItem[] = [
    {
      id: 'portfolio-01',
      titulo: 'Diagnóstico sanitário',
      descricao: 'Relatório com não conformidades, base legal e prazos',
      area: 'Diagnóstico',
      ordem: 1,
      visivel: true,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'portfolio-02',
      titulo: 'Responsabilidade técnica mensal',
      descricao: 'Visita, relatório e checklist atualizado',
      area: 'Rotina mensal',
      ordem: 2,
      visivel: true,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'portfolio-03',
      titulo: 'Implantação de BPF e manual',
      descricao: 'Manual de Boas Práticas e POPs adaptados à unidade',
      area: 'Implantação',
      ordem: 3,
      visivel: true,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'portfolio-04',
      titulo: 'Treinamento da equipe',
      descricao: 'Aula presencial com registro de presença',
      area: 'Treinamento',
      ordem: 4,
      visivel: true,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
    {
      id: 'portfolio-05',
      titulo: 'Revisão de rótulo',
      descricao: 'Conferência do rótulo conforme a legislação vigente',
      area: 'Rotulagem',
      ordem: 5,
      visivel: true,
      criadoEm: createdPast,
      atualizadoEm: isoNow,
    },
  ];

  // Onda 3D: conteúdo piloto dos módulos interativos (conteudoTreinamentos.ts
  // — material próprio da RT, sem dado real de cliente) + 1 progresso de
  // exemplo: lição 1 do módulo BPF concluída, fictícia, por "RT Demonstração"
  // (estab_id null — quem conclui é a própria RT, sem cliente vinculado).
  // Cópia profunda do piloto para o seed não compartilhar referência com
  // a constante importada.
  const treinamentos: Treinamento[] = TREINAMENTOS_PILOTO.map((t) => ({
    ...t,
    licoes: t.licoes.map((l) => ({ ...l, paragrafos: [...l.paragrafos] })),
  }));
  const moduloBpf =
    treinamentos.find((t) => t.id.includes('bpf')) ?? treinamentos[0] ?? null;
  const primeiraLicaoBpf = moduloBpf
    ? [...moduloBpf.licoes].sort((a, b) => a.ordem - b.ordem)[0] ?? null
    : null;
  const treinamentoProgresso: TreinamentoProgresso[] =
    moduloBpf && primeiraLicaoBpf
      ? [
          {
            id: 'progresso-demo-bpf-01',
            treinamentoId: moduloBpf.id,
            licaoId: primeiraLicaoBpf.id,
            estabId: null,
            concluidoEm: new Date(now.getTime() - 2 * 86_400_000).toISOString(),
            por: 'RT Demonstração',
          },
        ]
      : [];

  // Onda §75: operação demo — registros FICTÍCIOS de demonstração
  // (nomes inventados, sem dado real): manipulador com ASO vencendo,
  // termômetro calibrado, iscas, fornecedor SISBI genérico, lote de
  // reembalagem rastreável, mock recall feito e contrato recorrente.
  const operacao: OperacaoRegistro[] = [
    {
      id: 'op-demo-manipulador-1', estabId: 'estab-balbinotti', tipo: 'manipulador',
      titulo: 'Manipulador Demonstração 1',
      dados: { funcao: 'Reembalagem', asoValidade: addDaysToISO(now, 12), capacitacaoValidade: addDaysToISO(now, 200), capacitacaoHoras: 16 },
      vencimento: addDaysToISO(now, 12), ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
    {
      id: 'op-demo-instrumento-1', estabId: 'estab-balbinotti', tipo: 'instrumento',
      titulo: 'Termômetro espeto 01 (demonstração)',
      dados: { instrumento: 'Termômetro espeto', identificacao: 'TERM-01', ultimaCalibracao: addDaysToISO(now, -180), certificado: 'CERT-DEMO-001' },
      vencimento: addDaysToISO(now, 185), ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
    {
      id: 'op-demo-isca-1', estabId: 'estab-balbinotti', tipo: 'isca-pragas',
      titulo: 'Isca 01 — depósito (demonstração)',
      dados: { local: 'Depósito de embalagens', tipoArmadilha: 'Porta-isca', ultimaInspecao: addDaysToISO(now, -20), proximaInspecao: addDaysToISO(now, 10), ocorrencia: 'Sem ocorrência' },
      vencimento: addDaysToISO(now, 10), ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
    {
      id: 'op-demo-fornecedor-1', estabId: 'estab-balbinotti', tipo: 'fornecedor',
      titulo: 'Fornecedor de filé SISBI (demonstração)',
      dados: { produto: 'Filé de tilápia congelado simples e glaciado', registroInspecao: 'SISBI (demonstração)', documento: 'Registro no serviço de inspeção', certificadoNumero: 'CERT-DEMO-FORN-001', certificadoEmissor: 'Serviço de inspeção (demonstração)', status: 'homologado' },
      vencimento: addDaysToISO(now, 300), ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
    {
      id: 'op-demo-lote-1', estabId: 'estab-balbinotti', tipo: 'lote',
      titulo: 'Lote DEMO-T-001 — filé de tilápia reembalado',
      dados: { produto: 'Filé de tilápia congelado reembalado 1 kg', codigoLote: 'DEMO-T-001', fornecedorNome: 'Fornecedor de filé SISBI (demonstração)', loteOrigem: 'ORIGEM-DEMO-9', dataProducao: addDaysToISO(now, -5), validade: addDaysToISO(now, 175), quantidade: 400, unidade: 'pacotes', destinos: 'Mercado Demonstração (demonstração)' },
      vencimento: addDaysToISO(now, 175), ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
    {
      id: 'op-demo-mock-1', estabId: 'estab-balbinotti', tipo: 'mock-recall',
      titulo: 'Mock recall demonstração — lote DEMO-T-000',
      dados: { data: addDaysToISO(now, -60), codigoLote: 'DEMO-T-000', quantidadeTotal: 200, quantidadeRecuperada: 200, horaInicio: '09:00', horaFim: '10:10', destinosIdentificados: true, conclusao: 'Demonstração: 100% localizado.' },
      vencimento: null, ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
    // §87 — fila pós demo (fictício): auto com prazo próximo,
    // antimicrobiano em carência e dossiê GRSC parcial.
    {
      id: 'op-demo-auto-1', estabId: 'estab-balbinotti', tipo: 'auto-infracao',
      titulo: 'Auto de infração demonstração — SIM',
      dados: { orgao: 'SIM (demonstração)', numeroAuto: 'DEMO-001/2026', dataRecebimento: addDaysToISO(now, -8), prazoDefesa: addDaysToISO(now, 2), fundamento: 'Fato e fundamento fictícios para demonstração do alerta de prazo.' },
      vencimento: addDaysToISO(now, 2), ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
    {
      id: 'op-demo-antimicrobiano-1', estabId: 'estab-balbinotti', tipo: 'antimicrobiano-lote',
      titulo: 'Lote demonstração em carência',
      dados: { codigoLote: 'DEMO-LOTE-1', produto: 'Produto demonstração', principioAtivo: 'Princípio ativo demonstração', motivo: 'Tratamento registrado (demonstração)', responsavel: 'MV demonstração', dataAplicacao: addDaysToISO(now, -4), dataUltimaAplicacao: addDaysToISO(now, -2), carenciaDias: 21 },
      vencimento: null, ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
    {
      id: 'op-demo-grsc-1', estabId: 'estab-balbinotti', tipo: 'grsc-dossie',
      titulo: 'Granja de reprodutores demonstração — dossiê GRSC',
      dados: { certificadoNumero: 'GRSC-DEMO-001', validadeCertificado: addDaysToISO(now, 60), itens: { certificado: true, biosseguridade: true, art: true, vacinacao: true, antimicrobianos: true, vestiario: true, quarentena: true, 'cerca-acesso': true } },
      vencimento: addDaysToISO(now, 60), ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
    // §89 — APPCC + amostragem demo (fictício).
    {
      id: 'op-demo-appcc-1', estabId: 'estab-balbinotti', tipo: 'estudo-appcc',
      titulo: 'APPCC demonstração — filé de tilápia reembalado',
      dados: { produtoNome: 'Filé de tilápia congelado reembalado 1 kg', jurisdicao: 'SIM (demonstração)', versao: '00', equipe: 'RT + produção (demonstração)', descricaoProduto: 'Filé congelado de fornecedor inspecionado, reembalado.', usoPretendido: 'Cozinhar antes do consumo.', fluxogramaModelo: 'fluxograma-pescado', etapasTexto: 'Recebimento | temperatura fora da faixa | PPRO | | | conferir F04 a cada entrega | | | F04\nArmazenamento congelado | multiplicação microbiana por abuso de temperatura | PCC | limite do PAC do cliente | [preencher: fonte conferida] | F01 entrada/saída | segregar e avaliar lote | calibração dos termômetros | F01', verificacaoPlano: 'Revisão anual e análises de verificação (demonstração).', registrosPlano: 'F01/F04 arquivados (demonstração).' },
      vencimento: addDaysToISO(now, 180), ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
    {
      id: 'op-demo-amostragem-1', estabId: 'estab-balbinotti', tipo: 'plano-amostragem',
      titulo: 'Amostragem demonstração — filé de tilápia congelado',
      dados: { produtoNome: 'Filé de tilápia congelado reembalado 1 kg', categoriaId: '7a', frequencia: 'A definir pela RT (demonstração)', laboratorio: 'Laboratório demonstração', acaoInaceitavel: 'Segregar lote e investigar (demonstração).' },
      vencimento: null, ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
    // §76 — registros diários demo (fictícios): 2 equipamentos (um com
    // limite confirmado, um sem — lançamento nunca sai Conforme), semana
    // de F01 com 1 fora do limite (gera NC proposta na fila), F04 e F05.
    {
      id: 'op-demo-equip-camara', estabId: 'estab-balbinotti', tipo: 'equipamento',
      titulo: 'Câmara de congelados 01 (demonstração)',
      dados: { tipoEquipamento: 'câmara fria', setor: 'Armazenamento', limiteMin: null, limiteMax: -18, limiteMinExclusivo: false, limiteMaxExclusivo: false, fonteLimite: 'RDC ANVISA 216/2004, item 4.8.16 (demonstração — confirmar escopo no cliente real)', limiteConfirmado: true, frequenciaDia: 2, horarioEntrada: '08:00', horarioSaida: '17:00' },
      vencimento: null, ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
    {
      id: 'op-demo-equip-geladeira', estabId: 'estab-balbinotti', tipo: 'equipamento',
      titulo: 'Geladeira de amostras (demonstração)',
      dados: { tipoEquipamento: 'geladeira', setor: 'Laboratório', limiteMin: null, limiteMax: null, fonteLimite: null, limiteConfirmado: false, frequenciaDia: 2, horarioEntrada: '08:00', horarioSaida: '17:00' },
      vencimento: null, ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
    ...[-6, -5, -4, -3, -2, -1, 0].map((offset, i) => ({
      id: `op-demo-f01-${i}`, estabId: 'estab-balbinotti', tipo: 'registro-temperatura' as const,
      titulo: `F01 Câmara de congelados 01 (demonstração)`,
      dados: {
        formulario: 'F01', equipamentoId: 'op-demo-equip-camara',
        equipamentoNome: 'Câmara de congelados 01 (demonstração)', setor: 'Armazenamento',
        data: addDaysToISO(now, offset), hora: '08:00',
        // Dia -2 fora do limite: vira NC proposta na fila (§63).
        valor: offset === -2 ? -11.5 : -19.5,
        responsavel: 'Equipe demonstração',
        limiteMin: null, limiteMax: -18, limiteMinExclusivo: false, limiteMaxExclusivo: false,
        fonteLimite: 'RDC ANVISA 216/2004, item 4.8.16 (demonstração — confirmar escopo no cliente real)',
        limiteConfirmado: true,
        avaliacao: offset === -2 ? 'nao-conforme' : 'conforme',
        acaoCorretiva: offset === -2 ? 'Porta conferida e temperatura remedida (demonstração).' : null,
        observacao: null,
      },
      vencimento: null, ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    })),
    {
      id: 'op-demo-f01-sem-limite', estabId: 'estab-balbinotti', tipo: 'registro-temperatura',
      titulo: 'F01 Geladeira de amostras (demonstração)',
      dados: { formulario: 'F01', equipamentoId: 'op-demo-equip-geladeira', equipamentoNome: 'Geladeira de amostras (demonstração)', setor: 'Laboratório', data: addDaysToISO(now, 0), hora: '08:10', valor: 4.2, responsavel: 'Equipe demonstração', limiteMin: null, limiteMax: null, fonteLimite: null, limiteConfirmado: false, avaliacao: 'sem-limite-confirmado', acaoCorretiva: null, observacao: null },
      vencimento: null, ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
    {
      id: 'op-demo-f04-1', estabId: 'estab-balbinotti', tipo: 'registro-recebimento',
      titulo: 'F04 Filé de tilápia congelado (demonstração)',
      dados: { formulario: 'F04', data: addDaysToISO(now, -1), hora: '09:30', fornecedorNome: 'Fornecedor de filé SISBI (demonstração)', fornecedorId: 'op-demo-fornecedor-1', produto: 'Filé de tilápia congelado simples e glaciado', lote: 'ORIGEM-DEMO-9', validade: addDaysToISO(now, 175), temperaturaChegada: -19, condicoesTransporte: 'Veículo refrigerado, embalagens íntegras (demonstração)', decisao: 'aceito', loteId: 'op-demo-lote-1', responsavel: 'Equipe demonstração', observacao: null },
      vencimento: addDaysToISO(now, 175), ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
    {
      id: 'op-demo-f05-1', estabId: 'estab-balbinotti', tipo: 'registro-higienizacao',
      titulo: 'F05 Bancada de reembalagem (demonstração)',
      dados: { formulario: 'F05', data: addDaysToISO(now, 0), hora: '07:15', areaEquipamento: 'Bancada de reembalagem', produtoSaneante: 'Detergente neutro + sanitizante (demonstração)', concentracao: 'Conforme rótulo (demonstração)', responsavel: 'Equipe demonstração', verificacao: 'conforme', verificadoPor: 'RT demonstração', observacao: null },
      vencimento: null, ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
    {
      // §76 (A12): treinamento ministrado FICTÍCIO (participantes demo,
      // sem CPF) — espelha o formato do curso BPF de pescado, sem
      // nenhum dado pessoal real.
      id: 'op-demo-treinamento-1', estabId: 'estab-balbinotti', tipo: 'treinamento-ministrado',
      titulo: 'Boas Práticas de Fabricação — pescado (demonstração)',
      dados: {
        escopo: 'agroindústria de pescado sob SIM',
        cargaHoraria: 16,
        dataInicio: addDaysToISO(now, 3),
        dataFim: addDaysToISO(now, 4),
        conteudoProgramatico: 'Higiene e saúde do manipulador, instalações, higienização, cadeia do frio, recepção, rastreabilidade e registros (demonstração).',
        participantes: [
          { nome: 'Participante Demonstração 1', funcao: 'Reembalagem' },
          { nome: 'Participante Demonstração 2', funcao: 'Expedição' },
        ],
      },
      vencimento: null, ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
    {
      id: 'op-demo-contrato-1', estabId: 'estab-balbinotti', tipo: 'contrato-recorrente',
      titulo: 'RT mensal — demonstração',
      dados: { tipo: 'receber', descricao: 'Responsabilidade técnica mensal (demonstração)', valor: 1000, diaVencimento: 10, inicio: isoNow.slice(0, 7), fim: null, ativo: true, formaPagamento: 'Pix', obs: 'Contrato de demonstração.' },
      vencimento: null, ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
  ];


  // Onda §76: auditorias demo — FICTÍCIAS e marcadas como demonstração
  // (granja inventada, sem cliente real, sem valor/diaria, sem CPF):
  // 1 externa avícola em plano de ação + 1 interna BPF agendada.
  let seqItemAud = 0;
  const itensAvicola = montarItensAuditoria('avicola', () => `aud-demo-item-${++seqItemAud}`)
    .map((item, i) => ({
      ...item,
      avaliacao: (i < 12 ? 'C' : i === 12 ? 'NC' : i === 13 ? 'OBS' : 'NE') as typeof item.avaliacao,
      evidencia: i === 12 ? 'Demonstração: registro de mortalidade com lacuna de 3 dias no aviário 2.' : null,
    }));
  const dataCampoDemo = addDaysToISO(now, -6);
  const auditorias: Auditoria[] = [
    {
      id: 'aud-demo-avicola-1', estabId: null,
      auditadoNome: 'Granja Avícola Demonstração (fictícia)',
      tipo: 'externa-esquema', esquema: 'Global FS avícola exportação (demonstração)', versaoNorma: 'versão do esquema vigente na data de campo (demonstração)',
      templateId: 'avicola', dataCampo: dataCampoDemo,
      dataRelatorio: addDaysToISO(now, -5),
      local: 'Aviários 1 e 2 (demonstração)', cidade: 'Cidade Demonstração/RS',
      contato: 'Responsável da granja (demonstração)',
      escopo: 'Demonstração: biosseguridade, sanidade, ambiência e rastreabilidade dos aviários 1 e 2.',
      status: 'plano-acao', itens: itensAvicola,
      achados: [
        {
          id: 'aud-demo-achado-1', itemId: itensAvicola[12]?.id ?? null,
          descricao: 'Registro diário de mortalidade com lacuna de 3 dias (demonstração)',
          evidencia: 'Ficha do aviário 2 sem lançamento no período conferido (demonstração).',
          severidade: 'maior',
          acaoCorretiva: 'Reconstituir o registro a partir das fichas de campo e retreinar o responsável (demonstração).',
          responsavel: 'Responsável da granja (demonstração)',
          prazoPlanoAcao: prazoPadraoPlanoAcao('maior', dataCampoDemo),
          status: 'em-andamento', verificacaoEficacia: null, ncProposta: null,
        },
        {
          id: 'aud-demo-achado-2', itemId: itensAvicola[13]?.id ?? null,
          descricao: 'Sinalização de barreiras sanitárias desgastada (demonstração)',
          evidencia: null, severidade: 'observacao',
          acaoCorretiva: 'Substituir as placas (demonstração).',
          responsavel: null,
          prazoPlanoAcao: prazoPadraoPlanoAcao('observacao', dataCampoDemo),
          status: 'aberto', verificacaoEficacia: null, ncProposta: null,
        },
      ],
      ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
    {
      id: 'aud-demo-interna-1', estabId: 'estab-balbinotti',
      auditadoNome: 'Cliente Demonstração — auditoria interna BPF',
      tipo: 'interna-bpf', esquema: 'Auditoria interna BPF (demonstração)', versaoNorma: null,
      templateId: 'pescado-reembalagem', dataCampo: addDaysToISO(now, 4),
      dataRelatorio: addDaysToISO(now, 5),
      local: null, cidade: 'Cidade Demonstração/RS', contato: null,
      escopo: 'Demonstração: BPF da reembalagem, câmaras frias e rastreabilidade.',
      status: 'agendada',
      itens: montarItensAuditoria('pescado-reembalagem', () => `aud-demo-item-${++seqItemAud}`),
      achados: [], ativo: true, criadoEm: createdPast, atualizadoEm: isoNow,
    },
  ];

  return {
    estab,
    anexos,
    checklist,
    revisoes,
    checklistSetor,
    // Onda §63: a fila do "Anexe" e o log sombra nascem VAZIOS no demo
    // — mesmo precedente da fila de revisão (auditoria de UX, A7): uma
    // pendência fictícia sem arquivo real não pertence à fila de
    // trabalho da RT. Arquivo de verdade entra pelo próprio Anexe.
    recebidos: [],
    acoes: [],
    visitas,
    exigencias,
    respostas,
    financeiro,
    agenda,
    rotinas,
    tempo,
    contadorRecibos: 1,
    modelos,
    docs,
    versoes,
    casos,
    arts,
    pacs,
    insumos,
    produtos,
    produtoInsumos,
    // Onda §60: o catálogo é referência estática — o mesmo array
    // gerado vai para o Supabase (migração 028) e para o demo.
    produtosPadrao: DEMO_PRODUTOS_PADRAO,
    perigos: DEMO_PERIGOS,
    // Onda 3C: seed VAZIO de rótulos — a tela calcula sob demanda;
    // NUNCA semear rótulo pronto.
    rotulos: [],
    precos,
    monitor,
    verificacoes,
    portfolio,
    treinamentos,
    treinamentoProgresso,
    operacao,
    auditorias,
  };
}
