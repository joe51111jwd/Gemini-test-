import type { DatabaseSync } from 'node:sqlite';
import { openDatabase } from './connection.js';
import { UsersRepository } from './users-repo.js';
import { DomainsRepository } from './domains-repo.js';
import { AlertsAndAnalyticsRepository } from './alerts-analytics-repo.js';

export interface AppDatabase {
  raw: DatabaseSync;
  users: UsersRepository;
  domains: DomainsRepository;
  alerts: AlertsAndAnalyticsRepository;
  close(): void;
}

export function createDatabase(databasePath: string): AppDatabase {
  const raw = openDatabase(databasePath);
  return {
    raw,
    users: new UsersRepository(raw),
    domains: new DomainsRepository(raw),
    alerts: new AlertsAndAnalyticsRepository(raw),
    close() {
      raw.close();
    },
  };
}
