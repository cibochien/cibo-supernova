import { describe, expect, it } from 'vitest';
import { deriveDevLockHash, verifyDevPasscode } from '../devLock';

async function webCryptoReferenceHash(passcode: string): Promise<string> {
  const encoder = new TextEncoder();
  let buf = await globalThis.crypto.subtle.digest(
    'SHA-256',
    encoder.encode(`cbs-nova-dev-lock-v1::${passcode}`),
  );
  for (let i = 1; i < 2048; i += 1) {
    buf = await globalThis.crypto.subtle.digest('SHA-256', buf);
  }
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

describe('devLock salted & stretched SHA-256', () => {
  it('matches WebCrypto FIPS SHA-256 reference across 2048 iterations', async () => {
    const sample = 'sample-test-key-42';
    const digest = deriveDevLockHash(sample);
    expect(digest).toMatch(/^[0-9a-f]{64}$/);
    expect(digest).toBe(await webCryptoReferenceHash(sample));
  });

  it('verifies matching passcode and rejects wrong or empty inputs', () => {
    const expected = deriveDevLockHash('alpha-999');
    expect(verifyDevPasscode('alpha-999', expected)).toBe(true);
    expect(verifyDevPasscode('alpha-998', expected)).toBe(false);
    expect(verifyDevPasscode('ALPHA-999', expected)).toBe(false);
    expect(verifyDevPasscode('', expected)).toBe(false);
  });
});
