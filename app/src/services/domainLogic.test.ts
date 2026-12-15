import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCnpj, validateCnpj, findDuplicateCnpj } from '../utils/cnpj';
import {
  formatDateBR,
  parseDateBRToISO,
  getValidadeStatus,
  daysUntilValidade,
} from '../utils/date';
import { matchesAccentInsensitive } from '../utils/search';
import { CAT_DOCS, suggestAnexoForChecklistItem } from '../utils/catDocs';
import {
  buildVisitaNcReportEntries,
  buildVisitaPdfHeaderDateRow,
  calculateVisitaMetrics,
  evaluateTemperatureConformity,
  formatTempStatusLabel,
  getVisitaTempStatus,
  temReferenciaParaAvaliar,
  hasDuplicateTempMeasurement,
  isMissingReferenciasTableError,
  isMissingVisitasTableError,
  parseNumericValue,
  prepareLocalReferenciasForMigration,
  resolveReferenciasLoadResult,
  TEMP_REFERENCIAS_PADRAO,
} from '../utils/visitaRules';
import { collectValidadeAlerts } from '../utils/validadeAlerts';
import {
  mapEstabRowToApp,
  mapEstabAppToRow,
  mapAnexoRowToApp,
  mapAnexoAppToRow,
  mapChecklistRowToApp,
  mapChecklistAppToRow,
  mapReferenciaTemperaturaAppToRow,
  mapReferenciaTemperaturaRowToApp,
  mapVisitaRowToApp,
  mapVisitaAppToRow,
  mapProduto,
  toProdutoRow,
  parseBackupV17Json,
  resolveEstabCnpjConflicts,
  buildBackupExportJson,
  mergeRecordsById,
} from './mappers';
import {
  PASTAS_ANEXOS,
  type Anexo,
  type AnexoRow,
  type ChecklistItem,
  type ChecklistRow,
  type Estab,
  type EstabRow,
  type ProdutoInput,
  type ProdutoRow,
  type ReferenciaTemperaturaRow,
  type VisitaRow,
} from '../types/domain';

test('CNPJ formatting, check-digit validation, and duplicate detection', () => {
  assert.equal(formatCnpj('11222333000181'), '11.222.333/0001-81');
  assert.equal(validateCnpj('11.222.333/0001-81').valid, true);
  assert.equal(validateCnpj('11.222.333/0001-82').valid, false);
  assert.equal(validateCnpj('00.000.000/0000-00').valid, false);
  assert.equal(validateCnpj('').valid, true);
  assert.equal(validateCnpj('', true).valid, false);

  const clients: Estab[] = [
    {
      id: 'c1',
      nome: 'Pescados Balbinotti',
      razao: null,
      cnpj: '11.222.333/0001-81',
      segmento: null,
      cidade: null,
      endereco: null,
      responsavel: null,
      contato: null,
      situacao: 'Ativo',
      arquivado: false,
      arquivadoEm: null,
      obs: null,
      criadoEm: '2026-01-01T00:00:00.000Z',
      atualizadoEm: '2026-01-01T00:00:00.000Z',
    },
  ];

  assert.equal(findDuplicateCnpj('11222333000181', clients)?.id, 'c1');
  assert.equal(findDuplicateCnpj('11.222.333/0001-81', clients, 'c1'), null);
});

test('Brazilian date formatting, parsing, and 60-day expiration status', () => {
  assert.equal(formatDateBR('2026-11-26'), '26/11/2026');
  assert.equal(parseDateBRToISO('26/11/2026').iso, '2026-11-26');
  assert.equal(parseDateBRToISO('31/02/2026').iso, null);
  assert.ok(parseDateBRToISO('31/02/2026').error);

  const ref = new Date(2026, 10, 26); // 26/11/2026
  assert.equal(daysUntilValidade('2026-11-25', ref), -1);
  assert.equal(getValidadeStatus('2026-11-25', ref), 'vencido');
  assert.equal(getValidadeStatus('2026-11-26', ref), 'vencendo');
  assert.equal(getValidadeStatus('2027-01-25', ref), 'vencendo'); // exactly 60 days
  assert.equal(getValidadeStatus('2027-01-26', ref), 'em_dia'); // 61 days
  assert.equal(getValidadeStatus(null, ref), 'sem_validade');
});

test('Accent-insensitive search matches Portuguese diacritics', () => {
  assert.equal(
    matchesAccentInsensitive('acai', ['Açaí & Sabores do Norte', 'Taquaruçu do Sul']),
    true
  );
  assert.equal(
    matchesAccentInsensitive('taquarucu', ['Açaí & Sabores do Norte', 'Taquaruçu do Sul']),
    true
  );
  assert.equal(
    matchesAccentInsensitive('diagnostico', ['Em diagnóstico']),
    true
  );
  assert.equal(
    matchesAccentInsensitive('11222333', ['11.222.333/0001-81']),
    true
  );
});

