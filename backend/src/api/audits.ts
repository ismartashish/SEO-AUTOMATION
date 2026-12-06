import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { optionalAuth, AuthenticatedRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { Audit } from '../models/Audit';
import { Integration } from '../models/Integration';
import { memoryStore } from '../models/memoryStore';
import { CryptoService } from '../crypto/encryption';
import { CrawlerEngine } from '../crawler/engine';
import { ScoringEngine } from '../scoring/engine';
import { GoogleSearchAdapter } from '../integrations/google/adapter';
import { BingSearchAdapter } from '../integrations/bing/adapter';
import { YahooSearchAdapter } from '../integrations/yahoo/adapter';
import { SearchComparisonEngine } from '../integrations/searchComparison';
import { OffPageIntelligenceEngine } from '../integrations/offPageIntelligence';
import { ReportGenerator } from '../report/generator';
import { AIStrategyService } from '../improvement/aiStrategy';
import { TaskManager } from '../improvement/taskManager';

const router = Router();

// In-memory active crawlers and live progress events
const activeCrawlers = new Map<string, CrawlerEngine>();
const activeProgress = new Map<string, any>();
const auditReportsCache = new Map<string, any>();

const createAuditSchema = z.object({
  body: z.object({
    rootUrl: z.string().url('A valid URL starting with http:// or https:// is required'),
    maxPages: z.number().min(1).max(2000).default(50),
    crawlDepth: z.number().min(1).max(10).default(3),
    device: z.enum(['desktop', 'mobile']).default('desktop'),
    userAgent: z.string().optional(),
    respectRobotsTxt: z.boolean().default(true),
    renderJavaScript: z.boolean().default(true),
    crawlDelayMs: z.number().min(0).max(10000).default(500),
    maxConcurrency: z.number().min(1).max(10).default(3),
    includeSubdomains: z.boolean().default(false),
    includePatterns: z.array(z.string()).default([]),
    excludePatterns: z.array(z.string()).default([]),
    competitorDomains: z.array(z.string()).default([]),
  }),
});

// Start new audit (supports authenticated and guest instant audits)
router.post(
  '/',
  optionalAuth,
  validate(createAuditSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const config = req.body;
      const userId = req.userId || 'guest_user';

      let audit: any;
      if (memoryStore.isMongoConnected() && !userId.startsWith('guest')) {
        try {
          audit = await Audit.create({
            userId,
            rootUrl: config.rootUrl,
            configuration: config,
            jobStatus: 'queued',
            startDate: new Date(),
          });
        } catch {
          audit = memoryStore.createAudit({
            userId,
            rootUrl: config.rootUrl,
            configuration: config,
            jobStatus: 'queued',
            startDate: new Date(),
          });
        }
      } else {
        audit = memoryStore.createAudit({
          userId,
          rootUrl: config.rootUrl,
          configuration: config,
          jobStatus: 'queued',
          startDate: new Date(),
        });
      }

      const auditId = (audit._id || audit.id).toString();

      // Launch crawler background job
      const crawler = new CrawlerEngine(config.rootUrl, config);
      activeCrawlers.set(auditId, crawler);

      crawler.on('progress', (prog: any) => {
        activeProgress.set(auditId, prog);
      });

      // Execute asynchronously
      (async () => {
        try {
          audit.jobStatus = 'crawling';
          if (audit.save) await audit.save().catch(() => {});
          else memoryStore.updateAudit(auditId, { jobStatus: 'crawling' });

          const crawlResult = await crawler.start(auditId);

          audit.jobStatus = 'analyzing';
          if (audit.save) await audit.save().catch(() => {});
          else memoryStore.updateAudit(auditId, { jobStatus: 'analyzing' });

          // Scoring and issues
          const { issues, scores } = ScoringEngine.evaluateAudit(
            crawlResult.pages,
            crawlResult.robotsTxt,
            crawlResult.sitemaps
          );

          // Multi-search engine analysis
          let gscToken: string | undefined;
          try {
            if (memoryStore.isMongoConnected() && userId && !userId.startsWith('guest')) {
              const integ = await Integration.findOne({ userId, provider: 'google' }).catch(() => null);
              if (integ?.encryptedCredentials) gscToken = CryptoService.decryptSecret(integ.encryptedCredentials);
            }
            if (!gscToken) {
              const memInteg = memoryStore.getIntegration(userId, 'google');
              if (memInteg?.encryptedCredentials) gscToken = CryptoService.decryptSecret(memInteg.encryptedCredentials);
            }
          } catch {
            // ignore
          }
          const googleData = await GoogleSearchAdapter.fetchSearchData(
            audit.rootUrl,
            gscToken ? { accessToken: gscToken } : undefined,
            crawlResult.pages
          );
          const bingData = await BingSearchAdapter.fetchSearchData(audit.rootUrl, undefined, crawlResult.pages);
          const yahooData = await YahooSearchAdapter.fetchSearchData(audit.rootUrl, undefined, crawlResult.pages);
          const comparison = SearchComparisonEngine.compare(googleData, bingData, yahooData);
          const offPageData = OffPageIntelligenceEngine.analyze(audit.rootUrl, crawlResult.pages, issues, scores);

          audit.jobStatus = 'completed';
          audit.endDate = new Date();
          const startMs = audit.startDate ? new Date(audit.startDate).getTime() : Date.now();
          audit.durationMs = audit.endDate.getTime() - startMs;
          audit.crawlTotals = {
            discoveredUrls: crawlResult.pages.length + crawlResult.failedUrls.length,
            crawledPages: crawlResult.pages.length,
            skippedPages: 0,
            failedUrls: crawlResult.failedUrls.length,
            internalUrls: crawlResult.pages.filter(p => p.isInternal).length,
            externalUrls: 0,
            averageResponseTimeMs: Math.round(
              crawlResult.pages.reduce((acc, p) => acc + p.responseTimeMs, 0) / (crawlResult.pages.length || 1)
            ),
            statusCodes: {},
            criticalIssuesCount: issues.filter(i => i.severity === 'Critical').length,
            highIssuesCount: issues.filter(i => i.severity === 'High').length,
            mediumIssuesCount: issues.filter(i => i.severity === 'Medium').length,
            lowIssuesCount: issues.filter(i => i.severity === 'Low').length,
          };
          audit.scoreSummaries = scores;

          if (audit.save) await audit.save().catch(() => {});
          else memoryStore.updateAudit(auditId, audit);

          // Cache full report object
          const fullReport = {
            reportId: `REP-${auditId.slice(-8).toUpperCase()}`,
            auditDate: new Date().toISOString(),
            websiteUrl: audit.rootUrl,
            scores,
            totals: audit.crawlTotals,
            issues,
            pages: crawlResult.pages,
            robotsTxt: crawlResult.robotsTxt,
            sitemaps: crawlResult.sitemaps,
            searchComparison: comparison,
            googleSearchData: googleData,
            offPageData,
          };
          auditReportsCache.set(auditId, fullReport);
          memoryStore.setReport(auditId, fullReport);

          // Auto-generate AI SEO Improvement Plan and Action Tasks immediately
          try {
            const planData = await AIStrategyService.generatePlan(audit.rootUrl, scores, issues);
            const enrichedTasks = planData.tasks.map((t: any, idx: number) => ({
              ...t,
              _id: t._id || `task_${auditId}_${idx + 1}`,
              taskId: t.taskId || `TASK-${idx + 1}`,
              status: t.status || 'pending',
            }));
            const enrichedPlan = {
              ...planData,
              tasks: enrichedTasks,
              timeline: {
                first30Days: [planData.first30DaysSummary],
                days31to60: [planData.days31to60Summary],
                days61to90: [planData.days61to90Summary],
              },
            };
            if (memoryStore.isMongoConnected() && audit.userId && !audit.userId.startsWith('guest')) {
              await TaskManager.createPlanAndTasks(auditId, audit.userId, enrichedPlan, issues).catch(() => {
                memoryStore.setImprovementPlan(auditId, enrichedPlan, enrichedTasks);
              });
            } else {
              memoryStore.setImprovementPlan(auditId, enrichedPlan, enrichedTasks);
            }
          } catch (planErr: any) {
            console.warn('[AuditCrawler] Auto-generation of improvement plan failed:', planErr.message);
          }
        } catch (crawlErr: any) {
          audit.jobStatus = 'failed';
          audit.errorMessage = crawlErr.message || 'Crawl job encountered an error.';
          if (audit.save) await audit.save().catch(() => {});
          else memoryStore.updateAudit(auditId, { jobStatus: 'failed', errorMessage: audit.errorMessage });
        } finally {
          activeCrawlers.delete(auditId);
        }
      })();

      res.status(202).json({
        message: 'Audit job created and initiated.',
        auditId,
        status: 'queued',
      });
    } catch (err) {
      next(err);
    }
  }
);

