import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { getPlan, isPlanId, type PlanId } from '../plans.js';
import type { UserRecord } from './types.js';

interface RawUserRow {
  id: string;
  email: string;
  password_hash: string;
  plan: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  subscription_status: string;
  current_period_end: string | null;
  api_key_hash: string | null;
  api_key_prefix: string | null;
  created_at: string;
  updated_at: string;
}

function mapUser(row: RawUserRow | undefined): UserRecord | null {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    plan: isPlanId(row.plan) ? row.plan : 'free',
    stripeCustomerId: row.stripe_customer_id,
    stripeSubscriptionId: row.stripe_subscription_id,
    subscriptionStatus: row.subscription_status,
    currentPeriodEnd: row.current_period_end,
    apiKeyHash: row.api_key_hash,
    apiKeyPrefix: row.api_key_prefix,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class UsersRepository {
  constructor(private readonly db: DatabaseSync) {}

  createUser(email: string, passwordHash: string): UserRecord {
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const normalizedEmail = email.trim().toLowerCase();
    this.db
      .prepare(
        `INSERT INTO users (id, email, password_hash, plan, subscription_status, created_at, updated_at)
         VALUES (?, ?, ?, 'free', 'inactive', ?, ?)`,
      )
      .run(id, normalizedEmail, passwordHash, now, now);

    // Seed default email alert channel for zero-friction onboarding
    this.db
      .prepare(
        `INSERT INTO alert_channels (id, user_id, type, label, target, enabled, created_at)
         VALUES (?, ?, 'email', 'Account Email', ?, 1, ?)`,
      )
      .run(crypto.randomUUID(), id, normalizedEmail, now);

    return this.findById(id)!;
  }

  findById(id: string): UserRecord | null {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as
      RawUserRow | undefined;
    return mapUser(row);
  }

  findByEmail(email: string): UserRecord | null {
    const row = this.db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email.trim().toLowerCase()) as RawUserRow | undefined;
    return mapUser(row);
  }

  findByStripeCustomerId(customerId: string): UserRecord | null {
    const row = this.db
      .prepare('SELECT * FROM users WHERE stripe_customer_id = ?')
      .get(customerId) as RawUserRow | undefined;
    return mapUser(row);
  }

  findByApiKeyHash(apiKeyHash: string): UserRecord | null {
    const row = this.db.prepare('SELECT * FROM users WHERE api_key_hash = ?').get(apiKeyHash) as
      RawUserRow | undefined;
    return mapUser(row);
  }

  setStripeCustomerId(userId: string, customerId: string): void {
    this.db
      .prepare('UPDATE users SET stripe_customer_id = ?, updated_at = ? WHERE id = ?')
      .run(customerId, new Date().toISOString(), userId);
  }

  syncSubscription(params: {
    userId: string;
    plan: PlanId;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
    subscriptionStatus: string;
    currentPeriodEnd: string | null;
  }): UserRecord | null {
    const now = new Date().toISOString();
    const intervalMinutes = getPlan(params.plan).checkIntervalMinutes;

    this.db.exec('BEGIN;');
    try {
      this.db
        .prepare(
          `UPDATE users
           SET plan = ?, stripe_customer_id = COALESCE(?, stripe_customer_id),
               stripe_subscription_id = ?, subscription_status = ?,
               current_period_end = ?, updated_at = ?
           WHERE id = ?`,
        )
        .run(
          params.plan,
          params.stripeCustomerId,
          params.stripeSubscriptionId,
          params.subscriptionStatus,
          params.currentPeriodEnd,
          now,
          params.userId,
        );

      // Sync check cadence across all user domains immediately
      this.db
        .prepare('UPDATE domains SET check_interval_minutes = ? WHERE user_id = ?')
        .run(intervalMinutes, params.userId);

      this.db.exec('COMMIT;');
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    }

    return this.findById(params.userId);
  }

  setApiKey(userId: string, apiKeyHash: string, prefix: string): void {
    this.db
      .prepare('UPDATE users SET api_key_hash = ?, api_key_prefix = ?, updated_at = ? WHERE id = ?')
      .run(apiKeyHash, prefix, new Date().toISOString(), userId);
  }

  createSession(userId: string, tokenHash: string, ttlDays = 14): string {
    const id = crypto.randomUUID();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlDays * 86_400_000).toISOString();
    this.db
      .prepare(
        'INSERT INTO sessions (id, token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?, ?)',
      )
      .run(id, tokenHash, userId, expiresAt, now.toISOString());
    return id;
  }

  findUserBySessionHash(tokenHash: string): UserRecord | null {
    const row = this.db
      .prepare(
        `SELECT u.* FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > ?`,
      )
      .get(tokenHash, new Date().toISOString()) as RawUserRow | undefined;
    return mapUser(row);
  }

  deleteSessionByHash(tokenHash: string): void {
    this.db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
  }
}
