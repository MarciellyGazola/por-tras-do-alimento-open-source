// Onda §78 Frente C — restore automatizado do backup v2 em ambiente
// isolado + integridade de schema (consenso relay: backup só é
// backup com restore testado).
//
// O que estes testes PROVAM:
// - seed demo completo → export v2 → arquivo JSON (stringify/parse,
//   como o download/upload real) → restore em coleções novas em
//   memória, com igualdade de contagem E conteúdo coleção a
//   coleção, incluindo as ~30 extras do v2;
// - o estado restaurado é isolado (mutar ele não toca o original
//   nem o objeto do arquivo);
// - arquivo com coleção faltando/corrompida, contagem divergente,
//   id duplicado ou versão desconhecida é RECUSADO inteiro
//   (tudo-ou-nada), nunca aplicado parcialmente em silêncio;
// - Storage/anexos físicos fora do JSON são declarados, não
//   fingidos como restaurados.
//
// O que NÃO provam (limite declarado): gravação no Supabase real
// (a importação da tela grava só as 4 coleções core e agora avisa
// isso explicitamente) nem restauração dos arquivos do Storage.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoSeedData } from './demoData';
import {
  buildBackupExportJson,
  parseBackupV17Json,
  restaurarBackupV2Json,
} from './mappers';

// Espelha `colecoesExtras` que o App.tsx passa para a BackupPage
// (§74). Seed demo não tem referenciasTemperatura nem
// verificacoesEficacia (carregadas à parte no app) → listas vazias,
// como um app recém-carregado sem esses registros. `normas` é o
// monitor do seed; `produtoItens`, o produtoInsumos.
const CHAVES_EXTRAS_APP = [
  'referenciasTemperatura', 'exigencias', 'respostas', 'financeiro',
  'agenda', 'rotinas', 'tempo', 'modelos', 'docs', 'casos',
  'verificacoesEficacia', 'perigos', 'arts', 'pacs', 'normas',
  'verificacoes', 'precos', 'portfolio', 'insumos', 'produtos',
  'produtoItens', 'revisoes', 'checklistSetor', 'recebidos',
  'produtosPadrao', 'rotulos', 'treinamentos', 'treinamentoProgresso',
  'operacao', 'auditorias',
] as const;

function montarEstadoDemo() {
  const seed = createDemoSeedData(new Date('2026-12-11T12:00:00.000Z'));
  const extras: Record<string, unknown[]> = {
    referenciasTemperatura: [],
    exigencias: seed.exigencias,
    respostas: seed.respostas,
    financeiro: seed.financeiro,
    agenda: seed.agenda,
    rotinas: seed.rotinas,
    tempo: seed.tempo,
    modelos: seed.modelos,
    docs: seed.docs,
    casos: seed.casos,
    verificacoesEficacia: [],
    perigos: seed.perigos,
    arts: seed.arts,
    pacs: seed.pacs,
    normas: seed.monitor,
    verificacoes: seed.verificacoes,
    precos: seed.precos,
    portfolio: seed.portfolio,
    insumos: seed.insumos,
    produtos: seed.produtos,
    produtoItens: seed.produtoInsumos,
    revisoes: seed.revisoes,
    checklistSetor: seed.checklistSetor,
    recebidos: seed.recebidos,
    produtosPadrao: seed.produtosPadrao,
    rotulos: seed.rotulos,
    treinamentos: seed.treinamentos,
    treinamentoProgresso: seed.treinamentoProgresso,
    operacao: seed.operacao,
    auditorias: seed.auditorias,
  };
  return { seed, extras };
}

/** Exporta e simula o arquivo real: download (.json) + leitura. */
function exportarArquivoV2() {
  const { seed, extras } = montarEstadoDemo();
  const payload = buildBackupExportJson(
    seed.estab, seed.anexos, seed.checklist, seed.visitas, extras
  );
  const arquivo = JSON.parse(JSON.stringify(payload)) as Record<string, any>;
  return { seed, extras, arquivo };
}

const cloneJson = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

