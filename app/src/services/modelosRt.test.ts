import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { MODELOS_RT_68 } from './demoModelosRt';

// §68: modelos-mãe de RT da Marci, sanitizados. Fonte única
// scripts/modelos-rt/modelos-68.json → migração 034 + este seed.

const aqui = dirname(fileURLToPath(import.meta.url));
const fonte = JSON.parse(
  readFileSync(join(aqui, '../../../scripts/modelos-rt/modelos-68.json'), 'utf-8'),
) as Array<{ id: string; titulo: string; categoria: string; corpo: string; pasta_padrao: string }>;

test('§68+§71+§72+§77: 30 modelos, ids únicos, seed ≡ fonte única', () => {
  assert.equal(MODELOS_RT_68.length, 32);
  assert.equal(new Set(MODELOS_RT_68.map((m) => m.id)).size, 32);
  for (const m of MODELOS_RT_68) {
    const f = fonte.find((x) => x.id === m.id);
    assert.ok(f, `seed sem fonte: ${m.id}`);
    assert.equal(m.titulo, f.titulo);
    assert.equal(m.categoria, f.categoria);
    assert.equal(m.corpo, f.corpo);
    assert.equal(m.pastaPadrao, f.pasta_padrao);
    assert.ok((m.corpo ?? '').length > 500, `corpo curto demais: ${m.id}`);
  }
});

