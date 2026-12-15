import test from 'node:test';
import assert from 'node:assert/strict';

import { TREINAMENTOS_PILOTO } from './conteudoTreinamentos';

// Onda 3D — conteúdo piloto (PLANO-ONDA3 §3.4; DECISOES-ONDA2 §29 Q10).
// Checagens estruturais do conteúdo: IDs estáveis e únicos, ordens
// sequenciais, lições com 3–8 parágrafos de texto simples (sem HTML,
// sem markdown pesado). O conteúdo em si é texto próprio, condensado
// do curso de BPF da RT + normas já conferidas (ver o cabeçalho do
// arquivo de conteúdo).

test('piloto tem 14 módulos ativos, em ordem', () => {
  assert.equal(TREINAMENTOS_PILOTO.length, 14);
  const ids = TREINAMENTOS_PILOTO.map((t) => t.id);
  assert.deepEqual(ids, [
    'treinamento-bpf-pratica',
    'treinamento-rotulagem-pratica',
    'treinamento-pacs-autocontrole',
    'treinamento-appcc-pratica',
    'treinamento-certificacoes-panorama',
    'treinamento-inspecao-destinos',
    'treinamento-leite-qualidade-fraudes',
    'treinamento-ovos-leite-parametros',
    'treinamento-dta-zoonoses-vigilancia',
    'treinamento-biosseguridade-salmonella-granjas',
    'treinamento-bem-estar-transporte-abate',
    'treinamento-mastite-ordenha-leite-cru',
    'treinamento-gestao-lideranca-extensao-rt',
    'treinamento-reextracao-pos-pratica',
  ]);
  assert.ok(TREINAMENTOS_PILOTO.every((t) => t.ativo));
  assert.deepEqual(
    TREINAMENTOS_PILOTO.map((t) => t.ordem),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
  );
});

test('módulo 1 (BPF) tem 8 lições; módulo 2 (rotulagem) tem 5; módulo 3 (PACs) tem 3; módulo 4 (APPCC) tem 6; módulo 5 (certificações) tem 6; módulo 6 (inspeção) tem 4; módulo 7 (leite) tem 4; módulo 8 (ovos e leite) tem 4; módulos 9–14 (§77/§77b) têm 5 cada', () => {
  const porId = new Map(TREINAMENTOS_PILOTO.map((t) => [t.id, t]));
  assert.equal(porId.get('treinamento-bpf-pratica')!.licoes.length, 8);
  assert.equal(porId.get('treinamento-rotulagem-pratica')!.licoes.length, 5);
  assert.equal(porId.get('treinamento-pacs-autocontrole')!.licoes.length, 3);
  assert.equal(porId.get('treinamento-appcc-pratica')!.licoes.length, 6);
  assert.equal(porId.get('treinamento-certificacoes-panorama')!.licoes.length, 6);
  assert.equal(porId.get('treinamento-inspecao-destinos')!.licoes.length, 4);
  assert.equal(porId.get('treinamento-leite-qualidade-fraudes')!.licoes.length, 4);
  assert.equal(porId.get('treinamento-ovos-leite-parametros')!.licoes.length, 4);
  assert.equal(porId.get('treinamento-dta-zoonoses-vigilancia')!.licoes.length, 5);
  assert.equal(porId.get('treinamento-biosseguridade-salmonella-granjas')!.licoes.length, 5);
  assert.equal(porId.get('treinamento-bem-estar-transporte-abate')!.licoes.length, 5);
  assert.equal(porId.get('treinamento-mastite-ordenha-leite-cru')!.licoes.length, 5);
  assert.equal(porId.get('treinamento-gestao-lideranca-extensao-rt')!.licoes.length, 5);
  assert.equal(porId.get('treinamento-reextracao-pos-pratica')!.licoes.length, 5);
});

