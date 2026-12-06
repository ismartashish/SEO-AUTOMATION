import { ICrawledPage, IIssue, IRobotsTxtResult, ISitemapsResult } from '../checks/types';
import { IScoreSummaries } from '../models/Audit';
import { ISearchEngineComparison } from '../integrations/searchComparison';
import { IOffPageSeoData } from '../integrations/offPageIntelligence';

export interface IFullReportData {
  reportId: string;
  auditDate: string;
  websiteUrl: string;
  scores: IScoreSummaries;
  totals: {
    pagesCrawled: number;
    discoveredUrls: number;
    skippedUrls: number;
    brokenLinksCount: number;
    criticalIssuesCount: number;
    highIssuesCount: number;
    mediumIssuesCount: number;
    lowIssuesCount: number;
  };
  issues: IIssue[];
  pages: ICrawledPage[];
  robotsTxt: IRobotsTxtResult;
  sitemaps: ISitemapsResult;
  searchComparison: ISearchEngineComparison;
  offPageData?: IOffPageSeoData;
  executiveSummary?: string;
  aiImprovementPlan?: any;
}

export class ReportGenerator {
  /**
   * Generates a complete JSON report structure
   */
  public static generateJson(reportData: IFullReportData): string {
    return JSON.stringify(reportData, null, 2);
  }

  /**
   * Generates a CSV export of all affected issues and URLs
   */
  public static generateIssuesCsv(issues: IIssue[]): string {
    const headers = ['Issue ID', 'Severity', 'Category', 'Issue Name', 'Affected URL Count', 'Affected URLs', 'Recommended Solution'];
    const rows = issues.map(iss => {
      const escapedUrls = `"${iss.affectedUrls.join('; ').replace(/"/g, '""')}"`;
      const escapedSol = `"${iss.recommendedSolution.replace(/"/g, '""')}"`;
      return [iss.id, iss.severity, iss.category, `"${iss.name}"`, iss.affectedCount, escapedUrls, escapedSol].join(',');
    });
    return [headers.join(','), ...rows].join('\n');
  }

  /**
   * Generates a CSV export of the full URL-by-URL audit inventory
   */
  public static generateUrlsCsv(pages: ICrawledPage[]): string {
    const headers = [
      'URL',
      'Status Code',
      'Crawl Depth',
      'Title',
      'Title Length',
      'Meta Description',
      'Description Length',
      'H1 Count',
      'Word Count',
      'Images Count',
      'Internal Links',
      'External Links',
      'Issues Detected'
    ];
    const rows = pages.map(p => {
      const esc = (s?: string) => `"${(s || '').replace(/"/g, '""')}"`;
      return [
        esc(p.url),
        p.statusCode,
        p.depth,
        esc(p.metadata.title),
        p.metadata.titleLength,
        esc(p.metadata.description),
        p.metadata.descriptionLength,
        p.metadata.h1.length,
        p.content.wordCount,
        p.images.length,
        p.links.filter(l => l.isInternal).length,
        p.links.filter(l => !l.isInternal).length,
        esc(p.issues.join('; '))
      ].join(',');
    });
    return [headers.join(','), ...rows].join('\n');
  }

