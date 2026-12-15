// §79 frente A — testes do painel minha semana.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Estab, Financeiro, Visita } from '../types/domain';
import { montarMinhaSemana } from './minhaSemanaLogic';

function estab(patch: Partial<Estab>): Estab {
  return {
    id: 'e1', nome: 'Cliente Demo', razao: null, cnpj: null, segmento: null,
    cidade: null, endereco: null, responsavel: null, contato: null,
    situacao: 'Ativo', arquivado: false, arquivadoEm: null, obs: null,
    criadoEm: '', atualizadoEm: '',
    ...patch,
  };
}

function financeiro(patch: Partial<Financeiro>): Financeiro {
  return {
    id: 'f1', estabId: 'e1', tipo: 'receber', descricao: 'Mensalidade RT',
    valor: 1000, vencimento: '2026-12-14', pago: false, pagoEm: null,
    numero: null, formaPagamento: null, cpfCnpjPagador: null,
    criadoEm: '', atualizadoEm: '',
    ...patch,
  };
}

const HOJE = '2026-12-11'; // sexta; janela 11..17/12

test('minha semana: janela de 7 dias inclusiva, fora não entra', () => {
  const semana = montarMinhaSemana(
    {
      estabs: [estab({})],
      agenda: [
        { id: 'a1', titulo: 'Hoje', dia: '2026-12-11', inicio: '09:00', fim: null, area: null, obs: null, feito: false, rotinaId: null, criadoEm: '', atualizadoEm: '' },
        { id: 'a2', titulo: 'Último dia', dia: '2026-12-17', inicio: null, fim: null, area: null, obs: null, feito: false, rotinaId: null, criadoEm: '', atualizadoEm: '' },
        { id: 'a3', titulo: 'Fora da janela', dia: '2026-12-18', inicio: null, fim: null, area: null, obs: null, feito: false, rotinaId: null, criadoEm: '', atualizadoEm: '' },
        { id: 'a4', titulo: 'Já feito', dia: '2026-12-12', inicio: null, fim: null, area: null, obs: null, feito: true, rotinaId: null, criadoEm: '', atualizadoEm: '' },
      ],
    },
    HOJE
  );
  assert.equal(semana.fim, '2026-12-17');
  assert.equal(semana.dias.length, 7);
  assert.deepEqual(
    semana.dias.flatMap((d) => d.itens.map((i) => i.titulo)),
    ['Hoje', 'Último dia']
  );
  assert.equal(semana.dias[0].itens[0].urgente, true);
});

test('minha semana: atrasados destacados e ordenados do mais antigo', () => {
  const visita: Visita = {
    id: 'v1', estabId: 'e1', data: '2026-12-01', tipo: 'Rotina',
    status: 'Concluída', itens: [], nc: 1, temps: [], setores: [],
    obs: null, pct: 0, criadoEm: '', atualizadoEm: '',
    ncs: [{
      id: 'nc1', setor: 'Recebimento', descricao: 'Corrigir registro',
      acaoCorretiva: '', prazo: '2026-12-05', responsavel: null,
    }],
  };
  const semana = montarMinhaSemana(
    {
      estabs: [estab({ alvaraValidade: '2026-12-09' })],
      visitas: [visita],
      financeiro: [
        financeiro({ id: 'f-atrasado', vencimento: '2026-12-01', valor: 500 }),
        financeiro({ id: 'f-semana', vencimento: '2026-12-14', valor: 1000 }),
        financeiro({ id: 'f-pago', vencimento: '2026-12-02', valor: 999, pago: true }),
        financeiro({ id: 'f-pagar', tipo: 'pagar', vencimento: '2026-12-12', valor: 777 }),
      ],
    },
    HOJE
  );
  assert.deepEqual(
    semana.atrasados.map((i) => i.tipo),
    ['receber', 'nc', 'vencimento']
  );
  assert.ok(semana.atrasados.every((i) => i.atrasado && i.urgente));
  assert.equal(semana.resumo.receberAtrasado, 500);
  assert.equal(semana.resumo.receberSemana, 1000);
  assert.equal(semana.resumo.prazos, 1);
  // Visita passada é histórico: não vira atraso.
  assert.ok(!semana.atrasados.some((i) => i.tipo === 'visita'));
});

test('minha semana: ordenação no dia (hora, depois tipo) e NC fechada fora', () => {
  const semana = montarMinhaSemana(
    {
      estabs: [estab({})],
      agenda: [
        { id: 'a2', titulo: 'Tarde', dia: '2026-12-12', inicio: '14:00', fim: null, area: null, obs: null, feito: false, rotinaId: null, criadoEm: '', atualizadoEm: '' },
        { id: 'a1', titulo: 'Manhã', dia: '2026-12-12', inicio: '08:00', fim: null, area: null, obs: null, feito: false, rotinaId: null, criadoEm: '', atualizadoEm: '' },
      ],
      visitas: [{
        id: 'v1', estabId: 'e1', data: '2026-12-12', tipo: 'Diagnóstico',
        status: 'Rascunho', itens: [], nc: 1, temps: [], setores: [],
        obs: null, pct: 0, criadoEm: '', atualizadoEm: '',
        ncs: [{
          id: 'nc-fechada', setor: 'X', descricao: 'Já verificada',
          acaoCorretiva: '', prazo: '2026-12-12', responsavel: null,
        }],
      }],
      ncIdsFechadas: ['nc-fechada'],
    },
    HOJE
  );
  const sabado = semana.dias.find((d) => d.data === '2026-12-12');
  assert.deepEqual(
    sabado?.itens.map((i) => i.titulo),
    ['Manhã', 'Tarde', 'Visita diagnóstico']
  );
  assert.equal(semana.resumo.visitas, 1);
});
