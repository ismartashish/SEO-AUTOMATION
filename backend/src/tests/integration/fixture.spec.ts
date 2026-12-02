import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'http';
import { OnPageAnalyzer } from '../../checks/onpage';
import { ContentAnalyzer } from '../../checks/content';
import { StructuredDataAuditor } from '../../checks/structuredData';
import { AccessibilityAuditor } from '../../checks/accessibility';
import { TechnicalAuditor } from '../../checks/technical';
import { ScoringEngine } from '../../scoring/engine';
import { ICrawledPage } from '../../checks/types';

describe('Integration Test: Fixture Website SEO Verification', () => {
  let server: http.Server;
  const PORT = 9876;

  // Fixture pages containing intentional SEO issues
  const fixturePages: Record<string, string> = {
    '/clean': `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <title>Flawless Production SEO Target Page Example</title>
        <meta name="description" content="Well optimized meta description with good length and relevant keywords to achieve high organic CTR.">
        <link rel="canonical" href="http://localhost:9876/clean">
      </head>
      <body>
        <main>
          <h1>Main Clear Heading</h1>
          <p>${'Comprehensive detailed content text for high readability and search intent satisfaction. '.repeat(25)}</p>
          <img src="/clean.webp" alt="Clean descriptive alt text" width="600" height="400">
        </main>
      </body>
      </html>
    `,
    '/missing-title': `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta name="description" content="A page with no title tag at all.">
      </head>
      <body>
        <main>
          <h1>Has Heading But No Title</h1>
          <p>Some body text.</p>
        </main>
      </body>
      </html>
    `,
    '/multiple-h1-missing-alt': `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <title>Page with multiple H1s and missing alt</title>
      </head>
      <body>
        <main>
          <h1>First H1 Heading</h1>
          <h1>Second Conflicting H1 Heading</h1>
          <img src="/banner.jpg">
          <p>Thin content.</p>
        </main>
      </body>
      </html>
    `,
    '/invalid-schema': `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <title>Invalid Schema Test Page</title>
        <script type="application/ld+json">
          { "@type": "Product" }
        </script>
      </head>
      <body>
        <main>
          <h1>Product Page</h1>
        </main>
      </body>
      </html>
    `,
  };

  beforeAll(async () => {
    server = http.createServer((req, res) => {
      const url = req.url || '/';
      if (fixturePages[url]) {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(fixturePages[url]);
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
      }
    });

    await new Promise<void>(resolve => server.listen(PORT, resolve));
  });

  afterAll(async () => {
    await new Promise<void>(resolve => server.close(() => resolve()));
  });

  it('detects all intentional issues on fixture pages', () => {
    const crawledPages: ICrawledPage[] = [];

    for (const [path, html] of Object.entries(fixturePages)) {
      const pageUrl = `http://localhost:${PORT}${path}`;
      const { metadata, images, links } = OnPageAnalyzer.extractMetadataAndElements(html, pageUrl, `localhost:${PORT}`);
      const content = ContentAnalyzer.analyze(html);
      const schema = StructuredDataAuditor.audit(html);
      const a11y = AccessibilityAuditor.auditHtml(html);

      crawledPages.push({
        url: pageUrl,
        normalizedUrl: pageUrl,
        statusCode: 200,
        statusText: 'OK',
        contentType: 'text/html',
        responseTimeMs: 50,
        depth: 0,
        isInternal: true,
        redirectChain: [],
        htmlSize: html.length,
        headers: {},
        metadata,
        content,
        links,
        images,
        structuredData: schema.schemas,
        accessibilityViolations: a11y,
        issues: [],
      });
    }

    const dummyRobots = {
      exists: true,
      url: `http://localhost:${PORT}/robots.txt`,
      statusCode: 200,
      sizeBytes: 50,
      rawContent: 'User-agent: *\nDisallow:',
      sitemapsDeclared: [],
      userAgentRules: [],
      hasErrors: false,
      errorMessages: [],
    };

    const dummySitemaps = {
      declaredInRobots: [],
      discoveredSitemaps: [],
      totalUrlsListed: 4,
      validSitemapCount: 1,
      sitemapDetails: [],
      supplementaryFiles: {
        llmsTxt: { exists: false, statusCode: 404, sizeBytes: 0, url: '' },
        adsTxt: { exists: false, statusCode: 404, sizeBytes: 0, url: '' },
        securityTxt: { exists: false, statusCode: 404, sizeBytes: 0, url: '' },
        humansTxt: { exists: false, statusCode: 404, sizeBytes: 0, url: '' },
      },
    };

    const { issues, scores } = ScoringEngine.evaluateAudit(crawledPages, dummyRobots, dummySitemaps);

    // Verify all intentional findings are identified
    expect(issues.some(i => i.id === 'ERR_TITLE_MISSING')).toBe(true);
    expect(issues.some(i => i.id === 'WARN_H1_MULTIPLE')).toBe(true);
    expect(issues.some(i => i.id === 'WARN_IMAGE_MISSING_ALT')).toBe(true);
    expect(issues.some(i => i.id === 'WARN_THIN_CONTENT')).toBe(true);
    expect(issues.some(i => i.id === 'ERR_SECURITY_NO_HTTPS')).toBe(true);

    expect(scores.overall).toBeLessThan(90);
  });
});
