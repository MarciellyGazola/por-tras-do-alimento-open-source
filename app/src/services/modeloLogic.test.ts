import test from 'node:test';
import assert from 'node:assert/strict';

import { descreverModelo } from './modeloLogic';

// Onda de correção UX (10/12/2026, F10/F11): descrição do corpo do modelo.

test('descreverModelo: manual só com títulos + timbre + aviso é esqueleto (0 parágrafos)', () => {
  const d = descreverModelo(
    'MANUAL DE BOAS PRÁTICAS DE FABRICAÇÃO\n' +
      'Estabelecimento: {{nome}} · Data: {{data}}\n' +
      'Responsável Técnica: {{responsavel}}\n\n' +
      '1. OBJETIVO\n' +
      '2. HIGIENE PESSOAL DOS MANIPULADORES\n' +
      '3. HIGIENIZAÇÃO DE INSTALAÇÕES E EQUIPAMENTOS\n' +
      '4. CONTROLE DE TEMPERATURA\n' +
      '5. CONTROLE DE PRAGAS\n\n' +
      'Texto de demonstração — revisar antes de usar com cliente real.'
  );
  assert.equal(d.secoes, 5);
  assert.equal(d.paragrafos, 0);
  assert.equal(d.soTitulos, true);
  assert.equal(d.descricao, 'Modelo sem texto — só títulos de seção');
});

test('descreverModelo: corpo real do Manual demo (timbre com nome) é esqueleto', () => {
  // Corpo exato do seed demo: o timbre traz o nome da RT (sem placeholder)
  // e o aviso de demonstração — nenhum dos dois é texto do manual.
  const d = descreverModelo(
    'MANUAL DE BOAS PRÁTICAS DE FABRICAÇÃO\n' +
      'Estabelecimento: {{nome}} · Data: {{data}}\n' +
      'Responsável Técnica: Marcielly Borba Gazola\n\n' +
      '1. OBJETIVO\n' +
      '2. HIGIENE PESSOAL DOS MANIPULADORES\n' +
      '3. HIGIENIZAÇÃO DE INSTALAÇÕES E EQUIPAMENTOS\n' +
      '4. CONTROLE DE TEMPERATURA\n' +
      '5. CONTROLE DE PRAGAS\n\n' +
      'Texto de demonstração — revisar antes de usar com cliente real.'
  );
  assert.equal(d.secoes, 5);
  assert.equal(d.paragrafos, 0);
  assert.equal(d.soTitulos, true);
  assert.equal(d.descricao, 'Modelo sem texto — só títulos de seção');
});

test('descreverModelo: corpo real do Relatório de visita demo é esqueleto', () => {
  const d = descreverModelo(
    'RELATÓRIO DE VISITA TÉCNICA\n' +
      'Estabelecimento: {{nome}} · Data: {{data}}\n' +
      'Responsável Técnica: Marcielly Borba Gazola\n\n' +
      '1. SETORES VERIFICADOS\n' +
      '2. NÃO CONFORMIDADES E AÇÕES CORRETIVAS\n' +
      '3. REGISTROS DE TEMPERATURA\n' +
      '4. ORIENTAÇÕES E PRÓXIMOS PASSOS\n\n' +
      'Texto de demonstração — revisar antes de usar com cliente real.'
  );
  assert.equal(d.secoes, 4);
  assert.equal(d.paragrafos, 0);
  assert.equal(d.soTitulos, true);
});

test('descreverModelo: seção numerada com texto conta como parágrafo', () => {
  const d = descreverModelo(
    'PROCEDIMENTO OPERACIONAL PADRONIZADO — POP 01\n' +
      'Estabelecimento: {{nome}} · Data: {{data}}\n\n' +
      '1. OBJETIVO: padronizar a higienização das mãos dos manipuladores.\n' +
      '2. QUANDO: ao entrar na área de manipulação, após usar o sanitário.\n' +
      '3. COMO: molhar, ensaboar, esfregar por 20 segundos, enxaguar.\n\n' +
      'Texto de demonstração — revisar antes de usar com cliente real.'
  );
  assert.equal(d.secoes, 3);
  assert.equal(d.paragrafos, 3);
  assert.equal(d.soTitulos, false);
  assert.equal(d.descricao, '3 seções · 3 parágrafos');
});