test('Explicit snake_case <-> camelCase mappers preserve all fields including visitas', () => {
  const estabRow: EstabRow = {
    id: 'e1',
    nome: 'Pescados Balbinotti',
    razao: 'Balbinotti Ltda',
    cnpj: '11.222.333/0001-81',
    segmento: 'Pescados',
    cidade: 'Frederico Westphalen/RS',
    endereco: null,
    responsavel: 'Carlos',
    contato: '55999999999',
    situacao: 'Pausado',
    arquivado: true,
    arquivado_em: '2026-11-20T12:00:00.000Z',
    obs: 'Obs',
    // §76 (A7): colunas do cadastro estruturado (migração 039)
    alvara_numero: null,
    alvara_validade: null,
    inspecao_tipo: null,
    inspecao_numero: null,
    cnae_principal: null,
    responsavel_legal: null,
    criado_em: '2026-01-01T00:00:00.000Z',
    atualizado_em: '2026-11-20T12:00:00.000Z',
  };

  const estabApp = mapEstabRowToApp(estabRow);
  assert.equal(estabApp.situacao, 'Pausado');
  assert.equal(estabApp.arquivado, true);
  assert.equal(estabApp.arquivadoEm, '2026-11-20T12:00:00.000Z');
  assert.equal(estabApp.criadoEm, '2026-01-01T00:00:00.000Z');
  assert.deepEqual(mapEstabAppToRow(estabApp), estabRow);

  const anexoRow: AnexoRow = {
    id: 'a1',
    estab_id: 'e1',
    visita_id: 'v1',
    pasta: '1 · Cadastro e documentos legais',
    nome: 'art.pdf',
    tipo: 'application/pdf',
    tamanho: 12345,
    asset_id: 'legacy_blob_001',
    url: '/_blob/legacy_blob_001',
    validade: '2026-12-31',
    obs: null,
    enviado_em: '2026-05-01T10:00:00.000Z',
    criado_em: '2026-05-01T10:00:00.000Z',
    atualizado_em: '2026-05-01T10:00:00.000Z',
  };
  const anexoApp = mapAnexoRowToApp(anexoRow);
  assert.equal(anexoApp.estabId, 'e1');
  assert.equal(anexoApp.visitaId, 'v1');
  assert.equal(anexoApp.assetId, 'legacy_blob_001');
  assert.equal(anexoApp.enviadoEm, '2026-05-01T10:00:00.000Z');
  assert.deepEqual(mapAnexoAppToRow(anexoApp), anexoRow);

  const checklistRow: ChecklistRow = {
    id: 'e1__alvara',
    estab_id: 'e1',
    key: 'alvara',
    status: 'tem',
    anexo_id: 'a1',
    validade: '2026-12-31',
    origem_tem: 'confirmado_rt',
    tem_em: '2026-05-01T10:00:00.000Z',
    tem_arquivo_id: 'a1',
    criado_em: '2026-05-01T10:00:00.000Z',
    atualizado_em: '2026-05-01T10:00:00.000Z',
  };
  const checklistApp = mapChecklistRowToApp(checklistRow);
  assert.equal(checklistApp.anexoId, 'a1');
  assert.deepEqual(mapChecklistAppToRow(checklistApp), checklistRow);

  const visitaRow: VisitaRow = {
    id: 'v1',
    estab_id: 'e1',
    data: '2026-11-26',
    tipo: 'Rotina',
    status: 'Concluída',
    itens: [
      { id: 'it-1', setor: 'Recebimento', descricao: 'Conferência', situacao: 'C', obs: null },
    ],
    nc: 0,
    ncs: [],
    temps: [
      {
        id: 't1',
        local: 'Câmara fria — Pescados frescos',
        valorMedido: 1.8,
        operador: '<=',
        limiteRef: 2,
        normaOrigem: 'Ref. técnica',
        conforme: true,
        obs: null,
      },
    ],
    setores: ['Recebimento'],
    obs: 'Tudo conforme',
    pct: 100,
    criado_em: '2026-11-26T10:00:00.000Z',
    atualizado_em: '2026-11-26T10:00:00.000Z',
  };
  const visitaApp = mapVisitaRowToApp(visitaRow);
  assert.equal(visitaApp.estabId, 'e1');
  assert.equal(visitaApp.pct, 100);
  assert.deepEqual(mapVisitaAppToRow(visitaApp), visitaRow);
});

