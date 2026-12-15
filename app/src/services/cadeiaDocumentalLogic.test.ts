// §81 (frente C) — testes da cadeia documental autocriável.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Anexo, ChecklistItem, Doc, Estab, Modelo } from '../types/domain';
import {
  MAPA_DEPENDENCIAS,
  NOS_EXTRAS,
  casarModelo,
  estadoCadeiaCliente,
  filaPedidosDocumentos,
  gerarRascunhoDependente,
  getNoCadeia,
  resumoCadeia,
} from './cadeiaDocumentalLogic';
import { CAT_DOCS } from '../utils/catDocs';

const HOJE = '2026-12-11';

function estab(patch: Partial<Estab> = {}): Estab {
  return {
    id: 'e1', nome: 'Pescados Demo', razao: null, cnpj: null, segmento: null,
    cidade: 'Rio dos Índios', endereco: null, responsavel: null, contato: null,
    situacao: 'Ativo', arquivado: false, arquivadoEm: null, obs: null,
    criadoEm: '2026-01-01T00:00:00Z', atualizadoEm: '2026-01-01T00:00:00Z',
    ...patch,
  };
}

function item(key: string, status: ChecklistItem['status'], validade: string | null = null): ChecklistItem {
  return {
    id: `e1__${key}`, estabId: 'e1', key, status, anexoId: null, validade,
    origemTem: status === 'tem' ? 'confirmado_rt' : null,
    temEm: null, temArquivoId: null,
    criadoEm: '2026-01-01T00:00:00Z', atualizadoEm: '2026-01-01T00:00:00Z',
  };
}

function modelo(titulo: string, categoria: string | null, corpo = 'Corpo {{nome}} {{cnpj}} {{campo_livre}}'): Modelo {
  return {
    id: `m-${titulo}`, titulo, categoria, corpo, pastaPadrao: null,
    criadoEm: '2026-01-01T00:00:00Z', atualizadoEm: '2026-01-01T00:00:00Z',
  };
}

const MODELOS: Modelo[] = [
  modelo('Fluxograma de produção — pescado', 'Produção'),
  modelo('Manual de Boas Práticas de Fabricação', 'BPF'),
  modelo('Contrato de responsabilidade técnica mensal', 'Comercial'),
];

test('mapa: 18 CAT_DOCS + 4 extras, grafo consistente e acíclico', () => {
  assert.equal(MAPA_DEPENDENCIAS.length, 22);
  for (const d of CAT_DOCS) assert.ok(getNoCadeia(d.key), `falta ${d.key}`);
  for (const k of NOS_EXTRAS) assert.ok(getNoCadeia(k), `falta extra ${k}`);
  const keys = new Set(MAPA_DEPENDENCIAS.map((n) => n.key));
  assert.equal(keys.size, 22);
  for (const no of MAPA_DEPENDENCIAS) {
    // gerável XOR não-gerável, sempre com caminho declarado
    assert.ok(Boolean(no.geravelPorModelo) !== Boolean(no.naoGeravelMotivo), no.key);
    assert.ok(no.baseLegal.length > 0, no.key);
    for (const dep of no.dependeDe) {
      assert.ok(keys.has(dep), `${no.key} depende de ${dep} inexistente`);
      assert.ok(getNoCadeia(dep)?.gera.includes(no.key), `gera inconsistente ${dep}->${no.key}`);
    }
    for (const g of no.gera)
      assert.ok(getNoCadeia(g)?.dependeDe.includes(no.key), `dependeDe inconsistente ${no.key}->${g}`);
  }
  // acíclico: DFS
  const visitado = new Set<string>();
  const pilha = new Set<string>();
  const dfs = (k: string): void => {
    assert.ok(!pilha.has(k), `ciclo em ${k}`);
    if (visitado.has(k)) return;
    pilha.add(k);
    for (const dep of getNoCadeia(k)?.dependeDe ?? []) dfs(dep);
    pilha.delete(k);
    visitado.add(k);
  };
  for (const no of MAPA_DEPENDENCIAS) dfs(no.key);
});

