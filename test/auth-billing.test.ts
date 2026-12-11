import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import Stripe from 'stripe';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import type { StripeClientAdapter } from '../src/billing/stripe-service.js';

const WEBHOOK_SECRET = 'whsec_test_deliverpulse_1234567890';

function createMockStripeAdapter(): StripeClientAdapter {
  const realStripe = new Stripe('sk_test_fake_key_for_signature_verification');
  return {
    async createCustomer({ email }) {
      return { id: `cus_mock_${email.replace(/[^a-z0-9]/gi, '_')}` };
    },
    async createCheckoutSession({ customer, priceId }) {
      return {
        id: 'cs_test_123',
        url: `https://checkout.stripe.com/c/pay/cs_test_123?customer=${customer}&price=${priceId}`,
      };
    },
    async createPortalSession({ customer }) {
      return { url: `https://billing.stripe.com/p/session/${customer}` };
    },
    constructWebhookEvent(payload, signature, secret) {
      return realStripe.webhooks.constructEvent(payload, signature, secret);
    },
  };
}

describe('Auth, API keys, and Stripe Billing lifecycle', () => {
  it('supports signup, cookie auth, checkout, HMAC-verified webhook upgrades/downgrades, and API keys', async () => {
    const config = loadConfig({
      NODE_ENV: 'test',
      PORT: '0',
      DATABASE_PATH: ':memory:',
      SESSION_SECRET: 'test-session-secret-0123456789abcdef',
      STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
      STRIPE_PRICE_STARTER: 'price_starter_29',
      STRIPE_PRICE_GROWTH: 'price_growth_79',
      STRIPE_PRICE_AGENCY: 'price_agency_199',
    });

    const instance = createApp(config, { stripeAdapter: createMockStripeAdapter() });
    const server = instance.app.listen(0);
    try {
      const { port } = server.address() as AddressInfo;
      const base = `http://127.0.0.1:${port}`;

      // 1. Signup
      const signupRes = await fetch(`${base}/api/auth/signup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'ceo@acme.io', password: 'StrongPassword123!' }),
      });
      assert.equal(signupRes.status, 201);
      const cookie = signupRes.headers.get('set-cookie')?.split(';')[0] ?? '';
      assert.ok(cookie.startsWith('dp_session='));
      const signupBody = (await signupRes.json()) as { user: { id: string; plan: string } };
      assert.equal(signupBody.user.plan, 'free');

      // 2. Duplicate signup rejected
      const dupRes = await fetch(`${base}/api/auth/signup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'ceo@acme.io', password: 'StrongPassword123!' }),
      });
      assert.equal(dupRes.status, 409);

      // 3. API key forbidden on Free plan
      const freeKeyRes = await fetch(`${base}/api/auth/api-key`, {
        method: 'POST',
        headers: { cookie },
      });
      assert.equal(freeKeyRes.status, 403);

      // 4. Create Stripe Checkout session for Growth
      const checkoutRes = await fetch(`${base}/api/billing/checkout`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie },
        body: JSON.stringify({ plan: 'growth' }),
      });
      assert.equal(checkoutRes.status, 200);
      const checkoutData = (await checkoutRes.json()) as { url: string };
      assert.ok(checkoutData.url.includes('price_growth_79'));

      // 5. Reject forged Stripe webhook signature
      const badWebhookRes = await fetch(`${base}/api/billing/webhook`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'stripe-signature': 't=123,v1=invalid',
        },
        body: JSON.stringify({ id: 'evt_bad', type: 'checkout.session.completed' }),
      });
      assert.equal(badWebhookRes.status, 400);

      // 6. Accept valid HMAC-SHA256 signed Stripe webhook for checkout.session.completed
      const realStripe = new Stripe('sk_test_fake');
      const upgradePayload = JSON.stringify({
        id: 'evt_upgrade_1',
        object: 'event',
        type: 'checkout.session.completed',
        data: {
          object: {
            id: 'cs_test_123',
            object: 'checkout.session',
            client_reference_id: signupBody.user.id,
            customer: 'cus_mock_ceo_acme_io',
            subscription: 'sub_live_growth_1',
            metadata: { userId: signupBody.user.id, plan: 'growth' },
          },
        },
      });
      const validSig = realStripe.webhooks.generateTestHeaderString({
        payload: upgradePayload,
        secret: WEBHOOK_SECRET,
      });

      const okWebhookRes = await fetch(`${base}/api/billing/webhook`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'stripe-signature': validSig,
        },
        body: upgradePayload,
      });
      assert.equal(okWebhookRes.status, 200);

      // 7. User is now on Growth, API key generation succeeds, and Bearer auth works
      const keyRes = await fetch(`${base}/api/auth/api-key`, {
        method: 'POST',
        headers: { cookie },
      });
      assert.equal(keyRes.status, 201);
      const { apiKey } = (await keyRes.json()) as { apiKey: string };
      assert.ok(apiKey.startsWith('dp_live_'));

      const meViaKeyRes = await fetch(`${base}/api/auth/me`, {
        headers: { authorization: `Bearer ${apiKey}` },
      });
      assert.equal(meViaKeyRes.status, 200);
      const meData = (await meViaKeyRes.json()) as { user: { plan: string; monthlyUsd: number } };
      assert.equal(meData.user.plan, 'growth');
      assert.equal(meData.user.monthlyUsd, 79);

      // 8. Billing portal works for upgraded customer
      const portalRes = await fetch(`${base}/api/billing/portal`, {
        method: 'POST',
        headers: { cookie },
      });
      assert.equal(portalRes.status, 200);
      const portalBody = (await portalRes.json()) as { url: string };
      assert.ok(portalBody.url.includes('billing.stripe.com'));

      // 9. Subscription deletion downgrades cleanly to Free and MRR returns to 0
      const cancelPayload = JSON.stringify({
        id: 'evt_cancel_1',
        object: 'event',
        type: 'customer.subscription.deleted',
        data: {
          object: {
            id: 'sub_live_growth_1',
            object: 'subscription',
            customer: 'cus_mock_ceo_acme_io',
            status: 'canceled',
            items: { data: [] },
          },
        },
      });
      const cancelSig = realStripe.webhooks.generateTestHeaderString({
        payload: cancelPayload,
        secret: WEBHOOK_SECRET,
      });
      const cancelRes = await fetch(`${base}/api/billing/webhook`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'stripe-signature': cancelSig },
        body: cancelPayload,
      });
      assert.equal(cancelRes.status, 200);
      assert.equal(instance.db.alerts.getBusinessMetrics().mrrUsd, 0);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      instance.close();
    }
  });

  it('dispatches non-blocking Resend welcome email on signup and never blocks signup if Resend errors', async () => {
    const sentPayloads: Array<{
      url: string;
      body: { to: string[]; subject: string; text: string };
    }> = [];
    let shouldFail = false;

    const mockFetch: typeof fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      const parsed = JSON.parse(String(init?.body ?? '{}')) as {
        to: string[];
        subject: string;
        text: string;
      };
      sentPayloads.push({ url, body: parsed });
      if (shouldFail) {
        return new Response('Resend outage', { status: 502 });
      }
      return new Response(JSON.stringify({ id: 'email_123' }), { status: 200 });
    };

    const config = loadConfig({
      NODE_ENV: 'test',
      PORT: '0',
      BASE_URL: 'https://deliverpulse.example',
      DATABASE_PATH: ':memory:',
      SESSION_SECRET: 'test-session-secret-0123456789abcdef',
      RESEND_API_KEY: 're_test_dummy_key',
      ALERT_FROM_EMAIL: 'alerts@deliverpulse.example',
    });

    const instance = createApp(config, { alertFetchFn: mockFetch });
    const server = instance.app.listen(0);
    try {
      const { port } = server.address() as AddressInfo;
      const base = `http://127.0.0.1:${port}`;

      const res1 = await fetch(`${base}/api/auth/signup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'founder@newsaas.io', password: 'StrongPassword123!' }),
      });
      assert.equal(res1.status, 201);

      shouldFail = true;
      const res2 = await fetch(`${base}/api/auth/signup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'agency@outbound.io', password: 'StrongPassword123!' }),
      });
      assert.equal(res2.status, 201);

      // Wait briefly for fire-and-forget promises to settle
      await new Promise((r) => setTimeout(r, 25));
      assert.equal(sentPayloads.length, 2);
      assert.equal(sentPayloads[0]!.url, 'https://api.resend.com/emails');
      assert.deepEqual(sentPayloads[0]!.body.to, ['founder@newsaas.io']);
      assert.ok(sentPayloads[0]!.body.text.includes('https://deliverpulse.example/dashboard'));
      assert.ok(sentPayloads[0]!.body.text.includes('https://deliverpulse.example/bulk-check'));
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      instance.close();
    }
  });
});
