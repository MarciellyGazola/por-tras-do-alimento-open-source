import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BLOCOS_PORTFOLIO,
  QUALIFICACOES,
  SERVICOS_BASE,
  agregarSegmentos,
  alternarBloco,
  montarPortfolio,
  montarServicos,
  moverBloco,
  normalizarPreferencias,
  portfolioComoTexto,
  preferenciasPadrao,
  type FontesPortfolio,
} from './portfolioLogic';
import type { PortfolioItem } from '../types/domain';

// Onda §69 — sistema de portfólio automático. Trava a regra 5 do
// contrato (sem nome de cliente, sem preço, "relatório" nunca
// "painel", "/mês"), os termos proibidos, a ausência de certificação
// inventada (APPCC/HACCP formal, auditor líder) e que o portfólio
// nasce montado mesmo sem nenhum item manual.

function itemManual(parcial: Partial<PortfolioItem>): PortfolioItem {
  return {
    id: 'manual-1',
    titulo: 'Item manual',
    descricao: null,
    area: null,
    ordem: 1,
    visivel: true,
    criadoEm: '2026-12-11T00:00:00.000Z',
    atualizadoEm: '2026-12-11T00:00:00.000Z',
    ...parcial,
  };
}

function fontes(parcial: Partial<FontesPortfolio> = {}): FontesPortfolio {
  return {
    precos: [],
    itensManuais: [],
    segmentos: [],
    totalVisitas: 0,
    totalTreinamentosModulos: 0,
    totalTreinamentosLicoes: 0,
    totalPerigos: 0,
    totalPerigosComLimite: 0,
    totalNormasMonitoradas: 0,
    totalProdutosPadrao: 0,
    demo: false,
    ...parcial,
  };
}

test('§69: portfólio nasce montado sem nenhum preenchimento manual', () => {
  const montado = montarPortfolio(fontes());
  assert.equal(montado.perfil.nome, 'Marcielly Borba Gazola');
  assert.equal(montado.perfil.registro, 'CRMV-RS 25629');
  assert.deepEqual(
    montado.servicos.map((s) => s.titulo),
    SERVICOS_BASE.map((s) => s.titulo)
  );
  assert.equal(montado.qualificacoes.totalCertificados, 119);
  assert.equal(montado.qualificacoes.totalHoras, 2229);
  assert.ok(montado.experiencia.areas.length >= 5);
  assert.ok(montado.diferenciais.itens.length >= 1);
});

test('§69: qualificações somam 119 e nenhum destaque inventa certificação', () => {
  const soma = QUALIFICACOES.grupos.reduce((s, g) => s + g.certificados, 0);
  assert.equal(soma, QUALIFICACOES.totalCertificados);
  const texto = portfolioComoTexto(montarPortfolio(fontes()));
  assert.doesNotMatch(texto, /APPCC|HACCP/i);
  assert.doesNotMatch(texto, /auditor(a)? líder/i);
  assert.doesNotMatch(texto, /ISO 22000|FSSC|BRCGS|IFS/i);
  // ISO 11133 é 1h30 no certificado — nunca 120h.
  assert.match(texto, /ISO 11133:2015 \(OPAS\/OMS, 1h30\)/);
  assert.doesNotMatch(texto, /120h/);
});

test('§69: idiomas honestos — italiano e francês básicos', () => {
  const montado = montarPortfolio(fontes());
  const porIdioma = Object.fromEntries(
    montado.perfil.idiomas.map((i) => [i.idioma, i.nivel])
  );
  assert.equal(porIdioma['Inglês'], 'avançado');
  assert.equal(porIdioma['Espanhol'], 'intermediário');
  assert.equal(porIdioma['Italiano'], 'básico');
  assert.equal(porIdioma['Francês'], 'básico');
});

test('§69: serviços vêm da lista interna sem nenhum valor', () => {
  const servicos = montarServicos(
    [
      { nome: 'Diagnóstico sanitário', pacote: 'Diagnóstico', entrega: 'Relatório com prazos' },
      { nome: '  ', pacote: null, entrega: null },
      { nome: null, pacote: 'X', entrega: 'Y' },
    ],
    []
  );
  assert.deepEqual(servicos, [
    { titulo: 'Diagnóstico sanitário', descricao: 'Relatório com prazos', area: 'Diagnóstico' },
  ]);
});

test('§69: item manual visível vem primeiro, oculto não entra, sem duplicar', () => {
  const servicos = montarServicos(
    [{ nome: 'Diagnóstico sanitário', pacote: 'Diagnóstico', entrega: 'da lista interna' }],
    [
      itemManual({ id: 'a', titulo: 'Serviço aprovado por ela', ordem: 2 }),
      itemManual({ id: 'b', titulo: 'diagnostico sanitario', ordem: 1, descricao: 'versão dela' }),
      itemManual({ id: 'c', titulo: 'Oculto', ordem: 0, visivel: false }),
    ]
  );
  assert.deepEqual(
    servicos.map((s) => s.titulo),
    ['diagnostico sanitario', 'Serviço aprovado por ela']
  );
  assert.equal(servicos[0].descricao, 'versão dela');
});

