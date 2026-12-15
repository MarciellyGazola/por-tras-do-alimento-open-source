// Onda §76 (frente B) — testes do módulo Auditorias.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AchadoAuditoria, Auditoria } from '../types/domain';
import {
  alertasAuditorias,
  montarItensAuditoria,
  montarNcProposta,
  montarRelatorioAuditoria,
  naturezaAuditoria,
  ehSaudiGap,
  rotuloVersaoNorma,
  prazoPadraoPlanoAcao,
  resumoChecklistAuditoria,
  sanitizarTextoRelatorio,
  validarAuditoriaInput,
} from './auditoriasLogic';
import { createDemoSeedData } from './demoData';

let seq = 0;
const gerarId = () => `id-${++seq}`;

function achado(patch: Partial<AchadoAuditoria> = {}): AchadoAuditoria {
  return {
    id: 'ach-1', itemId: null, descricao: 'Registro com lacuna',
    evidencia: 'Ficha sem lançamento', severidade: 'maior',
    acaoCorretiva: 'Reconstituir e retreinar', responsavel: 'Responsável',
    prazoPlanoAcao: '2026-12-20', status: 'aberto',
    verificacaoEficacia: null, ncProposta: null, ...patch,
  };
}

function auditoria(patch: Partial<Auditoria> = {}): Auditoria {
  return {
    id: 'aud-1', estabId: null, auditadoNome: 'Granja Demonstração (fictícia)',
    tipo: 'externa-esquema', esquema: 'Global FS avícola exportação',
    templateId: 'avicola', dataCampo: '2026-12-10', dataRelatorio: '2026-12-11',
    local: 'Aviários 1 e 2', cidade: 'Cidade/RS', contato: 'Contato',
    escopo: null, status: 'plano-acao',
    itens: montarItensAuditoria('avicola', gerarId),
    achados: [achado()], ativo: true,
    criadoEm: '2026-12-01T00:00:00.000Z', atualizadoEm: '2026-12-01T00:00:00.000Z',
    ...patch,
  };
}

test('prazo padrão do plano de ação segue §59: crítica 7d, maior 15d, menor/observação 30d', () => {
  assert.equal(prazoPadraoPlanoAcao('critica', '2026-12-10'), '2026-12-17');
  assert.equal(prazoPadraoPlanoAcao('maior', '2026-12-10'), '2026-12-25');
  assert.equal(prazoPadraoPlanoAcao('menor', '2026-12-10'), '2027-01-09');
  assert.equal(prazoPadraoPlanoAcao('observacao', '2026-12-10'), '2027-01-09');
});

test('checklist avícola traz estrutura da auditoria + itens genéricos, sem texto de esquema', () => {
  const itens = montarItensAuditoria('avicola', gerarId);
  assert.ok(itens.length >= 15);
  assert.ok(itens.some((i) => i.setor === 'Reunião de abertura'));
  assert.ok(itens.some((i) => i.setor === 'Reunião de encerramento'));
  assert.ok(itens.some((i) => /biosseguridade/i.test(i.setor)));
  const texto = itens.map((i) => i.descricao).join(' ');
  assert.doesNotMatch(texto, /globalg\.?a\.?p|saudi|fssc|brcgs|\bifs\b/i);
  assert.ok(itens.every((i) => i.avaliacao === 'NE'));
});

test('checklist reusa template por segmento §75 (pescado) com fonte', () => {
  const itens = montarItensAuditoria('pescado-reembalagem', gerarId);
  assert.ok(itens.length > 20);
  assert.ok(itens.some((i) => /\[.+\]/.test(i.descricao)));
});

test('contador X de Y avaliados conta C/NC/NA/OBS e ignora NE', () => {
  const resumo = resumoChecklistAuditoria([
    { avaliacao: 'C' }, { avaliacao: 'NC' }, { avaliacao: 'NA' },
    { avaliacao: 'OBS' }, { avaliacao: 'NE' },
  ]);
  assert.equal(resumo.rotulo, '4 de 5 avaliados');
  assert.equal(resumo.naoConformes, 1);
  assert.equal(resumo.observacoes, 1);
});