// Base ampliada — Implementação B (§58): APPCC segue os 12 passos do
// Codex CXC 1-1969 (5 preliminares + 7 princípios); o módulo de
// certificações é panorama comparativo, sem reproduzir texto dos
// esquemas privados e sem afirmar que o sistema certifica nada.
test('módulo APPCC cobre os 7 princípios (perigos, PCCs, limites, monitoramento, ação corretiva, validação/verificação)', () => {
  const porId = new Map(TREINAMENTOS_PILOTO.map((t) => [t.id, t]));
  const appcc = porId.get('treinamento-appcc-pratica')!;
  assert.deepEqual(
    appcc.licoes.map((l) => l.id),
    [
      'appcc-01-perigos',
      'appcc-02-pccs-arvore-decisao',
      'appcc-03-limites-criticos',
      'appcc-04-monitoramento',
      'appcc-05-acoes-corretivas',
      'appcc-06-validacao-verificacao',
    ],
  );
  const texto = appcc.licoes.flatMap((l) => l.paragrafos).join('\n');
  assert.ok(/CXC 1-1969/.test(texto));
  assert.ok(/CAC\/GL 69-2008/.test(texto));
  assert.ok(/12 passos/.test(texto));
  assert.ok(/árvore de decisão/.test(texto));
});

test('módulo certificações cobre FSSC 22000, BRCGS, IFS, SQF, BAP e GFSI, e diz que o sistema não certifica', () => {
  const porId = new Map(TREINAMENTOS_PILOTO.map((t) => [t.id, t]));
  const cert = porId.get('treinamento-certificacoes-panorama')!;
  const texto = [cert.descricao, ...cert.licoes.flatMap((l) => l.paragrafos)].join('\n');
  for (const esquema of ['FSSC 22000', 'BRCGS', 'IFS', 'SQF', 'BAP', 'GFSI']) {
    assert.ok(texto.includes(esquema), `falta ${esquema}`);
  }
  assert.ok(/V6\.0/.test(texto));
  assert.ok(/não certifica nada/.test(texto));
  assert.ok(/prepara e evidencia/.test(texto));
  // Sem versão inventada para os esquemas que o material não versiona.
  assert.ok(!/BRCGS[^.]{0,40}v\d/i.test(texto));
  assert.ok(!/IFS[^.]{0,40}v\d/i.test(texto));
});

test('todas as lições têm id único, ordem sequencial e 3–8 parágrafos de texto simples', () => {
  const idsLicao = new Set<string>();
  for (const treinamento of TREINAMENTOS_PILOTO) {
    assert.ok(treinamento.titulo.trim().length > 0);
    assert.ok(treinamento.descricao.trim().length > 0);
    const ordens = treinamento.licoes.map((l) => l.ordem);
    assert.deepEqual(
      ordens,
      treinamento.licoes.map((_, i) => i + 1),
      `ordens de ${treinamento.id}`,
    );
    for (const licao of treinamento.licoes) {
      assert.ok(!idsLicao.has(licao.id), `id de lição duplicado: ${licao.id}`);
      idsLicao.add(licao.id);
      assert.ok(licao.titulo.trim().length > 0);
      assert.ok(
        licao.paragrafos.length >= 3 && licao.paragrafos.length <= 8,
        `${licao.id}: ${licao.paragrafos.length} parágrafos`,
      );
      for (const p of licao.paragrafos) {
        assert.ok(p.trim().length > 0, `${licao.id}: parágrafo vazio`);
        assert.ok(!/<[a-z][^>]*>/i.test(p), `${licao.id}: parágrafo com HTML`);
        assert.ok(!p.includes('```'), `${licao.id}: parágrafo com bloco de código`);
      }
    }
  }
});

test('nenhum parágrafo cita material de terceiros nem norma inventada', () => {
  const texto = TREINAMENTOS_PILOTO.flatMap((t) =>
    t.licoes.flatMap((l) => l.paragrafos),
  ).join('\n');
  // Nomes de terceiros / produtos de terceiros não podem aparecer.
  assert.ok(!/juliana morais/i.test(texto));
  assert.ok(!/qualiia|qualirótulo|qualirotulo|qualificha/i.test(texto));
  assert.ok(!/ias da quality/i.test(texto));
});

