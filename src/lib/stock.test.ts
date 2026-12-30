import assert from 'node:assert/strict';
import test from 'node:test';
import { isLowStock, matchesLowStockFilter } from './stock';

test('el stock es bajo cuando es igual o menor que el umbral', () => {
  assert.equal(isLowStock(4, 5), true);
  assert.equal(isLowStock(5, 5), true);
  assert.equal(isLowStock(6, 5), false);
  assert.equal(isLowStock(15, 20), true);
});

test('los agotados cuentan como stock bajo pero quedan fuera del filtro', () => {
  assert.equal(isLowStock(0, 5), true);
  assert.equal(isLowStock(0, 0), true);
  assert.equal(matchesLowStockFilter(0, 5), false);
  assert.equal(matchesLowStockFilter(5, 5), true);
  assert.equal(matchesLowStockFilter(1, 0), false);
});
