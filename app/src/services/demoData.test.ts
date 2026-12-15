import test from 'node:test';
import assert from 'node:assert/strict';

import { createDemoSeedData } from './demoData';
import { calcularValorTempoDePremissas } from './financeiroLogic';
import { etiquetaFonteNutricional } from './rotulagemLogic';
import {
  exigeLinkParaResultado,
  formatarNomeNorma,
  montarVerificacaoJob,
  statusFontePorNorma,
} from './legislacaoLogic';
import { rotuloChecklistSetor } from '../utils/catDocs';
import { matchesAccentInsensitive } from '../utils/search';

// Seed demo — sincronizado com o banco real (migração 009) e com as
// regras do CONTRATO §3. Se um destes testes quebrar, o seed divergiu
// do real ou passou a ensinar um comportamento que o próprio sistema
// proíbe — corrigir o seed, não o teste.

test('seed demo: monitor inclui a RDC 727/2022 como no banco real (migração 009)', () => {
  const seed = createDemoSeedData();
  const rdc727 = seed.monitor.find((m) => m.norma === 'rdc-anvisa-727-2022');
  assert.ok(rdc727, 'RDC 727/2022 ausente do seed demo do monitor');
  assert.equal(
    rdc727.urlFonte,
    'https://www.in.gov.br/en/web/dou/-/resolucao-rdc-n-727-de-1-de-julho-de-2022-413249279',
    'urlFonte da RDC 727/2022 deve ser o link oficial do DOU (migração 009)'
  );
  // Onda 3 (13/12/2026): conferida em fonte oficial (DOU) e já
  // vigente no banco real (migração 018) — demo alinhado.
  assert.equal(rdc727.status, 'vigente');
  assert.equal(rdc727.verificadaEm, '2026-12-13');
  // Sem verificação registrada no seed → fonte 'sem_verificacao',
  // coerente com o calculado a partir do log (legislacaoLogic.ts).
  assert.equal(rdc727.statusFonte, 'sem_verificacao');
  assert.equal(rdc727.ultimaTentativa, null);
  assert.equal(
    statusFontePorNorma(rdc727, seed.verificacoes, new Date()),
    'sem_verificacao'
  );
});

test('seed demo: nenhuma verificação com resultado falha/mudanca sem link (CONTRATO §3 regra 9)', () => {
  const seed = createDemoSeedData();
  for (const v of seed.verificacoes) {
    if (exigeLinkParaResultado(v.resultado)) {
      assert.ok(
        typeof v.link === 'string' && v.link.trim().length > 0,
        `verificação ${v.id} (${v.norma}) tem resultado '${v.resultado}' sem link da fonte oficial`
      );
      // O link tem que ser uma URL válida da fonte oficial, não um
      // texto qualquer: é o que o job diário grava e o que a tela de
      // Legislação exibe como evidência.
      assert.match(
        v.link,
        /^https?:\/\/\S+$/,
        `verificação ${v.id} (${v.norma}) tem resultado '${v.resultado}' com link inválido: ${v.link}`
      );
    }
    // A regra validada pelo mesmo caminho que o job diário usa: se o
    // seed passasse por montarVerificacaoJob, não poderia lançar erro.
    assert.doesNotThrow(() =>
      montarVerificacaoJob({
        norma: v.norma,
        resultado: v.resultado,
        detalhe: v.detalhe,
        link: v.link,
        por: v.por,
      })
    );
  }
});

test('seed demo §65: falha demo da Portaria 1.712 saiu (DOU localizado, norma vigente)', () => {
  const seed = createDemoSeedData();
  // A verif-demo-002 ('falha' da Portaria 1.712/2026) existia porque o
  // link do DOU não tinha sido localizado. As migrações 018/020 já
  // registravam URL do DOU + vigente; a onda §65 alinhou a demo e
  // removeu a falha fictícia. Resta a verificação 'sem_mudanca'.
  assert.equal(
    seed.verificacoes.find((v) => v.id === 'verif-demo-002'),
    undefined
  );
  assert.ok(seed.verificacoes.some((v) => v.resultado === 'sem_mudanca'));
});