test('v17 backup import supports colecoes, defaults arquivado=false when absent, and preserves explicit boolean arquivado from new-app backups', () => {
  const v17ColecoesJson = {
    versao: 'v17',
    colecoes: {
      estab: [
        {
          id: 'balbinotti',
          nome: 'Pescados Balbinotti',
          cnpj: '11.222.333/0001-81',
          situacao: 'Em diagnóstico',
          // No `arquivado` field (typical v17 backup) -> must default to false / null
          criadoEm: '2026-03-10T10:00:00.000Z',
          atualizadoEm: '2026-03-10T10:00:00.000Z',
        },
        {
          id: 'arquivado-app-novo',
          nome: 'Embutidos Vale do Sol',
          cnpj: '45.997.418/0001-53',
          situacao: 'Encerrado',
          // Explicit boolean `arquivado: true` (backup from new app) -> must be preserved!
          arquivado: true,
          arquivadoEm: '2026-04-01T12:00:00.000Z',
          criadoEm: '2026-01-10T10:00:00.000Z',
          atualizadoEm: '2026-04-01T12:00:00.000Z',
        },
      ],
      anexos: [
        {
          id: 'anx-1',
          estabId: 'balbinotti',
          pasta: '1 · Cadastro e documentos legais',
          nome: 'alvara.pdf',
          tipo: 'application/pdf',
          tamanho: 80000,
          assetId: 'blob_exact_id_42',
          url: '/_blob/blob_exact_id_42',
          validade: '15/12/2026',
          enviadoEm: '2026-03-10T10:05:00.000Z',
        },
        {
          id: 'anx-2',
          estabId: 'balbinotti',
          nome: 'nota_sem_pasta.pdf',
          tipo: 'application/pdf',
          tamanho: 12000,
          assetId: 'asset_sem_pasta',
        },
      ],
      checklist: [
        {
          estabId: 'balbinotti',
          key: 'alvara_sanitario',
          status: 'tem',
          anexoId: 'anx-1',
          validade: '2026-12-15',
        },
      ],
    },
  };

  const parsed = parseBackupV17Json(v17ColecoesJson);
  assert.equal(parsed.estab.length, 2);
  assert.equal(parsed.estab[0].situacao, 'Em diagnóstico');
  assert.equal(parsed.estab[0].arquivado, false);
  assert.equal(parsed.estab[0].arquivadoEm, null);

  assert.equal(parsed.estab[1].situacao, 'Encerrado');
  assert.equal(parsed.estab[1].arquivado, true);
  assert.equal(parsed.estab[1].arquivadoEm, '2026-04-01T12:00:00.000Z');

  assert.equal(parsed.anexos.length, 2);
  assert.equal(parsed.anexos[0].pasta, '1 · Cadastro e documentos legais');
  assert.equal(parsed.anexos[0].assetId, 'blob_exact_id_42');
  assert.equal(parsed.anexos[0].validade, '2026-12-15');
  assert.equal(parsed.anexos[1].pasta, '9 · Outros');
  assert.equal(parsed.legacyBlobAnexosCount, 1);

  assert.equal(parsed.checklist.length, 1);
  assert.equal(parsed.checklist[0].id, 'balbinotti__alvara_sanitario');

  const exported = buildBackupExportJson(parsed.estab, parsed.anexos, parsed.checklist);
  assert.equal(exported.estab[0].situacao, 'Em diagnóstico');
  assert.equal(exported.estab[1].arquivado, true);
  assert.equal(exported.anexos[0].assetId, 'blob_exact_id_42');
});

test('resolveEstabCnpjConflicts skips incoming clients with same CNPJ digits and different ID without throwing', () => {
  const existing: Estab[] = [
    {
      id: 'existing-1',
      nome: 'Pescados Balbinotti',
      razao: null,
      cnpj: '11.222.333/0001-81',
      segmento: null,
      cidade: null,
      endereco: null,
      responsavel: null,
      contato: null,
      situacao: 'Ativo',
      arquivado: false,
      arquivadoEm: null,
      obs: null,
      criadoEm: '2026-01-01T00:00:00.000Z',
      atualizadoEm: '2026-01-01T00:00:00.000Z',
    },
  ];

  const incoming: Estab[] = [
    // Same CNPJ digits, DIFFERENT ID -> must be skipped with warning!
    {
      ...existing[0],
      id: 'other-id-999',
      nome: 'Balbinotti Duplicado',
      cnpj: '11222333000181',
    },
    // Same ID & same CNPJ -> allowed (handled by replaceExisting policy)
    {
      ...existing[0],
      id: 'existing-1',
      nome: 'Pescados Balbinotti',
    },
    // Brand new client -> allowed
    {
      ...existing[0],
      id: 'new-client-2',
      nome: 'Novo Laticínio',
      cnpj: '27.865.757/0001-02',
    },
  ];

  const result = resolveEstabCnpjConflicts(existing, incoming);
  assert.equal(result.conflicts.length, 1);
  assert.equal(result.conflicts[0].incomingNome, 'Balbinotti Duplicado');
  assert.equal(result.conflicts[0].existingNome, 'Pescados Balbinotti');
  assert.equal(result.conflicts[0].cnpj, '11222333000181');
  assert.equal(result.skippedEstabIds.has('other-id-999'), true);
  assert.equal(result.allowedEstabs.length, 2);
  assert.deepEqual(
    result.allowedEstabs.map((e) => e.id),
    ['existing-1', 'new-client-2']
  );
});

test('PASTAS_ANEXOS matches the 9 official v17 folder names exactly', () => {
  assert.deepEqual([...PASTAS_ANEXOS], [
    '1 · Cadastro e documentos legais',
    '2 · Diagnóstico',
    '3 · Manual de Boas Práticas e POPs',
    '4 · Planilhas de controle',
    '5 · Relatórios de visita',
    '6 · Contrato e proposta',
    '7 · Treinamentos',
    '8 · Rotulagem',
    '9 · Outros',
  ]);
});

