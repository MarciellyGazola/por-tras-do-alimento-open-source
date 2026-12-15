// Auditoria de UX, #6 — Agenda: pendentes antes dos feitos no filtro "Todos".
import test from 'node:test';
import assert from 'node:assert/strict';
import { ordenarAgenda } from './agendaLogic';
import type { Agenda } from '../types/domain';

function compromisso(over: Partial<Agenda> & { id: string }): Agenda {
  return {
    id: over.id,
    titulo: over.titulo ?? 'Compromisso',
    dia: over.dia ?? '2026-12-16',
    inicio: over.inicio ?? null,
    fim: null,
    area: null,
    obs: null,
    feito: over.feito ?? false,
    rotinaId: null,
    criadoEm: '2026-12-10T00:00:00.000Z',
    atualizadoEm: '2026-12-10T00:00:00.000Z',
  };
}

test('ordenarAgenda — "todos": pendente vem antes do feito mesmo com data posterior', () => {
  const feito = compromisso({ id: 'feito', dia: '2026-12-09', feito: true });
  const pendente = compromisso({ id: 'pendente', dia: '2026-12-16', feito: false });
  assert.deepEqual(
    ordenarAgenda([feito, pendente], 'todos').map((a) => a.id),
    ['pendente', 'feito']
  );
});

test('ordenarAgenda — "todos": dentro dos pendentes, vale dia e hora de início', () => {
  const tarde = compromisso({ id: 'tarde', dia: '2026-12-16', inicio: '14:00' });
  const cedo = compromisso({ id: 'cedo', dia: '2026-12-16', inicio: '09:00' });
  const ontem = compromisso({ id: 'ontem', dia: '2026-12-15', inicio: '18:00' });
  assert.deepEqual(
    ordenarAgenda([tarde, cedo, ontem], 'todos').map((a) => a.id),
    ['ontem', 'cedo', 'tarde']
  );
});

test('ordenarAgenda — "todos": feitos também ordenam por dia entre si', () => {
  const f1 = compromisso({ id: 'f1', dia: '2026-12-09', feito: true });
  const f2 = compromisso({ id: 'f2', dia: '2026-12-08', feito: true });
  const p = compromisso({ id: 'p', dia: '2026-12-16' });
  assert.deepEqual(
    ordenarAgenda([f1, f2, p], 'todos').map((a) => a.id),
    ['p', 'f2', 'f1']
  );
});

test('ordenarAgenda — "pendentes" filtra e ordena só por dia/hora', () => {
  const feito = compromisso({ id: 'feito', dia: '2026-12-09', feito: true });
  const p2 = compromisso({ id: 'p2', dia: '2026-12-17' });
  const p1 = compromisso({ id: 'p1', dia: '2026-12-16' });
  assert.deepEqual(
    ordenarAgenda([feito, p2, p1], 'pendentes').map((a) => a.id),
    ['p1', 'p2']
  );
});

test('ordenarAgenda — não muda a lista original', () => {
  const lista = [
    compromisso({ id: 'a', dia: '2026-12-09', feito: true }),
    compromisso({ id: 'b', dia: '2026-12-16' }),
  ];
  ordenarAgenda(lista, 'todos');
  assert.deepEqual(lista.map((a) => a.id), ['a', 'b']);
});
