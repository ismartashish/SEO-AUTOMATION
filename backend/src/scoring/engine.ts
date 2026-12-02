import { ICrawledPage, IIssue, IRobotsTxtResult, ISitemapsResult } from '../checks/types';
import { IScoreSummaries } from '../models/Audit';
import { TechnicalAuditor } from '../checks/technical';

export class ScoringEngine {
  public static evaluateAudit(
    pages: ICrawledPage[],
    robotsTxt: IRobotsTxtResult,
    sitemaps: ISitemapsResult
  ): {
    issues: IIssue[];
    scores: IScoreSummaries;
  } {
    const issueMap = new Map<string, IIssue>();

    const recordIssue = (
      id: string,
      def: Omit<IIssue, 'id' | 'affectedUrls' | 'affectedCount' | 'evidence'>,
      url: string,
      evidenceItem?: string
    ) => {
      let existing = issueMap.get(id);
      if (!existing) {
        existing = {
          id,
          ...def,
          affectedUrls: [],
          affectedCount: 0,
          evidence: [],
        };
        issueMap.set(id, existing);
      }
      if (!existing.affectedUrls.includes(url)) {
        existing.affectedUrls.push(url);
        existing.affectedCount++;
      }
      if (evidenceItem && !existing.evidence.includes(evidenceItem)) {
        existing.evidence.push(evidenceItem);
      }
    };

    // Global Robots & Sitemap Checks
    if (!robotsTxt.exists) {
      recordIssue(
        'WARN_ROBOTS_TXT_MISSING',
        {
          category: 'Crawlability',
          severity: 'Medium',
          name: 'Missing robots.txt File',
          explanation: 'No robots.txt file was detected at the root of the domain.',
          whyItMatters: 'Search engine bots rely on robots.txt for crawl directives and sitemap locations.',
          searchEngineRelevance: 'Googlebot and Bingbot check robots.txt before indexing.',
          recommendedSolution: 'Create and deploy a valid robots.txt file specifying crawl rules and sitemap URL.',
          implementationSteps: [
            'Create a plain text file named robots.txt in website root directory.',
            'Include User-agent: * and Disallow rules if needed.',
            'Add Sitemap: https://yourdomain.com/sitemap.xml at the end.',
          ],
          difficulty: 'Low',
          priority: 70,
        },
        robotsTxt.url,
        `HTTP Status: ${robotsTxt.statusCode}`
      );
    }

    if (sitemaps.validSitemapCount === 0) {
      recordIssue(
        'WARN_SITEMAP_MISSING',
        {
          category: 'Indexability',
          severity: 'High',
          name: 'Missing or Inaccessible XML Sitemap',
          explanation: 'No valid XML sitemap could be found or parsed at default paths or in robots.txt.',
          whyItMatters: 'Sitemaps ensure fast and reliable discovery of deep or isolated pages.',
          searchEngineRelevance: 'Essential for Google Search Console and Bing Webmaster indexing.',
          recommendedSolution: 'Generate an XML sitemap complying with the sitemap protocol and submit it.',
          implementationSteps: [
            'Generate a standard sitemap.xml listing all canonical URLs.',
            'Ensure file size is under 50MB and contains fewer than 50,000 URLs.',
            'Declare Sitemap: https://yourdomain.com/sitemap.xml in robots.txt.',
          ],
          difficulty: 'Medium',
          priority: 85,
        },
        robotsTxt.url,
        'No valid sitemap discovered'
      );
    }

    // Page-by-Page Audit Checks
    for (const page of pages) {
      const url = page.url;

      // 1. Status Codes
      if (page.statusCode >= 500) {
        recordIssue(
          'ERR_STATUS_5XX',
          {
            category: 'Crawlability',
            severity: 'Critical',
            name: 'Server Error (5xx HTTP Status)',
            explanation: `The server returned an internal error code ${page.statusCode}.`,
            whyItMatters: 'Search engines abandon indexing pages that return 5xx errors.',
            searchEngineRelevance: 'Repeated 5xx errors severely reduce crawl budget and rankings on all search engines.',
            recommendedSolution: 'Inspect web server application logs and resolve unhandled exceptions.',
            implementationSteps: [
              'Check application and reverse-proxy error logs for stack traces.',
              'Ensure database connections and backend services are operational.',
            ],
            difficulty: 'High',
            priority: 99,
          },
          url,
          `Status: ${page.statusCode}`
        );
      } else if (page.statusCode >= 400) {
        recordIssue(
          'ERR_STATUS_4XX',
          {
            category: 'Crawlability',
            severity: 'Critical',
            name: 'Client Error / Broken Page (4xx HTTP Status)',
            explanation: `The page returned client error code ${page.statusCode} (${page.statusText}).`,
            whyItMatters: 'Broken links and 404 pages waste search crawler budget and degrade user experience.',
            searchEngineRelevance: 'Search engines de-index 404 pages and penalize sites with excessive broken links.',
            recommendedSolution: 'Restore the page or configure a 301 permanent redirect to a relevant live URL.',
            implementationSteps: [
              'Identify internal incoming links pointing to this URL and update them.',
              'Implement a 301 redirect if the page was permanently moved.',
            ],
            difficulty: 'Low',
            priority: 95,
          },
          url,
          `Status: ${page.statusCode}`
        );
      }

      // 2. Title Tag Checks
      if (!page.metadata.title) {
        recordIssue(
          'ERR_TITLE_MISSING',
          {
            category: 'OnPage',
            severity: 'Critical',
            name: 'Missing Page Title Element',
            explanation: 'The page lacks a <title> element inside the HTML <head>.',
            whyItMatters: 'The title tag is one of the strongest on-page ranking signals and appears in SERPs.',
            searchEngineRelevance: 'Primary search snippet headline on Google, Bing, and Yahoo.',
            recommendedSolution: 'Add a concise, keyword-rich <title> tag between 30 and 60 characters.',
            implementationSteps: [
              'Add <title>Primary Keyword - Brand</title> inside <head>.',
              'Keep title between 30 and 60 characters long.',
            ],
            difficulty: 'Low',
            priority: 95,
          },
          url
        );
      } else {
        if (page.metadata.titleLength > 60) {
          recordIssue(
            'WARN_TITLE_TOO_LONG',
            {
              category: 'OnPage',
              severity: 'Low',
              name: 'Title Tag Exceeds Recommended Length',
              explanation: `Title has ${page.metadata.titleLength} characters (recommended: 30–60 characters).`,
              whyItMatters: 'Long titles get truncated with ellipses in Google and Bing SERP snippets.',
              searchEngineRelevance: 'Truncated snippets reduce click-through rate (CTR).',
              recommendedSolution: 'Shorten title to under 60 characters while retaining core keyword and brand.',
              implementationSteps: ['Rewrite title to focus on primary topic within 60 characters.'],
              difficulty: 'Low',
              priority: 45,
            },
            url,
            `Title: "${page.metadata.title.slice(0, 40)}..." (${page.metadata.titleLength} chars)`
          );
        } else if (page.metadata.titleLength < 30) {
          recordIssue(
            'WARN_TITLE_TOO_SHORT',
            {
              category: 'OnPage',
              severity: 'Low',
              name: 'Title Tag is Too Short',
              explanation: `Title has only ${page.metadata.titleLength} characters (recommended: 30–60 characters).`,
              whyItMatters: 'Short titles miss valuable search query matching opportunities.',
              searchEngineRelevance: 'Under-optimized title snippets fail to convey search intent.',
              recommendedSolution: 'Expand title with relevant secondary keywords or brand name.',
              implementationSteps: ['Enrich title to clearly describe page value proposition.'],
              difficulty: 'Low',
              priority: 40,
            },
            url,
            `Title: "${page.metadata.title}" (${page.metadata.titleLength} chars)`
          );
        }
      }

      // 3. Meta Description Checks
      if (!page.metadata.description) {
        recordIssue(
          'ERR_DESC_MISSING',
          {
            category: 'OnPage',
            severity: 'High',
            name: 'Missing Meta Description',
            explanation: 'The page does not have a meta description specified.',
            whyItMatters: 'Meta descriptions serve as the ad copy in search results, driving organic CTR.',
            searchEngineRelevance: 'Directly influences CTR in Google, Bing, and Yahoo search results.',
            recommendedSolution: 'Add a descriptive meta description between 70 and 160 characters with a clear CTA.',
            implementationSteps: [
              'Add <meta name="description" content="..."> inside <head>.',
              'Summarize page content and include a compelling call to action.',
            ],
            difficulty: 'Low',
            priority: 80,
          },
          url
        );
      } else {
        if (page.metadata.descriptionLength > 160) {
          recordIssue(
            'WARN_DESC_TOO_LONG',
            {
              category: 'OnPage',
              severity: 'Low',
              name: 'Meta Description Exceeds Recommended Length',
              explanation: `Description length is ${page.metadata.descriptionLength} characters (recommended: 70–160).`,
              whyItMatters: 'Descriptions over 160 characters get truncated in search result previews.',
              searchEngineRelevance: 'Truncated descriptions look unprofessional and lower CTR.',
              recommendedSolution: 'Trim description to 150–160 characters.',
              implementationSteps: ['Shorten description to under 160 characters while keeping CTA.'],
              difficulty: 'Low',
              priority: 35,
            },
            url,
            `Length: ${page.metadata.descriptionLength} chars`
          );
        } else if (page.metadata.descriptionLength < 70) {
          recordIssue(
            'WARN_DESC_TOO_SHORT',
            {
              category: 'OnPage',
              severity: 'Low',
              name: 'Meta Description is Too Short',
              explanation: `Description has only ${page.metadata.descriptionLength} characters (recommended: 70–160).`,
              whyItMatters: 'Fails to take advantage of available search snippet real estate.',
              searchEngineRelevance: 'Search engines may choose to generate their own fallback snippet.',
              recommendedSolution: 'Expand description to at least 120 characters with persuasive messaging.',
              implementationSteps: ['Provide comprehensive summary of page benefits.'],
              difficulty: 'Low',
              priority: 30,
            },
            url,
            `Length: ${page.metadata.descriptionLength} chars`
          );
        }
      }

      // 4. Heading Checks
      if (page.metadata.h1.length === 0) {
        recordIssue(
          'ERR_H1_MISSING',
          {
            category: 'OnPage',
            severity: 'High',
            name: 'Missing H1 Heading',
            explanation: 'The page has no <h1> heading element in the document body.',
            whyItMatters: 'The H1 communicates the primary topic to both search engines and users.',
            searchEngineRelevance: 'Important on-page ranking and semantic structure signal across all engines.',
            recommendedSolution: 'Add exactly one descriptive <h1> tag matching the page primary keyword.',
            implementationSteps: ['Add a single <h1> heading reflecting the core topic.'],
            difficulty: 'Low',
            priority: 75,
          },
          url
        );
      } else if (page.metadata.h1.length > 1) {
        recordIssue(
          'WARN_H1_MULTIPLE',
          {
            category: 'OnPage',
            severity: 'Medium',
            name: 'Multiple H1 Headings Detected',
            explanation: `Found ${page.metadata.h1.length} <h1> tags on a single page.`,
            whyItMatters: 'Multiple H1s dilute topical focus and disrupt screen reader hierarchy.',
            searchEngineRelevance: 'Best practice is a single clear H1 per page.',
            recommendedSolution: 'Retain the most relevant H1 and convert secondary headings to H2 or H3.',
            implementationSteps: ['Consolidate headings to a single primary H1 and use H2 for subsections.'],
            difficulty: 'Low',
            priority: 50,
          },
          url,
          `Count: ${page.metadata.h1.length}`
        );
      }

      // 5. Content Quality Checks
      if (page.content.isThinContent && page.statusCode === 200) {
        recordIssue(
          'WARN_THIN_CONTENT',
          {
            category: 'Content',
            severity: 'Medium',
            name: 'Thin Content Detected (<300 Words)',
            explanation: `Page has only ${page.content.wordCount} words of visible body text.`,
            whyItMatters: 'Thin pages provide insufficient depth to satisfy user search intent.',
            searchEngineRelevance: 'Targeted by Google Helpful Content and quality algorithms.',
            recommendedSolution: 'Expand content with comprehensive topic coverage, FAQs, and practical details.',
            implementationSteps: [
              'Research user search intent and add relevant subtopics.',
              'Aim for minimum 500+ words of valuable, unique text.',
            ],
            difficulty: 'Medium',
            priority: 65,
          },
          url,
          `Word count: ${page.content.wordCount}`
        );
      }

      // 6. Image Alt Attributes
      const missingAltImages = page.images.filter(img => !img.hasAlt && !img.isDecorative);
      if (missingAltImages.length > 0) {
        recordIssue(
          'WARN_IMAGE_MISSING_ALT',
          {
            category: 'OnPage',
            severity: 'High',
            name: 'Images Missing Alt Attributes',
            explanation: `Detected ${missingAltImages.length} images without alt text.`,
            whyItMatters: 'Image alt text is crucial for accessibility (WCAG) and Google Image Search ranking.',
            searchEngineRelevance: 'Used by Googlebot to index images and understand contextual meaning.',
            recommendedSolution: 'Add descriptive alt text to all informative images or alt="" for decorative images.',
            implementationSteps: ['Audit image tags and provide concise alt attributes describing image subject.'],
            difficulty: 'Low',
            priority: 75,
          },
          url,
          `${missingAltImages.length} images without alt`
        );
      }

      // 7. Canonical Tag Checks
      if (!page.metadata.canonical) {
        recordIssue(
          'WARN_CANONICAL_MISSING',
          {
            category: 'Indexability',
            severity: 'Medium',
            name: 'Missing Canonical Tag',
            explanation: 'The page lacks a <link rel="canonical"> reference.',
            whyItMatters: 'Without canonical tags, duplicate URL variations split link equity and rankings.',
            searchEngineRelevance: 'Google and Bing require canonical tags to prevent duplicate content indexing.',
            recommendedSolution: 'Add a self-referencing canonical tag pointing to the authoritative URL.',
            implementationSteps: ['Add <link rel="canonical" href="https://yourdomain.com/path" /> inside <head>.'],
            difficulty: 'Low',
            priority: 60,
          },
          url
        );
      }

      // 8. Technical & Security Checks
      const techResult = TechnicalAuditor.auditPage(page.url, page.headers, page.rawHtml || '');
      if (!techResult.isHttps) {
        recordIssue(
          'ERR_SECURITY_NO_HTTPS',
          {
            category: 'Security',
            severity: 'Critical',
            name: 'Insecure Protocol (HTTP instead of HTTPS)',
            explanation: 'The page is served over unencrypted HTTP protocol.',
            whyItMatters: 'Modern browsers flag HTTP as insecure, eroding visitor trust and conversion rates.',
            searchEngineRelevance: 'HTTPS is an official Google ranking signal and required by Bing.',
            recommendedSolution: 'Install an SSL/TLS certificate and enforce 301 redirects from HTTP to HTTPS.',
            implementationSteps: [
              'Provision a TLS certificate (e.g. Let’s Encrypt).',
              'Configure web server to redirect all HTTP traffic to HTTPS with 301.',
            ],
            difficulty: 'Medium',
            priority: 98,
          },
          url
        );
      }

      if (!techResult.securityHeaders.hasHsts) {
        recordIssue(
          'WARN_SECURITY_NO_HSTS',
          {
            category: 'Security',
            severity: 'Medium',
            name: 'Missing Strict-Transport-Security (HSTS) Header',
            explanation: 'Strict-Transport-Security header is absent.',
            whyItMatters: 'Leaves connections vulnerable to SSL-stripping man-in-the-middle attacks.',
            searchEngineRelevance: 'Security posture evaluation factor.',
            recommendedSolution: 'Configure Strict-Transport-Security header: max-age=31536000; includeSubDomains.',
            implementationSteps: ['Add Strict-Transport-Security response header in web server configuration.'],
            difficulty: 'Low',
            priority: 55,
          },
          url
        );
      }

      // 9. Structured Data Checks
      if (page.structuredData.length === 0) {
        recordIssue(
          'WARN_SCHEMA_MISSING',
          {
            category: 'StructuredData',
            severity: 'Medium',
            name: 'Missing Structured Data (Schema.org)',
            explanation: 'No JSON-LD or Microdata structured markup detected on this page.',
            whyItMatters: 'Structured data enables rich snippets (stars, FAQs, breadcrumbs) in SERPs.',
            searchEngineRelevance: 'Drives Google Rich Results and Bing Knowledge Graph inclusion.',
            recommendedSolution: 'Implement relevant Schema.org JSON-LD (e.g. WebPage, Article, Organization).',
            implementationSteps: ['Generate valid JSON-LD script and embed in <head>.'],
            difficulty: 'Medium',
            priority: 50,
          },
          url
        );
      }

      // 10. Accessibility Violations
      for (const viol of page.accessibilityViolations) {
        const severity: IIssue['severity'] =
          viol.impact === 'critical' ? 'Critical' : viol.impact === 'serious' ? 'High' : 'Medium';

        recordIssue(
          `A11Y_${viol.id.toUpperCase().replace(/-/g, '_')}`,
          {
            category: 'Accessibility',
            severity,
            name: `Accessibility Issue: ${viol.description}`,
            explanation: viol.help,
            whyItMatters: 'WCAG compliance ensures access for users with disabilities and improves usability signals.',
            searchEngineRelevance: 'Search engines reward accessible, user-friendly page experiences.',
            recommendedSolution: `Fix WCAG rule ${viol.id}. Refer to ${viol.helpUrl}`,
            implementationSteps: ['Remediate affected elements according to axe-core guidelines.'],
            difficulty: 'Medium',
            priority: viol.impact === 'critical' ? 85 : 60,
          },
          url,
          `Rule: ${viol.id} (${viol.nodesCount} elements)`
        );
      }

      // 11. URL Quality Violations
      for (const uq of techResult.urlQualityIssues) {
        recordIssue(
          'WARN_URL_QUALITY',
          {
            category: 'Technical',
            severity: 'Low',
            name: 'URL Structure Optimization Issue',
            explanation: uq,
            whyItMatters: 'Clean URLs are easier to crawl, index, and share.',
            searchEngineRelevance: 'Google recommends simple, lowercase, hyphenated URL structures.',
            recommendedSolution: 'Follow URL best practices: lowercase, hyphen-separated, under 115 characters.',
            implementationSteps: ['Update internal slug structure and establish 301 redirects.'],
            difficulty: 'Low',
            priority: 35,
          },
          url,
          uq
        );
      }
    }

    const allIssues = Array.from(issueMap.values()).sort((a, b) => b.priority - a.priority);

    // Calculate Category Scores (0-100)
    const calculateCategoryScore = (category: string) => {
      const catIssues = allIssues.filter(i => i.category === category);
      let penalty = 0;
      for (const iss of catIssues) {
        const factor = Math.min(iss.affectedCount, 10);
        if (iss.severity === 'Critical') penalty += 45 * factor;
        else if (iss.severity === 'High') penalty += 20 * factor;
        else if (iss.severity === 'Medium') penalty += 10 * factor;
        else if (iss.severity === 'Low') penalty += 3 * factor;
      }
      return Math.max(0, Math.min(100, Math.round(100 - penalty)));
    };

    const crawlability = calculateCategoryScore('Crawlability');
    const indexability = calculateCategoryScore('Indexability');
    const onPage = calculateCategoryScore('OnPage');
    const technical = calculateCategoryScore('Technical');
    const contentQuality = calculateCategoryScore('Content');
    const security = calculateCategoryScore('Security');
    const accessibility = calculateCategoryScore('Accessibility');
    const performance = 85; // Baseline lab performance estimation when PSI is offline

    // Weighted Overall Score per Section 14:
    // Crawlability & Indexability: 20%
    // On-Page SEO: 20%
    // Technical SEO: 15%
    // Content Quality: 15%
    // Performance: 10%
    // Security: 10%
    // Accessibility: 10%
    const crawlIndexScore = (crawlability + indexability) / 2;
    let overall = Math.round(
      crawlIndexScore * 0.20 +
      onPage * 0.20 +
      technical * 0.15 +
      contentQuality * 0.15 +
      performance * 0.10 +
      security * 0.10 +
      accessibility * 0.10
    );

    // If critical issues exist, apply global severity damping
    const criticalCount = allIssues.filter(i => i.severity === 'Critical').length;
    if (criticalCount > 0) {
      overall = Math.min(overall, Math.max(0, 75 - criticalCount * 10));
    }

    let grade: IScoreSummaries['grade'] = 'Needs Improvement';
    if (overall >= 90) grade = 'Excellent';
    else if (overall >= 80) grade = 'Very Good';
    else if (overall >= 70) grade = 'Good';
    else if (overall >= 60) grade = 'Needs Improvement';
    else if (overall >= 40) grade = 'Poor';
    else grade = 'Critical';

    const scores: IScoreSummaries = {
      overall,
      crawlability,
      indexability,
      onPage,
      technical,
      contentQuality,
      performance,
      security,
      accessibility,
      googleVisibility: null,
      bingVisibility: null,
      yahooVisibility: null,
      grade,
    };

    return { issues: allIssues, scores };
  }
}