test('CAT_DOCS has 18 items and filename suggestion suggests matching attachment without mutating status', () => {
  assert.equal(CAT_DOCS.length, 18);
  const alvaraDoc = CAT_DOCS.find((d) => d.key === 'alvara_sanitario')!;
  const anexos: Anexo[] = [
    {
      id: 'a-alvara',
      estabId: 'e1',
      visitaId: null,
      pasta: '1 · Cadastro e documentos legais',
      nome: 'Alvara_Sanitario_2026_Balbinotti.pdf',
      tipo: 'application/pdf',
      tamanho: 1000,
      assetId: 'asset-1',
      url: null,
      validade: null,
      obs: null,
      enviadoEm: '2026-01-01T00:00:00.000Z',
      criadoEm: '2026-01-01T00:00:00.000Z',
      atualizadoEm: '2026-01-01T00:00:00.000Z',
    },
  ];

  const suggested = suggestAnexoForChecklistItem(alvaraDoc, anexos);
  assert.equal(suggested?.id, 'a-alvara');
  // Already linked attachment is not re-suggested
  assert.equal(suggestAnexoForChecklistItem(alvaraDoc, anexos, new Set(['a-alvara'])), null);
});

test('Temperature defaults are empty/unconfirmed, unconfirmed refs ALWAYS yield A conferir, and confirmed refs judge conformity', () => {
  assert.ok(TEMP_REFERENCIAS_PADRAO.length > 0);
  for (const ref of TEMP_REFERENCIAS_PADRAO) {
    assert.equal(ref.limiteRef, null);
    assert.equal(ref.normaOrigem, null);
    assert.equal(ref.confirmada, false);
  }

  assert.equal(parseNumericValue('-18,5'), -18.5);
  assert.equal(parseNumericValue('3.4'), 3.4);
  assert.equal(parseNumericValue(''), null);

  // Unconfirmed (empty limit, empty norm, "a conferir", OR confirmada=false even with limit+norm filled) -> ALWAYS null / "A conferir"
  assert.equal(evaluateTemperatureConformity(2.0, null, '<=', null, false), null);
  assert.equal(evaluateTemperatureConformity(2.0, 4, '<=', '', true), null);
  assert.equal(
    evaluateTemperatureConformity(2.0, 4, '<=', 'Referência a conferir pela Marci', true),
    null
  );
  // Filled limit + filled norm, but confirmada=false -> MUST still be "A conferir"!
  assert.equal(evaluateTemperatureConformity(2.0, 4, '<=', 'POP-04 interno', false), null);
  assert.equal(
    getVisitaTempStatus({
      valorMedido: 1.5,
      operador: '<=',
      limiteRef: 4,
      normaOrigem: 'POP-04 interno',
      confirmada: false,
      conforme: true,
    }),
    'a_conferir'
  );
  assert.equal(formatTempStatusLabel('a_conferir'), 'A conferir');

  // Confirmed (limite + norma + confirmada=true) evaluates conformity accurately
  assert.equal(evaluateTemperatureConformity(1.9, 2, '<=', 'POP-04 interno', true), true);
  assert.equal(evaluateTemperatureConformity(2.0, 2, '<=', 'POP-04 interno', true), true);
  assert.equal(evaluateTemperatureConformity(3.4, 2, '<=', 'POP-04 interno', true), false);
  assert.equal(evaluateTemperatureConformity(62, 60, '>=', 'POP-05 interno', true), true);
  assert.equal(evaluateTemperatureConformity(58.5, 60, '>=', 'POP-05 interno', true), false);

  assert.equal(
    getVisitaTempStatus({
      valorMedido: 3.4,
      operador: '<=',
      limiteRef: 2,
      normaOrigem: 'POP-04 interno',
      confirmada: true,
      conforme: false,
    }),
    'nao_conforme'
  );
  assert.equal(formatTempStatusLabel('nao_conforme'), 'Não conforme');
  assert.equal(formatTempStatusLabel('conforme'), 'Conforme');

  const metrics = calculateVisitaMetrics(
    [
      { id: '1', setor: 'A', descricao: 'D1', situacao: 'C', obs: null },
      { id: '2', setor: 'A', descricao: 'D2', situacao: 'C', obs: null },
      { id: '3', setor: 'A', descricao: 'D3', situacao: 'NC', obs: null },
      { id: '4', setor: 'A', descricao: 'D4', situacao: 'NA', obs: null },
    ],
    [
      { id: 'nc1', setor: 'A', descricao: 'Falha 1', acaoCorretiva: 'Corrigir', prazo: null, responsavel: null },
      { id: 'nc2', setor: 'A', descricao: 'Falha 2', acaoCorretiva: 'Corrigir', prazo: null, responsavel: null },
    ]
  );
  assert.equal(metrics.conformes, 2);
  assert.equal(metrics.aplicaveis, 3);
  assert.equal(metrics.pct, 66.7);
  // Onda §62: unidade única "NC registrada" (contarNcs) — 2 NCs
  // explícitas + 1 item NC sem vínculo = 3. O antigo Math.max(1, 2)
  // escondia uma NC (bug 2×1×1 do §61g); a semântica nova é a certa.
  assert.equal(metrics.nc, 3);
});

