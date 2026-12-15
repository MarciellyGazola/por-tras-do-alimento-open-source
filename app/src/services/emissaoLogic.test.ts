// Onda §99 (onda 3) — registro de emissão: hash, jurisdição, selo,
// versão do conhecimento e registro local.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAVE_REGISTROS_EMISSAO,
  SELO_RASCUNHO_CONFERENCIA,
  adicionarRegistroEmissao,
  derivarJurisdicao,
  emissoesAfetadasPorMudancaNorma,
  exportarRegistrosEmissaoCsv,
  lerRegistrosEmissao,
  linhasMarcacaoEmissao,
  montarRegistroEmissao,
  montarRegistroEmissaoAsync,
  motivosSeloRascunho,
  normalizarRegistrosEmissao,
  normasCitadasParaEmissao,
  persistirRegistroEmissao,
  registrarEmissaoPosDownload,
  sha256HexBlob,
  sha256HexBytesSync,
  sha256HexSync,
  sha256HexWebCrypto,
  versaoConhecimento,
  type NormaCitadaEmissao,
} from './emissaoLogic';
import type { MonitorNorma } from '../types/domain';

const NORMA_VIGENTE: NormaCitadaEmissao = {
  norma: 'rdc-anvisa-216-2004',
  status: 'vigente',
  fonte: 'https://www.gov.br/anvisa/exemplo',
  verificadaEm: '2026-12-01',
};
const NORMA_QUARENTENA: NormaCitadaEmissao = {
  norma: 'portaria-sda-mapa-1712-2026',
  status: 'a conferir',
  fonte: null,
  verificadaEm: null,
};

function entradaBase() {
  return {
    titulo: 'Manual de BPF',
    textoFinal: 'Conforme a RDC 216/2004, o estabelecimento...',
    clienteNome: 'Cliente Exemplo',
    docId: 'doc-1',
    versaoDoc: 2,
    inspecaoTipo: 'SIM',
    normasCitadas: [NORMA_VIGENTE],
    emitidoEm: '2026-12-11T20:00:00.000Z',
  };
}

// --- SHA-256 ---------------------------------------------------------------

