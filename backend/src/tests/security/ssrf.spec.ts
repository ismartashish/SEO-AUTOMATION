import { describe, it, expect } from 'vitest';
import { SSRFProtector } from '../../utils/ssrf';

describe('SSRFProtector Security Test Suite', () => {
  it('blocks private IPv4 addresses (RFC 1918)', async () => {
    const urls = [
      'http://10.0.0.1/admin',
      'http://192.168.1.1/router',
      'http://172.16.0.5/api',
      'https://172.31.255.255/internal',
    ];

    for (const u of urls) {
      const res = await SSRFProtector.validateUrl(u);
      expect(res.isValid).toBe(false);
      expect(res.error).toMatch(/private|restricted|blocked/i);
    }
  });

  it('blocks localhost and loopback interfaces', async () => {
    const urls = [
      'http://localhost:5000/api',
      'http://127.0.0.1:8080/metrics',
      'http://127.0.0.2:3000',
      'http://[::1]:8080/',
    ];

    for (const u of urls) {
      const res = await SSRFProtector.validateUrl(u);
      expect(res.isValid).toBe(false);
    }
  });

  it('blocks cloud metadata endpoints (AWS, GCP, Azure)', async () => {
    const urls = [
      'http://169.254.169.254/latest/meta-data/',
      'http://metadata.google.internal/computeMetadata/v1/',
      'http://instance-data/latest/meta-data/',
    ];

    for (const u of urls) {
      const res = await SSRFProtector.validateUrl(u);
      expect(res.isValid).toBe(false);
    }
  });

  it('blocks non-HTTP protocols', async () => {
    const urls = [
      'file:///etc/passwd',
      'gopher://127.0.0.1:70',
      'ftp://example.com/file',
      'javascript:alert(1)',
    ];

    for (const u of urls) {
      const res = await SSRFProtector.validateUrl(u);
      expect(res.isValid).toBe(false);
      expect(res.error).toMatch(/protocol/i);
    }
  });

  it('permits valid public HTTP/HTTPS URLs', async () => {
    const res = await SSRFProtector.validateUrl('https://example.com/test');
    expect(res.isValid).toBe(true);
  });
});