test('referencias_temperatura snake_case <-> camelCase mapping and browser migration never confirm any value', () => {
  const row: ReferenciaTemperaturaRow = {
    id: 'ref-1',
    local: 'Câmara de pescados',
    operador: '<=',
    limite_ref: '2.5',
    norma_origem: 'POP-04 interno',
    confirmada: true,
    criado_em: '2026-12-01T10:00:00.000Z',
    atualizado_em: '2026-12-01T10:00:00.000Z',
  };
  const appRef = mapReferenciaTemperaturaRowToApp(row);
  assert.equal(appRef.limiteRef, 2.5);
  assert.equal(appRef.normaOrigem, 'POP-04 interno');
  assert.equal(appRef.confirmada, true);
  assert.equal(appRef.criadoEm, '2026-12-01T10:00:00.000Z');

  const backToRow = mapReferenciaTemperaturaAppToRow({
    ...appRef,
    normaOrigem: null, // incomplete -> cannot stay confirmada=true when written
    confirmada: true,
  });
  assert.equal(backToRow.limite_ref, 2.5);
  assert.equal(backToRow.norma_origem, null);
  assert.equal(backToRow.confirmada, false);

  // Migration from legacy browser localStorage: NEVER confirms anything!
  const legacyBrowserEntries = [
    {
      id: 'ref-camara-resfriados',
      local: 'Câmara fria — Resfriados em geral',
      operador: '<=',
      limiteRef: 4,
      normaOrigem: 'POP antigo do navegador',
      confirmada: true, // even if true in browser, migration MUST force confirmada = false
    },
    {
      id: 'ref-already-in-db',
      local: 'Já existente no Supabase',
      operador: '<=',
      limiteRef: 2,
      normaOrigem: 'POP DB',
      confirmada: true,
    },
  ];

  const migrated = prepareLocalReferenciasForMigration(legacyBrowserEntries, [
    { id: 'ref-already-in-db' },
  ]);
  assert.equal(migrated.length, 1);
  assert.equal(migrated[0].id, 'ref-camara-resfriados');
  assert.equal(migrated[0].limiteRef, 4);
  assert.equal(migrated[0].normaOrigem, 'POP antigo do navegador');
  assert.equal(migrated[0].confirmada, false);

  // And any measurement using a migrated reference MUST evaluate as "A conferir"
  assert.equal(
    getVisitaTempStatus({
      valorMedido: 3.1,
      operador: migrated[0].operador,
      limiteRef: migrated[0].limiteRef,
      normaOrigem: migrated[0].normaOrigem,
      confirmada: migrated[0].confirmada,
      conforme: null,
    }),
    'a_conferir'
  );
});

test('Missing referencias_temperatura table falls back cleanly without throwing or breaking the screen', () => {
  assert.equal(
    isMissingReferenciasTableError({
      code: 'PGRST205',
      message: "Could not find the table 'public.referencias_temperatura'",
    }),
    true
  );
  assert.equal(
    isMissingReferenciasTableError({
      code: '42P01',
      message: 'relation "public.referencias_temperatura" does not exist',
    }),
    true
  );
  // Must NOT false-positive on RLS or JWT errors
  assert.equal(
    isMissingReferenciasTableError({
      code: '42501',
      message: 'permission denied for table referencias_temperatura',
    }),
    false
  );

  // resolveReferenciasLoadResult returns fallback unconfirmed defaults + warning flag without throwing
  const fallback = resolveReferenciasLoadResult(null, {
    code: 'PGRST205',
    message: "Could not find the table 'public.referencias_temperatura'",
  });
  assert.equal(fallback.referenciasTableMissing, true);
  assert.equal(fallback.referencias.length, TEMP_REFERENCIAS_PADRAO.length);
  for (const ref of fallback.referencias) {
    assert.equal(ref.confirmada, false);
    assert.equal(ref.limiteRef, null);
  }

  // Non-missing-table error (e.g. RLS 42501) throws instead of falsely reporting missing table
  assert.throws(
    () =>
      resolveReferenciasLoadResult(null, {
        code: '42501',
        message: 'permission denied',
      }),
    /Erro ao carregar referências de temperatura/
  );
});

test('PDF header hides Rascunho status and shows status only when Concluída', () => {
  const [rascunhoLabel, rascunhoValue] = buildVisitaPdfHeaderDateRow({
    data: '2026-12-07',
    tipo: 'Rotina',
    status: 'Rascunho',
  });
  assert.equal(rascunhoLabel, 'Data / Tipo');
  assert.equal(rascunhoValue, '07/12/2026  ·  Rotina');
  assert.ok(!rascunhoValue.includes('Rascunho'));

  const [concluidaLabel, concluidaValue] = buildVisitaPdfHeaderDateRow({
    data: '2026-12-07',
    tipo: 'Rotina',
    status: 'Concluída',
  });
  assert.equal(concluidaLabel, 'Data / Tipo / Status');
  assert.equal(concluidaValue, '07/12/2026  ·  Rotina  ·  Concluída');
});

test('isMissingVisitasTableError matches only real missing-table errors (42P01, PGRST205)', () => {
  assert.equal(isMissingVisitasTableError({ code: '42P01', message: 'relation does not exist' }), true);
  assert.equal(
    isMissingVisitasTableError({ code: 'PGRST205', message: "Could not find the table 'public.visitas'" }),
    true
  );
  assert.equal(
    isMissingVisitasTableError({ message: 'relation "public.visitas" does not exist' }),
    true
  );
  // Must NOT false-positive on RLS, JWT, FK, or generic network errors
  assert.equal(
    isMissingVisitasTableError({ code: '42501', message: 'permission denied for table visitas' }),
    false
  );
  assert.equal(
    isMissingVisitasTableError({ code: 'PGRST301', message: 'JWT expired while querying visitas' }),
    false
  );
  assert.equal(
    isMissingVisitasTableError({ code: '23503', message: 'foreign key violation on visitas' }),
    false
  );
  assert.equal(isMissingVisitasTableError({ message: 'Failed to fetch' }), false);
  assert.equal(isMissingVisitasTableError(null), false);
});

