import { loadConfig } from '../config.js';
import { createDatabase } from '../db/index.js';
import { AlertDispatcher } from './alerter.js';
import { MonitorRunner } from './monitor-runner.js';

const config = loadConfig();
const db = createDatabase(config.databasePath);
const alerter = new AlertDispatcher(config);
const runner = new MonitorRunner(config, db, alerter);

try {
  const result = await runner.runDueDomains(100);
  console.log(JSON.stringify(result, null, 2));
} finally {
  db.close();
}
