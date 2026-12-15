// ============================================================================
// TESTES — classificarArquivoEnviado (classificação no upload / botão
// manual). CONTRATO (v1.5) §3 regra 1; DECISOES-ONDA2 §33; PLANO-ONDA3
// §4. O leitor de documento é injetado: os testes usam um leitor falso
// que devolve um DocumentoLido a partir de texto — nenhum PDF real é
// lido aqui (a leitura real de PDF é coberta pelo fluxo manual e pelo
// leitorDocumento, que nunca lança). Textos e CNPJs fictícios, reusa-
// dos de CASOS_CALIBRACAO (calibracaoClassificacao.ts); nenhum dado
// real de cliente.
// ============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  classificarArquivoEnviado,
  type LeitorDocumento,
} from './classificacaoUpload';
import type { DocumentoLido } from './classificacaoLogic';
import {
  CASOS_CALIBRACAO,
  CNPJ_CLIENTE_FICTICIO,
} from './calibracaoClassificacao';

const CNPJ_CLIENTE = CNPJ_CLIENTE_FICTICIO;
const HOJE = new Date(2026, 11, 10); // 10/12/2026 — data fixa p/ os testes de validade

function textoDoCaso(id: string): string {
  const caso = CASOS_CALIBRACAO.find((c) => c.id === id);
  assert.ok(caso, `caso de calibração não encontrado: ${id}`);
  return caso.texto;
}

/** Leitor falso: devolve um DocumentoLido a partir de um texto fixo,
 *  ignorando o arquivo recebido. */
function leitorDe(texto: string): LeitorDocumento {
  return async (): Promise<DocumentoLido> => ({
    texto,
    paginas: texto ? 1 : 0,
    paginasComTexto: texto ? 1 : 0,
    fonte: 'local',
  });
}

function arquivoPdf(): Blob {
  return new Blob(['%PDF-falso'], { type: 'application/pdf' });
}

// ---------------------------------------------------------------------------
// (a) PDF válido marca sozinho, com validade extraída
// ---------------------------------------------------------------------------

test('(a) alvará válido marca sozinho como Tem, com validade extraída', async () => {
  const resultado = await classificarArquivoEnviado(
    {
      arquivo: arquivoPdf(),
      tipo: 'application/pdf',
      nome: 'documento.pdf',
      cnpjCliente: CNPJ_CLIENTE,
      hoje: HOJE,
    },
    leitorDe(textoDoCaso('alvara-valido')),
  );
  assert.equal(resultado.tipo, 'marcarTem');
  if (resultado.tipo !== 'marcarTem') return;
  assert.equal(resultado.chave, 'alvara_sanitario');
  assert.equal(resultado.confianca, 0.95);
  assert.equal(resultado.validade, '2030-12-31');
});

// ---------------------------------------------------------------------------
// (b) confiança baixa → aRevisar 'confianca_baixa'
// ---------------------------------------------------------------------------

test('(b) confiança abaixo de 0,90 vai para revisão como confianca_baixa', async () => {
  const resultado = await classificarArquivoEnviado(
    {
      arquivo: arquivoPdf(),
      tipo: 'application/pdf',
      nome: 'planilha.pdf',
      cnpjCliente: CNPJ_CLIENTE,
      hoje: HOJE,
    },
    leitorDe(textoDoCaso('confianca-baixa')),
  );
  assert.equal(resultado.tipo, 'aRevisar');
  if (resultado.tipo !== 'aRevisar') return;
  assert.equal(resultado.motivo, 'confianca_baixa');
  assert.equal(resultado.classificacaoSugerida, 'planilhas_temperatura');
  assert.equal(resultado.confianca, 0.85);
  assert.equal(resultado.fonteLeitura, 'local');
  assert.ok(resultado.trechoLido);
});

// ---------------------------------------------------------------------------
// (c) vencido → aRevisar 'vencido'
// ---------------------------------------------------------------------------

test('(c) documento vencido vai para revisão como vencido', async () => {
  const resultado = await classificarArquivoEnviado(
    {
      arquivo: arquivoPdf(),
      tipo: 'application/pdf',
      nome: 'alvara-antigo.pdf',
      cnpjCliente: CNPJ_CLIENTE,
      hoje: HOJE,
    },
    leitorDe(textoDoCaso('alvara-vencido')),
  );
  assert.equal(resultado.tipo, 'aRevisar');
  if (resultado.tipo !== 'aRevisar') return;
  assert.equal(resultado.motivo, 'vencido');
  assert.equal(resultado.classificacaoSugerida, 'alvara_sanitario');
});