test('§78 restore v2: seed demo completo volta igual, coleção a coleção (core + extras)', () => {
  const { seed, extras, arquivo } = exportarArquivoV2();
  assert.equal(arquivo.versao, '2.0');
  assert.deepEqual(Object.keys(arquivo.colecoes).sort(), [...CHAVES_EXTRAS_APP].sort());

  const restaurado = restaurarBackupV2Json(arquivo);

  // Contagens declaradas conferem com o estado original.
  assert.equal(restaurado.contagens.estab, seed.estab.length);
  assert.equal(restaurado.contagens.anexos, seed.anexos.length);
  assert.equal(restaurado.contagens.checklist, seed.checklist.length);
  assert.equal(restaurado.contagens.visitas, seed.visitas.length);
  for (const nome of CHAVES_EXTRAS_APP) {
    assert.equal(restaurado.contagens[nome], extras[nome].length, `contagem ${nome}`);
    assert.equal(restaurado.colecoes[nome].length, extras[nome].length, `tamanho ${nome}`);
  }

  // Conteúdo idêntico (não só contagem), incluindo campos §76 do
  // cliente que o parser antes descartava em silêncio.
  assert.deepEqual(restaurado.estab, cloneJson(seed.estab));
  assert.deepEqual(restaurado.anexos, cloneJson(seed.anexos));
  assert.deepEqual(restaurado.checklist, cloneJson(seed.checklist));
  assert.deepEqual(restaurado.visitas, cloneJson(seed.visitas));
  for (const nome of CHAVES_EXTRAS_APP) {
    assert.deepEqual(restaurado.colecoes[nome], cloneJson(extras[nome]), `conteúdo ${nome}`);
  }
  assert.deepEqual(restaurado.warnings, []);
});

test('§78 restore v2: ambiente isolado — mutar o restaurado não toca original nem arquivo', () => {
  const { seed, arquivo } = exportarArquivoV2();
  const arquivoAntes = JSON.stringify(arquivo);
  const restaurado = restaurarBackupV2Json(arquivo);

  restaurado.estab[0].nome = 'MUTADO';
  (restaurado.colecoes.pacs[0] as Record<string, unknown>).titulo = 'MUTADO';
  restaurado.colecoes.perigos.length = 0;

  assert.notEqual(seed.estab[0].nome, 'MUTADO');
  assert.equal(JSON.stringify(arquivo), arquivoAntes);
});

test('§78 restore v2: Storage fora do JSON é declarado, nunca fingido como restaurado', () => {
  const { seed, arquivo } = exportarArquivoV2();
  const restaurado = restaurarBackupV2Json(arquivo);
  assert.equal(restaurado.storage.arquivosIncluidos, false);
  assert.equal(restaurado.storage.anexosReferenciados, seed.anexos.length);
  assert.match(restaurado.storage.aviso, /Storage/);
  assert.match(restaurado.storage.aviso, /NÃO foram restaurados/);
});

test('§78 importação da tela lê o próprio backup v2 (core) e avisa as extras não restauradas', () => {
  // Regressão: `colecoes` do v2 era tratado como container da v17 e
  // o próprio backup completo era recusado como "nenhum registro".
  const { seed, arquivo } = exportarArquivoV2();
  const parsed = parseBackupV17Json(arquivo);
  assert.equal(parsed.estab.length, seed.estab.length);
  assert.equal(parsed.anexos.length, seed.anexos.length);
  assert.equal(parsed.checklist.length, seed.checklist.length);
  assert.equal(parsed.visitas.length, seed.visitas.length);
  const aviso = parsed.warnings.find((w) => w.includes('NÃO são restauradas'));
  assert.ok(aviso, 'extras do v2 têm que ser declaradas na pré-visualização');
  assert.match(aviso, /pacs \(2\)/);
  assert.match(aviso, /financeiro \(3\)/);
});

test('§78 integridade: restore recusa coleção core faltando ou corrompida, sem aplicar nada', () => {
  const { arquivo } = exportarArquivoV2();
  const semVisitas = cloneJson(arquivo);
  delete semVisitas.visitas;
  assert.throws(() => restaurarBackupV2Json(semVisitas), /"visitas"/);

  const checklistCorrompida = cloneJson(arquivo);
  checklistCorrompida.checklist = 'não é lista';
  assert.throws(() => restaurarBackupV2Json(checklistCorrompida), /"checklist"/);

  const semColecoes = cloneJson(arquivo);
  delete semColecoes.colecoes;
  assert.throws(() => restaurarBackupV2Json(semColecoes), /colecoes/);

  const extraCorrompida = cloneJson(arquivo);
  extraCorrompida.colecoes.pacs = { id: 'p1' };
  assert.throws(() => restaurarBackupV2Json(extraCorrompida), /pacs/);

  const registroCorrompido = cloneJson(arquivo);
  registroCorrompido.colecoes.arts = ['texto solto'];
  registroCorrompido.contagens.arts = 1;
  assert.throws(() => restaurarBackupV2Json(registroCorrompido), /arts/);
});

