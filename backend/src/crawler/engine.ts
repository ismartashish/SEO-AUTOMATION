import EventEmitter from 'events';
import { URL } from 'url';
import { chromium, Browser } from 'playwright';
import { ICrawlConfig } from '../models/Audit';
import { ICrawledPage } from '../checks/types';
import { SSRFProtector } from '../utils/ssrf';
import { RobotsParser } from '../checks/robots';
import { SitemapsAuditor } from '../checks/sitemaps';
import { OnPageAnalyzer } from '../checks/onpage';
import { ContentAnalyzer } from '../checks/content';
import { TechnicalAuditor } from '../checks/technical';
import { StructuredDataAuditor } from '../checks/structuredData';
import { AccessibilityAuditor } from '../checks/accessibility';

export interface CrawlProgressEvent {
  jobId: string;
  currentUrl: string;
  discoveredCount: number;
  crawledCount: number;
  remainingCount: number;
  failedCount: number;
  currentDepth: number;
  progressPercent: number;
  phase: 'initializing' | 'robots' | 'sitemaps' | 'crawling' | 'finishing';
}

export class CrawlerEngine extends EventEmitter {
  private config: ICrawlConfig;
  private rootUrl: string;
  private baseHost: string;
  private isCancelled = false;
  private browser: Browser | null = null;

  private queue: Array<{ url: string; depth: number }> = [];
  private visitedUrls = new Set<string>();
  private discoveredUrls = new Set<string>();
  private crawledPages: ICrawledPage[] = [];
  private failedUrls: Array<{ url: string; error: string }> = [];

  constructor(rootUrl: string, config: Partial<ICrawlConfig>) {
    super();
    this.rootUrl = rootUrl;
    this.config = {
      crawlDepth: config.crawlDepth ?? 3,
      maxPages: config.maxPages ?? 50,
      device: config.device || 'desktop',
      renderJavaScript: config.renderJavaScript ?? false,
      userAgent: config.userAgent || 'SEO-Automator-Bot/1.0',
      respectRobotsTxt: config.respectRobotsTxt ?? true,
      crawlDelayMs: config.crawlDelayMs ?? 250,
      maxConcurrency: config.maxConcurrency ?? 3,
      includeSubdomains: config.includeSubdomains ?? false,
      includePatterns: Array.isArray(config.includePatterns) ? config.includePatterns : [],
      excludePatterns: Array.isArray(config.excludePatterns) ? config.excludePatterns : [],
      competitorDomains: Array.isArray(config.competitorDomains) ? config.competitorDomains : [],
      targetCountry: config.targetCountry,
      targetLanguage: config.targetLanguage,
      targetKeywords: Array.isArray(config.targetKeywords) ? config.targetKeywords : [],
    };
    this.baseHost = new URL(rootUrl).hostname.toLowerCase();
  }

  public cancel(): void {
    this.isCancelled = true;
  }

  public async start(jobId: string): Promise<{
    pages: ICrawledPage[];
    robotsTxt: any;
    sitemaps: any;
    failedUrls: Array<{ url: string; error: string }>;
  }> {
    this.emitProgress(jobId, this.rootUrl, 'initializing', 0);

    // 1. SSRF check on root URL
    const rootSsrf = await SSRFProtector.validateUrl(this.rootUrl);
    if (!rootSsrf.isValid) {
      throw new Error(`Crawl aborted by SSRF protection: ${rootSsrf.error}`);
    }

    // 2. Fetch and audit robots.txt
    this.emitProgress(jobId, this.rootUrl, 'robots', 5);
    const robotsTxt = await RobotsParser.fetchAndAudit(this.rootUrl);

    // 3. Sitemaps discovery
    this.emitProgress(jobId, this.rootUrl, 'sitemaps', 10);
    const sitemaps = await SitemapsAuditor.auditSitemaps(this.rootUrl, robotsTxt.sitemapsDeclared);

    // Seed queue with root URL and optionally sitemap URLs
    this.enqueue(this.rootUrl, 0);
    if (sitemaps.sitemapDetails) {
      for (const sm of sitemaps.sitemapDetails) {
        if (sm.childSitemaps) {
          for (const cs of sm.childSitemaps) {
            this.enqueue(cs, 1);
          }
        }
      }
    }

    // Launch Playwright if JavaScript rendering is requested
    if (this.config.renderJavaScript) {
      try {
        this.browser = await chromium.launch({
          headless: true,
          args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
        });
      } catch (err: any) {
        console.warn('[CrawlerEngine] Playwright browser launch failed, falling back to HTTP fetcher:', err.message);
        this.browser = null;
      }
    }

    // 4. Crawl Loop
    try {
      while (this.queue.length > 0 && this.visitedUrls.size < this.config.maxPages) {
        if (this.isCancelled) {
          break;
        }

        const batch = this.queue.splice(0, this.config.maxConcurrency);
        const promises = batch.map(item => this.processUrl(item.url, item.depth, robotsTxt));

        const results = await Promise.allSettled(promises);
        for (const res of results) {
          if (res.status === 'fulfilled' && res.value) {
            this.crawledPages.push(res.value);
          }
        }

        const percent = Math.min(95, 10 + Math.round((this.visitedUrls.size / this.config.maxPages) * 85));
        const currentItem = batch[0] || { url: this.rootUrl, depth: 0 };
        this.emitProgress(jobId, currentItem.url, 'crawling', percent);

        // Crawl delay between concurrency batches
        if (this.config.crawlDelayMs > 0) {
          await new Promise(resolve => setTimeout(resolve, this.config.crawlDelayMs));
        }
      }
    } finally {
      if (this.browser) {
        await this.browser.close().catch(() => {});
        this.browser = null;
      }
    }

    this.emitProgress(jobId, this.rootUrl, 'finishing', 100);

    return {
      pages: this.crawledPages,
      robotsTxt,
      sitemaps,
      failedUrls: this.failedUrls,
    };
  }

