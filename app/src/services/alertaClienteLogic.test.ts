// §79 frente A — testes do alerta de vencimento para o cliente.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Estab, OperacaoRegistro } from '../types/domain';
import {
  coletarVencimentosCliente,
  emailContato,
  montarAlertasCliente,
  telefoneWhatsapp,
} from './alertaClienteLogic';

function estab(patch: Partial<Estab>): Estab {
  return {
    id: 'e1', nome: 'Cliente Demo', razao: null, cnpj: null, segmento: null,
    cidade: null, endereco: null, responsavel: null, contato: null,
    situacao: 'Ativo', arquivado: false, arquivadoEm: null, obs: null,
    criadoEm: '2026-01-01T00:00:00Z', atualizadoEm: '2026-01-01T00:00:00Z',
    ...patch,
  };
}

function manipulador(id: string, asoValidade: string): OperacaoRegistro {
  return {
    id, estabId: 'e1', tipo: 'manipulador', titulo: `Manipulador Demo ${id}`,
    dados: { asoValidade }, vencimento: null, ativo: true,
    criadoEm: '2026-01-01T00:00:00Z', atualizadoEm: '2026-01-01T00:00:00Z',
  };
}

const HOJE = '2026-12-11';

test('alerta cliente: vencido vs vencendo, janela e arquivado fora', () => {
  const vencimentos = coletarVencimentosCliente(
    {
      estabs: [
        estab({ id: 'e1', alvaraNumero: 'ALV-1', alvaraValidade: '2026-12-01' }),
        estab({ id: 'e2', nome: 'Outro Demo', alvaraValidade: '2026-12-20' }),
        estab({ id: 'e3', nome: 'Longe Demo', alvaraValidade: '2027-06-01' }),
        estab({ id: 'e4', nome: 'Arquivado Demo', arquivado: true, alvaraValidade: '2026-01-01' }),
      ],
    },
    HOJE
  );
  assert.deepEqual(vencimentos.map((v) => v.estabId), ['e1', 'e2']);
  assert.equal(vencimentos[0].estado, 'vencido');
  assert.equal(vencimentos[0].dias, -10);
  assert.equal(vencimentos[1].estado, 'vencendo');
});

test('alerta cliente: ASO agregado sem nome, sem saúde, sem CPF', () => {
  const vencimentos = coletarVencimentosCliente(
    {
      estabs: [estab({})],
      operacao: [manipulador('m1', '2026-12-18'), manipulador('m2', '2026-12-18')],
      exigencias: [{
        id: 'x1', estabId: 'e1', origem: 'SIM', numero: null,
        titulo: 'Regularizar CPF 123.456.789-09 do responsável',
        arquivoNome: null, arquivoAssetId: null, arquivoUrl: null,
        textoExtraido: null, classificacao: null, prazo: '2026-12-15',
        dataRecebimento: null, status: 'recebida', obs: null,
        criadoEm: '', atualizadoEm: '',
      }],
    },
    HOJE
  );
  const aso = vencimentos.find((v) => v.categoria === 'aso');
  assert.equal(aso?.rotulo, '2 exames ocupacionais de manipuladores');
  const [alerta] = montarAlertasCliente(vencimentos, { e1: '(55) 99999-0000' });
  assert.match(alerta.mensagemWhatsapp, /2 exames ocupacionais de manipuladores vencem em 18\/12\/2026/);
  assert.doesNotMatch(alerta.mensagemWhatsapp, /Manipulador Demo/);
  assert.doesNotMatch(alerta.mensagemWhatsapp, /123\.456\.789-09/);
  assert.doesNotMatch(alerta.corpoEmail, /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/);
});

test('alerta cliente: agrupamento por cliente e links pré-preenchidos', () => {
  const vencimentos = coletarVencimentosCliente(
    {
      estabs: [
        estab({ id: 'e1', contato: '55 99999-0000', alvaraValidade: '2026-12-01' }),
        estab({ id: 'e2', nome: 'Outro Demo', contato: 'contato@demo.example', alvaraValidade: '2026-12-20' }),
      ],
      arts: [{
        id: 'a1', estabId: 'e1', tomadorNome: null, tomadorCpfCnpj: null,
        numero: 'ART-DEMO-1', tipoArt: 'estabelecimento', subtipo: null,
        artTitularNumero: null, ramoAtividade: null, atividade: 'RT',
        dataInicio: null, dataEmissao: null, dataValidade: '2026-12-25',
        dataHomologacao: null, localAtuacao: null, cargaHoraria: null,
        remuneracao: null, taxaValor: null, taxaStatus: null,
        taxaPagamentoEm: null, status: 'emitida', motivoBaixa: null,
        dataBaixa: null, renovacaoDeId: null, anexoId: null, obs: null,
        criadoEm: '', atualizadoEm: '',
      }],
    },
    HOJE
  );
  const alertas = montarAlertasCliente(vencimentos, {
    e1: '55 99999-0000',
    e2: 'contato@demo.example',
  });
  assert.equal(alertas.length, 2);
  assert.equal(alertas[0].estabId, 'e1'); // vencido primeiro
  assert.equal(alertas[0].itens.length, 2);
  assert.equal(alertas[0].vencidos, 1);
  assert.ok(alertas[0].linkWhatsapp?.startsWith('https://wa.me/5555999990000?text='));
  assert.equal(alertas[0].linkEmail, null);
  assert.ok(alertas[1].linkEmail?.startsWith('mailto:contato@demo.example?subject='));
  assert.equal(alertas[1].linkWhatsapp, null);
});

test('alerta cliente: contato livre — telefone e e-mail reconhecidos', () => {
  assert.equal(telefoneWhatsapp('(55) 99999-0000'), '5555999990000');
  assert.equal(telefoneWhatsapp('+55 55 99999-0000'), '5555999990000');
  assert.equal(telefoneWhatsapp('contato@demo.example'), null);
  assert.equal(telefoneWhatsapp('123'), null);
  assert.equal(emailContato('falar com contato@demo.example'), 'contato@demo.example');
  assert.equal(emailContato('55 99999-0000'), null);
});