test('seed demo: cidade da Pescados Balbinotti é Rio dos Índios/RS', () => {
  const seed = createDemoSeedData();
  const balbinotti = seed.estab.find((e) => e.id === 'estab-balbinotti');
  assert.ok(balbinotti, 'estab-balbinotti ausente do seed demo');
  assert.equal(balbinotti.nome, 'Pescados Balbinotti');
  // Cliente real da Quali AC em Rio dos Índios/RS (onde fica o SIM
  // citado no sistema). Antes estava 'Frederico Westphalen/RS'.
  assert.equal(balbinotti.cidade, 'Rio dos Índios/RS');
});

test('seed demo: outros clientes demo mantêm suas cidades (só a Balbinotti mudou)', () => {
  const seed = createDemoSeedData();
  const graoDourado = seed.estab.find((e) => e.id === 'estab-grao-dourado');
  assert.ok(graoDourado, 'estab-grao-dourado ausente do seed demo');
  // Padaria Artesanal Grão Dourado continua em Frederico Westphalen/RS.
  assert.equal(graoDourado.cidade, 'Frederico Westphalen/RS');
});

test('seed demo: produto Linguiça pertence ao Frigorífico Exemplo, não à Balbinotti (F29)', () => {
  const seed = createDemoSeedData();
  // Cliente fictício criado só para a ficha demo (F29): a linguiça
  // pertencia à Pescados Balbinotti, indústria de pescado.
  const frigorifico = seed.estab.find((e) => e.id === 'estab-frigorifico-exemplo');
  assert.ok(frigorifico, 'estab-frigorifico-exemplo ausente do seed demo');
  assert.equal(frigorifico.nome, 'Frigorífico Exemplo');
  assert.equal(frigorifico.situacao, 'Ativo');
  assert.equal(frigorifico.arquivado, false);
  const linguica = seed.produtos.find((p) => p.id === 'produto-demo-linguica');
  assert.ok(linguica, 'produto-demo-linguica ausente do seed demo');
  assert.equal(linguica.estabId, 'estab-frigorifico-exemplo');
  // A Balbinotti fica sem nenhum produto — nada de embutido no
  // cliente de pescado.
  assert.equal(
    seed.produtos.filter((p) => p.estabId === 'estab-balbinotti').length,
    0,
    'a Balbinotti não pode ter produtos no seed demo'
  );
});

test('seed demo: receita de referência não mudou com a troca de cliente (F29)', () => {
  const seed = createDemoSeedData();
  const linguica = seed.produtos.find((p) => p.id === 'produto-demo-linguica');
  assert.ok(linguica, 'produto-demo-linguica ausente do seed demo');
  // Caso fixo do §29: custo R$ 25,50, preço R$ 38,90 (custoProdutoLogic
  // cobre o preço a partir do custo; aqui trava o custo no seed).
  const insumosPorId = new Map(seed.insumos.map((i) => [i.id, i]));
  const custoTotal = seed.produtoInsumos
    .filter((pi) => pi.produtoId === linguica.id)
    .reduce((acc, pi) => {
      const insumo = insumosPorId.get(pi.insumoId);
      assert.ok(insumo, `insumo ${pi.insumoId} da ficha ausente do seed demo`);
      return acc + pi.quantidadeBruta * insumo.custoUnitario;
    }, 0);
  assert.equal(Math.round(custoTotal * 100) / 100, 25.5);
  assert.equal(linguica.rendimento, 998);
  assert.equal(linguica.linguicaSubtipo, 'frescal');
});

