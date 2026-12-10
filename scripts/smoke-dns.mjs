import { scanDomain } from '../dist/scanner/index.js';

const targets = process.argv.slice(2);
const domains = targets.length > 0 ? targets : ['google.com', 'stripe.com'];

for (const domain of domains) {
  const report = await scanDomain(domain);
  console.log(`\n=== ${report.domain} ===`);
  console.log(
    `Score: ${report.score}/100 (${report.grade}) | Provider: ${report.mailProvider} | ${report.durationMs}ms`,
  );
  console.log(`Summary: ${report.summary}`);
  for (const check of report.checks) {
    console.log(
      `  [${check.status.toUpperCase().padEnd(4)}] ${check.key.padEnd(7)} (${check.score}/${check.maxScore}): ${check.summary}`,
    );
  }
  if (report.fixes.length > 0) {
    console.log(`  Fixes (${report.fixes.length}):`);
    for (const fix of report.fixes) {
      console.log(`    - [${fix.priority}] ${fix.title}: ${fix.host} (${fix.recordType})`);
    }
  }
}
