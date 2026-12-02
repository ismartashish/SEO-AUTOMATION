import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

const resolveGoogleOAuthConfig = () => {
  let clientId = process.env.GOOGLE_CLIENT_ID || '';
  let clientSecret = process.env.GOOGLE_CLIENT_SECRET || '';
  let redirectUri = process.env.GOOGLE_REDIRECT_URI || '';

  // Support pointing GOOGLE_CLIENT_SECRET to a downloaded Google OAuth client_secret_*.json file
  if (clientSecret && clientSecret.toLowerCase().endsWith('.json')) {
    if (fs.existsSync(clientSecret)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(clientSecret, 'utf-8'));
        const creds = parsed.web || parsed.installed || parsed;
        clientSecret = creds.client_secret || '';
        if (!clientId && creds.client_id) clientId = creds.client_id;
        if (!redirectUri && Array.isArray(creds.redirect_uris) && creds.redirect_uris.length > 0) {
          redirectUri = creds.redirect_uris[0];
        }
      } catch (err: any) {
        console.warn('[Config] Failed to parse GOOGLE_CLIENT_SECRET JSON file:', err.message);
        clientSecret = '';
      }
    } else {
      clientSecret = '';
    }
  }

  return {
    clientId,
    clientSecret,
    redirectUri,
    pageSpeedApiKey: process.env.PAGESPEED_API_KEY || '',
  };
};

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  appUrl: process.env.APP_URL || 'http://localhost:5000',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  apiUrl: process.env.API_URL || 'http://localhost:5000/api/v1',

  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/seo_intelligence',
  },

  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'dev_jwt_access_secret_super_secure_32chars',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev_jwt_refresh_secret_super_secure_32chars',
    accessExpiresIn: '15m',
    refreshExpiresIn: '7d',
  },

  crypto: {
    masterKey: process.env.TOKEN_ENC_KEY || '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    reportEncryptionEnabled: process.env.REPORT_ENCRYPTION_ENABLED === 'true',
  },

  crawler: {
    defaultMaxPages: parseInt(process.env.CRAWLER_DEFAULT_MAX_PAGES || '500', 10),
    defaultConcurrency: parseInt(process.env.CRAWLER_DEFAULT_CONCURRENCY || '3', 10),
    defaultDelayMs: parseInt(process.env.CRAWLER_DEFAULT_DELAY_MS || '1000', 10),
    requestTimeoutMs: parseInt(process.env.CRAWLER_REQUEST_TIMEOUT_MS || '30000', 10),
  },

  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY || '',
    model: process.env.ANTHROPIC_MODEL || 'claude-3-7-sonnet-20250219',
  },

  groq: {
    apiKey: process.env.GROQ_API_KEY || '',
    model: process.env.GROQ_MODEL || process.env.MODEL || 'qwen/qwen3.8-27b',
  },

  google: resolveGoogleOAuthConfig(),

  bing: {
    apiKey: process.env.BING_WEBMASTER_API_KEY || '',
  },

  yahoo: {
    provider: process.env.YAHOO_SERP_PROVIDER || 'dataforseo',
    apiKey: process.env.YAHOO_SERP_API_KEY || '',
  },

  thirdParty: {
    ahrefsApiKey: process.env.AHREFS_API_KEY || '',
    mozApiKey: process.env.MOZ_API_KEY || '',
    dataForSeoLogin: process.env.DATAFORSEO_LOGIN || '',
    dataForSeoPassword: process.env.DATAFORSEO_PASSWORD || '',
  }
};
