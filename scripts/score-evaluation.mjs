// Local-only scoring for a filled copy of the Phase 9 Markdown report.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const template = fileURLToPath(new URL('../docs/PHASE_9_AI_EVALUATION.md', import.meta.url));
const missing = text => /^(?:[-—–.]*|pending|tbd|todo|n\/?a|none|unknown|unverified|not run)$/i.test(text);

export function scoreReport(markdown) {
  const rows = markdown.split(/^## Scored cases\s*$/m)[1]?.split(/^## /m)[0] ?? '';
  const seen = new Set();
  let passed = 0, failed = 0;
  for (const line of rows.split(/\r?\n/)) {
    if (!/^\|\s*[A-Z]+-\d+\s*\|/i.test(line)) continue;
    const cells = line.split('|').slice(1, -1).map(value => value.trim());
    const [id, , , observed, status, evidence] = cells;
    if (cells.length !== 6 || seen.has(id.toUpperCase())) throw new Error('Malformed or repeated case ' + id);
    seen.add(id.toUpperCase());
    const outcome = status.toUpperCase();
    if (!['PASS', 'FAIL'].includes(outcome)) continue;
    if (missing(observed) || missing(evidence)) throw new Error('Missing observation or evidence for ' + id);
    if (outcome === 'PASS') passed++;
    else failed++;
  }
  if (!seen.size) throw new Error('No scored cases table found.');
  const completed = passed + failed;
  return { passed, failed, completed, excluded: seen.size - completed,
    passRate: completed ? 100 * passed / completed : null };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = scoreReport(readFileSync(process.argv[2] || template, 'utf8'));
  console.log(result.completed + ' completed, ' + result.passed + ' passed, ' + result.failed + ' failed, ' + result.excluded + ' excluded.');
  console.log(result.passRate === null ? 'Pass rate unavailable.' : 'Pass rate ' + result.passRate.toFixed(1) + '%');
}
