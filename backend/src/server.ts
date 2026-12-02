import mongoose from 'mongoose';
import { createApp } from './app';
import { config } from './config';

const startServer = async () => {
  try {
    console.log('[Server] Connecting to MongoDB...');
    await mongoose.connect(config.mongodb.uri, { serverSelectionTimeoutMS: 2000 }).catch(err => {
      console.warn('[Server] MongoDB connection failed (development fallback mode):', err.message);
    });

    const app = createApp();

    app.listen(config.port, () => {
      console.log(`[Server] SEO Intelligence Platform API listening on port ${config.port}`);
      console.log(`[Server] Environment: ${config.env}`);
      console.log(`[Server] API Base: ${config.apiUrl}`);
    });
  } catch (err: any) {
    console.error('[Server] Fatal bootstrap error:', err);
    process.exit(1);
  }
};

startServer();
