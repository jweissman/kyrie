import { describe, expect, it } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { CompanyPortraits } from '../src/paintings/company-portraits';

// The portraits of the company as the page shows them (web/reader/paintings/pcs), each the cut of its sheet in
// assets/pcs that data/paintings/pcs.json says: cut afresh (python3 scripts/pc-portraits.py --check), its box and
// where its face sits are the manifest's, and both its copies are that cut, within what writing them lossily loses.
// The sheets of 29 November are found by their thin rules, or by thirds where a rule is faint; the old matrices by
// their gold frames. It reads the sheets in assets/, so it is the images lane's (test/lanes.json): CI's images job, on
// the one full checkout, with Python's Pillow.
describe.skipIf(!process.env.KYRIE_IMAGES)('the company\'s portraits, as cut', () => {
  it('has both copies of every portrait the manifest names', () => {
    const missing = CompanyPortraits.all.flatMap(p => [p.file, p.medium]).filter(f => !existsSync(`web/reader/${f}`));
    expect(missing).toEqual([]);
  });
  it('is each a fresh cut of its sheet', () => {
    const run = spawnSync('python3', ['scripts/pc-portraits.py', '--check'], { encoding: 'utf8' });
    const wrong = `${run.stdout}${run.stderr}`.trim().split('\n').filter(l => l && !l.startsWith('Every one of'));
    expect([run.status, wrong]).toEqual([0, []]);
  }, 180000);
});
