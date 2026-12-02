import * as cheerio from 'cheerio';
import { ISitemapsResult } from './types';
import { SSRFProtector } from '../utils/ssrf';

export class SitemapsAuditor {
  public static async auditSitemaps(baseUrl: string, declaredInRobots: string[]): Promise<ISitemapsResult> {
    const defaultSitemapUrls = [
      new URL('/sitemap.xml', baseUrl).toString(),
      new URL('/sitemap_index.xml', baseUrl).toString(),
    ];

    const candidateUrls = Array.from(new Set([...declaredInRobots, ...defaultSitemapUrls]));
    const discoveredSitemaps: string[] = [];
    const sitemapDetails: ISitemapsResult['sitemapDetails'] = [];
    let totalUrlsListed = 0;

    for (const sitemapUrl of candidateUrls) {
      const detail = await this.fetchAndAuditSingleSitemap(sitemapUrl);
      if (detail.statusCode === 200) {
        discoveredSitemaps.push(sitemapUrl);
        sitemapDetails.push(detail);
        totalUrlsListed += detail.urlCount;
      }
    }

    // Supplementary files audit: llms.txt, ads.txt, security.txt, humans.txt
    const supplementaryFiles = {
      llmsTxt: await this.probeSupplementaryFile(new URL('/llms.txt', baseUrl).toString()),
      adsTxt: await this.probeSupplementaryFile(new URL('/ads.txt', baseUrl).toString()),
      securityTxt: await this.probeSupplementaryFile(new URL('/.well-known/security.txt', baseUrl).toString()),
      humansTxt: await this.probeSupplementaryFile(new URL('/humans.txt', baseUrl).toString()),
    };

    return {
      declaredInRobots,
      discoveredSitemaps,
      totalUrlsListed,
      validSitemapCount: discoveredSitemaps.length,
      sitemapDetails,
      supplementaryFiles,
    };
  }

  private static async fetchAndAuditSingleSitemap(url: string) {
    const errors: string[] = [];
    const ssrf = await SSRFProtector.validateUrl(url);
    if (!ssrf.isValid) {
      return {
        url,
        statusCode: 0,
        sizeBytes: 0,
        urlCount: 0,
        isIndex: false,
        errors: [ssrf.error || 'Blocked by SSRF'],
      };
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);
      const res = await fetch(url, { signal: controller.signal, headers: { 'User-Agent': 'SEOIntelligenceBot/1.0' } });
      clearTimeout(timeoutId);

      const statusCode = res.status;
      if (!res.ok) {
        return {
          url,
          statusCode,
          sizeBytes: 0,
          urlCount: 0,
          isIndex: false,
          errors: [`HTTP error ${statusCode}`],
        };
      }

      const text = await res.text();
      const sizeBytes = Buffer.byteLength(text, 'utf8');

      // Check protocol limits: 50MB uncompressed limit
      if (sizeBytes > 50 * 1024 * 1024) {
        errors.push(`Sitemap size exceeds 50MB uncompressed limit: ${(sizeBytes / (1024 * 1024)).toFixed(2)} MB`);
      }

      const $ = cheerio.load(text, { xmlMode: true });
      const isIndex = $('sitemapindex').length > 0;
      let urlCount = 0;
      const childSitemaps: string[] = [];

      if (isIndex) {
        $('sitemap loc').each((_, elem) => {
          const loc = $(elem).text().trim();
          if (loc) childSitemaps.push(loc);
        });
      } else {
        $('url loc').each(() => {
          urlCount++;
        });
        if (urlCount > 50000) {
          errors.push(`Sitemap exceeds 50,000 URLs limit: found ${urlCount} URLs`);
        }
      }

      return {
        url,
        statusCode,
        sizeBytes,
        urlCount,
        isIndex,
        childSitemaps: childSitemaps.length > 0 ? childSitemaps : undefined,
        errors,
      };
    } catch (err: any) {
      return {
        url,
        statusCode: 0,
        sizeBytes: 0,
        urlCount: 0,
        isIndex: false,
        errors: [err.message || 'Error fetching sitemap'],
      };
    }
  }

  private static async probeSupplementaryFile(url: string) {
    const ssrf = await SSRFProtector.validateUrl(url);
    if (!ssrf.isValid) {
      return { exists: false, statusCode: 0, sizeBytes: 0, url };
    }
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(url, { method: 'HEAD', signal: controller.signal });
      clearTimeout(timeoutId);

      const contentLength = parseInt(res.headers.get('content-length') || '0', 10);
      return {
        exists: res.ok,
        statusCode: res.status,
        sizeBytes: contentLength,
        url,
      };
    } catch {
      return { exists: false, statusCode: 0, sizeBytes: 0, url };
    }
  }
}