test('§69: segmentos agregados sem nome de cliente', () => {
  const agregados = agregarSegmentos([
    'Agroindústria de Pescados (SIM)',
    'Mercado / varejo',
    'Agroindústria de Pescados (SIM)',
    null,
    '  ',
  ]);
  assert.deepEqual(agregados, [
    { segmento: 'Agroindústria de Pescados (SIM)', estabelecimentos: 2 },
    { segmento: 'Mercado / varejo', estabelecimentos: 1 },
  ]);
});

test('§69: diferenciais só com número real da fonte; zero some', () => {
  const semDados = montarPortfolio(fontes());
  assert.equal(semDados.diferenciais.itens.length, 1);
  assert.doesNotMatch(semDados.diferenciais.itens.join(' '), /\d+ fichas/);

  const comDados = montarPortfolio(
    fontes({
      totalPerigos: 89,
      totalPerigosComLimite: 49,
      totalNormasMonitoradas: 241,
      totalProdutosPadrao: 173,
      totalTreinamentosModulos: 7,
      totalTreinamentosLicoes: 36,
    })
  );
  const texto = comDados.diferenciais.itens.join('\n');
  assert.match(texto, /89 fichas, 49 com limite legal/);
  assert.match(texto, /241 normas/);
  assert.match(texto, /173 produtos padrão/);
  assert.match(texto, /7 módulos, 36 lições/);
});

test('§69: regra 5 do contrato e termos proibidos nunca aparecem', () => {
  const montado = montarPortfolio(
    fontes({
      precos: [
        { nome: 'Responsabilidade técnica mensal', pacote: 'Rotina mensal', entrega: 'Visita e relatório' },
      ],
      segmentos: ['Mercado / varejo'],
      totalVisitas: 12,
      totalPerigos: 89,
      totalPerigosComLimite: 49,
      demo: true,
    })
  );
  const texto = portfolioComoTexto(montado);
  assert.doesNotMatch(texto, /painel/i);
  assert.doesNotMatch(texto, /R\$/);
  assert.doesNotMatch(texto, /Medicina Veterinária Integrativa/i);
  assert.doesNotMatch(texto, /Atendimento Domiciliar e Itinerante/i);
  assert.doesNotMatch(texto, /Quali AC/);
  assert.doesNotMatch(texto, /\d{3}\.\d{3}\.\d{3}-\d{2}/); // CPF
  assert.match(portfolioComoTexto(montarPortfolio(fontes())), /\(\/mês\)/);
  assert.equal(montado.demo, true);
  assert.equal(montado.experiencia.demo, true);
});

test('§69: controle de blocos — padrão tudo visível, mover e ocultar', () => {
  const padrao = preferenciasPadrao();
  assert.deepEqual(
    padrao.map((p) => p.id),
    BLOCOS_PORTFOLIO.map((b) => b.id)
  );
  assert.ok(padrao.every((p) => p.visivel));

  const movido = moverBloco(padrao, 'servicos', 'subir');
  assert.equal(movido[1].id, 'servicos');
  assert.equal(movido[2].id, 'paraQuem');
  // Mover além da borda não muda nada.
  assert.deepEqual(moverBloco(padrao, 'identidade', 'subir'), padrao);

  const oculto = alternarBloco(padrao, 'diferenciais');
  assert.equal(oculto.find((p) => p.id === 'diferenciais')?.visivel, false);
});

test('§69: preferência salva tolera lixo e bloco novo entra visível', () => {
  assert.deepEqual(normalizarPreferencias(null), preferenciasPadrao());
  assert.deepEqual(normalizarPreferencias('lixo'), preferenciasPadrao());
  const parcial = normalizarPreferencias([
    { id: 'servicos', visivel: false },
    { id: 'bloco-que-nao-existe', visivel: true },
    { id: 'servicos', visivel: true },
  ]);
  assert.equal(parcial[0].id, 'servicos');
  assert.equal(parcial[0].visivel, false);
  assert.equal(parcial.length, BLOCOS_PORTFOLIO.length);
  assert.ok(parcial.slice(1).every((p) => p.visivel));
});

// ---------------------------------------------------------------------------
// Onda §70 — foto + contato, textos revisados, versão em inglês.
// ---------------------------------------------------------------------------

