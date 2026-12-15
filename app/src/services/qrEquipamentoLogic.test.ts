import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEPENDENCIA_QR_SEM_LOGIN,
  INSTRUCAO_ETIQUETA_QR,
  capacidadeBytesQr,
  gerarMatrizQr,
  gerarSvgQr,
  idOpacoValido,
  montarPayloadQrEquipamento,
  montarTextoEtiquetaQr,
  parseDeepLinkQrEquipamento,
} from './qrEquipamentoLogic';

const payload = montarPayloadQrEquipamento({
  baseUrl: 'https://sistema.exemplo.com.br',
  estabId: 'estab-abc123',
  equipamentoId: 'equip-xyz789',
});

describe('§79 QR de equipamento — payload sem dado pessoal', () => {
  it('monta deep-link F01 só com ids opacos', () => {
    assert.equal(
      payload,
      'https://sistema.exemplo.com.br/?registros=f01&estab=estab-abc123&equip=equip-xyz789',
    );
    assert.doesNotMatch(payload, /\d{11}/); // nada com cara de CPF
    assert.doesNotMatch(payload, /@/);
  });

  it('rejeita id com nome, documento ou contato', () => {
    assert.equal(idOpacoValido('Maria Silva'), false);
    assert.equal(idOpacoValido('12345678901'), false); // CPF
    assert.equal(idOpacoValido('12345678000190'), false); // CNPJ
    assert.equal(idOpacoValido('maria@mercado.com'), false);
    assert.equal(idOpacoValido('equip-xyz789'), true);
    assert.throws(() =>
      montarPayloadQrEquipamento({
        baseUrl: 'https://sistema.exemplo.com.br',
        estabId: '12345678901',
        equipamentoId: 'equip-xyz789',
      }),
    );
    assert.throws(() =>
      montarPayloadQrEquipamento({
        baseUrl: 'sistema.exemplo.com.br',
        estabId: 'estab-abc123',
        equipamentoId: 'equip-xyz789',
      }),
    );
  });

  it('parse do deep-link devolve F01 com equipamento pré-selecionado', () => {
    assert.deepEqual(parseDeepLinkQrEquipamento(payload), {
      tipo: 'registro-temperatura',
      formulario: 'F01',
      estabId: 'estab-abc123',
      equipamentoId: 'equip-xyz789',
    });
    assert.deepEqual(parseDeepLinkQrEquipamento('?registros=f01&estab=estab-abc123&equip=equip-xyz789'), {
      tipo: 'registro-temperatura',
      formulario: 'F01',
      estabId: 'estab-abc123',
      equipamentoId: 'equip-xyz789',
    });
  });

  it('parse ignora link que não é QR de equipamento válido', () => {
    assert.equal(parseDeepLinkQrEquipamento('https://sistema.exemplo.com.br/?demo=1'), null);
    assert.equal(parseDeepLinkQrEquipamento('?registros=f01&estab=12345678901&equip=equip-xyz789'), null);
    assert.equal(parseDeepLinkQrEquipamento('?registros=f01&equip=equip-xyz789'), null);
    assert.equal(parseDeepLinkQrEquipamento(''), null);
  });

  it('dependência do lançamento sem login está declarada (portal §56)', () => {
    assert.match(DEPENDENCIA_QR_SEM_LOGIN, /portal do cliente \(§56\)/);
    assert.match(DEPENDENCIA_QR_SEM_LOGIN, /login/);
  });
});

describe('§79 QR de equipamento — etiqueta imprimível', () => {
  it('etiqueta traz equipamento, cliente, setor e instrução', () => {
    const etiqueta = montarTextoEtiquetaQr({
      equipamentoNome: 'Câmara de congelados 01',
      clienteNome: 'Mercado Exemplo (demonstração)',
      setor: 'Estoque frio',
    });
    assert.match(etiqueta.titulo, /F01/);
    assert.deepEqual(etiqueta.linhas, [
      'Câmara de congelados 01',
      'Mercado Exemplo (demonstração)',
      'Setor: Estoque frio',
    ]);
    assert.equal(etiqueta.instrucao, INSTRUCAO_ETIQUETA_QR);
    assert.match(etiqueta.instrucao, /câmera do celular/);
    assert.match(etiqueta.aviso, /login ativo/);
  });

  it('setor é opcional', () => {
    const etiqueta = montarTextoEtiquetaQr({
      equipamentoNome: 'Freezer 02',
      clienteNome: 'Mercado Exemplo (demonstração)',
    });
    assert.equal(etiqueta.linhas.length, 2);
  });
});

describe('§79 QR de equipamento — gerador próprio (sem dependência)', () => {
  it('matriz do payload típico: versão mínima que cabe, estrutura válida', () => {
    const matriz = gerarMatrizQr(payload);
    assert.equal(matriz.tamanho, matriz.versao * 4 + 17);
    assert.ok(new TextEncoder().encode(payload).length <= capacidadeBytesQr(matriz.versao));
    if (matriz.versao > 1) {
      assert.ok(new TextEncoder().encode(payload).length > capacidadeBytesQr(matriz.versao - 1));
    }
    // Padrões de localização nos três cantos + módulo escuro
    assert.equal(matriz.modulos[0][0], true);
    assert.equal(matriz.modulos[0][matriz.tamanho - 1], true);
    assert.equal(matriz.modulos[matriz.tamanho - 1][0], true);
    assert.equal(matriz.modulos[matriz.tamanho - 8][8], true);
    // Separadores claros ao redor do canto superior esquerdo
    assert.equal(matriz.modulos[7][0], false);
    assert.equal(matriz.modulos[0][7], false);
  });

  it('determinístico e sensível ao conteúdo e à máscara', () => {
    assert.deepEqual(gerarMatrizQr(payload), gerarMatrizQr(payload));
    assert.notDeepEqual(
      gerarMatrizQr(payload).modulos,
      gerarMatrizQr(`${payload}x`).modulos,
    );
    assert.notDeepEqual(
      gerarMatrizQr(payload, { mascara: 0 }).modulos,
      gerarMatrizQr(payload, { mascara: 1 }).modulos,
    );
  });

  it('capacidades do nível M e limite de 213 bytes', () => {
    assert.equal(capacidadeBytesQr(1), 14);
    assert.equal(capacidadeBytesQr(10), 213);
    assert.equal(gerarMatrizQr('A'.repeat(213)).versao, 10);
    assert.throws(() => gerarMatrizQr('A'.repeat(214)), /longo demais/);
  });

  it('SVG imprimível com margem de silêncio', () => {
    const svg = gerarSvgQr(payload, { modulo: 10, margem: 4 });
    const { tamanho } = gerarMatrizQr(payload);
    const lado = (tamanho + 8) * 10;
    assert.match(svg, new RegExp(`viewBox="0 0 ${lado} ${lado}"`));
    assert.match(svg, /<rect[^>]*fill="#ffffff"\/>/);
    assert.match(svg, /<path d="M/);
  });
});