test('seed demo: pimenta-do-reino tem dados TBCA 7.3 e exibe o selo da fonte (w2 + Rodada 7)', () => {
  const seed = createDemoSeedData();
  // A pimenta era ausente na TACO (12 nutrientes null) e o W2 criou o
  // "Sem dados nutricionais" para esse caso. A Rodada 7 (§49) preencheu
  // os valores pela TBCA 7.3 (BRC0797B, grão) — o achado W2-N4 está
  // resolvido nos dados, e a pimenta volta a exibir o selo da fonte.
  // O caso "sem dados" segue travado no teste do helper
  // (rotulagemLogic.test.ts, com fixture sintética de 12 nulls).
  const pimenta = seed.insumos.find((i) => i.id === 'insumo-demo-pimenta');
  assert.ok(pimenta, 'insumo-demo-pimenta ausente do seed demo');
  assert.equal(pimenta.fonteNutricional, 'tbca');
  assert.equal(pimenta.fonteDetalhe, 'TBCA 7.3 (USP/FoRC, 2025)');
  assert.ok(
    pimenta.nutricao &&
      Object.values(pimenta.nutricao).some((v) => v !== null),
    'a pimenta do seed demo deve ter dados nutricionais (TBCA 7.3)'
  );
  assert.equal(
    etiquetaFonteNutricional(pimenta),
    'TBCA/USP — TBCA 7.3 (USP/FoRC, 2025)'
  );
  const pernil = seed.insumos.find((i) => i.id === 'insumo-demo-pernil');
  assert.ok(pernil, 'insumo-demo-pernil ausente do seed demo');
  assert.equal(
    etiquetaFonteNutricional(pernil),
    'TACO/UNICAMP — TACO 4ª ed. 2011'
  );
});

test('seed demo: toda verificação referencia uma norma presente no monitor', () => {
  const seed = createDemoSeedData();
  const normas = new Set(seed.monitor.map((m) => m.norma));
  assert.equal(
    new Set(seed.monitor.map((m) => m.id)).size,
    seed.monitor.length,
    'ids duplicados no monitor do seed demo'
  );
  assert.equal(normas.size, seed.monitor.length, 'slugs duplicados no monitor do seed demo');
  for (const v of seed.verificacoes) {
    assert.ok(
      normas.has(v.norma),
      `verificação ${v.id} referencia norma '${v.norma}' ausente do monitor do seed demo`
    );
  }
});

test('seed demo §65/§103: posturas FW vigente (CESPRO consolidado), alteradoras a conferir + 1.712 vigente', () => {
  const seed = createDemoSeedData();
  const porSlug = new Map(seed.monitor.map((m) => [m.norma, m]));
  const posturas = porSlug.get(
    'lei-complementar-municipal-frederico-westphalen-018-2025'
  );
  assert.ok(posturas, 'Código de Posturas de FW ausente do monitor demo');
  assert.equal(posturas.status, 'vigente');
  assert.equal(posturas.verificadaEm, '2026-12-12');
  assert.match(posturas.urlFonte ?? '', /cespro\.com\.br/);
  for (const slug of [
    'lei-complementar-municipal-frederico-westphalen-019-2025',
    'lei-complementar-municipal-frederico-westphalen-024-2026',
    'lei-municipal-frederico-westphalen-4468-2017',
  ]) {
    assert.equal(porSlug.get(slug)?.status, 'a conferir', slug);
  }
  const portaria = porSlug.get('portaria-sda-mapa-1712-2026');
  assert.equal(portaria?.status, 'vigente');
  assert.match(portaria?.urlFonte ?? '', /in\.gov\.br/);
});

