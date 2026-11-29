import { createHmac, randomBytes, timingSafeEqual } from 'crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 10;

export function generateRecoveryCodes(count = 8) {
  return Array.from({ length: count }, () => {
    const bytes = randomBytes(CODE_LENGTH);
    let raw = '';
    for (let index = 0; index < CODE_LENGTH; index += 1) {
      raw += ALPHABET[bytes[index] % ALPHABET.length];
    }
    return `${raw.slice(0, 5)}-${raw.slice(5)}`;
  });
}

export function normalizeRecoveryCode(code: string) {
  return code.toUpperCase().replace(/[^A-Z2-9]/g, '');
}

export function hashRecoveryCode(code: string, pepper: string) {
  return createHmac('sha256', pepper).update(normalizeRecoveryCode(code)).digest('hex');
}

export function recoveryCodeMatches(code: string, codeHash: string, pepper: string) {
  const digest = Buffer.from(hashRecoveryCode(code, pepper), 'hex');
  const stored = Buffer.from(codeHash, 'hex');
  return digest.length === stored.length && timingSafeEqual(digest, stored);
}
