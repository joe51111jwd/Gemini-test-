import express from 'express';
import type { AppConfig } from '../config.js';
import type { AppDatabase } from '../db/index.js';
import type { UserRecord } from '../db/types.js';
import { getPlan } from '../plans.js';
import {
  generateApiKey,
  generateSessionToken,
  hashPassword,
  hashSecretToken,
  verifyPassword,
} from '../auth/crypto.js';
import {
  clearSessionCookie,
  requireApiAuth,
  setSessionCookie,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rate-limit.js';
import type { FetchLike } from '../worker/alerter.js';
import { sendWelcomeEmail } from '../worker/welcome-email.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function sanitizeUser(user: UserRecord, domainCount: number) {
  const planDef = getPlan(user.plan);
  return {
    id: user.id,
    email: user.email,
    plan: user.plan,
    planName: planDef.name,
    monthlyUsd: planDef.monthlyUsd,
    subscriptionStatus: user.subscriptionStatus,
    currentPeriodEnd: user.currentPeriodEnd,
    maxDomains: planDef.maxDomains,
    domainCount,
    checkIntervalLabel: planDef.checkIntervalLabel,
    apiAccess: planDef.apiAccess,
    bulkCsvImport: planDef.bulkCsvImport,
    apiKeyPrefix: user.apiKeyPrefix,
    hasStripeCustomer: Boolean(user.stripeCustomerId),
    createdAt: user.createdAt,
  };
}

export function createAuthRouter(
  db: AppDatabase,
  config: AppConfig,
  opts: { fetchFn?: FetchLike } = {},
): express.Router {
  const router = express.Router();
  const authRateLimit = createRateLimiter({
    windowMs: 15 * 60_000,
    max: 30,
    keyPrefix: 'auth',
  });

  router.post('/signup', authRateLimit, async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!EMAIL_RE.test(email) || email.length > 254) {
      res.status(400).json({ error: 'Enter a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    if (db.users.findByEmail(email)) {
      res.status(409).json({ error: 'An account with this email already exists. Log in instead.' });
      return;
    }

    const passwordHash = await hashPassword(password);
    const user = db.users.createUser(email, passwordHash);
    const rawToken = generateSessionToken();
    db.users.createSession(user.id, hashSecretToken(rawToken, config.sessionSecret));
    setSessionCookie(res, rawToken, config);

    db.alerts.trackEvent('signup', { userId: user.id, metadata: { plan: user.plan } });
    void sendWelcomeEmail(config, user.email, { fetchFn: opts.fetchFn }).catch(() => undefined);
    res.status(201).json({ user: sanitizeUser(user, 0) });
  });

  router.post('/login', authRateLimit, async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const user = db.users.findByEmail(email);
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const rawToken = generateSessionToken();
    db.users.createSession(user.id, hashSecretToken(rawToken, config.sessionSecret));
    setSessionCookie(res, rawToken, config);

    const count = db.domains.countByUser(user.id);
    res.json({ user: sanitizeUser(user, count) });
  });

  router.post('/logout', (req: AuthenticatedRequest, res) => {
    if (req.sessionTokenHash) {
      db.users.deleteSessionByHash(req.sessionTokenHash);
    }
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  router.get('/me', requireApiAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const count = db.domains.countByUser(user.id);
    res.json({ user: sanitizeUser(user, count) });
  });

  router.post('/api-key', requireApiAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    if (!getPlan(user.plan).apiAccess) {
      res.status(403).json({
        error: 'REST API keys require the Growth or Agency plan.',
        upgradeRequired: true,
      });
      return;
    }
    const { rawKey, hash, prefix } = generateApiKey(config.sessionSecret);
    db.users.setApiKey(user.id, hash, prefix);
    res.status(201).json({
      apiKey: rawKey,
      prefix,
      note: 'Copy this key now. It is stored hashed and will not be shown again.',
    });
  });

  return router;
}