test('sha256HexSync: vetores conhecidos (vazio, abc, texto longo)', () => {
  assert.equal(
    sha256HexSync(''),
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  );
  assert.equal(
    sha256HexSync('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
  // Vetor FIPS 180-4 de 56 bytes (cruza a fronteira do padding).
  assert.equal(
    sha256HexSync(
      'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq',
    ),
    '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
  );
});

test('sha256HexWebCrypto concorda com a versão síncrona (inclusive acentos)', async () => {
  for (const texto of ['', 'abc', 'conferência normativa — jurisdição']) {
    assert.equal(await sha256HexWebCrypto(texto), sha256HexSync(texto));
  }
});

// Correção Claude (relay 051): as duas implementações (síncrona pura
// × Web Crypto) contra vetores conhecidos com acentos e quebras de
// linha — hashes conferidos fora do app (hashlib), para um erro de
// codificação UTF-8 ou de padding não passar despercebido nas duas.
const VETORES_SHA256: Array<[string, string]> = [
  [
    'conferência normativa — jurisdição',
    '17cb952a57eb3a0ffbf9218e36eedd7b4604532817db7327daa57532b7820137',
  ],
  [
    'Manual de Boas Práticas de Fabricação\nPescados Balbinotti — Rio dos Índios/RS\n',
    '4e1ea7a4d00f95bdb8738560bf645e94967d6a57f308c572c40d82659139b69d',
  ],
  [
    'linha um\r\nlinha dois\r\nçãõé íú',
    '5fe50a1c6e4cb386782f6c043558b3172c9695c4c6853d542ddccae60b6917b3',
  ],
  [
    'Acentuação: coração, inspeção, vigilância sanitária, órgão, açúcar\nSegunda linha com quebra\n\nTerceira após linha vazia — fim.',
    'c9bdcf2bbcd9cfca346ea1aa02de688fd453d7f1db11443ee9d472b6f2113b04',
  ],
  // Multibloco com acento (100 × 'ç' = 200 bytes UTF-8).
  [
    'ç'.repeat(100),
    '6b8bd6cb3c45ca91cb579d2abdba65143c6368f1dd34a535e982a4247076578f',
  ],
];

test('SHA-256: duas implementações × vetores acentos/quebras de linha', async () => {
  for (const [texto, esperado] of VETORES_SHA256) {
    assert.equal(sha256HexSync(texto), esperado, JSON.stringify(texto));
    assert.equal(
      await sha256HexWebCrypto(texto),
      esperado,
      JSON.stringify(texto),
    );
  }
  // Quebra CRLF × LF é conteúdo diferente no hash cru (a forma
  // canônica da emissão normaliza antes — ver teste do registro).
  assert.notEqual(sha256HexSync('a\r\nb'), sha256HexSync('a\nb'));
});

// --- Migração 051 (correções Claude: cerca automação + CHECK selo) ---------

test('051: policy automacao_negada restritiva e CHECK selo×motivos na migração', async () => {
  const { readFileSync } = await import('node:fs');
  const m051 = readFileSync(
    new URL(
      '../../../supabase/migrations/051_registros_emissao.sql',
      import.meta.url,
    ),
    'utf8',
  );
  // Padrão 043: restritiva, for all, negando só o usuário de automação.
  assert.match(m051, /drop policy if exists "automacao_negada"/);
  assert.match(
    m051,
    /create policy "automacao_negada"\s+on public\.registros_emissao\s+as restrictive for all to authenticated\s+using \(not public\.eh_usuario_automacao\(\)\)\s+with check \(not public\.eh_usuario_automacao\(\)\)/,
  );
  // Selo true sempre que houver motivo (e motivos é array jsonb).
  assert.match(m051, /registros_emissao_selo_motivos_check/);
  assert.match(m051, /jsonb_typeof\(motivos_selo\) = 'array'/);
  assert.match(
    m051,
    /selo_rascunho or jsonb_array_length\(motivos_selo\) = 0/,
  );
  // Continua não aplicada por esta onda: sem policy permissiva pública.
  assert.ok(!/as permissive/.test(m051));
  // §102: anon sem grant — tabela pós-045 nasce com default
  // privileges (REFERENCES/TRIGGER/TRUNCATE); a 051 revoga na
  // tabela e fecha os defaults p/ tabelas futuras.
  assert.match(
    m051,
    /revoke all on public\.registros_emissao from anon;/,
  );
  assert.match(
    m051,
    /alter default privileges in schema public\s+revoke references, trigger, truncate on tables from anon;/,
  );
});

// --- Jurisdição ------------------------------------------------------------

test('jurisdição: SIF/SIE/SIM/SISBI/Anvisa/municipal com base Lei 7.889 art. 4º', () => {
  for (const tipo of ['SIF', 'SIE', 'SIM', 'SISBI', 'municipal']) {
    const j = derivarJurisdicao(tipo);
    assert.equal(j.declarada, true, tipo);
    assert.match(j.baseCompetencia, /7\.889\/1989, art\. 4º/, tipo);
  }
  assert.match(derivarJurisdicao('SIF').rotulo, /interestadual/);
  assert.match(derivarJurisdicao('SIE').rotulo, /intermunicipal/);
  assert.match(derivarJurisdicao('SIM').rotulo, /só municipal/);
  assert.match(derivarJurisdicao(' sisbi ').rotulo, /SISBI-POA/);
  const anvisa = derivarJurisdicao('ANVISA');
  assert.equal(anvisa.regime, 'Anvisa');
  assert.equal(anvisa.declarada, true);
});

test('jurisdição não declarada/desconhecida nunca vira regime presumido', () => {
  for (const tipo of [null, undefined, '', 'Outro', 'xyz']) {
    const j = derivarJurisdicao(tipo);
    assert.equal(j.regime, 'nao-declarada', String(tipo));
    assert.equal(j.declarada, false, String(tipo));
    assert.match(j.rotulo, /não declarada/);
  }
});

// --- Selo ------------------------------------------------------------------

test('selo dispara com norma em quarentena, jurisdição ausente ou marcador', () => {
  const sim = derivarJurisdicao('SIM');
  assert.deepEqual(
    motivosSeloRascunho({
      texto: 'texto limpo',
      jurisdicao: sim,
      normasCitadas: [NORMA_VIGENTE],
    }),
    [],
  );
  assert.equal(
    motivosSeloRascunho({
      texto: 'texto',
      jurisdicao: sim,
      normasCitadas: [NORMA_QUARENTENA],
    }).length,
    1,
  );
  assert.equal(
    motivosSeloRascunho({
      texto: 'texto',
      jurisdicao: derivarJurisdicao(null),
      normasCitadas: [],
    }).length,
    1,
  );
  assert.equal(
    motivosSeloRascunho({
      texto: 'limite [confirmar] na fonte',
      jurisdicao: sim,
      normasCitadas: [],
    }).length,
    1,
  );
});

// --- Versão do conhecimento -------------------------------------------------

test('versão do conhecimento: determinística, sensível a status/fonte/data', () => {
  assert.equal(
    versaoConhecimento([NORMA_VIGENTE]),
    versaoConhecimento([{ ...NORMA_VIGENTE }]),
  );
  assert.notEqual(
    versaoConhecimento([NORMA_VIGENTE]),
    versaoConhecimento([{ ...NORMA_VIGENTE, status: 'a conferir' }]),
  );
  assert.notEqual(
    versaoConhecimento([NORMA_VIGENTE]),
    versaoConhecimento([{ ...NORMA_VIGENTE, verificadaEm: '2026-12-02' }]),
  );
  assert.notEqual(
    versaoConhecimento([NORMA_VIGENTE]),
    versaoConhecimento([{ ...NORMA_VIGENTE, fonte: null }]),
  );
  // Ordem de entrada não muda a versão.
  assert.equal(
    versaoConhecimento([NORMA_VIGENTE, NORMA_QUARENTENA]),
    versaoConhecimento([NORMA_QUARENTENA, NORMA_VIGENTE]),
  );
});

// --- Registro ---------------------------------------------------------------

test('registro limpo: sem selo, hash estável, jurisdição e versão gravadas', () => {
  const r = montarRegistroEmissao(entradaBase());
  assert.equal(r.selo, null);
  assert.deepEqual(r.motivosSelo, []);
  assert.match(r.hashSha256, /^[0-9a-f]{64}$/);
  assert.equal(r.jurisdicao.regime, 'SIM');
  assert.equal(r.versaoConhecimento, versaoConhecimento([NORMA_VIGENTE]));
  // Mesmo conteúdo → mesmo hash/id (reexportação não duplica).
  const r2 = montarRegistroEmissao(entradaBase());
  assert.equal(r2.hashSha256, r.hashSha256);
  assert.equal(r2.id, r.id);
  // CRLF × LF não muda o hash; mudar o texto muda.
  const crlf = montarRegistroEmissao({
    ...entradaBase(),
    textoFinal: entradaBase().textoFinal.replace(', ', ',\r\n'),
  });
  const lf = montarRegistroEmissao({
    ...entradaBase(),
    textoFinal: entradaBase().textoFinal.replace(', ', ',\n'),
  });
  assert.equal(crlf.hashSha256, lf.hashSha256);
  assert.notEqual(
    montarRegistroEmissao({ ...entradaBase(), textoFinal: 'outro texto' })
      .hashSha256,
    r.hashSha256,
  );
});

test('registro com quarentena: selo exato + motivos; async = sync', async () => {
  const entrada = {
    ...entradaBase(),
    normasCitadas: [NORMA_VIGENTE, NORMA_QUARENTENA],
  };
  const r = montarRegistroEmissao(entrada);
  assert.equal(r.selo, SELO_RASCUNHO_CONFERENCIA);
  assert.equal(r.selo, 'Rascunho — em conferência normativa');
  assert.match(r.motivosSelo[0], /portaria-sda-mapa-1712-2026/);
  const asyncR = await montarRegistroEmissaoAsync(entrada);
  assert.equal(asyncR.hashSha256, r.hashSha256);
});

test('linhas de marcação: selo, jurisdição+base, norma fonte+data, hash', () => {
  const r = montarRegistroEmissao({
    ...entradaBase(),
    normasCitadas: [NORMA_QUARENTENA],
  });
  const linhas = linhasMarcacaoEmissao(r);
  assert.equal(linhas[0], SELO_RASCUNHO_CONFERENCIA);
  // §104: motivos do selo impressos logo após o selo.
  assert.match(linhas[1], /^Motivo\(s\) do selo: norma citada em quarentena/);
  assert.match(linhas[2], /^Jurisdição: SIM/);
  assert.match(linhas[2], /Lei nº 7\.889\/1989, art\. 4º/);
  assert.match(linhas[3], /portaria-sda-mapa-1712-2026/);
  assert.match(linhas[3], /sem fonte oficial registrada/);
  assert.match(linhas[3], /sem data de conferência registrada/);
  assert.match(linhas[4], new RegExp(`hash do conteúdo SHA-256 ${r.hashSha256}`));
  assert.match(linhas[4], /versão do conhecimento vc-[0-9a-f]{12}/);
  assert.match(linhas[4], /emitido em 11\/12\/2026/);

  const limpo = linhasMarcacaoEmissao(montarRegistroEmissao(entradaBase()));
  assert.ok(!limpo.includes(SELO_RASCUNHO_CONFERENCIA));
  assert.match(limpo[1], /fonte oficial: https:\/\/www\.gov\.br/);
  assert.match(limpo[1], /conferida em: 01\/12\/2026/);
});

// --- Normas citadas a partir do monitor -------------------------------------

test('normasCitadasParaEmissao traz vigente e quarentena com fonte/data do monitor', () => {
  const normas: MonitorNorma[] = [
    {
      id: '1',
      norma: 'rdc-anvisa-216-2004',
      urlFonte: 'https://www.gov.br/anvisa/exemplo',
      hashConteudo: null,
      verificadaEm: '2026-12-01',
      status: 'vigente',
      por: null,
      ultimaTentativa: null,
      statusFonte: null,
      criadoEm: '2026-01-01',
      atualizadoEm: '2026-01-01',
    },
    {
      id: '2',
      norma: 'portaria-sda-mapa-1712-2026',
      urlFonte: null,
      hashConteudo: null,
      verificadaEm: null,
      status: 'a conferir',
      por: null,
      ultimaTentativa: null,
      statusFonte: null,
      criadoEm: '2026-01-01',
      atualizadoEm: '2026-01-01',
    },
  ];
  const citadas = normasCitadasParaEmissao(
    'Segundo a RDC 216/2004 e a Portaria 1.712/2026...',
    normas,
  );
  assert.equal(citadas.length, 2);
  const vigente = citadas.find((c) => c.norma === 'rdc-anvisa-216-2004');
  assert.equal(vigente?.fonte, 'https://www.gov.br/anvisa/exemplo');
  assert.equal(vigente?.verificadaEm, '2026-12-01');
  const quarentena = citadas.find(
    (c) => c.norma === 'portaria-sda-mapa-1712-2026',
  );
  assert.equal(quarentena?.fonte, null);
  assert.deepEqual(normasCitadasParaEmissao('sem citação', normas), []);
});

// --- Registro local ----------------------------------------------------------

test('registro local: dedupe por conteúdo, teto e estado corrompido descartado', () => {
  const r1 = montarRegistroEmissao(entradaBase());
  const r2 = montarRegistroEmissao({ ...entradaBase(), titulo: 'Outro' });
  let lista = adicionarRegistroEmissao([], r1);
  lista = adicionarRegistroEmissao(lista, r1); // reexportação
  assert.equal(lista.length, 1);
  lista = adicionarRegistroEmissao(lista, r2, 1); // teto
  assert.deepEqual(lista.map((r) => r.id), [r2.id]);

  assert.deepEqual(normalizarRegistrosEmissao('lixo'), []);
  assert.deepEqual(normalizarRegistrosEmissao([{ id: 'x' }, r1]), [r1]);
});

test('persistirRegistroEmissao grava no storage injetado e nunca lança', () => {
  const memoria = new Map<string, string>();
  const storage = {
    getItem: (k: string) => memoria.get(k) ?? null,
    setItem: (k: string, v: string) => void memoria.set(k, v),
  };
  const r = montarRegistroEmissao(entradaBase());
  assert.equal(persistirRegistroEmissao(r, storage), true);
  const gravados = normalizarRegistrosEmissao(
    JSON.parse(memoria.get(CHAVE_REGISTROS_EMISSAO) ?? '[]'),
  );
  assert.equal(gravados.length, 1);
  assert.equal(gravados[0].hashSha256, r.hashSha256);

  const quebrado = {
    getItem: () => '{json quebrado',
    setItem: () => {
      throw new Error('cota');
    },
  };
  assert.equal(persistirRegistroEmissao(r, quebrado), false);
  assert.equal(persistirRegistroEmissao(r, null), false);
});

// --- §104 frente A: emissão pós-download + hash do arquivo ------------------

function storageMemoria() {
  const memoria = new Map<string, string>();
  return {
    memoria,
    getItem: (k: string) => memoria.get(k) ?? null,
    setItem: (k: string, v: string) => void memoria.set(k, v),
  };
}

test('§104 registrarEmissaoPosDownload: baixa, hasheia o arquivo e só então persiste', async () => {
  const storage = storageMemoria();
  const registro = montarRegistroEmissao(entradaBase());
  const blob = new Blob(['conteudo do docx'], { type: 'application/octet-stream' });
  const ordem: string[] = [];
  const { registro: final, persistido } = await registrarEmissaoPosDownload({
    blob,
    nomeArquivo: '2026-12-13_manual_cliente.docx',
    registro,
    baixar: () => {
      ordem.push('baixou');
      // No momento do download, nada pode estar persistido ainda.
      assert.equal(lerRegistrosEmissao(storage).length, 0);
    },
    storage,
  });
  assert.deepEqual(ordem, ['baixou']);
  assert.equal(persistido, true);
  assert.equal(final.nomeArquivo, '2026-12-13_manual_cliente.docx');
  assert.equal(final.hashArquivoSha256, sha256HexSync('conteudo do docx'));
  assert.equal(final.hashArquivoSha256, await sha256HexBlob(blob));
  assert.notEqual(final.hashArquivoSha256, final.hashSha256);
  const gravados = lerRegistrosEmissao(storage);
  assert.equal(gravados.length, 1);
  assert.equal(gravados[0].hashArquivoSha256, final.hashArquivoSha256);
});

test('§104 registrarEmissaoPosDownload: download que falha não deixa registro', async () => {
  const storage = storageMemoria();
  await assert.rejects(
    registrarEmissaoPosDownload({
      blob: new Blob(['x']),
      nomeArquivo: 'a.docx',
      registro: montarRegistroEmissao(entradaBase()),
      baixar: () => {
        throw new Error('download bloqueado');
      },
      storage,
    }),
    /download bloqueado/,
  );
  assert.equal(lerRegistrosEmissao(storage).length, 0);
});

test('§104 sha256 de bytes confere com o de texto e com vetor conhecido', () => {
  assert.equal(
    sha256HexBytesSync(new TextEncoder().encode('abc')),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  );
  assert.equal(sha256HexBytesSync(new Uint8Array([0, 1, 2])).length, 64);
});

test('§104 exportação CSV: conteúdo × arquivo, selo/motivos, jurisdição', async () => {
  const storage = storageMemoria();
  const { registro } = await registrarEmissaoPosDownload({
    blob: new Blob(['arquivo']),
    nomeArquivo: 'doc.docx',
    registro: montarRegistroEmissao({
      ...entradaBase(),
      normasCitadas: [NORMA_QUARENTENA],
    }),
    baixar: () => {},
    storage,
  });
  const csv = exportarRegistrosEmissaoCsv(lerRegistrosEmissao(storage));
  const [cabecalho, linha] = csv.split('\n');
  assert.match(cabecalho, /hash_conteudo_sha256/);
  assert.match(cabecalho, /hash_arquivo_sha256/);
  assert.ok(linha.includes(registro.hashSha256));
  assert.ok(linha.includes(registro.hashArquivoSha256 ?? ''));
  assert.ok(linha.includes('doc.docx'));
  assert.ok(linha.includes(SELO_RASCUNHO_CONFERENCIA));
  assert.match(linha, /quarentena/);
  assert.ok(linha.includes('"SIM"'));
  // Registro antigo sem hash de arquivo continua válido na leitura.
  const antigo = montarRegistroEmissao(entradaBase());
  assert.deepEqual(normalizarRegistrosEmissao([antigo]), [antigo]);
  assert.deepEqual(
    normalizarRegistrosEmissao([{ ...antigo, hashArquivoSha256: 'zz' }]),
    [],
  );
});

test('§104 blindagem: norma mudou no monitor → emissão afetada p/ rever', () => {
  const registro = montarRegistroEmissao({
    titulo: 'Manual BPF', textoFinal: 'Segundo a RDC 216/2004.',
    clienteNome: 'Cliente Demo', inspecaoTipo: 'SIM',
    normasCitadas: [NORMA_VIGENTE], emitidoEm: '2026-12-10T12:00:00.000Z',
  });
  const monitor = (patch: Partial<MonitorNorma>): MonitorNorma[] => [{
    id: '1', norma: 'rdc-anvisa-216-2004',
    urlFonte: 'https://www.gov.br/anvisa/exemplo', hashConteudo: null,
    verificadaEm: '2026-12-01', status: 'vigente', por: null,
    ultimaTentativa: null, statusFonte: null,
    criadoEm: '2026-01-01', atualizadoEm: '2026-01-01', ...patch,
  }];
  // Sem mudança e monitor vazio (não carregado): nenhum alerta.
  assert.deepEqual(emissoesAfetadasPorMudancaNorma([registro], monitor({})), []);
  assert.deepEqual(emissoesAfetadasPorMudancaNorma([registro], []), []);
  const revogada = emissoesAfetadasPorMudancaNorma([registro], monitor({ status: 'revogada' }));
  assert.equal(revogada.length, 1);
  assert.match(revogada[0].mudancas[0], /status vigente → revogada/);
  const reconferida = emissoesAfetadasPorMudancaNorma(
    [registro], monitor({ verificadaEm: '2026-12-13' }),
  );
  assert.match(reconferida[0].mudancas[0], /conferência atualizada em 13\/12\/2026/);
  const sumiu = emissoesAfetadasPorMudancaNorma([registro], monitor({ norma: 'outra-norma' }));
  assert.match(sumiu[0].mudancas[0], /não consta mais no monitor/);
});
