import express from 'express';
import type { AppConfig } from './config.js';

export function createApp(config: AppConfig): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'deliverpulse',
      version: '1.0.0',
      env: config.nodeEnv,
      timestamp: new Date().toISOString(),
    });
  });

  return app;
}