test('estado: checklist manda, vencido rebaixa, sem item = a_conferir, anexo não vira tem', () => {
  const checklist = [
    item('contrato_social_cnpj', 'tem'),
    item('alvara_sanitario', 'tem', '2026-01-01'), // vencido
    item('manual_bpf', 'falta'),
    item('registro_inspecao', 'n.a.'),
  ];
  const anexos: Anexo[] = [{
    id: 'a1', estabId: 'e1', visitaId: null, pasta: 'x',
    nome: 'manual-de-boas-praticas.pdf', tipo: null, tamanho: 1, assetId: 'x',
    url: null, validade: null, obs: null, enviadoEm: '', criadoEm: '', atualizadoEm: '',
  }];
  const estados = estadoCadeiaCliente(estab(), checklist, anexos, [], HOJE);
  const por = (k: string) => estados.find((e) => e.key === k)!;
  assert.equal(por('contrato_social_cnpj').estado, 'tem');
  assert.equal(por('alvara_sanitario').estado, 'vencido');
  assert.equal(por('manual_bpf').estado, 'falta'); // anexo NÃO promove (§63)
  assert.ok(por('manual_bpf').evidencia?.includes('manual-de-boas-praticas.pdf'));
  assert.equal(por('registro_inspecao').estado, 'n.a.');
  assert.equal(por('fluxograma_producao').estado, 'a_conferir'); // extra sem item
  // bloqueios: manual depende de diagnóstico + fluxograma (a_conferir)
  assert.deepEqual(por('manual_bpf').bloqueios.sort(), ['diagnostico_inicial', 'fluxograma_producao']);
  const resumo = resumoCadeia(estados);
  assert.equal(resumo.tem, 1);
  assert.equal(resumo.vencido, 1);
  assert.ok(resumo.obrigatoriosPendentes > 0);
});

test('fila: obrigatórios primeiro, só acionáveis, tipos enviar/gerar/instruir', () => {
  const checklist = [
    item('contrato_social_cnpj', 'tem'),
    item('alvara_sanitario', 'tem', '2026-01-01'), // vencido, órgão -> enviar
    item('contrato_consultoria', 'falta'), // modelo existe -> gerar-rascunho
    item('diagnostico_inicial', 'falta'), // sem modelo -> instruir
    item('manual_bpf', 'falta'), // bloqueado (diagnóstico/fluxograma) -> fora
    item('fichas_tecnicas', 'falta'), // bloqueado -> fora
  ];
  const fila = filaPedidosDocumentos(estab(), checklist, [], [], MODELOS, HOJE);
  const keys = fila.map((p) => p.key);
  assert.ok(!keys.includes('manual_bpf'));
  assert.ok(!keys.includes('fichas_tecnicas'));
  // primeiro é obrigatório vencido
  assert.equal(fila[0].key, 'alvara_sanitario');
  assert.equal(fila[0].tipo, 'enviar');
  assert.match(fila[0].motivo, /renovado/);
  const contrato = fila.find((p) => p.key === 'contrato_consultoria')!;
  assert.equal(contrato.tipo, 'gerar-rascunho');
  assert.equal(contrato.modeloTitulo, 'Contrato de responsabilidade técnica mensal');
  assert.ok(contrato.gera.some((g) => g.includes('ART')));
  const diag = fila.find((p) => p.key === 'diagnostico_inicial')!;
  assert.equal(diag.tipo, 'instruir');
  assert.match(diag.motivo, /Me instrua/);
  // obrigatórios antes dos de desenvolvimento
  const idxObrig = fila.map((p, i) => (p.obrigatorio ? i : -1)).filter((i) => i >= 0);
  const idxDesenv = fila.map((p, i) => (!p.obrigatorio ? i : -1)).filter((i) => i >= 0);
  assert.ok(Math.max(...idxObrig) < Math.min(...idxDesenv));
});

