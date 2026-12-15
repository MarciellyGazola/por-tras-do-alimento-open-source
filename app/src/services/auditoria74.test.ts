// Onda §74 — testes das correções da auditoria autônoma:
// A1 placeholders da RT, A3 prazo de NC, A6 ART vencendo,
// A2/C1 backup completo v2, C3 norma citada não vigente.
import test from 'node:test';
import assert from 'node:assert/strict';
import { substituirPlaceholders } from '../utils/docxGenerator';
import { DADOS_RT } from './dadosRt';
import {
  alertasArtVencendo,
  alertasPrazoAcaoCorretiva,
} from './indicadoresQualidade';
import { acaoPrimariaDoAlerta } from './inicioAlertasLogic';
import { buildBackupExportJson } from './mappers';
import { citacoesNormasNaoVigentes } from './legislacaoLogic';
import type { Art, MonitorNorma, Visita } from '../types/domain';

const ESTAB = { nome: 'Cliente X', cidade: 'Frederico Westphalen' };
const DATA = new Date(2026, 11, 11);

test('A1: placeholders da RT são resolvidos (nome, CRMV, cidade, telefone, empresa)', () => {
  const corpo =
    '{{responsavel_tecnico}} — {{crmv}} — {{cidade_rt}} — {{telefone_rt}} — {{empresa_consultoria}} — {{email_rt}}';
  const { texto, naoResolvidos } = substituirPlaceholders(corpo, ESTAB, DATA);
  assert.ok(texto.includes(DADOS_RT.nome));
  assert.ok(texto.includes('CRMV-RS 25629'));
  assert.ok(texto.includes('Frederico Westphalen/RS'));
  assert.ok(!texto.includes('{{'));
  assert.deepEqual(naoResolvidos, []);
});

test('A1: {{cpf_rt}} continua NÃO resolvido de propósito (LGPD)', () => {
  const { texto, naoResolvidos } = substituirPlaceholders(
    'CPF {{cpf_rt}}',
    ESTAB,
    DATA
  );
  assert.ok(texto.includes('{{cpf_rt}}'));
  assert.deepEqual(naoResolvidos, ['{{cpf_rt}}']);
});

function visitaComNc(prazo: string | null, casoId: string | null = null): Visita {
  return {
    id: 'v1',
    estabId: 'e1',
    data: '2026-11-01',
    ncs: [
      {
        id: 'nc1',
        setor: 'Câmara fria',
        descricao: 'Temperatura fora do limite',
        acaoCorretiva: 'Regular termostato',
        prazo,
        responsavel: null,
        casoId,
      },
    ],
  } as unknown as Visita;
}

test('A3: NC com prazo vencido alerta; vencendo em 7d alerta; longe não', () => {
  const hoje = '2026-12-11';
  assert.equal(alertasPrazoAcaoCorretiva([visitaComNc('2026-12-01')], [], hoje)[0].estado, 'vencido');
  assert.equal(alertasPrazoAcaoCorretiva([visitaComNc('2026-12-15')], [], hoje)[0].estado, 'vencendo');
  assert.equal(alertasPrazoAcaoCorretiva([visitaComNc('2027-02-01')], [], hoje).length, 0);
  assert.equal(alertasPrazoAcaoCorretiva([visitaComNc(null)], [], hoje).length, 0);
});

test('A3: NC fechada por verificação eficaz não alerta prazo', () => {
  const visita = visitaComNc('2026-12-01', 'caso1');
  const verificacoes = [
    {
      id: 've1',
      casoId: 'caso1',
      resultado: 'eficaz',
      verificadoEm: '2026-12-05',
    },
  ] as never[];
  assert.equal(alertasPrazoAcaoCorretiva([visita], verificacoes, '2026-12-11').length, 0);
});

function art(dataValidade: string | null, status: Art['status']): Art {
  return {
    id: 'a1',
    estabId: 'e1',
    numero: '123',
    atividade: 'RT pescado',
    dataValidade,
    status,
  } as unknown as Art;
}

test('A6: ART vencida/vencendo em 60d alerta; baixada e distante não', () => {
  const hoje = '2026-12-11';
  assert.equal(alertasArtVencendo([art('2026-11-01', 'emitida')], hoje)[0].estado, 'vencida');
  assert.equal(alertasArtVencendo([art('2027-01-15', 'emitida')], hoje)[0].estado, 'vencendo');
  assert.equal(alertasArtVencendo([art('2027-06-01', 'emitida')], hoje).length, 0);
  assert.equal(alertasArtVencendo([art('2026-11-01', 'baixada')], hoje).length, 0);
  assert.equal(alertasArtVencendo([art(null, 'rascunho')], hoje).length, 0);
});

test('A3/A6: ação primária dos novos alertas abre RNC / ARTs', () => {
  assert.deepEqual(
    acaoPrimariaDoAlerta({ tipo: 'nc-prazo', visitaId: 'v1', ncId: 'nc1', estado: 'vencido' }).destino,
    { acao: 'abrir-rnc', visitaId: 'v1', ncId: 'nc1' }
  );
  assert.deepEqual(
    acaoPrimariaDoAlerta({ tipo: 'art-vencendo', artId: 'a1', estado: 'vencendo' }).destino,
    { acao: 'navegar', secao: 'arts' }
  );
});

test('A2/C1: backup v2 inclui todas as coleções com contagens', () => {
  const payload = buildBackupExportJson([], [], [], [], {
    pacs: [{ id: 'p1' }, { id: 'p2' }],
    financeiro: [{ id: 'f1' }],
    arts: [],
  });
  assert.equal(payload.versao, '2.0');
  assert.equal(payload.contagens?.pacs, 2);
  assert.equal(payload.contagens?.financeiro, 1);
  assert.equal(payload.contagens?.arts, 0);
  assert.equal(payload.colecoes?.pacs.length, 2);
});

function norma(slug: string, status: MonitorNorma['status']): MonitorNorma {
  return { id: slug, norma: slug, status } as MonitorNorma;
}

test('C3: cita norma revogada e a conferir; vigente não avisa', () => {
  const normas = [
    norma('in-mapa-21-2017', 'revogada'),
    norma('portaria-sda-mapa-1712-2026', 'a conferir'),
    norma('rdc-anvisa-216-2004', 'vigente'),
  ];
  const texto =
    'Conforme a IN MAPA 21/2017, a Portaria SDA/MAPA nº 1.712/2026 e a RDC 216/2004.';
  const citacoes = citacoesNormasNaoVigentes(texto, normas);
  assert.equal(citacoes.length, 2);
  assert.equal(citacoes[0].status, 'revogada');
  assert.equal(citacoes[1].norma, 'portaria-sda-mapa-1712-2026');
});

test('C3: número parecido não dispara falso positivo', () => {
  const normas = [norma('rdc-anvisa-216-2004', 'revogada')];
  assert.equal(citacoesNormasNaoVigentes('lote 1216/2004 e 216/20045', normas).length, 0);
  assert.equal(citacoesNormasNaoVigentes('', normas).length, 0);
});