test('NC proposta: sem cliente RT não monta; com cliente mapeia severidade→criticidade e RNC', () => {
  assert.equal(montarNcProposta(auditoria(), achado(), gerarId), null);
  const nc = montarNcProposta(
    auditoria({ estabId: 'estab-1' }),
    achado({ severidade: 'critica' }),
    gerarId
  );
  assert.ok(nc);
  assert.equal(nc.criticidade, 'critica');
  assert.equal(nc.exigeRnc, true);
  assert.equal(nc.prazo, '2026-12-20');
  const ncMenor = montarNcProposta(
    auditoria({ estabId: 'estab-1' }),
    achado({ severidade: 'observacao' }),
    gerarId
  );
  assert.equal(ncMenor?.criticidade, 'baixa');
  assert.equal(ncMenor?.exigeRnc, false);
});

test('relatório PT: capa, escopo, metodologia, resumo, achados e conclusão sem certificação', () => {
  const rel = montarRelatorioAuditoria(auditoria(), 'pt');
  assert.match(rel.texto, /RELATÓRIO DE AUDITORIA/);
  assert.match(rel.texto, /Granja Demonstração/);
  assert.match(rel.texto, /metodologia não marcada/i);
  assert.match(rel.texto, /Maior: 1/);
  assert.match(rel.texto, /não constitui certificação/i);
  assert.match(rel.texto, /Responsável Técnica/);
});

test('relatório EN completo e honesto (Technical Responsible, sem prometer aprovação)', () => {
  const rel = montarRelatorioAuditoria(auditoria(), 'en');
  assert.match(rel.texto, /AUDIT REPORT/);
  assert.match(rel.texto, /Technical Responsible \/ Food Safety Auditor/);
  assert.match(rel.texto, /methodology not marked/i);
  assert.match(rel.texto, /Major: 1/);
  assert.match(rel.texto, /does not constitute certification, approval/i);
  assert.doesNotMatch(rel.texto, /Relatório|achado|prazo/i);
});

test('relatório nunca traz preço, CPF nem nome de cliente real — mesmo com texto livre sujo', () => {
  const suja = auditoria({
    escopo: 'Diária de R$ 400,00 combinada; CPF 123.456.789-09 do contato.',
    achados: [achado({ descricao: 'Achado com US$ 100 e 12345678909 no texto' })],
  });
  for (const idioma of ['pt', 'en'] as const) {
    const rel = montarRelatorioAuditoria(suja, idioma);
    assert.doesNotMatch(rel.texto, /R\$|US\$/);
    assert.doesNotMatch(rel.texto, /\d{3}\.?\d{3}\.?\d{3}-?\d{2}/);
    assert.doesNotMatch(rel.texto, /Balbinotti|Razia|Intertek|Qualimark/i);
  }
  assert.equal(sanitizarTextoRelatorio('valor R$ 1.234,56 fim'), 'valor [removido] fim');
});

test('validação recusa CPF em qualquer campo (LGPD) e exige auditado/esquema', () => {
  const base = { ...auditoria(), ativo: true };
  assert.equal(validarAuditoriaInput(base), null);
  assert.match(
    validarAuditoriaInput({ ...base, contato: 'Fulano 123.456.789-09' }) ?? '',
    /CPF/
  );
  assert.ok(validarAuditoriaInput({ ...base, auditadoNome: ' ' }));
  assert.ok(validarAuditoriaInput({ ...base, esquema: '' }));
});

test('alertas derivados: campo próximo, relatório vencido e plano de ação vencendo; concluída não alerta', () => {
  const hoje = '2026-12-11';
  const agendada = auditoria({
    id: 'a1', status: 'agendada', dataCampo: '2026-12-15', achados: [],
  });
  const relatorio = auditoria({
    id: 'a2', status: 'relatorio', dataRelatorio: '2026-12-09', achados: [],
  });
  const plano = auditoria({ id: 'a3', status: 'plano-acao' });
  const concluida = auditoria({ id: 'a4', status: 'concluida' });
  const alertas = alertasAuditorias([agendada, relatorio, plano, concluida], hoje);
  assert.ok(alertas.some((a) => a.auditoriaId === 'a1' && a.estado === 'vencendo'));
  assert.ok(alertas.some((a) => a.auditoriaId === 'a2' && a.estado === 'vencido'));
  assert.ok(alertas.some((a) => a.auditoriaId === 'a3' && /Plano de ação/.test(a.item)));
  assert.ok(!alertas.some((a) => a.auditoriaId === 'a4'));
  // achado verificado eficaz sai do alerta
  const eficaz = auditoria({
    id: 'a5', status: 'plano-acao',
    achados: [achado({ status: 'verificado-eficaz' })],
  });
  assert.equal(alertasAuditorias([eficaz], hoje).length, 0);
});