// ---------------------------------------------------------------------------
// (d) CNPJ divergente → aRevisar 'cnpj_divergente'
// ---------------------------------------------------------------------------

test('(d) CNPJ de outro cliente vai para revisão como cnpj_divergente', async () => {
  const resultado = await classificarArquivoEnviado(
    {
      arquivo: arquivoPdf(),
      tipo: 'application/pdf',
      nome: 'alvara.pdf',
      cnpjCliente: CNPJ_CLIENTE,
      hoje: HOJE,
    },
    leitorDe(textoDoCaso('cnpj-outro-cliente')),
  );
  assert.equal(resultado.tipo, 'aRevisar');
  if (resultado.tipo !== 'aRevisar') return;
  assert.equal(resultado.motivo, 'cnpj_divergente');
  assert.equal(resultado.classificacaoSugerida, 'alvara_sanitario');
});

// ---------------------------------------------------------------------------
// (e) ASO → aRevisar 'aso_dado_sensivel'
// ---------------------------------------------------------------------------

test('(e) ASO sempre vai para revisão como aso_dado_sensivel, nunca marca sozinho', async () => {
  const resultado = await classificarArquivoEnviado(
    {
      arquivo: arquivoPdf(),
      tipo: 'application/pdf',
      nome: 'aso.pdf',
      cnpjCliente: CNPJ_CLIENTE,
      hoje: HOJE,
    },
    leitorDe(textoDoCaso('aso-manipulador')),
  );
  assert.equal(resultado.tipo, 'aRevisar');
  if (resultado.tipo !== 'aRevisar') return;
  assert.equal(resultado.motivo, 'aso_dado_sensivel');
  assert.equal(resultado.classificacaoSugerida, 'aso_manipuladores');
  assert.equal(resultado.fonteLeitura, 'local');
});

// ---------------------------------------------------------------------------
// (f) imagem PNG → aRevisar 'imagem_sem_leitura_local' E o leitor NÃO é chamado
// ---------------------------------------------------------------------------

test('(f) imagem PNG vai para revisão sem chamar o leitor', async () => {
  let chamadas = 0;
  const leitorContador: LeitorDocumento = async () => {
    chamadas++;
    return { texto: textoDoCaso('alvara-valido'), paginas: 1, paginasComTexto: 1, fonte: 'local' };
  };
  const resultado = await classificarArquivoEnviado(
    {
      arquivo: new Blob(['\x89PNG-falso'], { type: 'image/png' }),
      tipo: 'image/png',
      nome: 'foto.png',
      cnpjCliente: CNPJ_CLIENTE,
      hoje: HOJE,
    },
    leitorContador,
  );
  assert.equal(chamadas, 0);
  assert.equal(resultado.tipo, 'aRevisar');
  if (resultado.tipo !== 'aRevisar') return;
  assert.equal(resultado.motivo, 'imagem_sem_leitura_local');
  assert.equal(resultado.classificacaoSugerida, null);
  assert.equal(resultado.confianca, null);
  assert.equal(resultado.trechoLido, null);
  assert.equal(resultado.fonteLeitura, 'local');
});

// ---------------------------------------------------------------------------
// (f2) .docx vai para revisão com motivo próprio, sem chamar o leitor
// ---------------------------------------------------------------------------

test('(f2) documento Word (.docx) vai para revisão como documento_word_sem_leitura_local', async () => {
  let chamadas = 0;
  const leitorContador: LeitorDocumento = async () => {
    chamadas++;
    return { texto: textoDoCaso('alvara-valido'), paginas: 1, paginasComTexto: 1, fonte: 'local' };
  };
  const resultado = await classificarArquivoEnviado(
    {
      arquivo: new Blob(['PK-falso'], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      }),
      tipo: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      nome: 'manual.docx',
      cnpjCliente: CNPJ_CLIENTE,
      hoje: HOJE,
    },
    leitorContador,
  );
  assert.equal(chamadas, 0);
  assert.equal(resultado.tipo, 'aRevisar');
  if (resultado.tipo !== 'aRevisar') return;
  assert.equal(resultado.motivo, 'documento_word_sem_leitura_local');
  assert.equal(resultado.classificacaoSugerida, null);
  assert.equal(resultado.confianca, null);
  assert.equal(resultado.trechoLido, null);
  assert.equal(resultado.fonteLeitura, 'local');
});