test('§68: nenhum dado pessoal ou de cliente real nos modelos', () => {
  const proibidos = [
    /\[DADO PESSOAL/,
    /\[●\]/,
    /Marcielly/i,
    /Quali AC/,
    /\d{3}\.\d{3}\.\d{3}-\d{2}/, // CPF formatado
    /CRMV[- ]?RS\s*\d/i,
    /\(\d{2}\)\s*9\d{4}-\d{4}/, // telefone
    /Balbinotti|Razia|São Cristóvão|Frederico Westphalen/,
  ];
  for (const m of MODELOS_RT_68) {
    for (const p of proibidos) {
      assert.ok(!p.test(m.corpo ?? ''), `${m.id} contém ${p}`);
    }
  }
});

test('§68: placeholders só conhecidos ou da RT (desconhecido fica visível por desenho)', () => {
  const permitidos = new Set([
    'nome', 'razao', 'cnpj', 'segmento', 'cidade', 'endereco', 'responsavel',
    'contato', 'data', // conhecidos do docxGenerator
    'responsavel_tecnico', 'crmv', 'telefone_rt', 'cidade_rt', 'cpf_rt',
    'empresa_consultoria', // da RT, preenchidos à mão na geração
    'produto', 'denominacao_padrao', 'norma_produto', 'registro_produto', // §72 vínculo fluxograma↔produto
  ]);
  for (const m of MODELOS_RT_68) {
    for (const ph of (m.corpo ?? '').matchAll(/\{\{(\w+)\}\}/g)) {
      assert.ok(permitidos.has(ph[1]), `${m.id}: placeholder inesperado ${ph[0]}`);
    }
  }
});

test('§68: CP 1.362/2025 nunca como exigência vigente', () => {
  for (const m of MODELOS_RT_68) {
    const corpo = m.corpo ?? '';
    if (!corpo.includes('1.362')) continue;
    assert.ok(/consulta pública/i.test(corpo), `${m.id}: CP sem ressalva`);
    assert.ok(!/novo obrigatório/i.test(corpo), `${m.id}: CP como obrigatório`);
  }
});

test('§71: precificação interna da RT nunca volta ao guia de implantação', () => {
  const guia = MODELOS_RT_68.find((m) => m.id === 'guia-implantacao-bpf');
  assert.ok(guia);
  assert.ok(!/R\$/.test(guia.corpo ?? ''), 'guia contém valor em R$');
  assert.ok(!/precifica/i.test(guia.corpo ?? ''), 'guia contém precificação');
  assert.ok(!/referência RS/i.test(guia.corpo ?? ''), 'guia contém tabela de referência');
});

test('§72: fluxograma-mãe adaptável — escopo, equipe, descrição, uso, entradas/saídas, confirmação', () => {
  const fluxo = MODELOS_RT_68.find((m) => m.id === 'fluxograma-producao');
  assert.ok(fluxo);
  const corpo = fluxo.corpo ?? '';
  for (const trecho of ['ESCOPO DESTE FLUXOGRAMA', 'EQUIPE APPCC',
    'DESCRIÇÃO DO PRODUTO', 'USO PRETENDIDO E USUÁRIOS', 'Grupos vulneráveis',
    'Uso indevido previsível', 'Entradas:', 'Saídas:', 'REPROCESSO',
    'TABELA-RESUMO PCC/PPRO', 'CONFIRMAÇÃO DO FLUXOGRAMA EM PLANTA',
    'turnos/horários cobertos', 'HISTÓRICO DE MODIFICAÇÕES', 'APROVAÇÃO',
    'RECEBIMENTO', 'PESAGEM', 'ROTULAGEM', 'EXPEDIÇÃO']) {
    assert.ok(corpo.includes(trecho), `fluxograma-mãe sem ${trecho}`);
  }
  assert.ok(/confirmar/i.test(corpo), 'parâmetros sem ressalva de conferência');
  assert.ok(!/21\/2017/.test(corpo) || /revog/.test(corpo), 'IN 21/2017 como vigente');
  assert.ok(/1\.362/.test(corpo) && /consulta pública/i.test(corpo),
    'CP 1.362/2025 sem ressalva de consulta pública');
  assert.ok(/PPRO é categoria operacional/.test(corpo), 'PPRO atribuído ao Codex');
});

test('§72: 9 variantes por segmento, com PCC candidatos e sem limite afirmado', () => {
  const variantes = [
    'fluxograma-carnes-embutidos', 'fluxograma-leite-queijos',
    'fluxograma-pescado', 'fluxograma-ovos', 'fluxograma-mel-apicolas',
    'fluxograma-panificacao', 'fluxograma-refeicoes-prontas',
    'fluxograma-mercado-varejo', 'fluxograma-hortifruti',
  ];
  for (const id of variantes) {
    const m = MODELOS_RT_68.find((x) => x.id === id);
    assert.ok(m, `variante ausente: ${id}`);
    const corpo = m.corpo ?? '';
    assert.ok(corpo.includes('DESCRIÇÃO DO PRODUTO E USO PRETENDIDO'), id);
    assert.ok(corpo.includes('ETAPAS TÍPICAS DO SEGMENTO'), id);
    assert.ok(/PCC/.test(corpo) && /candidat/i.test(corpo), `${id} sem PCC candidato`);
    assert.ok(corpo.includes('REPROCESSO, SUBPRODUTOS E RESÍDUOS'), id);
    assert.ok(corpo.includes('CONFIRMAÇÃO EM PLANTA'), id);
    assert.ok(/confirmar/i.test(corpo), `${id} sem ressalva de conferência`);
    assert.ok(!/R\$\s*\d/.test(corpo), `${id} com precificação interna`);
    assert.ok(!/21\/2017/.test(corpo) || /revog/.test(corpo), `${id}: IN 21/2017 como vigente`);
  }
  // números da RDC 216/2004 só na variante de refeições, citados com a norma
  const refeicoes = MODELOS_RT_68.find((m) => m.id === 'fluxograma-refeicoes-prontas');
  assert.ok(/216\/2004/.test(refeicoes?.corpo ?? ''));
  assert.ok(/conferir a redação vigente/i.test(refeicoes?.corpo ?? ''));
});

test('§71: cláusula LGPD clínica mantida (decisão da Marci)', () => {
  assert.ok(MODELOS_RT_68.some((m) => m.id === 'clausula-consentimento-lgpd'));
});

test('§78: todo fluxograma declara jurisdição + Codex 2022 × Portaria 46/1998 em quarentena', () => {
  const fluxos = MODELOS_RT_68.filter((m) => m.id.startsWith('fluxograma-'));
  assert.equal(fluxos.length, 10);
  for (const m of fluxos) {
    assert.match(m.corpo ?? '', /JURISDIÇÃO \(declarar antes de usar/, m.id);
    assert.match(m.corpo ?? '', /não se impõe a SIM\/municipal sem SISBI/, m.id);
    assert.match(m.corpo ?? '', /CXC 1-1969 na revisão de 2022/, m.id);
    assert.match(m.corpo ?? '', /Portaria MAPA nº 46\/1998/, m.id);
    assert.match(m.corpo ?? '', /quarentena §78/, m.id);
  }
});

import { auditarModelo } from './modeloLogic';

test('§104/C: 32/32 com nota de validade e jurisdição explícita (22 §104/C + 10 fluxogramas §78)', () => {
  assert.equal(MODELOS_RT_68.length, 32);
  for (const m of MODELOS_RT_68) {
    const a = auditarModelo(m.corpo);
    assert.ok(a.temNotaValidade, `${m.id} sem nota de validade`);
    assert.ok(a.temJurisdicao, `${m.id} sem jurisdição`);
    assert.ok(!a.pendencias.some((p) => p.includes('sem nota')), m.id);
    assert.ok(!a.pendencias.some((p) => p.includes('sem jurisdição')), m.id);
    assert.match(m.corpo ?? '', /JURISDIÇÃO \(declarar antes de usar/, m.id);
  }
  const jur104c = MODELOS_RT_68.filter((m) =>
    (m.corpo ?? '').includes('JURISDIÇÃO (declarar antes de usar — §104/C)'));
  const nota104c = MODELOS_RT_68.filter((m) =>
    (m.corpo ?? '').includes('NOTA DE VALIDADE (§104/C)'));
  assert.equal(jur104c.length, 22);
  assert.equal(nota104c.length, 16);
  // Os 6 que já tinham nota ganharam só jurisdição; fluxogramas intactos.
  for (const id of ['relatorio-visita-rt-aprimorado', 'checklist-diagnostico-estrategico',
    'guia-implantacao-bpf', 'clausula-consentimento-lgpd', 'protocolo-surto-dta',
    'plano-biosseguridade-granja']) {
    const m = MODELOS_RT_68.find((x) => x.id === id);
    assert.ok(!(m?.corpo ?? '').includes('NOTA DE VALIDADE (§104/C)'), id);
  }
});

test('§104/C: nenhuma vigência nova afirmada; quarentena só onde não confirmado', () => {
  const por = (id: string) => MODELOS_RT_68.find((m) => m.id === id)?.corpo ?? '';
  // Fontes já registradas: 799/2023 (normas-103, 052 não aplicada),
  // 1.358/2025 (normas-84), 655/2022 (normas-103, 052 não aplicada).
  assert.match(por('plano-treinamento-equipe'), /799\/2023.*12\/12\/2026.*052 preparada e ainda não aplicada/s);
  assert.match(por('dossie-grsc-granja'), /1\.358\/2025.*vigente no monitor.*11\/12\/2026/s);
  assert.match(por('protocolo-surto-dta'), /655\/2022 \(conferida em fonte oficial registrada em 12\/12\/2026/);
  assert.doesNotMatch(por('protocolo-surto-dta'), /monitor marca a conferir desde a migração 041/);
  // Quarentena rotulada: prazo/recurso (defesa) e rito (crise).
  assert.match(por('defesa-auto-infracao'), /item em quarentena: não protocolar por prazo presumido/);
  assert.match(por('comunicacao-crise-alimento'), /fica a conferir na norma registrada/);
  // Comercial/clínica: jurisdição do objeto, sem presumir inspeção de alimentos.
  assert.match(por('contrato-rt-mensal'), /trocar pela UF competente quando não for o RS/);
  assert.match(por('clausula-consentimento-lgpd'), /não presume regra de inspeção de alimentos/);
});

test('§104/C: migração 055 guardada por md5, não aplicada, preserva prefixo 054', () => {
  const mig = readFileSync(
    join(aqui, '../../../supabase/migrations/055_modelos_rt_validade_jurisdicao_104c.sql'),
    'utf-8',
  );
  assert.match(mig, /NÃO APLICAR sem checkpoint/);
  assert.match(mig, /md5\(coalesce\(m\.corpo, ''\)\) = any \(v\.md5_antigos\)/);
  assert.match(mig, /NOTA §104: CP 1\.362\/2025 é consulta pública/);
  assert.doesNotMatch(mig, /delete from/i);
  for (const m of MODELOS_RT_68) {
    if ((m.corpo ?? '').includes('§104/C')) {
      assert.ok(mig.includes(`('${m.id}',`), `055 sem ${m.id}`);
    }
  }
});
