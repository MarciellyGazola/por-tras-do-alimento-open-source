// Onda §79 (frente B) — biblioteca de casos anonimizados: testes
// fortes de anonimização (LGPD). Nomes/documentos abaixo são
// fictícios, só para teste.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  anonimizarTextoCaso,
  buscarCasosAnonimizados,
  converterCasoParaBiblioteca,
  converterNcParaBiblioteca,
  detectarResiduos,
  listarSegmentos,
  listarTipos,
  montarBibliotecaCasos,
  type ContextoAnonimizacao,
} from './casosAnonimizadosLogic';
import type { Caso, VerificacaoEficacia, VisitaNc } from '../types/domain';

const CONTEXTO: ContextoAnonimizacao = {
  segmento: 'pescado',
  nomesCliente: ['Pescados Exemplo Ltda', 'Pescados Exemplo'],
  nomesPessoas: ['Maria Exemplo Silva', 'João Exemplo'],
  enderecos: ['Rua das Flores, 123'],
};

function casoResolvido(parcial: Partial<Caso> = {}): Caso {
  return {
    id: 'caso-1',
    problema: 'Câmara fria acima de 4 °C no Pescados Exemplo',
    setor: 'Câmara fria',
    solucao: 'João Exemplo regulou o termostato e trocou a borracha da porta',
    status: 'resolvido',
    tipoDesvio: 'temperatura',
    criticidade: 'alta',
    causaRaiz: 'Borracha ressecada; Maria Exemplo Silva não tinha rotina de inspeção',
    criadoEm: '2026-10-05T12:00:00.000Z',
    atualizadoEm: '2026-10-20T12:00:00.000Z',
    ...parcial,
  };
}

function verificacao(
  resultado: VerificacaoEficacia['resultado'],
  verificadoEm = '2026-11-01'
): VerificacaoEficacia {
  return {
    id: `ve-${resultado}-${verificadoEm}`,
    casoId: 'caso-1',
    verificadoEm,
    resultado,
    obs: null,
    por: null,
    criadoEm: `${verificadoEm}T12:00:00.000Z`,
    atualizadoEm: `${verificadoEm}T12:00:00.000Z`,
  };
}

test('caso resolvido vira caso pesquisável sem cliente/pessoa', () => {
  const r = converterCasoParaBiblioteca(casoResolvido(), [verificacao('eficaz')], CONTEXTO);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.caso.segmento, 'pescado');
  assert.equal(r.caso.tipo, 'temperatura');
  assert.equal(r.caso.tipoLabel, 'Temperatura');
  assert.equal(r.caso.eficacia, 'eficaz');
  assert.equal(r.caso.ano, 2026);
  const tudo = JSON.stringify(r.caso);
  assert.ok(!/exemplo/i.test(tudo), tudo);
  assert.ok(r.caso.problema.includes('[cliente]'));
  assert.ok(r.caso.acao?.includes('[pessoa]'));
  assert.ok(r.caso.licao.startsWith('Funcionou:'));
});

test('token distintivo isolado do cliente também é removido', () => {
  // "Exemplo" sozinho (sem "Pescados") ainda identifica neste contexto.
  const texto = anonimizarTextoCaso('A Exemplo foi notificada de novo', CONTEXTO);
  assert.equal(texto, 'A [cliente] foi notificada de novo');
});

test('palavra genérica do ramo NÃO é apagada (mercado, alimentos)', () => {
  const texto = anonimizarTextoCaso(
    'Mercado de alimentos com câmara fria irregular',
    { nomesCliente: ['Mercado Exemplo de Alimentos'] }
  );
  assert.ok(texto.startsWith('Mercado de alimentos'), texto);
});

test('remove CNPJ, CPF, e-mail, telefone, CEP, endereço e valor R$', () => {
  const texto = anonimizarTextoCaso(
    'CNPJ 11.222.333/0001-81, CPF 111.444.777-35, maria@exemplo.com.br, ' +
      '(54) 99988-7766, CEP 98400-000, Rua das Flores, 123, custo de R$ 1.250,00',
    CONTEXTO
  );
  for (const vazou of ['11.222', '111.444', 'maria@', '99988', '98400', 'Flores', '1.250']) {
    assert.ok(!texto.includes(vazou), `${vazou} vazou em: ${texto}`);
  }
  assert.ok(texto.includes('[valor]'));
  assert.ok(texto.includes('[telefone]'));
  assert.ok(texto.includes('[endereço]'));
  assert.deepEqual(detectarResiduos(texto, CONTEXTO), []);
});

test('remove CNPJ/CPF sem formatação (dígito verificador válido)', () => {
  const texto = anonimizarTextoCaso('doc 11222333000181 e 11144477735', CONTEXTO);
  assert.ok(!texto.includes('11222333000181'), texto);
  assert.ok(!texto.includes('11144477735'), texto);
});

test('número técnico legítimo não é mascarado (temperatura, PAC, norma)', () => {
  const texto = anonimizarTextoCaso(
    'Câmara a 8,5 °C, PAC 13, Portaria 1.712/2026, lote 123456',
    CONTEXTO
  );
  assert.equal(
    texto,
    'Câmara a 8,5 °C, PAC 13, Portaria 1.712/2026, lote 123456'
  );
});

