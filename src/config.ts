import crypto from 'node:crypto';
import path from 'node:path';

export interface AppConfig {
  port: number;
  nodeEnv: string;
  baseUrl: string;
  databasePath: string;
  sessionSecret: string;
  adminApiKey: string;
  stripeSecretKey: string;
  stripeWebhookSecret: string;
  stripePrices: {
    starter: string;
    growth: string;
    agency: string;
  };
  resendApiKey: string;
  alertFromEmail: string;
  enableMonitorWorker: boolean;
  monitorPollIntervalMs: number;
}

const EPHEMERAL_DEV_SECRET = crypto.randomBytes(32).toString('hex');

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const nodeEnv = env.NODE_ENV ?? 'development';
  const port = Number.parseInt(env.PORT ?? '3000', 10);
  if (Number.isNaN(port) || port < 0 || port > 65535) {
    throw new Error(`Invalid PORT value: ${env.PORT}`);
  }

  const sessionSecret =
    env.SESSION_SECRET || (nodeEnv === 'production' ? '' : EPHEMERAL_DEV_SECRET);
  if (nodeEnv === 'production' && sessionSecret.length < 32) {
    throw new Error('SESSION_SECRET must be set (>= 32 chars) in production.');
  }

  const pollInterval = Number.parseInt(env.MONITOR_POLL_INTERVAL_MS ?? '60000', 10);

  return {
    port,
    nodeEnv,
    baseUrl: (env.BASE_URL ?? `http://localhost:${port || 3000}`).replace(/\/+$/, ''),
    databasePath: env.DATABASE_PATH ?? path.resolve(process.cwd(), 'data', 'deliverpulse.sqlite'),
    sessionSecret,
    adminApiKey: env.ADMIN_API_KEY ?? '',
    stripeSecretKey: env.STRIPE_SECRET_KEY ?? '',
    stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET ?? '',
    stripePrices: {
      starter: env.STRIPE_PRICE_STARTER ?? '',
      growth: env.STRIPE_PRICE_GROWTH ?? '',
      agency: env.STRIPE_PRICE_AGENCY ?? '',
    },
    resendApiKey: env.RESEND_API_KEY ?? '',
    alertFromEmail: env.ALERT_FROM_EMAIL ?? 'alerts@deliverpulse.local',
    enableMonitorWorker: (env.ENABLE_MONITOR_WORKER ?? 'true').toLowerCase() !== 'false',
    monitorPollIntervalMs: Number.isNaN(pollInterval) ? 60000 : Math.max(5000, pollInterval),
  };
}