// §66 — módulos 6 e 7 vêm das anotações de aula da RT (graduação
// IFFar): conteúdo prático próprio, sem limite/artigo afirmado sem
// conferência oficial (o texto remete ao RIISPOA e à legislação do
// leite vigentes).
test('módulos §66 trazem a árvore de destinos e as três famílias de fraude do leite', () => {
  const porId = new Map(TREINAMENTOS_PILOTO.map((t) => [t.id, t]));
  const insp = porId.get('treinamento-inspecao-destinos')!;
  const textoInsp = insp.licoes.flatMap((l) => l.paragrafos).join('\n');
  assert.ok(/aproveitamento é condicional/.test(textoInsp));
  assert.ok(/Icterícia condena, gordura amarela libera/.test(textoInsp));
  assert.ok(/RIISPOA vigente/.test(textoInsp));
  const leite = porId.get('treinamento-leite-qualidade-fraudes')!;
  const textoLeite = leite.licoes.flatMap((l) => l.paragrafos).join('\n');
  assert.ok(/três famílias/.test(textoLeite));
  assert.ok(/crioscopia/.test(textoLeite));
  assert.ok(/fosfatase alcalina/.test(textoLeite));
});

// §77 — módulos 9–13 vêm da leitura integral da pós (frentes A–D):
// conteúdo próprio, norma só conferida nos relatórios das frentes ou
// já presente nos módulos 1–8; nenhum parâmetro legal inventado.
test('módulos §77 trazem DTA/vigilância, biosseguridade/Salmonella, BEA, mastite e gestão, sem norma inventada', () => {
  const porId = new Map(TREINAMENTOS_PILOTO.map((t) => [t.id, t]));
  const textoDe = (id: string) =>
    porId.get(id)!.licoes.flatMap((l) => l.paragrafos).join('\n');

  const dta = textoDe('treinamento-dta-zoonoses-vigilancia');
  assert.ok(/dois ou mais casos/.test(dta));
  assert.ok(/não diagnostica/.test(dta));
  assert.ok(/IN MAPA nº 50\/2013/.test(dta));
  assert.ok(/Portaria GM\/MS nº 888\/2021/.test(dta));

  const bio = textoDe('treinamento-biosseguridade-salmonella-granjas');
  assert.ok(/IN SDA nº 78\/2003/.test(bio));
  assert.ok(/IN SDA nº 20\/2016/.test(bio));
  assert.ok(/IN SDA nº 60\/2018/.test(bio));
  assert.ok(/conferir a lista oficial vigente/.test(bio));

  const bea = textoDe('treinamento-bem-estar-transporte-abate');
  assert.ok(/Portaria SDA\/MAPA nº 365\/2021/.test(bea));
  // 1.280/2025 é consulta pública, nunca exigência vigente.
  assert.ok(/1\.280\/2025[^.]*consulta pública/.test(bea));
  assert.ok(/não é norma vigente/.test(bea));

  const mast = textoDe('treinamento-mastite-ordenha-leite-cru');
  assert.ok(/IN MAPA nº 76\/2018/.test(mast));
  assert.ok(/IN MAPA nº 77\/2018/.test(mast));
  // Parâmetros só os já usados no módulo 8.
  assert.ok(/300\.000 UFC\/mL/.test(mast));
  assert.ok(/500\.000 CS\/mL/.test(mast));
  assert.ok(/revogada pela IN nº 77\/2018/.test(mast));

  const gest = textoDe('treinamento-gestao-lideranca-extensao-rt');
  assert.ok(/matriz GUT/.test(gest));
  assert.ok(/5W2H/.test(gest));
  assert.ok(/PDCA/.test(gest));
  assert.ok(/andragogia/i.test(gest));
  assert.ok(/Lei nº 12\.188\/2010/.test(gest));
});

test('§77b módulo 14: quarentena normativa e consulta pública nunca vigente', () => {
  const m = TREINAMENTOS_PILOTO.find((t) => t.id === 'treinamento-reextracao-pos-pratica')!;
  const texto = m.licoes.flatMap((l) => l.paragrafos).join(' ');
  assert.ok(texto.includes('1.280/2025') && texto.toLowerCase().includes('consulta pública'));
  assert.ok(texto.includes('1.358/2025'));
  assert.ok(/quarentena/.test(texto));
  assert.ok(!/R\$\s*\d/.test(texto));
});