// List audits for user
router.get(
  '/',
  optionalAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      let audits: any[] = [];
      if (memoryStore.isMongoConnected() && req.userId && !req.userId.startsWith('guest')) {
        audits = await Audit.find({ userId: req.userId })
          .sort({ createdAt: -1 })
          .limit(50)
          .catch(() => []);
      }
      if (audits.length === 0) {
        audits = memoryStore.listAudits(req.userId);
      }
      res.json({ audits });
    } catch (err) {
      next(err);
    }
  }
);

// Get single audit details
router.get(
  '/:id',
  optionalAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      let audit: any = null;
      if (memoryStore.isMongoConnected()) {
        audit = await Audit.findById(id).catch(() => null);
      }
      if (!audit) {
        audit = memoryStore.getAudit(id);
      }
      if (!audit) {
        res.status(404).json({ error: 'Audit not found.' });
        return;
      }
      res.json({ audit });
    } catch (err) {
      next(err);
    }
  }
);

// Server-Sent Events (SSE) live progress stream
router.get(
  '/:id/progress',
  optionalAuth,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const id = String(req.params.id);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const intervalId = setInterval(async () => {
      const liveProg = activeProgress.get(id);
      if (liveProg) {
        res.write(`data: ${JSON.stringify(liveProg)}\n\n`);
      } else {
        let audit: any = null;
        if (memoryStore.isMongoConnected()) {
          audit = await Audit.findById(id).catch(() => null);
        }
        if (!audit) {
          audit = memoryStore.getAudit(id);
        }
        if (audit && (audit.jobStatus === 'completed' || audit.jobStatus === 'failed')) {
          res.write(
            `data: ${JSON.stringify({
              jobId: id,
              status: audit.jobStatus,
              progressPercent: 100,
              phase: 'finishing',
            })}\n\n`
          );
          clearInterval(intervalId);
          res.end();
        }
      }
    }, 1000);

    req.on('close', () => {
      clearInterval(intervalId);
    });
  }
);

