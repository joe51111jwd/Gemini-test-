import express from 'express';
import { isPlanId } from '../plans.js';
import { requireApiAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { BillingConfigError, type StripeBillingService } from '../billing/stripe-service.js';

export function createBillingRouter(billing: StripeBillingService): express.Router {
  const router = express.Router();

  router.post('/checkout', requireApiAuth, async (req: AuthenticatedRequest, res) => {
    const rawPlan = typeof req.body?.plan === 'string' ? req.body.plan.toLowerCase() : '';
    if (!isPlanId(rawPlan) || rawPlan === 'free') {
      res.status(400).json({
        error: 'Select a valid paid plan: starter (Pro), growth (Agency), or agency (Scale).',
      });
      return;
    }

    try {
      const url = await billing.createCheckoutUrl(req.user!, rawPlan);
      res.json({ url });
    } catch (err) {
      if (err instanceof BillingConfigError) {
        res.status(503).json({ error: err.message });
        return;
      }
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to start Stripe Checkout.',
      });
    }
  });

  router.post('/portal', requireApiAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const url = await billing.createPortalUrl(req.user!);
      res.json({ url });
    } catch (err) {
      if (err instanceof BillingConfigError) {
        res.status(400).json({ error: err.message });
        return;
      }
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to open Stripe billing portal.',
      });
    }
  });

  return router;
}

export function createStripeWebhookHandler(billing: StripeBillingService): express.RequestHandler {
  return (req, res) => {
    const sig = req.header('stripe-signature') ?? '';
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
    try {
      const result = billing.handleWebhook(rawBody, sig);
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Webhook verification failed.';
      res.status(400).json({ error: message });
    }
  };
}
