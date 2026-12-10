import { loadConfig } from './config.js';
import { createApp } from './app.js';

const config = loadConfig();
const instance = createApp(config);
instance.monitor.start();

const server = instance.app.listen(config.port, () => {
  console.log(`DeliverPulse listening on ${config.baseUrl} (port ${config.port})`);
});

function shutdown(signal: string): void {
  console.log(`Received ${signal}, shutting down DeliverPulse...`);
  server.close(() => {
    instance.close();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