test('fila: um gera o outro — cumprida a dependência, o próximo entra', () => {
  const base = [item('contrato_social_cnpj', 'tem'), item('diagnostico_inicial', 'falta')];
  let fila = filaPedidosDocumentos(estab(), base, [], [], MODELOS, HOJE);
  assert.ok(!fila.some((p) => p.key === 'fluxograma_producao'));
  const depois = [item('contrato_social_cnpj', 'tem'), item('diagnostico_inicial', 'tem'),
    item('fluxograma_producao', 'falta')];
  fila = filaPedidosDocumentos(estab(), depois, [], [], MODELOS, HOJE);
  const fluxo = fila.find((p) => p.key === 'fluxograma_producao')!;
  assert.equal(fluxo.tipo, 'gerar-rascunho');
  assert.ok(fluxo.gera.some((g) => g.includes('Manual')));
});

test('fila: a_conferir pede envio/confirmação antes de gerar duplicado', () => {
  const fila = filaPedidosDocumentos(
    estab(), [item('contrato_social_cnpj', 'tem')], [], [], MODELOS, HOJE,
  );
  const fluxo = fila.find((p) => p.key === 'fluxograma_producao');
  // fluxograma está bloqueado pelo diagnóstico a_conferir; diagnóstico entra como enviar
  assert.equal(fluxo, undefined);
  const diag = fila.find((p) => p.key === 'diagnostico_inicial')!;
  assert.equal(diag.tipo, 'enviar');
  assert.match(diag.motivo, /confirme que falta/);
});

test('rascunho: substitui conhecidos, marca [preencher], cabeçalho RASCUNHO + fonte', () => {
  const r = gerarRascunhoDependente('fluxograma_producao', estab(), MODELOS, HOJE);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.match(r.texto, /^RASCUNHO — revisar/);
  assert.match(r.texto, /Fonte do padrão: modelo "Fluxograma de produção — pescado"/);
  assert.ok(r.texto.includes('Pescados Demo'));
  assert.ok(r.texto.includes('[preencher: cnpj]'));
  assert.ok(r.texto.includes('[preencher: campo_livre]'));
  assert.deepEqual(r.pendencias.sort(), ['campo_livre', 'cnpj']);
  assert.ok(!r.texto.includes('{{'));
});

test('rascunho: não gerável e sem modelo declaram o porquê (não inventa)', () => {
  const alvara = gerarRascunhoDependente('alvara_sanitario', estab(), MODELOS, HOJE);
  assert.equal(alvara.ok, false);
  if (!alvara.ok) assert.match(alvara.motivo, /não é gerável/);
  const fichas = gerarRascunhoDependente('fichas_tecnicas', estab(), MODELOS, HOJE);
  assert.equal(fichas.ok, false);
  if (!fichas.ok) assert.match(fichas.motivo, /Me instrua/);
  assert.equal(gerarRascunhoDependente('inexistente', estab(), MODELOS, HOJE).ok, false);
});

test('casarModelo: título manda, categoria desempata, corpo vazio não casa', () => {
  const no = getNoCadeia('fluxograma_producao')!;
  const modelos = [
    modelo('Fluxograma genérico', 'Outra'),
    modelo('Fluxograma de produção — pescado', 'Produção'),
    modelo('Fluxograma vazio', 'Produção', '   '),
  ];
  assert.equal(casarModelo(no, modelos)?.titulo, 'Fluxograma de produção — pescado');
  assert.equal(casarModelo(getNoCadeia('alvara_sanitario')!, modelos), null);
});

test('doc final existente é evidência a conferir, nunca tem automático', () => {
  const docs: Doc[] = [{
    id: 'd1', estabId: 'e1', modeloId: null, titulo: 'Fluxograma de produção — pescado',
    corpo: 'x', versao: 1, status: 'final', criadoEm: '', atualizadoEm: '',
  }];
  const estados = estadoCadeiaCliente(estab(), [], [], docs, HOJE);
  const fluxo = estados.find((e) => e.key === 'fluxograma_producao')!;
  assert.equal(fluxo.estado, 'a_conferir');
  assert.match(fluxo.evidencia ?? '', /confirmar no checklist/);
});
