import { describe, it, expect } from 'vitest';
import { ScoringEngine } from '../../scoring/engine';
import { ICrawledPage } from '../../checks/types';

describe('ScoringEngine', () => {
  const dummyRobots = {
    exists: true,
    url: 'https://example.com/robots.txt',
    statusCode: 200,
    sizeBytes: 100,
    rawContent: 'User-agent: *\nDisallow:',
    sitemapsDeclared: ['https://example.com/sitemap.xml'],
    userAgentRules: [{ userAgent: '*', disallow: [], allow: [] }],
    hasErrors: false,
    errorMessages: [],
  };

  const dummySitemaps = {
    declaredInRobots: ['https://example.com/sitemap.xml'],
    discoveredSitemaps: ['https://example.com/sitemap.xml'],
    totalUrlsListed: 10,
    validSitemapCount: 1,
    sitemapDetails: [],
    supplementaryFiles: {
      llmsTxt: { exists: false, statusCode: 404, sizeBytes: 0, url: '' },
      adsTxt: { exists: false, statusCode: 404, sizeBytes: 0, url: '' },
      securityTxt: { exists: false, statusCode: 404, sizeBytes: 0, url: '' },
      humansTxt: { exists: false, statusCode: 404, sizeBytes: 0, url: '' },
    },
  };

  it('calculates 100 overall score on clean pages', () => {
    const cleanPage: ICrawledPage = {
      url: 'https://example.com/clean',
      normalizedUrl: 'https://example.com/clean',
      statusCode: 200,
      statusText: 'OK',
      contentType: 'text/html',
      responseTimeMs: 120,
      depth: 0,
      isInternal: true,
      redirectChain: [],
      htmlSize: 5000,
      headers: {
        'strict-transport-security': 'max-age=31536000',
        'content-security-policy': "default-src 'self'",
        'content-encoding': 'gzip',
      },
      metadata: {
        title: 'Optimized Title Tag Example for SEO Performance',
        titleLength: 48,
        description: 'Comprehensive meta description accurately describing the page and driving high organic search click-through rates across search engines.',
        descriptionLength: 135,
        h1: ['Primary Optimized Heading'],
        h2Count: 3,
        h3Count: 2,
        h4Count: 0,
        canonical: 'https://example.com/clean',
        robotsDirectives: ['index', 'follow'],
        structuredDataTypes: ['Article'],
      },
      content: {
        wordCount: 850,
        textToHtmlRatio: 25.4,
        readingEaseScore: 72,
        isThinContent: false,
        topKeywords: [{ word: 'seo', count: 12, density: 1.4 }],
        bigrams: [],
        trigrams: [],
        contentHash: 'hash123',
      },
      links: [],
      images: [
        {
          src: '/hero.webp',
          alt: 'A detailed hero illustration',
          hasAlt: true,
          isDecorative: false,
          hasDimensions: true,
          isLazyLoaded: false,
        },
      ],
      structuredData: [{ '@type': 'Article', headline: 'Optimized Heading' }],
      accessibilityViolations: [],
      issues: [],
    };

    const { issues, scores } = ScoringEngine.evaluateAudit([cleanPage], dummyRobots, dummySitemaps);

    expect(scores.overall).toBeGreaterThanOrEqual(90);
    expect(scores.grade).toBe('Excellent');
    expect(issues.filter(i => i.severity === 'Critical')).toHaveLength(0);
  });

  it('penalizes critical issues such as missing titles, 404s, and insecure HTTP', () => {
    const brokenPage: ICrawledPage = {
      url: 'http://example.com/broken_path',
      normalizedUrl: 'http://example.com/broken_path',
      statusCode: 404,
      statusText: 'Not Found',
      contentType: 'text/html',
      responseTimeMs: 500,
      depth: 1,
      isInternal: true,
      redirectChain: [],
      htmlSize: 800,
      headers: {},
      metadata: {
        titleLength: 0,
        descriptionLength: 0,
        h1: [],
        h2Count: 0,
        h3Count: 0,
        h4Count: 0,
        robotsDirectives: [],
        structuredDataTypes: [],
      },
      content: {
        wordCount: 45,
        textToHtmlRatio: 5,
        readingEaseScore: 30,
        isThinContent: true,
        topKeywords: [],
        bigrams: [],
        trigrams: [],
        contentHash: 'badhash',
      },
      links: [],
      images: [{ src: '/bad.jpg', hasAlt: false, isDecorative: false, hasDimensions: false, isLazyLoaded: false }],
      structuredData: [],
      accessibilityViolations: [],
      issues: [],
    };

    const { issues, scores } = ScoringEngine.evaluateAudit([brokenPage], dummyRobots, dummySitemaps);

    expect(scores.overall).toBeLessThan(70);
    expect(issues.some(i => i.id === 'ERR_STATUS_4XX')).toBe(true);
    expect(issues.some(i => i.id === 'ERR_TITLE_MISSING')).toBe(true);
    expect(issues.some(i => i.id === 'ERR_SECURITY_NO_HTTPS')).toBe(true);
  });
});