test('(f3) .docx detectado pela extensão mesmo com tipo null — leitor não é chamado', async () => {
  let chamadas = 0;
  const leitorContador: LeitorDocumento = async () => {
    chamadas++;
    return { texto: textoDoCaso('alvara-valido'), paginas: 1, paginasComTexto: 1, fonte: 'local' };
  };
  const resultado = await classificarArquivoEnviado(
    {
      arquivo: new Blob(['PK-falso'], { type: '' }),
      tipo: null,
      nome: 'manual.docx',
      cnpjCliente: CNPJ_CLIENTE,
      hoje: HOJE,
    },
    leitorContador,
  );
  assert.equal(chamadas, 0);
  assert.equal(resultado.tipo, 'aRevisar');
  if (resultado.tipo !== 'aRevisar') return;
  assert.equal(resultado.motivo, 'documento_word_sem_leitura_local');
});

// ---------------------------------------------------------------------------
// (g) leitor lança erro → aRevisar 'ilegivel'
// ---------------------------------------------------------------------------

test('(g) leitor que lança erro vai para revisão como ilegivel', async () => {
  const leitorQueFalha: LeitorDocumento = async () => {
    throw new Error('PDF corrompido');
  };
  const resultado = await classificarArquivoEnviado(
    {
      arquivo: arquivoPdf(),
      tipo: 'application/pdf',
      nome: 'corrompido.pdf',
      cnpjCliente: CNPJ_CLIENTE,
      hoje: HOJE,
    },
    leitorQueFalha,
  );
  assert.equal(resultado.tipo, 'aRevisar');
  if (resultado.tipo !== 'aRevisar') return;
  assert.equal(resultado.motivo, 'ilegivel');
  assert.equal(resultado.classificacaoSugerida, null);
  assert.equal(resultado.confianca, null);
  assert.equal(resultado.trechoLido, null);
  assert.equal(resultado.fonteLeitura, 'local');
});

// ---------------------------------------------------------------------------
// (h) sem item correspondente → aRevisar 'sem_item_correspondente'
// ---------------------------------------------------------------------------

test('(h) documento sem item correspondente vai para revisão sem sugestão', async () => {
  const resultado = await classificarArquivoEnviado(
    {
      arquivo: arquivoPdf(),
      tipo: 'application/pdf',
      nome: 'recibo.pdf',
      cnpjCliente: CNPJ_CLIENTE,
      hoje: HOJE,
    },
    leitorDe(textoDoCaso('sem-item-correspondente')),
  );
  assert.equal(resultado.tipo, 'aRevisar');
  if (resultado.tipo !== 'aRevisar') return;
  assert.equal(resultado.motivo, 'sem_item_correspondente');
  assert.equal(resultado.classificacaoSugerida, null);
  assert.equal(resultado.confianca, null);
  assert.equal(resultado.trechoLido, null);
});

// ---------------------------------------------------------------------------
// (i) texto vazio → aRevisar 'ilegivel'
// ---------------------------------------------------------------------------

test('(i) texto vazio (escaneado sem texto) vai para revisão como ilegivel', async () => {
  const resultado = await classificarArquivoEnviado(
    {
      arquivo: arquivoPdf(),
      tipo: 'application/pdf',
      nome: 'escaneado.pdf',
      cnpjCliente: CNPJ_CLIENTE,
      hoje: HOJE,
    },
    leitorDe(textoDoCaso('texto-vazio')),
  );
  assert.equal(resultado.tipo, 'aRevisar');
  if (resultado.tipo !== 'aRevisar') return;
  assert.equal(resultado.motivo, 'ilegivel');
  assert.equal(resultado.classificacaoSugerida, null);
  assert.equal(resultado.confianca, null);
  assert.equal(resultado.trechoLido, null);
});

// ---------------------------------------------------------------------------
// Extra: detecção de PDF pela extensão quando o tipo é null
// ---------------------------------------------------------------------------

test('PDF detectado pela extensão .pdf mesmo com tipo null — leitor é chamado', async () => {
  let chamadas = 0;
  const leitorContador: LeitorDocumento = async () => {
    chamadas++;
    return { texto: textoDoCaso('alvara-valido'), paginas: 1, paginasComTexto: 1, fonte: 'local' };
  };
  const resultado = await classificarArquivoEnviado(
    {
      arquivo: new Blob(['%PDF-falso']),
      tipo: null,
      nome: 'documento.PDF',
      cnpjCliente: CNPJ_CLIENTE,
      hoje: HOJE,
    },
    leitorContador,
  );
  assert.equal(chamadas, 1);
  assert.equal(resultado.tipo, 'marcarTem');
  if (resultado.tipo !== 'marcarTem') return;
  assert.equal(resultado.chave, 'alvara_sanitario');
  assert.equal(resultado.validade, '2030-12-31');
});