test('seed demo: exigências/respostas da RNC 001/2026 são anonimizadas (sem identificadores nos campos de conteúdo)', () => {
  const seed = createDemoSeedData();
  // Identificadores de todos os clientes demo: nome, razão, CNPJ, endereço,
  // responsável e contato. O vínculo com o cliente fica só no estabId
  // (chave interna, sem significado fora do banco — mesma regra do payload
  // do webapp). Os campos de CONTEÚDO da exigência/resposta não podem
  // trazer nenhum deles.
  const identificadores = seed.estab.flatMap((e) => [
    e.nome,
    e.razao,
    e.cnpj,
    e.endereco,
    e.responsavel,
    e.contato,
  ]);
  const conteudoExigencia = (e: (typeof seed.exigencias)[number]) =>
    [e.titulo, e.numero, e.textoExtraido, e.obs, e.arquivoNome].join('\n');
  const conteudoResposta = (r: (typeof seed.respostas)[number]) =>
    [r.minuta, r.normasCitadas, r.planoAcao, r.obs].join('\n');

  assert.ok(seed.exigencias.length > 0, 'seed demo sem exigências');
  for (const e of seed.exigencias) {
    for (const id of identificadores) {
      if (!id) continue;
      assert.ok(
        !conteudoExigencia(e).includes(id),
        `exigência ${e.id} traz o identificador '${id}' em campo de conteúdo`
      );
    }
  }
  for (const r of seed.respostas) {
    for (const id of identificadores) {
      if (!id) continue;
      assert.ok(
        !conteudoResposta(r).includes(id),
        `resposta ${r.id} traz o identificador '${id}' em campo de conteúdo`
      );
    }
  }

  // A minuta demo usa o placeholder de código do cliente, nunca o nome
  const rnc = seed.respostas.find((r) => r.exigenciaId === 'exig-demo-001');
  assert.ok(rnc, 'resposta demo da RNC 001/2026 ausente do seed');
  assert.ok(rnc.minuta.includes('[CÓDIGO]'), 'minuta demo deve usar o placeholder [CÓDIGO]');
  // Estado do fluxo na demonstração: rascunho, sem aprovação nem envio
  assert.equal(rnc.status, 'rascunho');
  assert.equal(rnc.aprovadoPor, null);
  assert.equal(rnc.aprovadoEm, null);
  assert.equal(rnc.enviadoEm, null);
});

test('seed demo: nenhum anexo ASO é referenciado por exigência (ASO nunca entra no fluxo de minuta)', () => {
  const seed = createDemoSeedData();
  const asoAssetIds = new Set(
    seed.anexos
      .filter((a) => /(?:^|[^a-z0-9])aso(?:[^a-z0-9]|$)/i.test(a.nome))
      .map((a) => a.assetId)
  );
  assert.ok(asoAssetIds.size > 0, 'seed demo sem anexo ASO para validar a separação');
  for (const e of seed.exigencias) {
    assert.ok(
      !e.arquivoAssetId || !asoAssetIds.has(e.arquivoAssetId),
      `exigência ${e.id} referencia o arquivo de um ASO (${e.arquivoAssetId})`
    );
    assert.ok(
      !/(?:^|[^a-z0-9])aso(?:[^a-z0-9]|$)/i.test(e.arquivoNome ?? ''),
      `exigência ${e.id} tem arquivo com nome de ASO (${e.arquivoNome})`
    );
  }
});

test('seed demo: valores de tempo calculados das premissas (decisão §52)', () => {
  const seed = createDemoSeedData();
  const premissas = seed.precos.find((p) => p.tipo === 'premissas');
  assert.ok(premissas, 'premissas de serviços ausentes do seed demo');
  assert.equal(premissas.hora, 150);
  assert.equal(premissas.km, 1.2);
  assert.ok(seed.tempo.length > 0, 'seed demo sem registros de tempo');
  for (const t of seed.tempo) {
    assert.equal(
      t.valor,
      calcularValorTempoDePremissas(t.horas, t.km, premissas),
      `registro de tempo ${t.id} (${t.horas} h + ${t.km} km) tem valor R$ ${t.valor}, ` +
        'divergente do calculado das premissas'
    );
  }
});

