import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularKpisConsultoria } from './kpisConsultoriaLogic';
import {
  AVISO_GFSI,
  ESQUEMAS_GFSI,
  TEMAS_GFSI,
  avaliarCoberturaGfsi,
} from './gfsiLogic';
import type { Estab, Financeiro, Pac, Visita } from '../types/domain';

const estab = (id: string, extra: Partial<Estab> = {}): Estab =>
  ({
    id, nome: id, razao: null, cnpj: null, segmento: null, cidade: null,
    endereco: null, responsavel: null, contato: null, situacao: 'ativo',
    arquivado: false, arquivadoEm: null, obs: null,
    criadoEm: '2026-12-01T10:00:00.000Z', atualizadoEm: '2026-12-01T10:00:00.000Z',
    ...extra,
  }) as Estab;

const visita = (id: string, estabId: string, data: string, ncs: Visita['ncs'] = []): Visita =>
  ({
    id, estabId, data, tipo: 'Rotina', status: 'Concluída', itens: [],
    nc: ncs.length, ncs, temps: [], setores: [], obs: null, pct: 100,
    criadoEm: data, atualizadoEm: data,
  }) as Visita;

const fin = (id: string, extra: Partial<Financeiro>): Financeiro =>
  ({
    id, estabId: 'a', tipo: 'receber', descricao: id, valor: 100,
    vencimento: '2026-12-10', pago: false, pagoEm: null, numero: null,
    formaPagamento: null, cpfCnpjPagador: null,
    criadoEm: '2026-12-01', atualizadoEm: '2026-12-01', ...extra,
  }) as Financeiro;

test('§92 KPIs: clientes, visitas, NC por prazo, documentos e receita recorrente só do sistema', () => {
  const kpis = calcularKpisConsultoria({
    hoje: '2026-12-11',
    estabs: [
      estab('a', { alvaraValidade: '2027-01-05' }),
      estab('b', { criadoEm: '2026-10-01T10:00:00.000Z' }),
      estab('c', { arquivado: true }),
    ],
    visitas: [
      visita('v1', 'a', '2026-12-05', [
        { id: 'nc1', setor: 's', descricao: 'vencida', acaoCorretiva: '', prazo: '2026-12-01', responsavel: null },
        { id: 'nc2', setor: 's', descricao: 'sem prazo', acaoCorretiva: '', prazo: null, responsavel: null },
      ]),
      visita('v2', 'a', '2026-11-20'),
      visita('v3', 'c', '2026-12-06'),
    ],
    exigencias: [],
    anexos: [
      { id: 'an1', estabId: 'a', validade: '2026-12-01' },
      { id: 'an2', estabId: 'b', validade: '2027-02-01' },
    ] as never,
    checklist: [
      { id: 'a__x', estabId: 'a', key: 'x', status: 'tem', validade: '2026-12-20' },
      { id: 'a__y', estabId: 'a', key: 'y', status: 'n.a.', validade: '2026-01-01' },
    ] as never,
    financeiro: [
      fin('f1', { valor: 833.33, origemContratoId: 'ct1', competencia: '2026-12', pago: true, pagoEm: '2026-12-05' }),
      fin('f2', { estabId: 'b', valor: 500, origemContratoId: 'ct2', competencia: '2026-12' }),
      fin('f3', { valor: 200, vencimento: '2026-11-01' }), // manual vencido: não é recorrente
      fin('f4', { valor: 999, tipo: 'pagar', origemContratoId: 'ct3', competencia: '2026-12' }),
    ],
  });
  assert.equal(kpis.clientes.ativos, 2);
  assert.equal(kpis.clientes.arquivados, 1);
  assert.equal(kpis.clientes.novosNoMes, 1);
  assert.equal(kpis.visitas.mesAtual, 1); // arquivado fora
  assert.equal(kpis.visitas.mesAnterior, 1);
  assert.equal(kpis.visitas.ativosSemVisita30d, 1); // b
  assert.equal(kpis.nc.abertas, 2);
  assert.equal(kpis.nc.prazoVencido, 1);
  assert.equal(kpis.nc.semPrazo, 1);
  assert.equal(kpis.nc.pctVencidasEntreComPrazo, 100);
  assert.equal(kpis.documentos.vencidos, 1);
  assert.equal(kpis.documentos.vencendo30d, 2); // checklist 20/12 + alvará 05/01
  assert.equal(kpis.documentos.vencendo60d, 1); // anexo b 01/02
  assert.equal(kpis.documentos.baseComValidade, 4);
  assert.equal(kpis.receita.recorrenteMes, 1333.33);
  assert.equal(kpis.receita.recorrenteRecebidoMes, 833.33);
  assert.equal(kpis.receita.recorrenteAbertoMes, 500);
  assert.equal(kpis.receita.contratosRecorrentesMes, 2);
  assert.equal(kpis.receita.aReceberVencido, 700); // f2 recorrente aberto vencido + f3 manual
  assert.equal(kpis.receita.ticketRecorrentePorClienteAtivo, 666.67);
});

test('§92 KPIs vazios: null declarado, nenhum número inventado', () => {
  const kpis = calcularKpisConsultoria({
    hoje: '2026-12-11', estabs: [], visitas: [], exigencias: [],
    anexos: [], checklist: [], financeiro: [],
  });
  assert.equal(kpis.nc.pctVencidasEntreComPrazo, null);
  assert.equal(kpis.receita.ticketRecorrentePorClienteAtivo, null);
  assert.equal(kpis.receita.recorrenteMes, 0);
});

const pac = (id: string, titulo: string, status: Pac['status'] = 'vigente'): Pac =>
  ({
    id, estabId: 'a', numero: id, titulo, descricao: null, versao: '00',
    status, dataRevisao: null, dataElaboracao: null,
    frequenciaMonitoramento: null, frequenciaVerificacao: null,
    responsavelMonitoramento: null, campoAplicacao: null,
    prazoArquivamentoMeses: 12, anexoId: null, criadoEm: '', atualizadoEm: '',
  }) as Pac;

test('§92 GFSI: mapeia PAC→tema, parcial sem vigente, lacuna explícita', () => {
  const cobertura = avaliarCoberturaGfsi(
    [
      pac('PAC 01', 'Higiene e boas práticas de fabricação'),
      pac('PAC 02', 'Controle de pragas', 'desatualizado'),
      pac('PAC 03', 'Rastreabilidade e recall'),
    ],
    'a'
  );
  assert.equal(cobertura.totalTemas, TEMAS_GFSI.length);
  assert.ok(cobertura.cobertos >= 2);
  assert.equal(cobertura.parciais, 1);
  assert.ok(cobertura.semPac > 0);
  const pragas = cobertura.temas.find((t) => t.tema.id === 'pragas');
  assert.equal(pragas?.parcial, true);
  assert.equal(pragas?.coberto, false);
});

test('§92 GFSI: 4 esquemas, sem cláusula numerada, aviso anti-certificação', () => {
  assert.deepEqual(
    ESQUEMAS_GFSI.map((e) => e.nome),
    ['FSSC 22000', 'IFS Food', 'BRCGS Food Safety', 'ISO 22000']
  );
  const texto = JSON.stringify({ ESQUEMAS_GFSI, TEMAS_GFSI });
  assert.doesNotMatch(texto, /cl[aá]usula\s+\d|item\s+\d+\.\d+|requisito\s+\d+\.\d+/i);
  assert.match(AVISO_GFSI, /não é conformidade|nao e conformidade/i);
  assert.match(AVISO_GFSI, /organismo acreditado/);
});
