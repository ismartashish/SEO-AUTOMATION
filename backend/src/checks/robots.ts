import { IRobotsTxtResult } from './types';
import { SSRFProtector } from '../utils/ssrf';

export class RobotsParser {
  public static async fetchAndAudit(baseUrl: string): Promise<IRobotsTxtResult> {
    const robotsUrl = new URL('/robots.txt', baseUrl).toString();
    const ssrfCheck = await SSRFProtector.validateUrl(robotsUrl);

    if (!ssrfCheck.isValid) {
      return {
        exists: false,
        url: robotsUrl,
        statusCode: 0,
        sizeBytes: 0,
        rawContent: '',
        sitemapsDeclared: [],
        userAgentRules: [],
        hasErrors: true,
        errorMessages: [ssrfCheck.error || 'Blocked by SSRF protection'],
      };
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(robotsUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': 'SEOIntelligenceBot/1.0' },
      });
      clearTimeout(timeoutId);

      const statusCode = response.status;
      if (statusCode === 404 || !response.ok) {
        return {
          exists: false,
          url: robotsUrl,
          statusCode,
          sizeBytes: 0,
          rawContent: '',
          sitemapsDeclared: [],
          userAgentRules: [],
          hasErrors: false,
          errorMessages: [],
        };
      }

      const rawContent = await response.text();
      return this.parseContent(robotsUrl, statusCode, rawContent);
    } catch (err: any) {
      return {
        exists: false,
        url: robotsUrl,
        statusCode: 0,
        sizeBytes: 0,
        rawContent: '',
        sitemapsDeclared: [],
        userAgentRules: [],
        hasErrors: true,
        errorMessages: [err.message || 'Failed to fetch robots.txt'],
      };
    }
  }

  public static parseContent(url: string, statusCode: number, rawContent: string): IRobotsTxtResult {
    const lines = rawContent.split(/\r?\n/);
    const sitemapsDeclared: string[] = [];
    const userAgentRules: Array<{
      userAgent: string;
      disallow: string[];
      allow: string[];
      crawlDelay?: number;
    }> = [];
    const errorMessages: string[] = [];

    let currentAgent: { userAgent: string; disallow: string[]; allow: string[]; crawlDelay?: number } | null = null;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;

      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) {
        errorMessages.push(`Syntax error: missing colon in directive "${line}"`);
        continue;
      }

      const directive = line.slice(0, colonIdx).trim().toLowerCase();
      const value = line.slice(colonIdx + 1).trim();

      if (directive === 'user-agent') {
        currentAgent = { userAgent: value, disallow: [], allow: [] };
        userAgentRules.push(currentAgent);
      } else if (directive === 'sitemap') {
        if (value) sitemapsDeclared.push(value);
      } else if (directive === 'disallow') {
        if (!currentAgent) {
          errorMessages.push(`Directive "Disallow: ${value}" appeared before any User-agent declaration`);
        } else if (value) {
          currentAgent.disallow.push(value);
        }
      } else if (directive === 'allow') {
        if (!currentAgent) {
          errorMessages.push(`Directive "Allow: ${value}" appeared before any User-agent declaration`);
        } else if (value) {
          currentAgent.allow.push(value);
        }
      } else if (directive === 'crawl-delay') {
        const delay = parseFloat(value);
        if (currentAgent && !isNaN(delay)) {
          currentAgent.crawlDelay = delay;
        }
      }
    }

    return {
      exists: true,
      url,
      statusCode,
      sizeBytes: Buffer.byteLength(rawContent, 'utf8'),
      rawContent,
      sitemapsDeclared,
      userAgentRules,
      hasErrors: errorMessages.length > 0,
      errorMessages,
    };
  }

  public static isPathBlocked(path: string, userAgentRules: IRobotsTxtResult['userAgentRules'], targetAgent = '*'): boolean {
    // Find matching agent rules
    const agentRule =
      userAgentRules.find(r => r.userAgent.toLowerCase() === targetAgent.toLowerCase()) ||
      userAgentRules.find(r => r.userAgent === '*');

    if (!agentRule) return false;

    // Check allow first (most specific match)
    for (const allowPattern of agentRule.allow) {
      if (path.startsWith(allowPattern)) return false;
    }

    // Check disallow
    for (const disallowPattern of agentRule.disallow) {
      if (disallowPattern === '/' || path.startsWith(disallowPattern)) return true;
    }

    return false;
  }
}
