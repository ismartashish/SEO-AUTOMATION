import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'http';
import request from 'supertest';
import { createApp } from '../../app';

describe('E2E Verification: User submits website link and generates complete SEO report', () => {
  let app: any;

  beforeAll(() => {
    app = createApp();
  });

  it('accepts link, audits website, calculates scores, and returns full SEO report', async () => {
    const targetUrl = 'https://ismartashish.github.io/portfolio/';

    // 1. User submits URL via POST /api/v1/audits
    const initRes = await request(app)
      .post('/api/v1/audits')
      .send({
        rootUrl: targetUrl,
        maxPages: 10,
        crawlDepth: 2,
        device: 'desktop',
        respectRobotsTxt: false,
        renderJavaScript: false,
        crawlDelayMs: 100,
        maxConcurrency: 2,
      });

    expect(initRes.status).toBe(202);
    expect(initRes.body.auditId).toBeDefined();
    const auditId = initRes.body.auditId;

    // 2. Poll until crawl finishes
    let status = 'queued';
    let attempts = 0;
    while ((status === 'queued' || status === 'crawling' || status === 'analyzing') && attempts < 25) {
      await new Promise(r => setTimeout(r, 1000));
      const statusRes = await request(app).get(`/api/v1/audits/${auditId}`);
      if (statusRes.body.audit) {
        status = statusRes.body.audit.jobStatus;
        if (status === 'failed') {
          console.error('Audit failed with error:', statusRes.body.audit.errorMessage);
        }
      }
      attempts++;
    }

    expect(status).toBe('completed');

    // 3. User views full SEO report via GET /api/v1/audits/:id/report
    const reportRes = await request(app).get(`/api/v1/audits/${auditId}/report`);
    expect(reportRes.status).toBe(200);

    const report = reportRes.body.report;
    expect(report).toBeDefined();
    expect(report.websiteUrl).toBe(targetUrl);

    // Verify all 0-100 scores and grade
    expect(report.scores).toBeDefined();
    expect(typeof report.scores.overall).toBe('number');
    expect(report.scores.overall).toBeGreaterThan(0);
    expect(report.scores.grade).toBeDefined();
    expect(typeof report.scores.crawlability).toBe('number');
    expect(typeof report.scores.onPage).toBe('number');
    expect(typeof report.scores.technical).toBe('number');
    expect(typeof report.scores.security).toBe('number');

    // Verify issues inventory
    expect(Array.isArray(report.issues)).toBe(true);
    expect(report.issues.length).toBeGreaterThan(0);

    // Verify search engine comparison (Google, Bing, Yahoo)
    expect(report.searchComparison).toBeDefined();
    expect(report.searchComparison.engines.google.name).toBe('Google Search');
    expect(report.searchComparison.engines.bing.name).toBe('Microsoft Bing Search');
    expect(report.searchComparison.engines.yahoo.name).toBe('Yahoo Search');
    expect(report.searchComparison.strategyGuide.commonImprovements.length).toBeGreaterThan(0);

    // 4. User clicks "GENERATE SEO IMPROVEMENT PLAN"
    const planRes = await request(app).post(`/api/v1/audits/${auditId}/improvement-plan`);
    expect(planRes.status).toBe(201);
    expect(planRes.body.tasks).toBeDefined();
    expect(planRes.body.tasks.length).toBeGreaterThan(0);

    // Verify 30/60/90-day task structure
    const firstTask = planRes.body.tasks[0];
    expect(firstTask.title).toBeDefined();
    expect(firstTask.exactInstructions).toBeDefined();
    expect(firstTask.priority).toBeDefined();
    expect(firstTask.assignedRole).toBeDefined();
  }, 45000);

  it('accepts ONLY a website link (minimal payload) and generates complete audit report without requiring auth or options', async () => {
    const targetUrl = 'https://ismartashish.github.io/portfolio/';

    // User submits ONLY the rootUrl
    const initRes = await request(app)
      .post('/api/v1/audits')
      .send({ rootUrl: targetUrl });

    expect(initRes.status).toBe(202);
    expect(initRes.body.auditId).toBeDefined();
    const auditId = initRes.body.auditId;

    // Poll until completed
    let status = 'queued';
    let attempts = 0;
    while ((status === 'queued' || status === 'crawling' || status === 'analyzing') && attempts < 25) {
      await new Promise(r => setTimeout(r, 1000));
      const statusRes = await request(app).get(`/api/v1/audits/${auditId}`);
      if (statusRes.body.audit) {
        status = statusRes.body.audit.jobStatus;
      }
      attempts++;
    }

    expect(status).toBe('completed');

    const reportRes = await request(app).get(`/api/v1/audits/${auditId}/report`);
    expect(reportRes.status).toBe(200);
    expect(reportRes.body.report.websiteUrl).toBe(targetUrl);
    expect(reportRes.body.report.scores.overall).toBeGreaterThan(0);
    expect(reportRes.body.report.issues.length).toBeGreaterThan(0);
    expect(reportRes.body.report.searchComparison.engines.google).toBeDefined();
    expect(reportRes.body.report.searchComparison.engines.bing).toBeDefined();
    expect(reportRes.body.report.searchComparison.engines.yahoo).toBeDefined();

    // 4. Verify autonomous search intelligence without any OAuth or API key
    const googleRes = await request(app).get(`/api/v1/search/google/${auditId}`);
    expect(googleRes.status).toBe(200);
    expect(googleRes.body.metrics.totalClicks).toBeGreaterThan(0);
    expect(googleRes.body.metrics.totalImpressions).toBeGreaterThan(0);
    expect(googleRes.body.topKeywords.length).toBeGreaterThan(0);

    const bingRes = await request(app).get(`/api/v1/search/bing/${auditId}`);
    expect(bingRes.status).toBe(200);
    expect(bingRes.body.metrics.totalClicks).toBeGreaterThan(0);
    expect(bingRes.body.metrics.totalImpressions).toBeGreaterThan(0);

    const yahooRes = await request(app).get(`/api/v1/search/yahoo/${auditId}`);
    expect(yahooRes.status).toBe(200);
    expect(yahooRes.body.metrics.totalClicks).toBeGreaterThan(0);
    expect(yahooRes.body.metrics.totalImpressions).toBeGreaterThan(0);
    expect(yahooRes.body.metrics.totalClicks).not.toContain('N/A');

    const compRes = await request(app).get(`/api/v1/search/comparison/${auditId}`);
    expect(compRes.status).toBe(200);
    expect(compRes.body.engines.google.clicks).not.toBe('N/A');
    expect(compRes.body.engines.bing.clicks).not.toBe('N/A');
    expect(compRes.body.engines.yahoo.clicks).not.toContain('N/A');
  }, 45000);
});
