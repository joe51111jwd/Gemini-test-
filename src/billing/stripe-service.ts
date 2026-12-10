import Stripe from 'stripe';
import type { AppConfig } from '../config.js';
import type { AppDatabase } from '../db/index.js';
import type { UserRecord } from '../db/types.js';
import { isPlanId, type PlanId } from '../plans.js';

export interface StripeClientAdapter {
  createCustomer(params: { email: string; metadata: Record<string, string> }): Promise<{
    id: string;
  }>;
  createCheckoutSession(params: {
    customer: string;
    priceId: string;
    successUrl: string;
    cancelUrl: string;
    clientReferenceId: string;
    metadata: Record<string, string>;
  }): Promise<{ id: string; url: string | null }>;
  createPortalSession(params: { customer: string; returnUrl: string }): Promise<{ url: string }>;
  constructWebhookEvent(payload: Buffer, signature: string, secret: string): Stripe.Event;
}

export function createLiveStripeAdapter(secretKey: string): StripeClientAdapter {
  const client = new Stripe(secretKey);
  return {
    async createCustomer({ email, metadata }) {
      const c = await client.customers.create({ email, metadata });
      return { id: c.id };
    },
    async createCheckoutSession({
      customer,
      priceId,
      successUrl,
      cancelUrl,
      clientReferenceId,
      metadata,
    }) {
      const session = await client.checkout.sessions.create({
        mode: 'subscription',
        customer,
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: successUrl,
        cancel_url: cancelUrl,
        client_reference_id: clientReferenceId,
        metadata,
        subscription_data: { metadata },
        allow_promotion_codes: true,
      });
      return { id: session.id, url: session.url };
    },
    async createPortalSession({ customer, returnUrl }) {
      const portal = await client.billingPortal.sessions.create({
        customer,
        return_url: returnUrl,
      });
      return { url: portal.url };
    },
    constructWebhookEvent(payload, signature, secret) {
      return client.webhooks.constructEvent(payload, signature, secret);
    },
  };
}

export class BillingConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BillingConfigError';
  }
}

export class StripeBillingService {
  private readonly adapter: StripeClientAdapter | null;

  constructor(
    private readonly config: AppConfig,
    private readonly db: AppDatabase,
    adapter?: StripeClientAdapter,
  ) {
    if (adapter) {
      this.adapter = adapter;
    } else if (config.stripeSecretKey) {
      this.adapter = createLiveStripeAdapter(config.stripeSecretKey);
    } else {
      this.adapter = null;
    }
  }

  isConfigured(): boolean {
    return Boolean(this.adapter);
  }

  resolvePlanFromPriceId(priceId: string | undefined): PlanId | null {
    if (!priceId) return null;
    if (priceId === this.config.stripePrices.starter) return 'starter';
    if (priceId === this.config.stripePrices.growth) return 'growth';
    if (priceId === this.config.stripePrices.agency) return 'agency';
    return null;
  }

  getPriceIdForPlan(plan: PlanId): string {
    if (plan === 'starter') return this.config.stripePrices.starter;
    if (plan === 'growth') return this.config.stripePrices.growth;
    if (plan === 'agency') return this.config.stripePrices.agency;
    return '';
  }

  async createCheckoutUrl(user: UserRecord, targetPlan: PlanId): Promise<string> {
    if (targetPlan === 'free') {
      throw new BillingConfigError('Cannot create a Stripe checkout for the Free plan.');
    }
    if (!this.adapter) {
      throw new BillingConfigError(
        'Stripe billing is not yet configured on this server. Set STRIPE_SECRET_KEY and STRIPE_PRICE_* env vars.',
      );
    }
    const priceId = this.getPriceIdForPlan(targetPlan);
    if (!priceId) {
      throw new BillingConfigError(`Stripe price ID for "${targetPlan}" is not configured.`);
    }

    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await this.adapter.createCustomer({
        email: user.email,
        metadata: { userId: user.id },
      });
      customerId = customer.id;
      this.db.users.setStripeCustomerId(user.id, customerId);
    }

    const session = await this.adapter.createCheckoutSession({
      customer: customerId,
      priceId,
      successUrl: `${this.config.baseUrl}/dashboard?upgraded=${targetPlan}`,
      cancelUrl: `${this.config.baseUrl}/dashboard?canceled=1`,
      clientReferenceId: user.id,
      metadata: { userId: user.id, plan: targetPlan },
    });

