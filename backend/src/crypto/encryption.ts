import crypto from 'crypto';
import { config } from '../config';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96 bits for GCM
const AUTH_TAG_LENGTH = 16; // 128 bits

export interface EncryptedData {
  ciphertext: string;
  iv: string;
  tag: string;
}

export class CryptoService {
  private static masterKey: Buffer = CryptoService.deriveMasterKey(config.crypto.masterKey);

  private static deriveMasterKey(rawKey: string): Buffer {
    if (rawKey.length === 64 && /^[0-9a-fA-F]+$/.test(rawKey)) {
      return Buffer.from(rawKey, 'hex');
    }
    // Fallback to SHA-256 hash if not a 32-byte hex string
    return crypto.createHash('sha256').update(rawKey).digest();
  }

  /**
   * Encrypt arbitrary string (e.g. API keys, secrets) using AES-256-GCM with master key
   */
  public static encryptSecret(plaintext: string): EncryptedData {
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, this.masterKey, iv, {
      authTagLength: AUTH_TAG_LENGTH,
    });

    let ciphertext = cipher.update(plaintext, 'utf8', 'hex');
    ciphertext += cipher.final('hex');
    const tag = cipher.getAuthTag().toString('hex');

    return {
      ciphertext,
      iv: iv.toString('hex'),
      tag,
    };
  }

  /**
   * Decrypt AES-256-GCM encrypted secret using master key
   */
  public static decryptSecret(encrypted: EncryptedData): string {
    const iv = Buffer.from(encrypted.iv, 'hex');
    const tag = Buffer.from(encrypted.tag, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, this.masterKey, iv, {
      authTagLength: AUTH_TAG_LENGTH,
    });
    decipher.setAuthTag(tag);

    let plaintext = decipher.update(encrypted.ciphertext, 'hex', 'utf8');
    plaintext += decipher.final('utf8');
    return plaintext;
  }

  /**
   * Derives a cryptographic key using PBKDF2 (SHA-256)
   */
  public static deriveKeyFromPassword(password: string, saltHex: string, iterations = 100000): Buffer {
    const salt = Buffer.from(saltHex, 'hex');
    return crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha256');
  }

  /**
   * Generates a cryptographically secure random token (hex)
   */
  public static generateSecureToken(bytes = 32): string {
    return crypto.randomBytes(bytes).toString('hex');
  }

  /**
   * Hash token (for secure lookup without storing raw tokens in database)
   */
  public static hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }
}