import {
  CONTATO_RT,
  FOTOS_PORTFOLIO,
  QUALIFICACOES_EN,
  normalizarIdioma,
  traduzirServicosConhecidos,
} from './portfolioLogic';

test('§70: contato aprovado presente nas duas línguas, sem CPF/endereço', () => {
  for (const idioma of ['pt', 'en'] as const) {
    const montado = montarPortfolio(fontes(), idioma);
    assert.equal(montado.contato.email, 'contato@example.com');
    assert.equal(montado.contato.whatsapp, '+55 55 99676-3416');
    assert.equal(montado.contato.instagram, '@exemplo');
    assert.match(montado.perfil.cidade, /Frederico Westphalen/);
    const texto = portfolioComoTexto(montado);
    assert.match(texto, /contato@gmail\.com/);
    assert.match(texto, /\+55 55 99676-3416/);
    assert.match(texto, /@marcielly\.gazola/);
    assert.doesNotMatch(texto, /\d{3}\.\d{3}\.\d{3}-\d{2}/); // CPF
  }
  assert.equal(CONTATO_RT.whatsappLink, 'https://wa.me/5555996763416');
});

test('§70: textos PT revisados — RT/BPF, inspeção desde 2024, áreas', () => {
  const montado = montarPortfolio(fontes());
  assert.match(montado.perfil.resumo, /responsável técnica/i);
  assert.match(montado.perfil.resumo, /Boas Práticas de Fabricação \(BPF\)/);
  assert.match(montado.perfil.resumo, /desde 2024/);
  assert.match(montado.perfil.resumo, /sistema próprio de gestão/i);
  const areas = montado.experiencia.areas.join(' | ');
  assert.match(areas, /Responsabilidade técnica \(RT\) e assessoria em BPF/);
  assert.match(areas, /Auditoria de alimentos/);
  assert.match(areas, /Pescado/);
  assert.match(areas, /Mercado e varejo/);
  const formacao = montado.perfil.formacao.join(' | ');
  assert.match(formacao, /Qualidade e Segurança de Alimentos de Origem Animal/);
  assert.match(formacao, /MBA em Liderança e Extensão Rural na Agroindústria/);
});

test('§70: versão EN completa, RT explicado, sem termos proibidos', () => {
  const montado = montarPortfolio(
    fontes({
      segmentos: ['Mercado / varejo'],
      totalVisitas: 12,
      totalPerigos: 89,
      totalPerigosComLimite: 49,
      totalNormasMonitoradas: 241,
      demo: true,
    }),
    'en'
  );
  assert.equal(montado.idioma, 'en');
  assert.match(montado.perfil.titulo, /Technical Responsible \(RT\)/);
  assert.match(montado.perfil.resumo, /legally accountable/);
  assert.match(montado.perfil.resumo, /food safety/i);
  assert.match(montado.perfil.resumo, /GMP\/BPF/);
  assert.match(montado.perfil.resumo, /HACCP principles/);
  assert.match(montado.servicos.map((s) => s.titulo).join(' | '), /Monthly Technical Responsibility/);
  assert.match(montado.experiencia.areas.join(' | '), /Food safety auditing/);
  assert.match(montado.diferenciais.itens.join(' | '), /hazard library with 89 fact sheets/);
  assert.equal(montado.qualificacoes.totalCertificados, 119);
  assert.equal(
    QUALIFICACOES_EN.grupos.reduce((s, g) => s + g.certificados, 0),
    119
  );

  const texto = portfolioComoTexto(montado);
  // Travas §69 também em inglês: sem cliente, sem preço, sem marca,
  // sem certificação inventada.
  assert.doesNotMatch(texto, /R\$|\$\s?\d/);
  assert.doesNotMatch(texto, /Quali AC/);
  assert.doesNotMatch(texto, /HACCP certified|HACCP certification/i);
  assert.doesNotMatch(texto, /lead auditor/i);
  assert.doesNotMatch(texto, /ISO 22000|FSSC|BRCGS|IFS/i);
  assert.doesNotMatch(texto, /painel/i);
  assert.doesNotMatch(texto, /\d{3}\.\d{3}\.\d{3}-\d{2}/); // CPF
  // Idiomas honestos em inglês também.
  const porIdioma = Object.fromEntries(
    montado.perfil.idiomas.map((i) => [i.idioma, i.nivel])
  );
  assert.equal(porIdioma['English'], 'advanced');
  assert.equal(porIdioma['Spanish'], 'intermediate');
  assert.equal(porIdioma['Italian'], 'basic');
  assert.equal(porIdioma['French'], 'basic');
});

