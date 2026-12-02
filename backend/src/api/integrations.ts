import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticateJwt, optionalAuth, AuthenticatedRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { Integration } from '../models/Integration';
import { memoryStore } from '../models/memoryStore';
import { CryptoService } from '../crypto/encryption';
import { GoogleSearchConsoleService } from '../integrations/google/searchConsole';
import { config } from '../config';

const router = Router();

const connectIntegrationSchema = z.object({
  body: z.object({
    provider: z.enum(['google', 'bing', 'yahoo', 'anthropic', 'groq', 'pagespeed', 'ahrefs', 'moz', 'dataforseo']),
    apiKeyOrToken: z.string().min(1, 'API key or token is required'),
    metadata: z.record(z.any()).optional(),
  }),
});

// List user integrations
router.get(
  '/',
  optionalAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      let list: any[] = [];
      if (memoryStore.isMongoConnected() && req.userId && !req.userId.startsWith('guest')) {
        list = await Integration.find({ userId: req.userId }).select('-encryptedCredentials').catch(() => []);
      }
      if (list.length === 0) {
        list = memoryStore.listIntegrations(req.userId);
      }
      res.json({ integrations: list });
    } catch (err) {
      next(err);
    }
  }
);

// Connect integration with envelope encryption
router.post(
  '/connect',
  optionalAuth,
  validate(connectIntegrationSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { provider, apiKeyOrToken, metadata } = req.body;
      const encrypted = CryptoService.encryptSecret(apiKeyOrToken);
      const userId = req.userId || 'guest_user';

      let integration: any;
      if (memoryStore.isMongoConnected() && !userId.startsWith('guest')) {
        integration = await Integration.findOneAndUpdate(
          { userId, provider },
          {
            userId,
            provider,
            encryptedCredentials: encrypted,
            metadata,
            connectionStatus: 'connected',
            lastSync: new Date(),
          },
          { upsert: true, new: true }
        ).select('-encryptedCredentials').catch(() => null);
      }

      const memDoc = memoryStore.setIntegration(userId, provider, {
        encryptedCredentials: encrypted,
        metadata,
        connectionStatus: 'connected',
      });
      if (!integration) {
        const { encryptedCredentials, ...safe } = memDoc;
        integration = safe;
      }

      res.status(200).json({
        message: `${provider} connected successfully.`,
        integration,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Disconnect integration
router.delete(
  '/:provider',
  optionalAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { provider } = req.params;
      const userId = req.userId || 'guest_user';
      if (memoryStore.isMongoConnected() && !userId.startsWith('guest')) {
        await Integration.findOneAndDelete({ userId, provider }).catch(() => null);
      }
      memoryStore.deleteIntegration(userId, String(provider));
      res.json({ message: `${provider} integration removed.` });
    } catch (err) {
      next(err);
    }
  }
);

// 1. Google Search Console OAuth: Generate Consent URL
router.get(
  '/google/auth-url',
  optionalAuth,
  (req: AuthenticatedRequest, res: Response): void => {
    try {
      const state = req.userId || 'guest_user';
      const authUrl = GoogleSearchConsoleService.getAuthUrl(state);
      res.json({ url: authUrl });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to generate Google Auth URL.' });
    }
  }
);

// 2. Google Search Console OAuth: Callback handler
router.get(
  '/google/callback',
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const code = String(req.query.code || '');
      const state = String(req.query.state || 'guest_user');

      if (!code) {
        res.status(400).send('Authorization code missing in Google callback.');
        return;
      }

      const tokens = await GoogleSearchConsoleService.exchangeCodeForTokens(code);
      const encrypted = CryptoService.encryptSecret(tokens.accessToken);
      const encryptedRefresh = tokens.refreshToken ? CryptoService.encryptSecret(tokens.refreshToken) : undefined;

      if (memoryStore.isMongoConnected() && !state.startsWith('guest')) {
        await Integration.findOneAndUpdate(
          { userId: state, provider: 'google' },
          {
            userId: state,
            provider: 'google',
            encryptedCredentials: encrypted,
            metadata: {
              hasRefreshToken: !!tokens.refreshToken,
              encryptedRefreshToken: encryptedRefresh,
              expiresIn: tokens.expiresIn,
              connectedAt: new Date(),
            },
            connectionStatus: 'connected',
            lastSync: new Date(),
          },
          { upsert: true }
        ).catch(() => null);
      }

      memoryStore.setIntegration(state, 'google', {
        encryptedCredentials: encrypted,
        metadata: {
          hasRefreshToken: !!tokens.refreshToken,
          encryptedRefreshToken: encryptedRefresh,
          expiresIn: tokens.expiresIn,
          connectedAt: new Date(),
        },
        connectionStatus: 'connected',
      });

      // Redirect to frontend integrations / search engine dashboard with success
      const redirectUrl = `${config.frontendUrl}/search/comparison?google_connected=true`;
      res.redirect(redirectUrl);
    } catch (err: any) {
      console.error('[Google OAuth Callback] Error:', err);
      res.status(500).send(`Google authentication error: ${err.message}`);
    }
  }
);

// 3. List verified Google Search Console sites
router.get(
  '/google/sites',
  optionalAuth,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.userId || 'guest_user';
      let integration: any = null;
      if (memoryStore.isMongoConnected() && !userId.startsWith('guest')) {
        integration = await Integration.findOne({ userId, provider: 'google' }).catch(() => null);
      }
      if (!integration) {
        integration = memoryStore.getIntegration(userId, 'google');
      }

      if (!integration?.encryptedCredentials) {
        res.json({ connected: false, sites: [] });
        return;
      }

      const accessToken = CryptoService.decryptSecret(integration.encryptedCredentials);
      const sites = await GoogleSearchConsoleService.listVerifiedSites(accessToken);
      res.json({ connected: true, sites });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to retrieve GSC properties.' });
    }
  }
);

// 4. IndexNow test ping submission for Bing
router.post(
  '/bing/indexnow-test',
  optionalAuth,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const url = req.body?.url;
      if (!url) {
        res.status(400).json({ error: 'URL parameter is required.' });
        return;
      }

      const host = new URL(url).hostname;
      // IndexNow API endpoint
      const pingUrl = 'https://api.indexnow.org/indexnow';
      const pingRes = await fetch(pingUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          host,
          key: 'test_key_sample',
          keyLocation: `https://${host}/test_key_sample.txt`,
          urlList: [url],
        }),
      });

      res.json({
        success: pingRes.status === 200 || pingRes.status === 202,
        statusCode: pingRes.status,
        message: 'IndexNow push simulated. Note: A valid key file must be placed on the target domain for live submission.',
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to execute IndexNow test.' });
    }
  }
);

export default router;
