import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { StartShield } from '../../scripts/health/start-shield';

// The README's cold-start shield (the owner, 28 November: "red until it's less than a second, ideally less than 20
// milliseconds"): never labelled health, published by the nightly and gating nothing.
describe('the cold-start shield', () => {
  it('is red at a second or more, amber below, green below 20 ms', () => {
    expect([5361, 1000, 999, 20, 19.4].map(ms => StartShield.of({ ms, source: 'tonight' })).map(s =>
      [s.message, s.color])).toEqual([['5.4 s', 'red'], ['1.0 s', 'red'], ['999 ms', 'yellow'], ['20 ms', 'yellow'],
      ['19 ms', 'brightgreen']]);
    expect(StartShield.of(null)).toEqual({ schemaVersion: 1, label: 'cold start', message: 'no reading',
      color: 'lightgrey' });
  });
  it('is shown on the README, published by a nightly job allowed to fail', () => {
    const readme = readFileSync('README.md', 'utf8'), nightly = readFileSync('.github/workflows/nightly.yml', 'utf8');
    expect(readme).toContain('[![cold start](https://img.shields.io/endpoint?url=');
    expect(readme).not.toContain('[![health]');
    const job = nightly.slice(nightly.indexOf('  start-shield:'), nightly.indexOf('  health:'));
    expect(job).toContain("needs.quality.result != 'skipped'");
    expect(job).toContain('continue-on-error: true');
    expect(nightly.slice(nightly.indexOf('  funnel:'))).not.toContain('start-shield');
  });
});

describe('the nightly acceptance funnel', () => {
  it('gates the WebKit first hour alongside the other browsers (OR-9664)', () => {
    const nightly = readFileSync('.github/workflows/nightly.yml', 'utf8');
    const job = nightly.slice(nightly.indexOf('  webkit:'), nightly.indexOf('  tour:'));
    expect(job).toContain('KYRIE_ENGINE: webkit');
    expect(job).toContain('test/set-out-now-browser.test.ts');
    expect(job).not.toContain('continue-on-error: true');
    const funnel = nightly.slice(nightly.indexOf('  funnel:'));
    expect(funnel).toMatch(/needs: .*\bwebkit\b/);
    expect(funnel).toContain('IN("play","tour")');
    expect(funnel).not.toContain('"webkit"');
  });
});