  private enqueue(url: string, depth: number): void {
    if (depth > this.config.crawlDepth) return;
    if (this.visitedUrls.has(url) || this.discoveredUrls.has(url)) return;

    // Pattern inclusions & exclusions
    if (this.config.includePatterns && this.config.includePatterns.length > 0) {
      const matches = this.config.includePatterns.some(p => url.includes(p));
      if (!matches) return;
    }
    if (this.config.excludePatterns && this.config.excludePatterns.length > 0) {
      const matches = this.config.excludePatterns.some(p => url.includes(p));
      if (matches) return;
    }

    this.discoveredUrls.add(url);
    this.queue.push({ url, depth });
  }

  private async processUrl(url: string, depth: number, robotsTxt: any): Promise<ICrawledPage | null> {
    if (this.visitedUrls.has(url)) return null;
    this.visitedUrls.add(url);

    // SSRF Check
    const ssrf = await SSRFProtector.validateUrl(url);
    if (!ssrf.isValid) {
      this.failedUrls.push({ url, error: ssrf.error || 'Blocked by SSRF protector' });
      return null;
    }

    // Check Robots.txt if enabled
    if (this.config.respectRobotsTxt && robotsTxt.exists) {
      const parsed = new URL(url);
      const isBlocked = RobotsParser.isPathBlocked(parsed.pathname, robotsTxt.userAgentRules);
      if (isBlocked) {
        return null;
      }
    }

    const startTime = Date.now();
    let html = '';
    let statusCode = 200;
    let statusText = 'OK';
    let headers: Record<string, string> = {};
    const redirectChain: string[] = [];

    try {
      if (this.browser) {
        // Playwright execution
        const context = await this.browser.newContext({
          userAgent: this.config.userAgent || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          viewport: this.config.device === 'mobile' ? { width: 375, height: 667 } : { width: 1280, height: 800 },
        });

        const page = await context.newPage();
        try {
          const response = await page.goto(url, {
            waitUntil: 'domcontentloaded',
            timeout: 20000,
          });

          if (response) {
            statusCode = response.status();
            statusText = response.statusText();
            headers = response.headers();
          }
          html = await page.content();
        } finally {
          await page.close().catch(() => {});
          await context.close().catch(() => {});
        }
      } else {
        // High-performance Fetch fallback
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);

        const res = await fetch(url, {
          signal: controller.signal,
          headers: {
            'User-Agent': this.config.userAgent || 'SEOIntelligenceBot/1.0',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          },
          redirect: 'follow',
        });
        clearTimeout(timeoutId);

        statusCode = res.status;
        statusText = res.statusText;
        res.headers.forEach((v, k) => {
          headers[k] = v;
        });
        html = await res.text();
      }
    } catch (err: any) {
      this.failedUrls.push({ url, error: err.message || 'Fetch failed' });
      return null;
    }

    const responseTimeMs = Date.now() - startTime;
    const htmlSize = Buffer.byteLength(html, 'utf8');

    // Run On-Page, Content, Structured Data, Technical, and Accessibility Analyzers
    const { metadata, images, links } = OnPageAnalyzer.extractMetadataAndElements(html, url, this.baseHost);
    const content = ContentAnalyzer.analyze(html);
    const structuredDataResult = StructuredDataAuditor.audit(html);
    const accessibilityViolations = AccessibilityAuditor.auditHtml(html);

    // Enqueue discovered internal links if within max depth
    if (depth < this.config.crawlDepth) {
      for (const link of links) {
        if (link.isInternal && !link.isNofollow) {
          this.enqueue(link.normalizedUrl, depth + 1);
        }
      }
    }

    return {
      url,
      normalizedUrl: url,
      statusCode,
      statusText,
      contentType: headers['content-type'] || 'text/html',
      responseTimeMs,
      depth,
      isInternal: true,
      redirectChain,
      htmlSize,
      headers,
      metadata,
      content,
      links,
      images,
      structuredData: structuredDataResult.schemas,
      accessibilityViolations,
      issues: [],
    };
  }

  private emitProgress(
    jobId: string,
    currentUrl: string,
    phase: CrawlProgressEvent['phase'],
    progressPercent: number
  ): void {
    const payload: CrawlProgressEvent = {
      jobId,
      currentUrl,
      discoveredCount: this.discoveredUrls.size,
      crawledCount: this.crawledPages.length,
      remainingCount: this.queue.length,
      failedCount: this.failedUrls.length,
      currentDepth: this.crawledPages.length > 0 ? this.crawledPages[this.crawledPages.length - 1].depth : 0,
      progressPercent,
      phase,
    };
    this.emit('progress', payload);
  }
}
