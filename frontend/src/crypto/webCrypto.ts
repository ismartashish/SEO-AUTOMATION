/**
 * WebCrypto AES-256-GCM + PBKDF2 Browser-Side Cryptography Library
 *
 * Implements genuine End-to-End Encryption for SEO reports.
 * Keys and plaintext report data are processed strictly inside the browser.
 */

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
  }
  return bytes;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

export class BrowserCrypto {
  /**
   * Derives an AES-GCM 256-bit CryptoKey using PBKDF2 (SHA-256, 100,000 iterations)
   */
  public static async deriveKey(passphrase: string, saltBytes: Uint8Array): Promise<CryptoKey> {
    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      enc.encode(passphrase),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );

    return window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: saltBytes as unknown as BufferSource,
        iterations: 100000,
        hash: 'SHA-256',
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Encrypts arbitrary report object with a user passphrase
   */
  public static async encryptReport(
    reportPayload: any,
    passphrase: string
  ): Promise<{ ciphertext: string; iv: string; salt: string }> {
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12));

    const key = await this.deriveKey(passphrase, salt);
    const enc = new TextEncoder();
    const encodedData = enc.encode(JSON.stringify(reportPayload));

    const cipherBuffer = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv as unknown as BufferSource },
      key,
      encodedData
    );

    return {
      ciphertext: bytesToHex(new Uint8Array(cipherBuffer)),
      iv: bytesToHex(iv),
      salt: bytesToHex(salt),
    };
  }

  /**
   * Decrypts ciphertext in browser using the user passphrase
   */
  public static async decryptReport(
    ciphertextHex: string,
    ivHex: string,
    saltHex: string,
    passphrase: string
  ): Promise<any> {
    const salt = hexToBytes(saltHex);
    const iv = hexToBytes(ivHex);
    const cipherBytes = hexToBytes(ciphertextHex);

    const key = await this.deriveKey(passphrase, salt);

    const decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as unknown as BufferSource },
      key,
      cipherBytes as unknown as BufferSource
    );

    const dec = new TextDecoder();
    return JSON.parse(dec.decode(decryptedBuffer));
  }
}
