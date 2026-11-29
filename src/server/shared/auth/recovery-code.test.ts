import assert from 'node:assert/strict';
import test from 'node:test';
import { generateRecoveryCodes, hashRecoveryCode, normalizeRecoveryCode, recoveryCodeMatches } from './recovery-code';

const pepper = 'pepper-de-prueba-con-mas-de-32';

test('un código de recuperación se puede escribir con espacios o en minúscula', () => {
  const [code] = generateRecoveryCodes(1);
  assert.match(code, /^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
  assert.equal(normalizeRecoveryCode(`  ${code.toLowerCase()} `), code.replace('-', ''));
  const hash = hashRecoveryCode(code, pepper);
  assert.equal(recoveryCodeMatches(` ${code.toLowerCase()} `, hash, pepper), true);
  assert.equal(recoveryCodeMatches('AAAAA-BBBBB', hash, pepper), false);
});

test('un lote trae ocho códigos distintos', () => {
  const codes = generateRecoveryCodes();
  assert.equal(codes.length, 8);
  assert.equal(new Set(codes).size, 8);
});