test('§70: alternância de língua e tradução de serviço conhecido', () => {
  assert.equal(normalizarIdioma('en'), 'en');
  assert.equal(normalizarIdioma('pt'), 'pt');
  assert.equal(normalizarIdioma('lixo'), 'pt');
  assert.equal(normalizarIdioma(null), 'pt');

  // Serviço da lista interna com título do catálogo-base sai traduzido;
  // título desconhecido (escrito por ela) fica como está.
  const traduzidos = traduzirServicosConhecidos([
    { titulo: 'Diagnóstico sanitário', descricao: 'x', area: 'y' },
    { titulo: 'Serviço especial dela', descricao: null, area: null },
  ]);
  assert.equal(traduzidos[0].titulo, 'Sanitary diagnostic');
  assert.equal(traduzidos[1].titulo, 'Serviço especial dela');

  const en = montarPortfolio(
    fontes({
      precos: [
        { nome: 'Responsabilidade técnica mensal', pacote: 'Rotina mensal', entrega: 'Visita e relatório' },
      ],
    }),
    'en'
  );
  assert.equal(en.servicos[0].titulo, 'Monthly Technical Responsibility (RT)');
});

test('§70: fotos em caminho relativo tolerante a ausência', () => {
  // Caminho relativo (sem barra inicial) resolve na raiz do build e
  // em subcaminho de preview; arquivo ausente é escondido pelo
  // componente (onError), então a lógica não depende do arquivo.
  assert.equal(FOTOS_PORTFOLIO.principal, 'portfolio/foto-principal.jpg');
  assert.deepEqual([...FOTOS_PORTFOLIO.trabalho], [
    'portfolio/trabalho-1.jpg',
    'portfolio/trabalho-2.jpg',
    'portfolio/trabalho-3.jpg',
    'portfolio/trabalho-4.jpg',
  ]);
  for (const foto of [FOTOS_PORTFOLIO.principal, ...FOTOS_PORTFOLIO.trabalho]) {
    assert.doesNotMatch(foto, /^\//);
  }
  const montado = montarPortfolio(fontes(), 'en');
  assert.equal(montado.fotos.principal, FOTOS_PORTFOLIO.principal);
});

test('§105: para quem + método em passos + próximo passo, PT e EN', () => {
  for (const idioma of ['pt', 'en'] as const) {
    const m = montarPortfolio(fontes(), idioma);
    assert.equal(m.publicos.length, 4);
    assert.equal(m.passos.length, 4);
    assert.ok(m.publicos.every((p) => p.segmento && p.dor && p.entrega && p.resultado));
    assert.ok(m.passos.every((p) => p.titulo && p.descricao && p.entrega));
    assert.equal(m.provas.length, 4);
    assert.equal(m.perguntas.length, 6);
    const texto = portfolioComoTexto(m);
    assert.doesNotMatch(texto, /R\$|Quali AC|painel/i);
  }
  const pt = montarPortfolio(fontes());
  assert.match(pt.publicos.map((p) => p.segmento).join(' | '), /pescado/);
  assert.match(pt.passos[0].titulo, /Diagnóstico/);
  assert.match(pt.rotulos.proximoPasso, /conversa/);
  assert.deepEqual(
    BLOCOS_PORTFOLIO.map((b) => b.id),
    ['identidade', 'paraQuem', 'servicos', 'comoFunciona', 'perguntas', 'qualificacoes', 'experiencia', 'diferenciais']
  );
});


test('§107: promessa, prova sem cliente e FAQ honesta, PT e EN', () => {
  for (const idioma of ['pt', 'en'] as const) {
    const m = montarPortfolio(fontes(), idioma);
    assert.ok(m.perfil.promessa.length > 40);
    // Prova só com fato verificável: registro, desde 2024, inventário.
    const provas = m.provas.map((p) => `${p.valor} ${p.rotulo}`).join(' | ');
    assert.match(provas, /CRMV-RS 25629/);
    assert.match(provas, /2024/);
    assert.match(provas, /119/);
    assert.match(provas, idioma === 'pt' ? /2\.229h/ : /2,229h/);
    // FAQ nunca promete aprovação nem proposta fechada pela simulação.
    const faq = m.perguntas.map((p) => `${p.pergunta} ${p.resposta}`).join('\n');
    assert.match(faq, idioma === 'pt' ? /Não prometo aprovação/ : /do not promise approval/);
    assert.doesNotMatch(faq, /garanto|garantimos|guarantee approval/i);
    const texto = portfolioComoTexto(m);
    assert.doesNotMatch(texto, /R\$|Quali AC|painel/i);
    // Sem depoimento/cliente inventado.
    assert.doesNotMatch(texto, /depoimento|testimonial/i);
  }
  const pt = montarPortfolio(fontes());
  assert.match(pt.perfil.promessa, /véspera da fiscalização/);
  assert.match(pt.perguntas[2].resposta, /faixa de referência/);
  assert.match(pt.publicos[0].resultado, /fiscalização/);
});
