import type { NextFunction, Request, Response } from 'express';
import type { AppConfig } from '../config.js';
import type { AppDatabase } from '../db/index.js';
import type { UserRecord } from '../db/types.js';
import { getPlan } from '../plans.js';
import { hashSecretToken } from '../auth/crypto.js';

export const SESSION_COOKIE_NAME = 'dp_session';

export interface AuthenticatedRequest extends Request {
  user?: UserRecord;
  sessionTokenHash?: string;
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

export function setSessionCookie(res: Response, rawToken: string, config: AppConfig): void {
  const secure = config.nodeEnv === 'production' && config.baseUrl.startsWith('https://');
  const maxAgeSec = 14 * 24 * 60 * 60;
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ];
  if (secure) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res: Response): void {
  res.setHeader('Set-Cookie', `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

export function attachAuthMiddleware(db: AppDatabase, config: AppConfig) {
  return function attachAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
    const authHeader = req.header('authorization') ?? '';
    if (authHeader.startsWith('Bearer dp_live_')) {
      const rawKey = authHeader.slice('Bearer '.length).trim();
      const keyHash = hashSecretToken(rawKey, config.sessionSecret);
      const user = db.users.findByApiKeyHash(keyHash);
      if (user && getPlan(user.plan).apiAccess) {
        req.user = user;
      }
      next();
      return;
    }

    const cookies = parseCookies(req.header('cookie'));
    const rawSession = cookies[SESSION_COOKIE_NAME];
    if (rawSession) {
      const tokenHash = hashSecretToken(rawSession, config.sessionSecret);
      const user = db.users.findUserBySessionHash(tokenHash);
      if (user) {
        req.user = user;
        req.sessionTokenHash = tokenHash;
      }
    }
    next();
  };
}

export function requireApiAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  next();
}

export function requirePageAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  if (!req.user) {
    res.redirect(`/login?next=${encodeURIComponent(req.originalUrl)}`);
    return;
  }
  next();
}
