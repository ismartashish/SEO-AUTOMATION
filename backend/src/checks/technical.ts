export interface ITechnicalAuditResult {
  isHttps: boolean;
  securityHeaders: {
    hasHsts: boolean;
    hstsValue?: string;
    hasCsp: boolean;
    cspValue?: string;
    hasXFrameOptions: boolean;
    xFrameOptionsValue?: string;
    hasXContentTypeOptions: boolean;
    hasReferrerPolicy: boolean;
    hasPermissionsPolicy: boolean;
  };
  compression: {
    isCompressed: boolean;
    encoding?: string;
  };
  caching: {
    hasCacheControl: boolean;
    cacheControlValue?: string;
    hasExpires: boolean;
  };
  serverInfo?: string;
  mixedContentUrls: string[];
  urlQualityIssues: string[];
}

export class TechnicalAuditor {
  public static auditPage(
    url: string,
    headers: Record<string, string>,
    html: string
  ): ITechnicalAuditResult {
    const isHttps = url.startsWith('https://');

    // Security headers (case-insensitive lookup)
    const lowerHeaders: Record<string, string> = {};
    for (const [k, v] of Object.entries(headers)) {
      lowerHeaders[k.toLowerCase()] = v;
    }

    const hsts = lowerHeaders['strict-transport-security'];
    const csp = lowerHeaders['content-security-policy'];
    const xfo = lowerHeaders['x-frame-options'];
    const xcto = lowerHeaders['x-content-type-options'];
    const refPolicy = lowerHeaders['referrer-policy'];
    const permPolicy = lowerHeaders['permissions-policy'] || lowerHeaders['feature-policy'];

    const encoding = lowerHeaders['content-encoding'] || '';
    const isCompressed = encoding.includes('gzip') || encoding.includes('br') || encoding.includes('deflate');

    const cacheControl = lowerHeaders['cache-control'];
    const expires = lowerHeaders['expires'];

    // Mixed content detection
    const mixedContentUrls: string[] = [];
    if (isHttps) {
      const srcMatches = html.match(/src=["'](http:\/\/[^"']+)["']/gi) || [];
      const linkMatches = html.match(/href=["'](http:\/\/[^"']+\.(?:css|js))["']/gi) || [];
      for (const m of [...srcMatches, ...linkMatches]) {
        const clean = m.replace(/^(?:src|href)=["']|["']$/gi, '');
        if (clean.startsWith('http://')) {
          mixedContentUrls.push(clean);
        }
      }
    }

    // URL Quality checks (Prompt Section 5.1)
    const urlQualityIssues: string[] = [];
    try {
      const parsed = new URL(url);

      if (url.length > 115) {
        urlQualityIssues.push(`URL length (${url.length} characters) exceeds recommended 115 characters limit`);
      }
      if (/[A-Z]/.test(parsed.pathname)) {
        urlQualityIssues.push('URL pathname contains uppercase characters; prefer lowercase slugs');
      }
      if (parsed.pathname.includes('_')) {
        urlQualityIssues.push('URL pathname contains underscores; use hyphens (-) as word separators');
      }
      if (parsed.pathname.includes('//')) {
        urlQualityIssues.push('URL contains duplicate slashes in path');
      }
      if (parsed.searchParams) {
        const paramCount = Array.from(parsed.searchParams.keys()).length;
        if (paramCount > 3) {
          urlQualityIssues.push(`URL contains excessive query parameters (${paramCount} parameters)`);
        }
      }
      if (/[^\x20-\x7E]/.test(url)) {
        urlQualityIssues.push('URL contains non-ASCII characters; use URL-encoded ASCII characters');
      }
    } catch {
      urlQualityIssues.push('Invalid URL format');
    }

    return {
      isHttps,
      securityHeaders: {
        hasHsts: Boolean(hsts),
        hstsValue: hsts,
        hasCsp: Boolean(csp),
        cspValue: csp,
        hasXFrameOptions: Boolean(xfo),
        xFrameOptionsValue: xfo,
        hasXContentTypeOptions: xcto?.toLowerCase() === 'nosniff',
        hasReferrerPolicy: Boolean(refPolicy),
        hasPermissionsPolicy: Boolean(permPolicy),
      },
      compression: {
        isCompressed,
        encoding: encoding || undefined,
      },
      caching: {
        hasCacheControl: Boolean(cacheControl),
        cacheControlValue: cacheControl,
        hasExpires: Boolean(expires),
      },
      serverInfo: lowerHeaders['server'],
      mixedContentUrls: Array.from(new Set(mixedContentUrls)),
      urlQualityIssues,
    };
  }
}