test('collectValidadeAlerts unifies anexos and checklist validades, excluding n.a. items', () => {
  const ref = new Date(2026, 10, 26); // 26/11/2026
  const estabs: Estab[] = [
    {
      id: 'e1',
      nome: 'Pescados Balbinotti',
      razao: null,
      cnpj: null,
      segmento: null,
      cidade: null,
      endereco: null,
      responsavel: null,
      contato: null,
      situacao: 'Ativo',
      arquivado: false,
      arquivadoEm: null,
      obs: null,
      criadoEm: '2026-01-01T00:00:00.000Z',
      atualizadoEm: '2026-01-01T00:00:00.000Z',
    },
  ];
  const anexos: Anexo[] = [
    {
      id: 'a1',
      estabId: 'e1',
      visitaId: null,
      pasta: '1 · Cadastro e documentos legais',
      nome: 'Alvara.pdf',
      tipo: 'application/pdf',
      tamanho: 100,
      assetId: 'as1',
      url: null,
      validade: '2026-12-10', // +14 days (vencendo)
      obs: null,
      enviadoEm: '2026-01-01T00:00:00.000Z',
      criadoEm: '2026-01-01T00:00:00.000Z',
      atualizadoEm: '2026-01-01T00:00:00.000Z',
    },
  ];
  const checklist: ChecklistItem[] = [
    {
      id: 'e1__limpeza_caixa_agua',
      estabId: 'e1',
      key: 'limpeza_caixa_agua',
      status: 'falta',
      anexoId: null,
      validade: '2026-11-20', // -6 days (vencido)
      origemTem: null,
      temEm: null,
      temArquivoId: null,
      criadoEm: '2026-01-01T00:00:00.000Z',
      atualizadoEm: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'e1__rotulagem_produtos',
      estabId: 'e1',
      key: 'rotulagem_produtos',
      status: 'n.a.',
      anexoId: null,
      validade: '2026-11-01', // should be ignored because status is n.a.
      origemTem: null,
      temEm: null,
      temArquivoId: null,
      criadoEm: '2026-01-01T00:00:00.000Z',
      atualizadoEm: '2026-01-01T00:00:00.000Z',
    },
  ];

  const alerts = collectValidadeAlerts(estabs, anexos, checklist, ref);
  assert.equal(alerts.length, 2);
  assert.equal(alerts[0].origem, 'checklist');
  assert.equal(alerts[0].status, 'vencido');
  assert.equal(alerts[1].origem, 'anexo');
  assert.equal(alerts[1].status, 'vencendo');
});

test('mergeRecordsById preserves existing records by default and replaces only when replaceExisting=true', () => {
  const existing = [
    { id: 'id-1', nome: 'Nome Original' },
    { id: 'id-2', nome: 'Outro Original' },
  ];
  const incoming = [
    { id: 'id-1', nome: 'Nome Sobrescrito' },
    { id: 'id-3', nome: 'Novo Registro' },
  ];

  const safeMerge = mergeRecordsById(existing, incoming);
  assert.equal(safeMerge.importedCount, 1);
  assert.equal(safeMerge.keptCount, 1);
  assert.equal(safeMerge.replacedCount, 0);
  assert.equal(safeMerge.merged.find((r) => r.id === 'id-1')?.nome, 'Nome Original');
  assert.equal(safeMerge.merged.find((r) => r.id === 'id-3')?.nome, 'Novo Registro');

  const replaceMerge = mergeRecordsById(existing, incoming, true);
  assert.equal(replaceMerge.importedCount, 1);
  assert.equal(replaceMerge.keptCount, 0);
  assert.equal(replaceMerge.replacedCount, 1);
  assert.equal(replaceMerge.merged.find((r) => r.id === 'id-1')?.nome, 'Nome Sobrescrito');
  assert.equal(replaceMerge.merged.find((r) => r.id === 'id-3')?.nome, 'Novo Registro');
});