test('BLOQUEIA se restar CPF com espaços após anonimizar', () => {
  const r = converterCasoParaBiblioteca(
    casoResolvido({ problema: 'Documento 111 . 444 . 777 - 35 arquivado errado' }),
    [],
    CONTEXTO
  );
  assert.equal(r.ok, false);
  if (r.ok) return;
  assert.ok(r.motivos.some((m) => m.includes('CPF')), r.motivos.join());
  // O motivo nunca carrega o valor do identificador.
  assert.ok(!r.motivos.join().includes('444'));
});

test('BLOQUEIA telefone só com dígitos e e-mail com espaços', () => {
  const tel = converterCasoParaBiblioteca(
    casoResolvido({ solucao: 'Ligar para 54999887766 e confirmar' }),
    [],
    CONTEXTO
  );
  assert.equal(tel.ok, false);
  if (!tel.ok) assert.ok(tel.motivos.some((m) => m.includes('telefone')));

  const email = converterCasoParaBiblioteca(
    casoResolvido({ causaRaiz: 'Aviso enviado para contato @ fornecedorx.com.br' }),
    [],
    CONTEXTO
  );
  assert.equal(email.ok, false);
  if (!email.ok) assert.ok(email.motivos.some((m) => m.includes('e-mail')));
});

test('caso não resolvido não entra na biblioteca', () => {
  for (const status of ['aberto', 'em_andamento'] as const) {
    const r = converterCasoParaBiblioteca(casoResolvido({ status }), [], CONTEXTO);
    assert.equal(r.ok, false);
  }
});

test('eficácia vem da verificação mais recente; sem verificação, declara', () => {
  const r = converterCasoParaBiblioteca(
    casoResolvido(),
    [verificacao('eficaz', '2026-11-01'), verificacao('reincidiu', '2026-12-01')],
    CONTEXTO
  );
  assert.equal(r.ok && r.caso.eficacia, 'reincidiu');
  assert.ok(r.ok && r.caso.licao.startsWith('Reincidiu'));

  const sem = converterCasoParaBiblioteca(casoResolvido(), [], CONTEXTO);
  assert.equal(sem.ok && sem.caso.eficacia, 'nao_verificado');
  assert.ok(sem.ok && sem.caso.licao.includes('não verificada'));
});

test('NC resolvida converte; NC aberta bloqueia', () => {
  const nc: VisitaNc = {
    id: 'nc-1',
    setor: 'Recebimento',
    descricao: 'Peixe recebido a 9 °C no Pescados Exemplo',
    acaoCorretiva: 'Devolver lote e registrar no PAC 02',
    prazo: null,
    responsavel: 'João Exemplo',
    causaRaiz: 'Fornecedor sem gelo no transporte',
    criticidade: 'media',
  };
  const aberta = converterNcParaBiblioteca(nc, { resolvida: false }, CONTEXTO);
  assert.equal(aberta.ok, false);

  const r = converterNcParaBiblioteca(
    nc,
    { resolvida: true, eficacia: 'eficaz', tipo: 'temperatura', dataVisita: '2026-09-10' },
    CONTEXTO
  );
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.caso.origem, 'nc');
  assert.ok(!/exemplo/i.test(JSON.stringify(r.caso)));
});

test('montarBiblioteca separa incluídos, bloqueados e não resolvidos', () => {
  const biblioteca = montarBibliotecaCasos(
    [
      casoResolvido(),
      casoResolvido({ id: 'caso-2', status: 'aberto' }),
      casoResolvido({ id: 'caso-3', problema: 'Ligar 54999887766' }),
    ],
    [verificacao('eficaz')],
    { 'caso-1': CONTEXTO, 'caso-3': CONTEXTO }
  );
  assert.equal(biblioteca.casos.length, 1);
  assert.equal(biblioteca.naoResolvidos, 1);
  assert.equal(biblioteca.bloqueados.length, 1);
  assert.equal(biblioteca.bloqueados[0].id, 'caso-3');
});

test('busca por texto (conceito), segmento, tipo e eficácia', () => {
  const { casos } = montarBibliotecaCasos(
    [
      casoResolvido(),
      casoResolvido({
        id: 'caso-9',
        setor: 'Expedição',
        problema: 'Rótulo sem validade',
        solucao: 'Trocar etiqueta',
        causaRaiz: 'Impressora desconfigurada',
        tipoDesvio: 'rotulagem',
      }),
    ],
    [verificacao('eficaz')],
    { 'caso-1': CONTEXTO, 'caso-9': { ...CONTEXTO, segmento: 'mercado' } }
  );
  // "frio" expande por conceito e acha o caso de temperatura.
  assert.deepEqual(
    buscarCasosAnonimizados(casos, { texto: 'frio' }).map((c) => c.id),
    ['caso-1']
  );
  assert.deepEqual(
    buscarCasosAnonimizados(casos, { segmento: 'mercado' }).map((c) => c.id),
    ['caso-9']
  );
  assert.deepEqual(
    buscarCasosAnonimizados(casos, { tipo: 'rotulagem' }).map((c) => c.id),
    ['caso-9']
  );
  assert.deepEqual(
    buscarCasosAnonimizados(casos, { eficacia: 'eficaz' }).map((c) => c.id),
    ['caso-1']
  );
  assert.deepEqual(listarSegmentos(casos), ['mercado', 'pescado']);
  assert.deepEqual(listarTipos(casos).sort(), ['rotulagem', 'temperatura']);
});