test('seed demo: monitor inclui as 9 normas municipais do SIM (migração 019)', () => {
  const seed = createDemoSeedData();
  const esperadas = [
    {
      norma: 'lei-municipal-rio-dos-indios-1132-2017',
      urlFonte:
        'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7819&cdDiploma=20171132&NroLei=1.132&Word=1132&Word2=',
      nomeLegivel: 'Lei Municipal nº 1.132/2017 (Rio dos Índios/RS)',
      status: 'vigente',
    },
    {
      norma: 'decreto-municipal-rio-dos-indios-028-2024',
      urlFonte:
        'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7819&cdDiploma=202400028&NroLei=028&Word=28&Word2=',
      nomeLegivel: 'Decreto Municipal nº 028/2024 (Rio dos Índios/RS)',
      status: 'vigente',
    },
    {
      norma: 'lei-municipal-frederico-westphalen-4170-2015',
      urlFonte:
        'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7527&cdDiploma=20154170&NroLei=4.170&Word=0&Word2=',
      nomeLegivel: 'Lei Municipal nº 4.170/2015 (Frederico Westphalen/RS)',
      status: 'vigente',
    },
    {
      norma: 'decreto-municipal-frederico-westphalen-020-2023',
      urlFonte:
        'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7527&cdDiploma=202300020&NroLei=020&Word=0&Word2=',
      nomeLegivel: 'Decreto Municipal nº 020/2023 (Frederico Westphalen/RS)',
      status: 'vigente',
    },
    {
      norma: 'decreto-municipal-frederico-westphalen-124-2024',
      urlFonte:
        'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7527&cdDiploma=202400124&NroLei=124',
      nomeLegivel: 'Decreto Municipal nº 124/2024 (Frederico Westphalen/RS)',
      status: 'vigente',
    },
    {
      norma: 'lei-municipal-rio-dos-indios-1020-2014',
      urlFonte:
        'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7819&cdDiploma=20141020&NroLei=1.020',
      nomeLegivel: 'Lei Municipal nº 1.020/2014 (Rio dos Índios/RS)',
      status: 'revogada',
    },
    {
      norma: 'lei-municipal-rio-dos-indios-823-2009',
      urlFonte:
        'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7819&cdDiploma=20090823&NroLei=823',
      nomeLegivel: 'Lei Municipal nº 823/2009 (Rio dos Índios/RS)',
      status: 'revogada',
    },
    {
      norma: 'lei-municipal-frederico-westphalen-1996-1995',
      urlFonte:
        'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7527&cdDiploma=19951996&NroLei=1.996',
      nomeLegivel: 'Lei Municipal nº 1.996/1995 (Frederico Westphalen/RS)',
      status: 'revogada',
    },
    {
      norma: 'decreto-municipal-frederico-westphalen-062-2015',
      urlFonte:
        'https://cespro.com.br/visualizarDiploma.php?cdMunicipio=7527&cdDiploma=201500062&NroLei=062',
      nomeLegivel: 'Decreto Municipal nº 062/2015 (Frederico Westphalen/RS)',
      status: 'revogada',
    },
  ];
  for (const item of esperadas) {
    const encontrada = seed.monitor.find((m) => m.norma === item.norma);
    assert.ok(encontrada, `norma municipal ${item.norma} ausente do seed demo`);
    assert.equal(encontrada.urlFonte, item.urlFonte);
    assert.equal(encontrada.status, item.status);
    assert.equal(encontrada.statusFonte, 'sem_verificacao');
    assert.equal(formatarNomeNorma(encontrada.norma), item.nomeLegivel);
  }
  // §77: IN MAPA 113/2020 também casa '1.132' — restringir às municipais.
  const busca1132 = seed.monitor.filter(
    (n) =>
      n.norma.includes('municipal') &&
      matchesAccentInsensitive('1.132', [n.norma, formatarNomeNorma(n.norma)])
  );
  assert.equal(busca1132.length, 1);
  assert.equal(busca1132[0].norma, 'lei-municipal-rio-dos-indios-1132-2017');
});

