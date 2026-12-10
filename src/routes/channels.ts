import express from 'express';
import type { AppDatabase } from '../db/index.js';
import type { AlertChannelType } from '../db/types.js';
import { getPlan } from '../plans.js';
import { requireApiAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateOutboundWebhookUrl, type AlertDispatcher } from '../worker/alerter.js';

const CHANNEL_TYPES = new Set<AlertChannelType>(['email', 'slack', 'discord', 'webhook']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function createChannelsRouter(
  db: AppDatabase,
  alerter: AlertDispatcher,
  skipWebhookDnsValidation = false,
): express.Router {
  const router = express.Router();

  router.get('/channels', requireApiAuth, (req: AuthenticatedRequest, res) => {
    const channels = db.alerts.listChannels(req.user!.id).map((c) => ({
      ...c,
      secret: c.secret ? 'configured' : null,
    }));
    res.json({ channels });
  });

  router.post('/channels', requireApiAuth, async (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const plan = getPlan(user.plan);
    if (db.alerts.countChannels(user.id) >= plan.maxAlertChannels) {
      res.status(403).json({
        error: `Your ${plan.name} plan allows up to ${plan.maxAlertChannels} alert channel(s).`,
        upgradeRequired: true,
      });
      return;
    }

    const type = typeof req.body?.type === 'string' ? (req.body.type as AlertChannelType) : null;
    const label = typeof req.body?.label === 'string' ? req.body.label.trim().slice(0, 80) : '';
    const target = typeof req.body?.target === 'string' ? req.body.target.trim() : '';
    const secret =
      typeof req.body?.secret === 'string' && req.body.secret.trim()
        ? req.body.secret.trim().slice(0, 128)
        : null;

    if (!type || !CHANNEL_TYPES.has(type)) {
      res.status(400).json({ error: 'Channel type must be email, slack, discord, or webhook.' });
      return;
    }
    if (type !== 'email' && user.plan === 'free') {
      res.status(403).json({
        error: 'Slack, Discord, and webhook alert channels require Starter or higher.',
        upgradeRequired: true,
      });
      return;
    }

    if (type === 'email') {
      if (!EMAIL_RE.test(target)) {
        res.status(400).json({ error: 'Enter a valid email address for email alerts.' });
        return;
      }
    } else if (!skipWebhookDnsValidation) {
      try {
        await validateOutboundWebhookUrl(target);
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Invalid webhook URL.',
        });
        return;
      }
    }

    const channel = db.alerts.addChannel({
      userId: user.id,
      type,
      label: label || `${type.toUpperCase()} Alerts`,
      target,
      secret,
    });
    res.status(201).json({
      channel: { ...channel, secret: channel.secret ? 'configured' : null },
    });
  });

  router.delete('/channels/:id', requireApiAuth, (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id ?? '');
    const deleted = db.alerts.deleteChannel(id, req.user!.id);
    if (!deleted) {
      res.status(404).json({ error: 'Alert channel not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  router.post('/channels/:id/test', requireApiAuth, async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id ?? '');
    const channel = db.alerts.listChannels(req.user!.id).find((c) => c.id === id);
    if (!channel) {
      res.status(404).json({ error: 'Alert channel not found.' });
      return;
    }

    const sampleReport = {
      domain: 'deliverpulse.check',
      scannedAt: new Date().toISOString(),
      durationMs: 1,
      score: 85,
      grade: 'B' as const,
      mailProvider: 'Google Workspace',
      summary: 'DeliverPulse test alert notification.',
      checks: [],
      fixes: [],
    };
    const result = await alerter.dispatch(channel, {
      severity: 'info',
      title: 'DeliverPulse test notification',
      domain: 'deliverpulse.check',
      report: sampleReport,
      diffs: [
        {
          check: 'overall',
          kind: 'recovered',
          severity: 'info',
          message: 'Alert channel connectivity check succeeded.',
        },
      ],
    });
    res.json(result);
  });

  router.get('/alerts', requireApiAuth, (req: AuthenticatedRequest, res) => {
    const events = db.alerts.listAlertEvents(req.user!.id, 40);
    res.json({ alerts: events });
  });

  return router;
}
