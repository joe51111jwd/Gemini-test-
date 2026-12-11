#!/usr/bin/env node
/**
 * 1-command idempotent Stripe Live setup for DeliverPulse.
 * Provisions Products, recurring Monthly Prices ($149 Pro / $399 Agency / $799 Scale), Webhook Endpoint,
 * and Customer Billing Portal configuration in James's existing Stripe account.
 *
 * Usage:
 *   STRIPE_SECRET_KEY=<stripe-live-secret> BASE_URL=https://yourdomain.com node scripts/stripe-setup.mjs
 *   BASE_URL=https://yourdomain.com node scripts/stripe-setup.mjs --dry-run
 *
 * SECURITY: NEVER commit STRIPE_SECRET_KEY or STRIPE_WEBHOOK_SECRET to git.
 */

import Stripe from 'stripe';

const PLANS_TO_PROVISION = [
  {
    key: 'starter',
    envVar: 'STRIPE_PRICE_STARTER',
    name: 'DeliverPulse Pro',
    description:
      '25 monitored domains, hourly checks, Slack & email drift alerts, client PDF reports.',
    unitAmountCents: 14900,
  },
  {
    key: 'growth',
    envVar: 'STRIPE_PRICE_GROWTH',
    name: 'DeliverPulse Agency',
    description:
      '150 monitored domains, 15-min checks, white-label client PDFs, multi-seat team access, priority blacklist alerts.',
    unitAmountCents: 39900,
  },
  {
    key: 'agency',
    envVar: 'STRIPE_PRICE_AGENCY',
    name: 'DeliverPulse Scale',
    description:
      '500 monitored domains, white-label client portal, dedicated Slack alerts, quarterly deliverability review.',
    unitAmountCents: 79900,
  },
];

const WEBHOOK_EVENTS = [
  'checkout.session.completed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.payment_failed',
];

const isDryRun = process.argv.includes('--dry-run');
const baseUrl = (process.env.BASE_URL || '').replace(/\/+$/, '');
const secretKey = process.env.STRIPE_SECRET_KEY || '';

if (!baseUrl || !baseUrl.startsWith('https://')) {
  console.error(
    'Error: set BASE_URL to your live HTTPS URL (e.g. BASE_URL=https://deliverpulse.com).',
  );
  process.exit(1);
}

const webhookUrl = `${baseUrl}/api/billing/webhook`;

if (isDryRun) {
  console.log('=== DeliverPulse Stripe Setup (DRY RUN) ===');
  console.log(`Target Webhook URL: ${webhookUrl}`);
  console.log('Products & Monthly Prices to ensure:');
  for (const plan of PLANS_TO_PROVISION) {
    console.log(
      `  - ${plan.name}: $${(plan.unitAmountCents / 100).toFixed(2)}/mo -> ${plan.envVar}`,
    );
  }
  console.log(`Webhook events: ${WEBHOOK_EVENTS.join(', ')}`);
  console.log('Billing portal: subscription update (switch plans) + cancel enabled.');
  process.exit(0);
}

if (!secretKey) {
  console.error('Error: set STRIPE_SECRET_KEY in your environment (never commit it to git).');
  process.exit(1);
}

const stripe = new Stripe(secretKey);

const existingProducts = await stripe.products.list({ active: true, limit: 100 });
const provisioned = [];

for (const plan of PLANS_TO_PROVISION) {
  let product = existingProducts.data.find((p) => p.metadata?.deliverpulse_plan === plan.key);
  if (!product) {
    product = await stripe.products.create({
      name: plan.name,
      description: plan.description,
      metadata: { deliverpulse_plan: plan.key },
    });
  }

  const prices = await stripe.prices.list({ product: product.id, active: true, limit: 20 });
  let price = prices.data.find(
    (pr) =>
      pr.currency === 'usd' &&
      pr.unit_amount === plan.unitAmountCents &&
      pr.recurring?.interval === 'month',
  );
  if (!price) {
    price = await stripe.prices.create({
      product: product.id,
      currency: 'usd',
      unit_amount: plan.unitAmountCents,
      recurring: { interval: 'month' },
      metadata: { deliverpulse_plan: plan.key },
    });
  }

  provisioned.push({ ...plan, productId: product.id, priceId: price.id });
}

const existingWebhooks = await stripe.webhookEndpoints.list({ limit: 100 });
let webhook = existingWebhooks.data.find((w) => w.url === webhookUrl && w.status === 'enabled');
let webhookSecret = null;
if (!webhook) {
  const created = await stripe.webhookEndpoints.create({
    url: webhookUrl,
    enabled_events: WEBHOOK_EVENTS,
    description: 'DeliverPulse SaaS subscription sync',
  });
  webhook = created;
  webhookSecret = created.secret || null;
}

await stripe.billingPortal.configurations.create({
  business_profile: {
    headline: 'Manage your DeliverPulse subscription',
  },
  features: {
    invoice_history: { enabled: true },
    payment_method_update: { enabled: true },
    subscription_cancel: { enabled: true, mode: 'at_period_end' },
    subscription_update: {
      enabled: true,
      default_allowed_updates: ['price'],
      proration_behavior: 'create_prorations',
      products: provisioned.map((p) => ({
        product: p.productId,
        prices: [p.priceId],
      })),
    },
  },
});

console.log('\n=== DeliverPulse Stripe Provisioning Complete ===');
console.log(
  'Set these values in your hosting secret store (Render / Fly.io). NEVER commit them:\n',
);
for (const p of provisioned) {
  console.log(`${p.envVar}=${p.priceId}`);
}
if (webhookSecret) {
  console.log(`STRIPE_WEBHOOK_SECRET=${webhookSecret}`);
} else {
  console.log(
    `# Existing webhook reused (${webhook.id}). Copy signing secret from Stripe Dashboard -> Webhooks.`,
  );
}
console.log(`BASE_URL=${baseUrl}`);
