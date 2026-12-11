import express from 'express';
import type { AppConfig } from './config.js';
import { createDatabase, type AppDatabase } from './db/index.js';
import { attachAuthMiddleware } from './middleware/auth.js';
import { StripeBillingService, type StripeClientAdapter } from './billing/stripe-service.js';
import { createAuthRouter } from './routes/auth.js';
import { createBillingRouter, createStripeWebhookHandler } from './routes/billing.js';
import { createDomainAndScanRouter } from './routes/domains.js';
import { createBulkScanRouter } from './routes/bulk-scan.js';
import { createChannelsRouter } from './routes/channels.js';
import { createAdminRouter } from './routes/admin.js';
import { createPagesRouter } from './routes/pages.js';
import type { ScannerResolvers } from './scanner/types.js';
import { AlertDispatcher, type FetchLike } from './worker/alerter.js';
import { MonitorRunner } from './worker/monitor-runner.js';

export interface AppDependencies {
  db?: AppDatabase;
  stripeAdapter?: StripeClientAdapter;
  scannerResolvers?: ScannerResolvers;
  alertFetchFn?: FetchLike;
  skipWebhookDnsValidation?: boolean;
}

export interface AppInstance {
  app: express.Express;
  db: AppDatabase;
  billing: StripeBillingService;
  monitor: MonitorRunner;
  alerter: AlertDispatcher;
  close(): void;
}

export function createApp(config: AppConfig, deps: AppDependencies = {}): AppInstance {
  const db = deps.db ?? createDatabase(config.databasePath);
  const billing = new StripeBillingService(config, db, deps.stripeAdapter);
  const alerter = new AlertDispatcher(config, {
    fetchFn: deps.alertFetchFn,
    skipDnsCheck: deps.skipWebhookDnsValidation,
  });
  const monitor = new MonitorRunner(config, db, alerter, deps.scannerResolvers);

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Stripe webhook MUST receive raw bytes before express.json()
  app.post(
    '/api/billing/webhook',
    express.raw({ type: 'application/json', limit: '1mb' }),
    createStripeWebhookHandler(billing),
  );

  app.use(express.json({ limit: '512kb' }));
  app.use(express.urlencoded({ extended: false, limit: '256kb' }));
  app.use(attachAuthMiddleware(db, config));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'deliverpulse',
      version: '1.0.0',
      env: config.nodeEnv,
      stripeConfigured: billing.isConfigured(),
      resendConfigured: Boolean(config.resendApiKey),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', createAuthRouter(db, config, { fetchFn: deps.alertFetchFn }));
  app.use('/api/billing', createBillingRouter(billing));
  app.use('/api/admin', createAdminRouter(db, config, billing, monitor, deps.scannerResolvers));
  app.use('/api', createBulkScanRouter(db, config, deps.scannerResolvers));
  app.use('/api', createDomainAndScanRouter(db, config, monitor, deps.scannerResolvers));
  app.use('/api', createChannelsRouter(db, alerter, deps.skipWebhookDnsValidation));
  app.use('/', createPagesRouter(db, config, deps.scannerResolvers));

  app.use(
    (
      err: Error,
      req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ): void => {
      console.error('Unhandled request error:', err);
      if (req.path.startsWith('/api/')) {
        res.status(500).json({ error: 'Internal server error.' });
        return;
      }
      res.status(500).send('Internal server error.');
    },
  );

  return {
    app,
    db,
    billing,
    monitor,
    alerter,
    close() {
      monitor.stop();
      if (!deps.db) {
        db.close();
      }
    },
  };
}