test('PDF Section 3 lists BPF NC items, out-of-limit confirmed temperatures, and matches unified NC count', () => {
  // 1. Zero non-conformities (unconfirmed "A conferir" temp is NOT a non-conformity)
  const cleanEntries = buildVisitaNcReportEntries({
    itens: [
      { id: 'i1', setor: 'Recebimento', descricao: 'Embalagens íntegras', situacao: 'C', obs: null },
      { id: 'i2', setor: 'Rotulagem', descricao: 'Etiquetas', situacao: 'NA', obs: null },
    ],
    temps: [
      {
        id: 't1',
        local: 'Câmara fria',
        valorMedido: 3.0,
        operador: '<=',
        limiteRef: null,
        normaOrigem: null,
        confirmada: false,
        conforme: null,
        obs: null,
      },
    ],
    ncs: [],
  });
  assert.equal(cleanEntries.length, 0);

  // 2. BPF NC item + confirmed out-of-limit temp (even with `ncs: []`) + unconfirmed temp ignored
  const entries = buildVisitaNcReportEntries({
    itens: [
      {
        id: 'i1',
        setor: 'Manipulação e Produção',
        descricao: 'Separação de fluxo entre área suja e área limpa',
        situacao: 'NC',
        obs: 'Utensílios cruzando bancada de corte.',
      },
      {
        id: 'i2',
        setor: 'Recebimento',
        descricao: 'Conferência de validade',
        situacao: 'C',
        obs: null,
      },
    ],
    temps: [
      {
        id: 't-fora',
        local: 'Câmara fria — Pescados frescos',
        valorMedido: 4.5,
        operador: '<=',
        limiteRef: 2,
        normaOrigem: 'Norma informada pela RT',
        confirmada: true,
        conforme: false,
        obs: 'Porta entreaberta',
      },
      {
        id: 't-aconferir',
        local: 'Balcão expositor refrigerado',
        valorMedido: 9.0,
        operador: '<=',
        limiteRef: 5,
        normaOrigem: 'Norma informada pela RT',
        confirmada: false,
        conforme: false,
        obs: null,
      },
    ],
    ncs: [
      {
        id: 'nc-extra',
        setor: 'Higienização e Controle de Pragas',
        descricao: 'Tela da janela dos fundos com rasgo',
        acaoCorretiva: 'Substituir tela milimetrada',
        prazo: '2026-12-20',
        responsavel: 'João',
      },
    ],
  });

  assert.equal(entries.length, 3);
  assert.equal(entries[0].origem, 'boas_praticas');
  assert.equal(entries[0].setor, 'Manipulação e Produção');
  assert.equal(entries[0].item, 'Separação de fluxo entre área suja e área limpa');
  assert.equal(entries[0].observacao, 'Utensílios cruzando bancada de corte.');
  assert.equal(entries[0].planoAcao, '');

  assert.equal(entries[1].origem, 'temperatura');
  assert.equal(entries[1].setor, 'Controle de Temperatura');
  assert.ok(entries[1].item.includes('Câmara fria — Pescados frescos'));
  assert.ok(entries[1].item.includes('4,5 °C'));
  assert.ok(entries[1].observacao.includes('Norma informada pela RT'));
  assert.ok(entries[1].observacao.includes('Porta entreaberta'));
  assert.equal(entries[1].planoAcao, '');

  assert.equal(entries[2].origem, 'plano_acao');
  assert.equal(entries[2].setor, 'Higienização e Controle de Pragas');
  assert.equal(entries[2].item, 'Tela da janela dos fundos com rasgo');
  assert.ok(entries[2].planoAcao.includes('Substituir tela milimetrada'));
  assert.ok(entries[2].planoAcao.includes('20/12/2026'));
  assert.ok(entries[2].planoAcao.includes('João'));
});

test('hasDuplicateTempMeasurement blocks identical point + measured value without mutating existing records', () => {
  const existing = [
    { local: 'Câmara fria — Resfriados em geral', valorMedido: 3.4 },
    { local: 'Câmara fria — Resfriados em geral', valorMedido: 3.4 }, // historical duplicate stays untouched
  ];
  const snapshotBefore = JSON.stringify(existing);

  assert.equal(
    hasDuplicateTempMeasurement(existing, 'Câmara fria — Resfriados em geral', 3.4),
    true
  );
  // Case-insensitive and whitespace-trimmed match on point name
  assert.equal(
    hasDuplicateTempMeasurement(existing, '  câmara fria — resfriados em geral  ', 3.4),
    true
  );
  // Different value at same point -> allowed
  assert.equal(
    hasDuplicateTempMeasurement(existing, 'Câmara fria — Resfriados em geral', 3.8),
    false
  );
  // Same value at different point -> allowed
  assert.equal(
    hasDuplicateTempMeasurement(existing, 'Balcão expositor refrigerado', 3.4),
    false
  );
  // Existing array is never mutated or stripped
  assert.equal(JSON.stringify(existing), snapshotBefore);
});

test('getVisitaTempStatus preserves temperature status recorded on old visits without recalculating', () => {
  // Even if valorMedido > limiteRef numerically, a previously recorded `conforme: true` stays 'conforme'
  assert.equal(
    getVisitaTempStatus({
      valorMedido: 5.2,
      operador: '<=',
      limiteRef: 4,
      normaOrigem: 'Critério registrado na época',
      confirmada: true,
      conforme: true,
    }),
    'conforme'
  );
  // And a previously recorded `conforme: false` stays 'nao_conforme'
  assert.equal(
    getVisitaTempStatus({
      valorMedido: 2.0,
      operador: '<=',
      limiteRef: 4,
      normaOrigem: 'Critério registrado na época',
      confirmada: true,
      conforme: false,
    }),
    'nao_conforme'
  );
  // Unconfirmed or null stays 'a_conferir'
  assert.equal(
    getVisitaTempStatus({
      valorMedido: 2.0,
      operador: '<=',
      limiteRef: 4,
      normaOrigem: 'Critério registrado na época',
      confirmada: false,
      conforme: true,
    }),
    'a_conferir'
  );
});