test('descreverModelo: corpo vazio ou null é esqueleto sem corpo', () => {
  assert.deepEqual(descreverModelo(null), {
    secoes: 0,
    paragrafos: 0,
    soTitulos: true,
    descricao: 'Modelo sem corpo.',
  });
  assert.deepEqual(descreverModelo('   \n  '), {
    secoes: 0,
    paragrafos: 0,
    soTitulos: true,
    descricao: 'Modelo sem corpo.',
  });
});

test('descreverModelo: texto corrido sem seções numeradas', () => {
  const d = descreverModelo(
    'Ata de reunião — diagnóstico inicial.\n\nPauta: levantamento inicial de documentação.\n\nDocumento avulso, sem modelo.'
  );
  assert.equal(d.secoes, 0);
  assert.equal(d.paragrafos, 3);
  assert.equal(d.soTitulos, false);
  assert.equal(d.descricao, '0 seções · 3 parágrafos');
});

import { auditarModelo, rebaixarConsultaPublica } from './modeloLogic';
import { readFileSync } from 'node:fs';
test('§104 auditarModelo sinaliza lacunas sem afirmar conformidade', () => {
  const a = auditarModelo('1. OBJETIVO: texto suficiente para contar como parágrafo real aqui.\n2. ESCOPO: outro parágrafo real com conteúdo.\n{{desconhecido}} ____');
  assert.equal(a.nivel, 'incompleto');
  assert.ok(a.pendencias.some((p) => p.includes('desconhecido')));
  assert.equal(a.camposManuais, 1);
  const b = auditarModelo(('Texto real. '.repeat(100)) + '\nNOTA DE VALIDADE: conferir a redação vigente. JURISDIÇÃO SIF/SIE/SIM.');
  assert.equal(b.nivel, 'pronto');
});

test('§104 CP1362 rebaixada na origem e migração 054 guardada', () => {
  assert.match(rebaixarConsultaPublica('Base CP 1.362/2025 NOVO — CP'), /consulta pública — proposta, não norma vigente/);
  const origem = readFileSync(new URL('../../../scripts/carga-base-conhecimento/extracao.json', import.meta.url), 'utf8');
  assert.doesNotMatch(origem, /NOVOS EXIGIDOS PELA CP|passa a ser REQUISITO DE PROCESSO obrigatório/);
  const mig = readFileSync(new URL('../../../supabase/migrations/054_cp1362_auditoria_104.sql', import.meta.url), 'utf8');
  assert.match(mig, /NÃO APLICAR sem checkpoint/);
  assert.match(mig, /metodologia_marcada/);
  // Correção 12/12: tabela real é public.monitor (não monitor_legislativo),
  // slug da CP fica 'a conferir'; modelos busca ampla sem duplicar sufixo.
  assert.doesNotMatch(mig, /(from|into|update) public\.monitor_legislativo/);
  assert.match(mig, /insert into public\.monitor \(norma, url_fonte, status, por\)/);
  assert.match(mig, /'cp-anvisa-1362-2025-bpf-appcc-pop'/);
  assert.match(mig, /status = 'a conferir'/);
  assert.match(mig, /coalesce\(corpo, ''\) ilike '%1\.362\/2025%'/);
  assert.match(mig, /when titulo ilike '%consulta pública%' then titulo/);
});

test('§104 restante: auditarModelo pega RT hardcoded, CP sem ressalva e SIM falso', () => {
  const base = 'Texto real. '.repeat(100) + '\nNOTA DE VALIDADE: conferir a redação vigente. JURISDIÇÃO SIF/SIE/SIM.';
  assert.equal(auditarModelo(base).nivel, 'pronto');
  const hard = auditarModelo(base + '\nResponsável Técnica: Marcielly Borba Gazola — CRMV-RS 25629');
  assert.ok(hard.pendencias.some((p) => p.includes('hardcoded')));
  const cp = auditarModelo(base + '\nBase legal: CP 1.362/2025, Art. 57 (obrigatório).');
  assert.ok(cp.pendencias.some((p) => p.includes('sem ressalva de consulta pública')));
  // "sim/assim" não é jurisdição SIM.
  const falso = auditarModelo('Texto real. '.repeat(100) + '\nNOTA DE VALIDADE: conferir a redação vigente. Assim, sim, segue.');
  assert.equal(falso.temJurisdicao, false);
  // [preencher]/[confirmar] contam como campo manual; email_rt é conhecido.
  const manuais = auditarModelo(base + '\n{{email_rt}} [preencher] [confirmar] ____');
  assert.equal(manuais.camposManuais, 3);
  assert.ok(!manuais.pendencias.some((p) => p.includes('desconhecido')));
});