test('seed demo: checklistSetor inclui os 7 extras do SIM de Rio dos Índios como a_conferir (migração 021)', () => {
  const seed = createDemoSeedData();
  const chavesEsperadas = [
    'sim_ri_documentos_projeto',
    'sim_ri_programas_autocontrole',
    'sim_ri_cronograma_analises',
    'sim_ri_cloro_residual_diario',
    'sim_ri_rastreabilidade_recall',
    'sim_ri_registro_diario',
    'sim_ri_renovacao_anual',
  ];
  const extrasRi = seed.checklistSetor.filter((e) =>
    e.checklistKey.startsWith('sim_ri_')
  );
  assert.equal(extrasRi.length, 7);
  for (const chave of chavesEsperadas) {
    const extra = extrasRi.find((e) => e.checklistKey === chave);
    assert.ok(extra, `extra ${chave} ausente do seed demo`);
    assert.equal(extra.segmento, 'SIM — Rio dos Índios/RS');
    assert.equal(extra.normaSlug, 'decreto-municipal-rio-dos-indios-028-2024');
    assert.equal(extra.status, 'a_conferir');
    assert.notEqual(
      rotuloChecklistSetor(extra.checklistKey),
      extra.checklistKey,
      `extra ${chave} deve ter rótulo legível`
    );
  }
});

test('seed demo: checklistSetor inclui os 7 extras do SIM de Frederico Westphalen como a_conferir (migração 022)', () => {
  const seed = createDemoSeedData();
  const chavesEsperadas = [
    'sim_fw_documentos_projeto',
    'sim_fw_programas_autocontrole',
    'sim_fw_cronograma_analises',
    'sim_fw_cloro_residual_diario',
    'sim_fw_rastreabilidade_recall',
    'sim_fw_registro_diario',
    'sim_fw_renovacao_anual',
  ];
  const extrasFw = seed.checklistSetor.filter((e) =>
    e.checklistKey.startsWith('sim_fw_')
  );
  assert.equal(extrasFw.length, 7);
  for (const chave of chavesEsperadas) {
    const extra = extrasFw.find((e) => e.checklistKey === chave);
    assert.ok(extra, `extra ${chave} ausente do seed demo`);
    assert.equal(extra.segmento, 'SIM — Frederico Westphalen/RS');
    assert.equal(
      extra.normaSlug,
      'decreto-municipal-frederico-westphalen-020-2023'
    );
    assert.equal(extra.status, 'a_conferir');
    assert.notEqual(
      rotuloChecklistSetor(extra.checklistKey),
      extra.checklistKey,
      `extra ${chave} deve ter rótulo legível`
    );
  }
});

test('seed demo: checklistSetor inclui os 2 extras de indústria de alimentos (POA) como a_conferir (migração 023)', () => {
  const seed = createDemoSeedData();
  const chavesEsperadas = ['plano_appcc', 'ppho_pso'];
  const extrasPoa = seed.checklistSetor.filter(
    (e) => e.segmento === 'Indústria de alimentos (POA)'
  );
  assert.equal(extrasPoa.length, 2);
  for (const chave of chavesEsperadas) {
    const extra = extrasPoa.find((e) => e.checklistKey === chave);
    assert.ok(extra, `extra ${chave} ausente do seed demo`);
    assert.equal(extra.normaSlug, 'rdc-anvisa-275-2002');
    assert.equal(extra.status, 'a_conferir');
    assert.notEqual(
      rotuloChecklistSetor(extra.checklistKey),
      extra.checklistKey,
      `extra ${chave} deve ter rótulo legível`
    );
  }
});

test('seed demo: checklistSetor tem 16 extras (7 RI + 7 FW + 2 POA) com ids únicos', () => {
  const seed = createDemoSeedData();
  assert.equal(seed.checklistSetor.length, 16);
  assert.equal(
    new Set(seed.checklistSetor.map((e) => e.id)).size,
    16,
    'ids duplicados em checklistSetor do seed demo'
  );
});
