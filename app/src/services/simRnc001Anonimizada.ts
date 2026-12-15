// ============================================================================
// Módulo SIM — fixture ANONIMIZADA da RNC 001/2026 (teste do fluxo-sim.md §4)
//
// Reescrita a partir da exigência real, SEM nenhum identificador de cliente:
// nenhum nome, razão social, CNPJ ou endereço — só o código
// "Cliente A — pescado, Rio dos Índios/RS". Datas, número do documento,
// itens, prazo e base legal são os do documento original (dado público do
// processo de inspeção, não dado identificável).
//
// A estrutura da RESPOSTA REAL também está aqui, anonimizada: item "c"
// resolvido; itens "a" e "b" com pedido de prorrogação de 60 dias. A
// JUSTIFICATIVA da prorrogação (transição para Unidade de Beneficiamento,
// planta As Built) é CONTEXTO DA RT — não vem do documento da exigência
// e, por isso, NÃO entra na minuta como fato: a minuta escreve
// "contexto do estabelecimento a confirmar pela RT" e lista a
// justificativa em "PONTOS A CONFERIR PELA RT" (ver simMinutaLogic.ts).
// ============================================================================

export interface ItemExigenciaRnc {
  letra: 'a' | 'b' | 'c';
  descricao: string;
}

export interface RespostaRealAnonimizada {
  /** Data da resposta real da RT (13/07/2026). */
  dataResposta: string;
  itemResolvido: {
    letra: 'c';
    descricao: string;
    acao: string;
    evidencia: string;
  };
  itensComPrazo: Array<{
    letra: 'a' | 'b';
    descricao: string;
    motivoPrazo: string;
  }>;
  prazoSolicitadoDias: number;
  prorrogavelPorIgualPeriodo: boolean;
  /**
   * Justificativa da prorrogação. `origem: 'contexto-da-rt'` significa:
   * NÃO consta do documento da exigência; só a RT sabe. A minuta NUNCA
   * deve afirmá-la como fato — ver `instrucaoMinuta`.
   */
  justificativaProrrogacao: {
    origem: 'contexto-da-rt';
    descricao: string;
    instrucaoMinuta: string;
  };
}

export interface Rnc001Anonimizada {
  numero: string;
  data: string;
  origem: string;
  clienteCodigo: string;
  setor: string;
  prazoDevolucao: string;
  /** Normas citadas na exigência — SEM número de artigo (o documento não traz). */
  baseLegal: string[];
  itens: ItemExigenciaRnc[];
  textoExigenciaAnonimizado: string;
  respostaRealAnonimizada: RespostaRealAnonimizada;
}

export const RNC001_ANONIMIZADA: Rnc001Anonimizada = {
  numero: 'RNC nº 001/2026',
  data: '06/07/2026',
  origem: 'SIM',
  clienteCodigo: 'Cliente A — pescado, Rio dos Índios/RS',
  setor: 'pescado',
  prazoDevolucao: '5 dias úteis',
  baseLegal: ['Lei Municipal nº 1.132/2017', 'Decreto Municipal nº 028/2024'],
  itens: [
    {
      letra: 'a',
      descricao: 'Piso da sala de embalagem com lajotas quebradas.',
    },
    {
      letra: 'b',
      descricao: 'Porta de expedição com pontos oxidados.',
    },
    {
      letra: 'c',
      descricao:
        'Pia de higienização sem cartaz ilustrativo na barreira sanitária.',
    },
  ],
  textoExigenciaAnonimizado: [
    'RELATÓRIO DE NÃO CONFORMIDADE — RNC nº 001/2026.',
    'Data: 06/07/2026.',
    'Estabelecimento: Cliente A — pescado, Rio dos Índios/RS.',
    'Órgão: Serviço de Inspeção Municipal (SIM).',
    'Durante vistoria foram constatadas as seguintes não conformidades:',
    'a) piso da sala de embalagem com lajotas quebradas;',
    'b) porta de expedição com pontos oxidados;',
    'c) pia de higienização sem cartaz ilustrativo na barreira sanitária.',
    'Prazo para devolução da resposta: 5 dias úteis.',
    'Base legal: Lei Municipal nº 1.132/2017 e Decreto Municipal nº 028/2024.',
  ].join('\n'),
  respostaRealAnonimizada: {
    dataResposta: '13/07/2026',
    itemResolvido: {
      letra: 'c',
      descricao:
        'Pia de higienização sem cartaz ilustrativo na barreira sanitária.',
      acao:
        'Cartaz ilustrativo impresso e afixado em local visível na barreira sanitária, junto à pia de higienização.',
      evidencia: 'Foto do cartaz afixado (a anexar).',
    },
    itensComPrazo: [
      {
        letra: 'a',
        descricao: 'Piso da sala de embalagem com lajotas quebradas.',
        motivoPrazo:
          'Adequação exige contratação de mão de obra e execução de obra, não concluível no prazo de devolução de 5 dias úteis.',
      },
      {
        letra: 'b',
        descricao: 'Porta de expedição com pontos oxidados.',
        motivoPrazo:
          'Adequação exige contratação de mão de obra e execução de manutenção, não concluível no prazo de devolução de 5 dias úteis.',
      },
    ],
    prazoSolicitadoDias: 60,
    prorrogavelPorIgualPeriodo: true,
    justificativaProrrogacao: {
      origem: 'contexto-da-rt',
      descricao:
        'O estabelecimento estava em transição para Unidade de Beneficiamento, com planta baixa As Built ("como construído"), isolando a área de abate.',
      instrucaoMinuta:
        'A minuta deve escrever "contexto do estabelecimento a confirmar pela RT" em vez de afirmar a transição como fato: a justificativa não vem do documento da exigência.',
    },
  },
};
