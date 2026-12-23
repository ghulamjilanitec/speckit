/** Node-runnable smoke suite for TradePort demo-mode domain logic. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { APP_CONFIG } from '../../js/config/app.config.js';
import { setDemoSeed } from '../../js/services/demo-data-service.js';
import { DataService } from '../../js/services/db-service.js';

const here = dirname(fileURLToPath(import.meta.url));
const seed = JSON.parse(readFileSync(resolve(here, '../../firebase/seed/demo-seed.json'), 'utf8'));

export function createAssert(suiteName) {
  let passed = 0;
  const failures = [];
  const check = (condition, message) => {
    if (condition) passed++;
    else failures.push(`${suiteName}: ${message}`);
  };
  return {
    ok: (condition, message) => check(Boolean(condition), message),
    equal: (actual, expected, message) => check(actual === expected, `${message} (expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)})`),
    throws: async (fn, message) => {
      try { await fn(); check(false, `${message} (expected error)`); }
      catch (_) { passed++; }
    },
    results: () => ({ passed, failures })
  };
}

const suites = [
  ['US1', () => import('./us1.js')],
  ['US2', () => import('./us2.js')],
  ['US3', () => import('./us3.js')],
  ['US4', () => import('./us4.js')],
  ['US5', () => import('./us5.js')],
  ['US6', () => import('./us6.js')],
  ['US7', () => import('./us7.js')]
];

async function main() {
  await DataService.ready();
  let totalPassed = 0;
  const allFailures = [];
  for (const [name, load] of suites) {
    // Fresh seeded demo dataset per suite
    const { _notice, ...collections } = seed;
    setDemoSeed(collections);
    try {
      const mod = await load();
      const assert = createAssert(name);
      await mod.default({ assert, seed: collections, appConfig: APP_CONFIG });
      const res = assert.results();
      totalPassed += res.passed;
      allFailures.push(...res.failures);
      console.log(`${res.failures.length ? 'FAIL' : 'PASS'} ${name}: ${res.passed} checks`);
    } catch (err) {
      allFailures.push(`${name}: suite error: ${err.message}`);
      console.log(`FAIL ${name}: ${err.message}`);
    }
  }
  if (allFailures.length) {
    console.error('\nFailures:');
    allFailures.forEach(f => console.error(' - ' + f));
    process.exit(1);
  }
  console.log(`\nAll suites passed (${totalPassed} checks).`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