// Generate AI SEO Improvement Plan
router.post(
  '/:id/improvement-plan',
  optionalAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      let audit: any = null;
      if (memoryStore.isMongoConnected()) {
        audit = await Audit.findById(id).catch(() => null);
      }
      if (!audit) {
        audit = memoryStore.getAudit(id);
      }
      if (!audit) {
        res.status(404).json({ error: 'Audit not found.' });
        return;
      }

      const report = auditReportsCache.get(id) || memoryStore.getReport(id);
      const issues = report ? report.issues : [];

      const planData = await AIStrategyService.generatePlan(audit.rootUrl, audit.scoreSummaries, issues);

      let planResult: any;
      if (memoryStore.isMongoConnected() && req.userId && !req.userId.startsWith('guest')) {
        try {
          planResult = await TaskManager.createPlanAndTasks(
            id,
            req.userId!,
            planData,
            issues
          );
        } catch {
          memoryStore.setImprovementPlan(id, planData, planData.tasks);
          planResult = { plan: planData, tasks: planData.tasks };
        }
      } else {
        memoryStore.setImprovementPlan(id, planData, planData.tasks);
        planResult = { plan: planData, tasks: planData.tasks };
      }

      res.status(201).json(planResult);
    } catch (err) {
      next(err);
    }
  }
);