test('§104 restante: extracao 025 parametrizada + migração 058 guardada (50 modelos + 16 PACs)', () => {
  const extracao = JSON.parse(readFileSync(
    new URL('../../../scripts/carga-base-conhecimento/extracao.json', import.meta.url), 'utf8',
  )) as { pops: Array<{ id: string; corpo: string }>; manuais: Array<{ id: string; corpo: string }>; pacs: Array<{ id: string; corpo: string }> };
  const modelos025 = [...extracao.pops, ...extracao.manuais];
  assert.equal(modelos025.length, 23);
  assert.equal(extracao.pacs.length, 16);
  for (const m of modelos025) {
    assert.doesNotMatch(m.corpo, /Marcielly|Maricelly|25629|99676-3416/, m.id);
    assert.match(m.corpo, /JURISDIÇÃO \(declarar antes de usar — §104\)/, m.id);
    assert.match(m.corpo, /NOTA DE VALIDADE \(§104\)/, m.id);
    assert.match(m.corpo, /CP 1\.362\/2025 é consulta pública — proposta, não norma vigente/, m.id);
    const a = auditarModelo(m.corpo);
    assert.ok(a.temNotaValidade && a.temJurisdicao, m.id);
    assert.ok(!a.pendencias.some((p) => p.includes('hardcoded')), m.id);
  }
  for (const p of extracao.pacs) {
    assert.doesNotMatch(p.corpo, /Marcielly|Maricelly|25629/, p.id);
    assert.match(p.corpo, /\{\{responsavel_tecnico\}\}/, p.id);
    assert.match(p.corpo, /\{\{crmv\}\}/, p.id);
  }
  // 27 v17 auditados nos blocos de importação: todos no escopo da 058.
  const idsV17 = [2, 3, 4].flatMap((n) => {
    const bloco = readFileSync(
      new URL(`../../../scripts/sql/import-bloco-${n}-modelos-parte-${n - 1}.sql`, import.meta.url), 'utf8',
    );
    return [...bloco.matchAll(/^\s*\('([a-z0-9-]+)',/gm)].map((m) => m[1]);
  });
  assert.equal(idsV17.length, 27);
  const mig = readFileSync(
    new URL('../../../supabase/migrations/058_modelos_parametrizacao_104.sql', import.meta.url), 'utf8',
  );
  assert.match(mig, /PREPARADA, NÃO APLICAR sem checkpoint/);
  assert.match(mig, /consulta pública — proposta, não norma vigente/);
  for (const id of [...idsV17, ...modelos025.map((m) => m.id), ...extracao.pacs.map((p) => p.id)]) {
    assert.ok(mig.includes(`'${id}'`), `058 sem ${id}`);
  }
  // Guarda por string exata (reaplicar = no-op), sem DELETE/schema.
  assert.match(mig, /position\('Marcielly Borba Gazola' in coalesce\(corpo, ''\)\) > 0/);
  assert.doesNotMatch(mig, /\bdelete\s+from\b|\balter\s+table\b/i);
});

test('§104 blindagem: auditarModelo sinaliza chaves duplicadas e migração 060 guardada', () => {
  const base = ('Texto real. '.repeat(100)) + '\nNOTA DE VALIDADE: conferir a redação vigente. JURISDIÇÃO SIF/SIE/SIM.';
  const dup = auditarModelo(base + '\nFLUXOGRAMA — {{{{nome}}}}');
  assert.ok(dup.pendencias.some((x) => x.includes('chaves duplicadas')));
  const mig = readFileSync(
    new URL('../../../supabase/migrations/060_fluxograma_chaves_duplicadas_104.sql', import.meta.url), 'utf8',
  );
  assert.match(mig, /PREPARADA, NÃO APLICAR sem checkpoint/);
  assert.match(mig, /replace\(corpo, '\{\{\{\{nome\}\}\}\}', '\{\{nome\}\}'\)/);
  assert.doesNotMatch(mig, /\bdelete\s+from\b|\balter\s+table\b|\bcreate\s+table\b/i);
});
