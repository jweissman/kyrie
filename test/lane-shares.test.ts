import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const lane = (...args: string[]) => {
  const p = Bun.spawnSync([process.execPath, 'scripts/test-lane.ts', ...args]);
  return { code: p.exitCode, specs: p.stdout.toString().split('\n').filter(Boolean) };
};
const { files } = JSON.parse(readFileSync('test/timings-browser.json', 'utf8')) as { files: Record<string, number> };

test('the browser lane\'s shares hold each spec once, and none much more than its part', () => {
  const whole = lane('browser').specs, shares = [1, 2, 3, 4, 5, 6].map(k => lane('browser', `--shard=${k}/6`).specs);
  expect(shares.flat().sort()).toEqual([...whole].sort());
  const cost = (specs: string[]) => specs.reduce((n, s) => n + (files[s] ?? 1000), 0);
  const dearest = Math.max(...whole.map(s => files[s] ?? 1000));
  expect(Math.max(...shares.map(cost))).toBeLessThanOrEqual(Math.max(dearest, cost(whole) / 6 * 1.25));
});

test('a share there is none of is refused', () => {
  for (const shard of ['0/6', '7/6', 'six']) { expect(lane('browser', `--shard=${shard}`).code).toBe(2); }
});
