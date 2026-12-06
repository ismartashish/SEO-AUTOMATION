import { Router, Response, NextFunction } from 'express';
import { optionalAuth, AuthenticatedRequest } from '../middleware/auth';
import { Audit } from '../models/Audit';
import { Integration } from '../models/Integration';
import { memoryStore } from '../models/memoryStore';
import { CryptoService } from '../crypto/encryption';
import { GoogleSearchAdapter } from '../integrations/google/adapter';
import { BingSearchAdapter } from '../integrations/bing/adapter';
import { YahooSearchAdapter } from '../integrations/yahoo/adapter';
import { SearchComparisonEngine } from '../integrations/searchComparison';
import { OffPageIntelligenceEngine } from '../integrations/offPageIntelligence';

const router = Router();

const findAuditData = async (id: string): Promise<{ rootUrl: string; pages: any[] } | null> => {
  const memReport = memoryStore.getReport(id);
  if (memReport?.websiteUrl) {
    return { rootUrl: memReport.websiteUrl, pages: memReport.pages || [] };
  }

  if (memoryStore.isMongoConnected()) {
    const audit = await Audit.findById(id).catch(() => null);
    if (audit?.rootUrl) return { rootUrl: audit.rootUrl, pages: [] };
  }

  const memAudit = memoryStore.getAudit(id);
  if (memAudit?.rootUrl) return { rootUrl: memAudit.rootUrl, pages: [] };

  return null;
};

const getUserGoogleToken = async (userId?: string): Promise<string | undefined> => {
  try {
    if (memoryStore.isMongoConnected() && userId && !userId.startsWith('guest')) {
      const integration = await Integration.findOne({ userId, provider: 'google' }).catch(() => null);
      if (integration?.encryptedCredentials) {
        return CryptoService.decryptSecret(integration.encryptedCredentials);
      }
    }
    const memIntegration = memoryStore.getIntegration(userId, 'google');
    if (memIntegration?.encryptedCredentials) {
      return CryptoService.decryptSecret(memIntegration.encryptedCredentials);
    }
  } catch {
    // ignore
  }
  return undefined;
};

// Google Search Dashboard data
router.get(
  '/google/:auditId',
  optionalAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auditData = await findAuditData(String(req.params.auditId));
      if (!auditData) {
        res.status(404).json({ error: 'Audit not found.' });
        return;
      }
      const gscToken = await getUserGoogleToken(req.userId);
      const data = await GoogleSearchAdapter.fetchSearchData(auditData.rootUrl, { accessToken: gscToken }, auditData.pages);
      res.json(data);
    } catch (err) {
      next(err);
    }
  }
);

// Bing Search Dashboard data
router.get(
  '/bing/:auditId',
  optionalAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auditData = await findAuditData(String(req.params.auditId));
      if (!auditData) {
        res.status(404).json({ error: 'Audit not found.' });
        return;
      }
      const data = await BingSearchAdapter.fetchSearchData(auditData.rootUrl, undefined, auditData.pages);
      res.json(data);
    } catch (err) {
      next(err);
    }
  }
);

// Yahoo Search Dashboard data
router.get(
  '/yahoo/:auditId',
  optionalAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auditData = await findAuditData(String(req.params.auditId));
      if (!auditData) {
        res.status(404).json({ error: 'Audit not found.' });
        return;
      }
      const data = await YahooSearchAdapter.fetchSearchData(auditData.rootUrl, undefined, auditData.pages);
      res.json(data);
    } catch (err) {
      next(err);
    }
  }
);

// Google vs Bing vs Yahoo Comparison Dashboard data
router.get(
  '/comparison/:auditId',
  optionalAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auditData = await findAuditData(String(req.params.auditId));
      if (!auditData) {
        res.status(404).json({ error: 'Audit not found.' });
        return;
      }
      const gscToken = await getUserGoogleToken(req.userId);
      const google = await GoogleSearchAdapter.fetchSearchData(auditData.rootUrl, { accessToken: gscToken }, auditData.pages);
      const bing = await BingSearchAdapter.fetchSearchData(auditData.rootUrl, undefined, auditData.pages);
      const yahoo = await YahooSearchAdapter.fetchSearchData(auditData.rootUrl, undefined, auditData.pages);
      const comparison = SearchComparisonEngine.compare(google, bing, yahoo);
      res.json(comparison);
    } catch (err) {
      next(err);
    }
  }
);

// Off-Page SEO & Referral Traffic Sources data
router.get(
  '/offpage/:auditId',
  optionalAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.auditId);
      const memReport = memoryStore.getReport(id);
      if (memReport?.offPageData) {
        res.json(memReport.offPageData);
        return;
      }
      const auditData = await findAuditData(id);
      if (!auditData) {
        res.status(404).json({ error: 'Audit not found.' });
        return;
      }
      const offPage = OffPageIntelligenceEngine.analyze(
        auditData.rootUrl,
        auditData.pages,
        memReport?.issues || [],
        memReport?.scores
      );
      res.json(offPage);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