    if (!session.url) {
      throw new Error('Stripe did not return a checkout URL.');
    }

    this.db.alerts.trackEvent('checkout_started', {
      userId: user.id,
      metadata: { plan: targetPlan, sessionId: session.id },
    });
    return session.url;
  }

  async createPortalUrl(user: UserRecord): Promise<string> {
    if (!this.adapter) {
      throw new BillingConfigError('Stripe billing is not configured on this server.');
    }
    if (!user.stripeCustomerId) {
      throw new BillingConfigError('No Stripe customer record exists for this account yet.');
    }
    const portal = await this.adapter.createPortalSession({
      customer: user.stripeCustomerId,
      returnUrl: `${this.config.baseUrl}/dashboard`,
    });
    return portal.url;
  }

  handleWebhook(rawBody: Buffer, signatureHeader: string): { received: true; eventType: string } {
    if (!this.adapter || !this.config.stripeWebhookSecret) {
      throw new BillingConfigError('Stripe webhook secret is not configured.');
    }
    if (!signatureHeader) {
      throw new Error('Missing Stripe-Signature header.');
    }

    const event = this.adapter.constructWebhookEvent(
      rawBody,
      signatureHeader,
      this.config.stripeWebhookSecret,
    );

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.client_reference_id ?? session.metadata?.userId;
        const metaPlan = session.metadata?.plan ?? '';
        const customerId =
          typeof session.customer === 'string' ? session.customer : (session.customer?.id ?? null);
        const subId =
          typeof session.subscription === 'string'
            ? session.subscription
            : (session.subscription?.id ?? null);
        if (userId && isPlanId(metaPlan) && metaPlan !== 'free') {
          this.db.users.syncSubscription({
            userId,
            plan: metaPlan,
            stripeCustomerId: customerId,
            stripeSubscriptionId: subId,
            subscriptionStatus: 'active',
            currentPeriodEnd: null,
          });
          this.db.alerts.trackEvent('subscription_activated', {
            userId,
            metadata: { plan: metaPlan, eventId: event.id },
          });
        }
        break;
      }

      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription;
        const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
        const user =
          (sub.metadata?.userId ? this.db.users.findById(sub.metadata.userId) : null) ??
          this.db.users.findByStripeCustomerId(customerId);
        if (user) {
          const priceId = sub.items.data[0]?.price?.id;
          const mappedPlan =
            this.resolvePlanFromPriceId(priceId) ??
            (sub.metadata?.plan && isPlanId(sub.metadata.plan) ? sub.metadata.plan : null);
          const isActive = sub.status === 'active' || sub.status === 'trialing';
          const effectivePlan: PlanId = isActive && mappedPlan ? mappedPlan : 'free';
          const periodEndUnix = sub.items.data[0]?.current_period_end;
          this.db.users.syncSubscription({
            userId: user.id,
            plan: effectivePlan,
            stripeCustomerId: customerId,
            stripeSubscriptionId: sub.id,
            subscriptionStatus: sub.status,
            currentPeriodEnd: periodEndUnix ? new Date(periodEndUnix * 1000).toISOString() : null,
          });
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
        const user = this.db.users.findByStripeCustomerId(customerId);
        if (user) {
          this.db.users.syncSubscription({
            userId: user.id,
            plan: 'free',
            stripeCustomerId: customerId,
            stripeSubscriptionId: null,
            subscriptionStatus: 'canceled',
            currentPeriodEnd: null,
          });
          this.db.alerts.trackEvent('subscription_canceled', {
            userId: user.id,
            metadata: { eventId: event.id },
          });
        }
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId =
          typeof invoice.customer === 'string' ? invoice.customer : (invoice.customer?.id ?? null);
        const user = customerId ? this.db.users.findByStripeCustomerId(customerId) : null;
        if (user) {
          this.db.users.syncSubscription({
            userId: user.id,
            plan: user.plan,
            stripeCustomerId: customerId,
            stripeSubscriptionId: user.stripeSubscriptionId,
            subscriptionStatus: 'past_due',
            currentPeriodEnd: user.currentPeriodEnd,
          });
          this.db.alerts.trackEvent('payment_failed', {
            userId: user.id,
            metadata: { eventId: event.id },
          });
        }
        break;
      }

      default:
        break;
    }

    return { received: true, eventType: event.type };
  }
}