  /**
   * Generates a standalone, beautifully styled HTML report
   */
  public static generateHtml(data: IFullReportData): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SEO Audit Report - ${data.websiteUrl}</title>
  <style>
    :root {
      --bg: #0f172a;
      --card-bg: #1e293b;
      --border: #334155;
      --text: #f8fafc;
      --text-muted: #94a3b8;
      --primary: #6366f1;
      --success: #10b981;
      --warning: #f59e0b;
      --danger: #ef4444;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: var(--bg); color: var(--text); padding: 40px 20px; line-height: 1.6; }
    .container { max-width: 1200px; margin: 0 auto; }
    .header { background: var(--card-bg); border: 1px solid var(--border); border-radius: 12px; padding: 32px; margin-bottom: 24px; }
    .title { font-size: 28px; font-weight: 700; margin-bottom: 8px; color: #fff; }
    .meta { color: var(--text-muted); font-size: 14px; margin-bottom: 24px; }
    .score-banner { display: flex; gap: 24px; flex-wrap: wrap; margin-top: 16px; }
    .score-card { background: #0f172a; border: 1px solid var(--border); border-radius: 8px; padding: 16px 24px; min-width: 140px; text-align: center; }
    .score-val { font-size: 36px; font-weight: 800; color: var(--primary); }
    .score-lbl { font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); margin-top: 4px; }
    .section { background: var(--card-bg); border: 1px solid var(--border); border-radius: 12px; padding: 28px; margin-bottom: 24px; }
    .section-title { font-size: 20px; font-weight: 700; margin-bottom: 16px; border-bottom: 1px solid var(--border); padding-bottom: 8px; color: #fff; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 14px; }
    th, td { padding: 12px 14px; text-align: left; border-bottom: 1px solid var(--border); }
    th { background: #0f172a; color: var(--text-muted); font-weight: 600; }
    .badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; text-transform: uppercase; }
    .badge-Critical { background: rgba(239,68,68,0.2); color: #f87171; border: 1px solid #ef4444; }
    .badge-High { background: rgba(245,158,11,0.2); color: #fbbf24; border: 1px solid #f59e0b; }
    .badge-Medium { background: rgba(99,102,241,0.2); color: #818cf8; border: 1px solid #6366f1; }
    .badge-Low { background: rgba(16,185,129,0.2); color: #34d399; border: 1px solid #10b981; }
    .url-list { max-height: 80px; overflow-y: auto; font-family: monospace; font-size: 12px; color: var(--text-muted); }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="title">Complete SEO Audit Report</div>
      <div class="meta">Target Website: <strong>${data.websiteUrl}</strong> | Generated: ${data.auditDate} | Report ID: ${data.reportId}</div>
      <div class="score-banner">
        <div class="score-card">
          <div class="score-val">${data.scores.overall}</div>
          <div class="score-lbl">Overall Score</div>
        </div>
        <div class="score-card">
          <div class="score-val">${data.scores.grade}</div>
          <div class="score-lbl">SEO Grade</div>
        </div>
        <div class="score-card">
          <div class="score-val">${(data.totals as any)?.pagesCrawled ?? (data.totals as any)?.crawledPages ?? data.pages?.length ?? 0}</div>
          <div class="score-lbl">Pages Crawled</div>
        </div>
        <div class="score-card">
          <div class="score-val">${data.issues.length}</div>
          <div class="score-lbl">Total Issues</div>
        </div>
      </div>
    </div>

    <!-- Category Scores -->
    <div class="section">
      <div class="section-title">SEO Category Performance Breakdown</div>
      <table>
        <thead>
          <tr>
            <th>Category</th>
            <th>Score</th>
            <th>Weight</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>Crawlability</td><td><strong>${data.scores.crawlability} / 100</strong></td><td>10%</td><td>${data.scores.crawlability >= 80 ? 'Good' : 'Needs Work'}</td></tr>
          <tr><td>Indexability</td><td><strong>${data.scores.indexability} / 100</strong></td><td>10%</td><td>${data.scores.indexability >= 80 ? 'Good' : 'Needs Work'}</td></tr>
          <tr><td>On-Page SEO</td><td><strong>${data.scores.onPage} / 100</strong></td><td>20%</td><td>${data.scores.onPage >= 80 ? 'Good' : 'Needs Work'}</td></tr>
          <tr><td>Technical SEO</td><td><strong>${data.scores.technical} / 100</strong></td><td>15%</td><td>${data.scores.technical >= 80 ? 'Good' : 'Needs Work'}</td></tr>
          <tr><td>Content Quality</td><td><strong>${data.scores.contentQuality} / 100</strong></td><td>15%</td><td>${data.scores.contentQuality >= 80 ? 'Good' : 'Needs Work'}</td></tr>
          <tr><td>Security</td><td><strong>${data.scores.security} / 100</strong></td><td>10%</td><td>${data.scores.security >= 80 ? 'Good' : 'Needs Work'}</td></tr>
          <tr><td>Accessibility</td><td><strong>${data.scores.accessibility} / 100</strong></td><td>10%</td><td>${data.scores.accessibility >= 80 ? 'Good' : 'Needs Work'}</td></tr>
          <tr><td>Performance (Lab)</td><td><strong>${data.scores.performance} / 100</strong></td><td>10%</td><td>${data.scores.performance >= 80 ? 'Good' : 'Needs Work'}</td></tr>
        </tbody>
      </table>
    </div>

    <!-- Search Engine Comparison -->
    <div class="section">
      <div class="section-title">Search Engine Coverage (Google vs Microsoft Bing vs Yahoo)</div>
      <table>
        <thead>
          <tr>
            <th>Search Engine</th>
            <th>Status / Data Provider</th>
            <th>Clicks</th>
            <th>Impressions</th>
            <th>CTR</th>
            <th>Avg Position</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Google Search</strong></td>
            <td>${data.searchComparison.engines.google.source}</td>
            <td>${data.searchComparison.engines.google.clicks}</td>
            <td>${data.searchComparison.engines.google.impressions}</td>
            <td>${data.searchComparison.engines.google.ctr}</td>
            <td>${data.searchComparison.engines.google.avgPosition}</td>
          </tr>
          <tr>
            <td><strong>Microsoft Bing</strong></td>
            <td>${data.searchComparison.engines.bing.source}</td>
            <td>${data.searchComparison.engines.bing.clicks}</td>
            <td>${data.searchComparison.engines.bing.impressions}</td>
            <td>${data.searchComparison.engines.bing.ctr}</td>
            <td>${data.searchComparison.engines.bing.avgPosition}</td>
          </tr>
          <tr>
            <td><strong>Yahoo Search</strong></td>
            <td>${data.searchComparison.engines.yahoo.source}</td>
            <td>${data.searchComparison.engines.yahoo.clicks}</td>
            <td>${data.searchComparison.engines.yahoo.impressions}</td>
            <td>${data.searchComparison.engines.yahoo.ctr}</td>
            <td>${data.searchComparison.engines.yahoo.avgPosition}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Prioritized Issues List -->
    <div class="section">
      <div class="section-title">Detected SEO Issues & Action Items (${data.issues.length} Issues)</div>
      <table>
        <thead>
          <tr>
            <th>Severity</th>
            <th>Category</th>
            <th>Issue Name</th>
            <th>Affected URLs</th>
            <th>Recommended Fix</th>
          </tr>
        </thead>
        <tbody>
          ${data.issues.map(iss => `
            <tr>
              <td><span class="badge badge-${iss.severity}">${iss.severity}</span></td>
              <td>${iss.category}</td>
              <td><strong>${iss.name}</strong><br><small style="color:var(--text-muted)">${iss.explanation}</small></td>
              <td>
                <strong>${iss.affectedCount} page(s)</strong>
                <div class="url-list">${iss.affectedUrls.slice(0, 3).map(u => `<div>${u}</div>`).join('')}${iss.affectedUrls.length > 3 ? `<div>+${iss.affectedUrls.length - 3} more...</div>` : ''}</div>
              </td>
              <td>${iss.recommendedSolution}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <!-- URL Inventory Sample -->
    <div class="section">
      <div class="section-title">Crawled URL Inventory (${data.pages.length} Pages)</div>
      <table>
        <thead>
          <tr>
            <th>URL</th>
            <th>Status</th>
            <th>Title</th>
            <th>Word Count</th>
            <th>Images</th>
            <th>Issues</th>
          </tr>
        </thead>
        <tbody>
          ${data.pages.slice(0, 50).map(p => `
            <tr>
              <td><code>${p.url}</code></td>
              <td>${p.statusCode}</td>
              <td>${p.metadata.title ? p.metadata.title.slice(0, 40) + '...' : '<em style="color:#f87171">Missing</em>'}</td>
              <td>${p.content.wordCount}</td>
              <td>${p.images.length}</td>
              <td>${p.issues.length}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    ${data.offPageData ? `
    <!-- Off-Page SEO & Referral Traffic Sources -->
    <div class="section">
      <div class="section-title">Off-Page SEO &amp; Referral Traffic Sources (Websites, Apps &amp; Platforms)</div>
      <div class="score-banner" style="margin-bottom:20px">
        <div class="score-card"><div class="score-val">${data.offPageData.summary.domainAuthority}</div><div>Domain Authority</div></div>
        <div class="score-card"><div class="score-val">${data.offPageData.summary.referringDomainsCount}</div><div>Referring Domains</div></div>
        <div class="score-card"><div class="score-val">${data.offPageData.summary.backlinksCount}</div><div>Total Backlinks</div></div>
        <div class="score-card"><div class="score-val">${data.offPageData.summary.monthlyReferralVisits}</div><div>Monthly Referral Visits</div></div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Source Website / App</th>
            <th>Channel Type</th>
            <th>Origin</th>
            <th>Est. Visits</th>
            <th>Share %</th>
            <th>Conversion Potential</th>
          </tr>
        </thead>
        <tbody>
          ${data.offPageData.referralSources.map(s => `
            <tr>
              <td><strong>${s.sourceName}</strong></td>
              <td>${s.sourceType}</td>
              <td><code>${s.urlOrApp}</code></td>
              <td>${s.visits}</td>
              <td>${s.trafficSharePercent}%</td>
              <td>${s.conversionPotential}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <!-- Complete Business Growth Solutions: Off-Page, On-Page, Technical SEO -->
    <div class="section">
      <div class="section-title">Final Business Growth Blueprint: All Off-Page, On-Page &amp; Technical SEO Solutions</div>
      ${[
        { label: 'Off-Page SEO Solutions', items: data.offPageData.businessGrowthSolutions.offPageSolutions },
        { label: 'On-Page SEO Solutions', items: data.offPageData.businessGrowthSolutions.onPageSolutions },
        { label: 'Technical SEO Solutions', items: data.offPageData.businessGrowthSolutions.technicalSolutions },
      ].map(group => `
        <h3 style="margin:18px 0 10px;color:#a5b4fc;font-size:16px">${group.label}</h3>
        <table>
          <thead><tr><th>Priority</th><th>Solution</th><th>Business Impact</th><th>Implementation Steps</th></tr></thead>
          <tbody>
            ${group.items.map(item => `
              <tr>
                <td><span class="badge badge-${item.priority === 'Growth' ? 'Low' : item.priority}">${item.priority}</span></td>
                <td><strong>${item.title}</strong></td>
                <td>${item.businessImpact}</td>
                <td><ul style="padding-left:16px">${item.steps.map(st => `<li>${st}</li>`).join('')}</ul></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `).join('')}
    </div>
    ` : ''}
  </div>
</body>
</html>`;
  }
}