test('seed demo: 1 auditoria avícola fictícia com achados + 1 interna BPF, sem preço/CPF', () => {
  const seed = createDemoSeedData();
  assert.equal(seed.auditorias.length, 2);
  const avicola = seed.auditorias.find((a) => a.templateId === 'avicola');
  const interna = seed.auditorias.find((a) => a.tipo === 'interna-bpf');
  assert.ok(avicola && avicola.achados.length >= 1 && avicola.estabId === null);
  assert.match(avicola.auditadoNome, /demonstração|fictícia/i);
  assert.ok(interna && interna.estabId);
  const texto = JSON.stringify(seed.auditorias);
  assert.doesNotMatch(texto, /R\$|\d{3}\.\d{3}\.\d{3}-\d{2}/);
  const rel = montarRelatorioAuditoria(avicola, 'en');
  assert.doesNotMatch(rel.texto, /R\$|Balbinotti|Razia/i);
});

// --- §78: natureza, Saudi G.A.P. isolado, versão fixada, revisão humana -----

test('§78: interna/diagnóstico é preparação/autoavaliação, nunca certificação', () => {
  const interna = naturezaAuditoria({ tipo: 'interna-bpf', esquema: 'Interna BPF' });
  assert.match(interna.rotulo, /Preparação \/ autoavaliação/);
  assert.match(interna.descricao, /não é auditoria de certificação/);
  const diag = naturezaAuditoria({ tipo: 'diagnostico', esquema: 'Diagnóstico' });
  assert.match(diag.rotulo, /autoavaliação/);
  const externa = naturezaAuditoria({ tipo: 'externa-esquema', esquema: 'Esquema X' });
  assert.match(externa.descricao, /não é certificação/);
});

test('§78: Saudi G.A.P. é produção primária isolada do fluxo industrial', () => {
  assert.equal(ehSaudiGap('Saudi G.A.P.'), true);
  assert.equal(ehSaudiGap('Interna BPF'), false);
  const n = naturezaAuditoria({ tipo: 'externa-esquema', esquema: 'Saudi G.A.P.' });
  assert.match(n.rotulo, /Produção primária/);
  assert.match(n.descricao, /fluxo separado do industrial/);
});

test('§78: versão da norma fixada é exibida; ausência é declarada', () => {
  assert.equal(rotuloVersaoNorma({ versaoNorma: 'Ed. 2025' }), 'Ed. 2025');
  assert.match(rotuloVersaoNorma({ versaoNorma: null }), /não fixada/);
  const rel = montarRelatorioAuditoria(
    auditoria({ versaoNorma: 'Ed. 2025' }), 'pt'
  );
  assert.ok(rel.capa.some(([k, v]) => /Versão da norma/.test(k) && v === 'Ed. 2025'));
  assert.ok(rel.capa.some(([k]) => k === 'Natureza'));
});

test('§78: relatório EN avisa revisão humana antes de sair; sem marca de certificadora', () => {
  const rel = montarRelatorioAuditoria(auditoria(), 'en');
  assert.match(rel.texto, /Human review required before issuing or sending/);
  assert.match(rel.conclusao, /Human review required/);
  assert.doesNotMatch(rel.texto, /intertek/i);
  const relPt = montarRelatorioAuditoria(
    auditoria({ tipo: 'interna-bpf', esquema: 'Interna BPF' }), 'pt'
  );
  assert.match(relPt.texto, /Preparação \/ autoavaliação/);
  assert.match(relPt.texto, /Revisão humana obrigatória/);
});
test('§104: relatório traz nome/CRMV do cadastro e só metodologia marcada', () => {
  const rel = montarRelatorioAuditoria(auditoria({ auditoraNome: 'Marcielly Borba Gazola', auditoraRegistro: 'CRMV-RS 25629', metodologiaMarcada: ['observacao', 'registros'] }), 'pt');
  assert.match(rel.texto, /Marcielly Borba Gazola — CRMV-RS 25629/);
  assert.match(rel.texto, /observação em campo; análise de registros/);
  assert.doesNotMatch(rel.texto, /reunião de abertura/);
  assert.match(montarRelatorioAuditoria(auditoria(), 'pt').texto, /metodologia não marcada/);
});