// Onda 3C (portão do coordenador): mapProduto/toProdutoRow preservam o
// subtipo da linguiça e o registro do SIM — sem eles não há validação
// centesimal do RTIQ nem carimbo no rótulo.
test('mapProduto/toProdutoRow preservam linguicaSubtipo, linguicaTipoEspecial e registroSim (Onda 3C + correção de normas)', () => {
  const row: ProdutoRow = {
    id: 'p1',
    estab_id: 'e1',
    nome: 'Linguiça',
    tipo_produto: 'linguica',
    descricao: null,
    rendimento: 998,
    unidade_rendimento: 'g',
    status: 'rascunho',
    obs: null,
    custo_embalagem: 0,
    custo_mao_obra: 0,
    custo_energia: 0,
    custo_calculado: null,
    preco_sugerido: null,
    preco_confirmado: null,
    registro_sim: 'SIM/FW 123/2024',
    linguica_subtipo: 'frescal',
    linguica_tipo_especial: 'toscana',
    produto_padrao_id: 'linguica',
    criado_em: '2026-12-10T00:00:00.000Z',
    atualizado_em: '2026-12-10T00:00:00.000Z',
  };
  const app = mapProduto(row);
  assert.equal(app.linguicaSubtipo, 'frescal');
  assert.equal(app.linguicaTipoEspecial, 'toscana');
  assert.equal(app.registroSim, 'SIM/FW 123/2024');
  // Onda §60: o vínculo com o produto-padrão também sobrevive ao mapper.
  assert.equal(app.produtoPadraoId, 'linguica');

  const input: ProdutoInput = {
    estabId: 'e1',
    nome: 'Linguiça',
    tipoProduto: 'linguica',
    linguicaSubtipo: 'cozida',
    linguicaTipoEspecial: 'calabresa',
    descricao: null,
    rendimento: 998,
    unidadeRendimento: 'g',
    status: 'rascunho',
    obs: null,
    registroSim: 'SIM/FW 123/2024',
  };
  const row2 = toProdutoRow(input);
  assert.equal(row2.linguica_subtipo, 'cozida');
  assert.equal(row2.linguica_tipo_especial, 'calabresa');
  assert.equal(row2.registro_sim, 'SIM/FW 123/2024');
  assert.equal(mapProduto(row2).linguicaSubtipo, 'cozida');
  assert.equal(mapProduto(row2).linguicaTipoEspecial, 'calabresa');

  // Subtipo fora da lista vira null (sem validação centesimal).
  const rowInvalido: ProdutoRow = { ...row, linguica_subtipo: 'defumada' };
  assert.equal(mapProduto(rowInvalido).linguicaSubtipo, null);

  // Tipo especial fora da lista vira null (sem regras de tipo especial).
  const rowTipoInvalido: ProdutoRow = { ...row, linguica_tipo_especial: 'mineira' };
  assert.equal(mapProduto(rowTipoInvalido).linguicaTipoEspecial, null);
});

// ============================================================================
// Onda de correção UX (10/12/2026, A11/A8): item "Não avaliado" e
// medição sem referência.
// ============================================================================

test('calculateVisitaMetrics: itens "NE" não contam — visita em branco tem 0 aplicáveis', () => {
  const metrics = calculateVisitaMetrics(
    [
      { id: '1', setor: 'A', descricao: 'D1', situacao: 'NE', obs: null },
      { id: '2', setor: 'A', descricao: 'D2', situacao: 'NE', obs: null },
      { id: '3', setor: 'A', descricao: 'D3', situacao: 'NE', obs: null },
    ],
    []
  );
  assert.equal(metrics.conformes, 0);
  assert.equal(metrics.aplicaveis, 0);
  assert.equal(metrics.pct, 0);
});

test('calculateVisitaMetrics: "NE" misturado com avaliados só conta os avaliados', () => {
  const metrics = calculateVisitaMetrics(
    [
      { id: '1', setor: 'A', descricao: 'D1', situacao: 'C', obs: null },
      { id: '2', setor: 'A', descricao: 'D2', situacao: 'NE', obs: null },
      { id: '3', setor: 'A', descricao: 'D3', situacao: 'NC', obs: null },
      { id: '4', setor: 'A', descricao: 'D4', situacao: 'NA', obs: null },
    ],
    []
  );
  assert.equal(metrics.conformes, 1);
  assert.equal(metrics.aplicaveis, 2);
  assert.equal(metrics.pct, 50);
});

test('temReferenciaParaAvaliar: sem limite, sem norma e sem confirmação → false', () => {
  assert.equal(
    temReferenciaParaAvaliar({ limiteRef: null, normaOrigem: null, confirmada: false }),
    false
  );
  assert.equal(
    temReferenciaParaAvaliar({ limiteRef: null, normaOrigem: '  ', confirmada: false }),
    false
  );
  assert.equal(
    temReferenciaParaAvaliar({ limiteRef: 2, normaOrigem: null, confirmada: false }),
    true
  );
  assert.equal(
    temReferenciaParaAvaliar({ limiteRef: null, normaOrigem: 'POP-04 interno', confirmada: false }),
    true
  );
  assert.equal(
    temReferenciaParaAvaliar({ limiteRef: null, normaOrigem: null, confirmada: true }),
    true
  );
});
