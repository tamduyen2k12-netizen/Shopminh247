import { describe, expect, it } from 'vitest';
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './crypto';

describe('crypto auth utilities', () => {
  it('hashes and verifies passwords with unique salts', () => {
    const h1 = hashPassword('Admin@247');
    const h2 = hashPassword('Admin@247');
    expect(h1).not.toBe(h2);
    expect(verifyPassword('Admin@247', h1)).toBe(true);
    expect(verifyPassword('WrongPass', h1)).toBe(false);
    expect(verifyPassword('Admin@247', 'invalid-format')).toBe(false);
  });

  it('signs and verifies HMAC session tokens and rejects tampering', () => {
    const token = signSessionToken({
      userId: 'usr_admin',
      email: 'admin@shopminh247.vn',
      role: 'admin',
    });
    const decoded = verifySessionToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.userId).toBe('usr_admin');
    expect(decoded?.role).toBe('admin');

    // Tamper payload
    const [payload, sig] = token.split('.');
    const tampered = `${payload}x.${sig}`;
    expect(verifySessionToken(tampered)).toBeNull();
    expect(verifySessionToken('')).toBeNull();
    expect(verifySessionToken(undefined)).toBeNull();
  });
});