async function loadOrReconstructReport(id: string): Promise<any | null> {
  let audit: any = null;
  if (memoryStore.isMongoConnected()) {
    audit = await Audit.findById(id).catch(() => null);
  }
  if (!audit) {
    audit = memoryStore.getAudit(id);
  }
  if (!audit) {
    return null;
  }

  let report = auditReportsCache.get(id) || memoryStore.getReport(id);
  if (!report) {
    const googleData = await GoogleSearchAdapter.fetchSearchData(audit.rootUrl);
    const bingData = await BingSearchAdapter.fetchSearchData(audit.rootUrl);
    const yahooData = await YahooSearchAdapter.fetchSearchData(audit.rootUrl);
    const comparison = SearchComparisonEngine.compare(googleData, bingData, yahooData);
    const offPageData = OffPageIntelligenceEngine.analyze(audit.rootUrl, [], [], audit.scoreSummaries);

    report = {
      reportId: `REP-${id.slice(-8).toUpperCase()}`,
      auditDate: audit.createdAt ? new Date(audit.createdAt).toISOString() : new Date().toISOString(),
      websiteUrl: audit.rootUrl,
      scores: audit.scoreSummaries,
      totals: audit.crawlTotals,
      issues: [],
      pages: [],
      robotsTxt: { exists: false, url: `${audit.rootUrl}/robots.txt`, statusCode: 0, sizeBytes: 0, rawContent: '', sitemapsDeclared: [], userAgentRules: [], hasErrors: false, errorMessages: [] },
      sitemaps: { declaredInRobots: [], discoveredSitemaps: [], totalUrlsListed: 0, validSitemapCount: 0, sitemapDetails: [], supplementaryFiles: { llmsTxt: { exists: false, statusCode: 0, sizeBytes: 0, url: '' }, adsTxt: { exists: false, statusCode: 0, sizeBytes: 0, url: '' }, securityTxt: { exists: false, statusCode: 0, sizeBytes: 0, url: '' }, humansTxt: { exists: false, statusCode: 0, sizeBytes: 0, url: '' } } },
      searchComparison: comparison,
      googleSearchData: googleData,
      offPageData,
    };
  } else if (!report.offPageData) {
    report.offPageData = OffPageIntelligenceEngine.analyze(
      report.websiteUrl || audit.rootUrl,
      report.pages || [],
      report.issues || [],
      report.scores || audit.scoreSummaries
    );
  }

  return report;
}

// Fetch full report data for viewing/export
router.get(
  '/:id/report',
  optionalAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      const report = await loadOrReconstructReport(id);
      if (!report) {
        res.status(404).json({ error: 'Audit not found.' });
        return;
      }

      res.json({ report });
    } catch (err) {
      next(err);
    }
  }
);

// Export formats: HTML, JSON, CSV
router.get(
  '/:id/export/:format',
  optionalAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      const format = String(req.params.format);

      const report = await loadOrReconstructReport(id);
      if (!report) {
        res.status(404).json({ error: 'Report dataset is not available in export buffer.' });
        return;
      }

      if (format === 'json') {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="seo-audit-${id}.json"`);
        res.send(ReportGenerator.generateJson(report));
      } else if (format === 'html') {
        res.setHeader('Content-Type', 'text/html');
        res.setHeader('Content-Disposition', `attachment; filename="seo-audit-${id}.html"`);
        res.send(ReportGenerator.generateHtml(report));
      } else if (format === 'csv-issues') {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="seo-issues-${id}.csv"`);
        res.send(ReportGenerator.generateIssuesCsv(report.issues));
      } else if (format === 'csv-urls') {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="seo-urls-${id}.csv"`);
        res.send(ReportGenerator.generateUrlsCsv(report.pages));
      } else {
        res.status(400).json({ error: 'Unsupported export format. Choose json, html, csv-issues, or csv-urls.' });
      }
    } catch (err) {
      next(err);
    }
  }
);

export default router;
