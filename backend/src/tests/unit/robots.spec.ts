import { describe, it, expect } from 'vitest';
import { RobotsParser } from '../../checks/robots';

describe('Robots.txt Parser & Checker', () => {
  it('parses directives, sitemaps, and user-agent rules correctly', () => {
    const rawRobots = `
User-agent: *
Disallow: /admin/
Disallow: /private/
Allow: /admin/public/
Crawl-delay: 2

User-agent: Googlebot
Disallow: /no-google/

Sitemap: https://example.com/sitemap.xml
Sitemap: https://example.com/sitemap_news.xml
`;

    const result = RobotsParser.parseContent('https://example.com/robots.txt', 200, rawRobots);

    expect(result.exists).toBe(true);
    expect(result.hasErrors).toBe(false);
    expect(result.sitemapsDeclared).toHaveLength(2);
    expect(result.sitemapsDeclared[0]).toBe('https://example.com/sitemap.xml');
    expect(result.userAgentRules).toHaveLength(2);

    const defaultAgent = result.userAgentRules.find(r => r.userAgent === '*');
    expect(defaultAgent?.disallow).toContain('/admin/');
    expect(defaultAgent?.allow).toContain('/admin/public/');
    expect(defaultAgent?.crawlDelay).toBe(2);
  });

  it('correctly determines whether a path is blocked', () => {
    const rules = [
      {
        userAgent: '*',
        disallow: ['/admin/', '/checkout/'],
        allow: ['/admin/login'],
      },
    ];

    expect(RobotsParser.isPathBlocked('/admin/dashboard', rules)).toBe(true);
    expect(RobotsParser.isPathBlocked('/admin/login', rules)).toBe(false);
    expect(RobotsParser.isPathBlocked('/products/item-1', rules)).toBe(false);
  });

  it('detects syntax errors in malformed robots.txt', () => {
    const malformed = `
InvalidDirectiveWithoutColon
Disallow: /orphan/
User-agent: *
`;
    const result = RobotsParser.parseContent('https://example.com/robots.txt', 200, malformed);
    expect(result.hasErrors).toBe(true);
    expect(result.errorMessages.length).toBeGreaterThan(0);
  });
});