test('§78 integridade: contagem divergente/ausente (arquivo truncado) é recusada no restore e na importação', () => {
  const { arquivo } = exportarArquivoV2();

  // Truncado: coleção perdeu registros mas a contagem declara mais.
  const truncado = cloneJson(arquivo);
  truncado.colecoes.perigos = truncado.colecoes.perigos.slice(0, 10);
  assert.throws(() => restaurarBackupV2Json(truncado), /perigos/);
  assert.throws(() => parseBackupV17Json(cloneJson(truncado)), /perigos/);

  // Coleção extra apagada, contagem continua declarando.
  const semExtra = cloneJson(arquivo);
  delete semExtra.colecoes.financeiro;
  assert.throws(() => restaurarBackupV2Json(semExtra), /financeiro/);

  // Sem contagens: integridade não conferível.
  const semContagens = cloneJson(arquivo);
  delete semContagens.contagens;
  assert.throws(() => restaurarBackupV2Json(semContagens), /contagens/);
  assert.throws(() => parseBackupV17Json(cloneJson(semContagens)), /contagens/);

  // Contagem de uma coleção apagada junto: restore exige contagem
  // de tudo que está presente e recusa o que falta declarar.
  const semContagemPacs = cloneJson(arquivo);
  delete semContagemPacs.contagens.pacs;
  assert.throws(() => restaurarBackupV2Json(semContagemPacs), /pacs/);
});

test('§78 integridade: versão desconhecida/ausente é recusada; v17 antigo continua aceito', () => {
  const { arquivo } = exportarArquivoV2();
  const v3 = cloneJson(arquivo);
  v3.versao = '3.0';
  assert.throws(() => restaurarBackupV2Json(v3), /versão/i);
  assert.throws(() => parseBackupV17Json(cloneJson(v3)), /desconhecida/);

  const semVersao = cloneJson(arquivo);
  delete semVersao.versao;
  assert.throws(() => restaurarBackupV2Json(semVersao), /v2\.0/);

  // Backup antigo da v17 (sem versao/contagens, container colecoes)
  // segue importável como antes.
  const v17 = {
    colecoes: {
      estab: [{ id: 'e1', nome: 'Cliente Antigo', situacao: 'Ativo' }],
      anexos: [],
      checklist: [],
    },
  };
  const parsed = parseBackupV17Json(v17);
  assert.equal(parsed.estab.length, 1);
  assert.equal(parsed.estab[0].nome, 'Cliente Antigo');
});

test('§78 integridade: registro core inválido ou id duplicado recusa o restore inteiro', () => {
  const { arquivo } = exportarArquivoV2();

  // Cliente sem nome: parser descartaria — restore não aceita parcial.
  const semNome = cloneJson(arquivo);
  delete semNome.estab[0].nome;
  assert.throws(() => restaurarBackupV2Json(semNome), /estab/);

  const duplicado = cloneJson(arquivo);
  duplicado.colecoes.pacs.push(cloneJson(duplicado.colecoes.pacs[0]));
  duplicado.contagens.pacs += 1;
  assert.throws(() => restaurarBackupV2Json(duplicado), /duplicado/);
});

test('§78 integridade: importação declara registros descartados (checklist/visita/não-objeto)', () => {
  const parsed = parseBackupV17Json({
    estab: [{ id: 'e1', nome: 'Cliente' }, 'lixo'],
    anexos: [],
    checklist: [{ estabId: 'e1' }], // sem key
    visitas: [{ estabId: 'e1' }], // sem data
  });
  assert.equal(parsed.estab.length, 1);
  assert.equal(parsed.checklist.length, 0);
  assert.equal(parsed.visitas.length, 0);
  assert.ok(parsed.warnings.some((w) => /inválido\(s\) ignorado\(s\) em clientes/.test(w)));
  assert.ok(parsed.warnings.some((w) => /checklist incompleto/.test(w)));
  assert.ok(parsed.warnings.some((w) => /Visita incompleta/.test(w)));
});
