import assert from 'node:assert/strict';
import test from 'node:test';
import { paginate } from './pagination';

const rows = Array.from({ length: 25 }, (_, index) => index + 1);

test('la paginación entrega el tramo pedido y su rango', () => {
  assert.deepEqual(paginate(rows, 3, 10), { items: [21, 22, 23, 24, 25], page: 3, pageCount: 3, from: 21, to: 25, total: 25 });
});

test('una página fuera de rango se ajusta a la más cercana', () => {
  assert.equal(paginate(rows, 9, 10).page, 3);
  assert.equal(paginate(rows, 0, 10).page, 1);
});

test('una lista vacía tiene una página sin elementos', () => {
  assert.deepEqual(paginate([], 2, 10), { items: [], page: 1, pageCount: 1, from: 0, to: 0, total: 0 });
});
