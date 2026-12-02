import { describe, it, expect } from 'vitest';
import { CryptoService } from '../../crypto/encryption';

describe('CryptoService (Envelope Encryption & Hashing)', () => {
  it('encrypts and decrypts secret strings with AES-256-GCM authenticated tag', () => {
    const originalSecret = 'super_secret_google_oauth_refresh_token_12345';
    const encrypted = CryptoService.encryptSecret(originalSecret);

    expect(encrypted.ciphertext).toBeDefined();
    expect(encrypted.iv).toHaveLength(24); // 12 bytes hex
    expect(encrypted.tag).toHaveLength(32); // 16 bytes hex

    const decrypted = CryptoService.decryptSecret(encrypted);
    expect(decrypted).toBe(originalSecret);
  });

  it('fails decryption if ciphertext or auth tag is tampered with', () => {
    const originalSecret = 'bing_api_key_confidential';
    const encrypted = CryptoService.encryptSecret(originalSecret);

    // Tamper with tag
    const tampered = { ...encrypted, tag: '00'.repeat(16) };
    expect(() => CryptoService.decryptSecret(tampered)).toThrow();
  });

  it('generates consistent SHA-256 token hashes for secure database indexing', () => {
    const token = 'random_share_token_abcdef';
    const hash1 = CryptoService.hashToken(token);
    const hash2 = CryptoService.hashToken(token);

    expect(hash1).toBe(hash2);
    expect(hash1).toHaveLength(64); // 256 bits hex
  });
});
