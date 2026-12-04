import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import morgan from 'morgan';
import fs from 'fs';
import path from 'path';
import { config } from './config';
import authRoutes from './api/auth';
import auditRoutes from './api/audits';
import reportRoutes from './api/reports';
import taskRoutes from './api/tasks';
import searchRoutes from './api/search';
import integrationRoutes from './api/integrations';
import scheduleRoutes from './api/schedules';
import { errorHandler } from './middleware/errorHandler';

export const createApp = (): Express => {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = [
    ...config.frontendUrl.split(',').map(u => u.trim()).filter(Boolean),
    'http://localhost:5173',
    'http://localhost:3000',
  ];

  // Security headers with Helmet
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'", ...allowedOrigins, 'https://*.onrender.com'],
        },
      },
      crossOriginEmbedderPolicy: false,
    })
  );

  // CORS configuration
  app.use(
    cors({
      origin: true,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Share-Token'],
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true, limit: '15mb' }));
  app.use(compression());

  if (config.env !== 'test') {
    app.use(morgan('combined'));
  }

  // Health check endpoint
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'seo-intelligence-api', timestamp: new Date().toISOString() });
  });

  // API Routes
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/audits', auditRoutes);
  app.use('/api/v1/reports', reportRoutes);
  app.use('/api/v1/improvement', taskRoutes);
  app.use('/api/v1/search', searchRoutes);
  app.use('/api/v1/integrations', integrationRoutes);
  app.use('/api/v1/schedules', scheduleRoutes);

  // Explicit JSON 404 for unknown API endpoints (prevents SPA HTML fallback on /api/*)
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Serve built frontend static bundle & SPA fallback in unified deployments (e.g. Render Web Service)
  const frontendDistPath = path.resolve(__dirname, '../../frontend/dist');
  const indexHtmlPath = path.join(frontendDistPath, 'index.html');
  if (fs.existsSync(indexHtmlPath)) {
    app.use(express.static(frontendDistPath));
    app.get('*', (_req, res) => {
      res.sendFile(indexHtmlPath);
    });
  }

  // Error handling middleware
  app.use(errorHandler);

  return app;
};
