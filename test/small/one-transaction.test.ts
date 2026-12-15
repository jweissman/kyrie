import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// A command is done in the world through one transaction, the coordinator's (CommandCoordinator.transact, OR-8696),
// which the session opens with the act resolved against the legal actions, and which commits it once or undoes it
// whole and returns its step and receipt; no client or layer runs the campaign's act itself (Campaign.execute,
// executeAsync) around it. The instruments in scripts/ may, on a copy, and the campaign's own callers are its own.
const own = new Set(['src/session/command-coordinator.ts']);
const runs = /\.execute(Async)?\(/;
const files = (dir: string): string[] => readdirSync(dir).flatMap(f => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : [];
});
describe('the act in the world', () => {
  it('is run by the session\'s transaction alone', () => {
    const root = join(import.meta.dir, '../..');
    const found = ['src', 'web'].flatMap(d => files(join(root, d))).map(f => f.slice(root.length + 1))
      .filter(f => !f.startsWith('src/campaign/'))
      .filter(f => readFileSync(join(root, f), 'utf8').split('\n').some(l => !l.trim().startsWith('//') && runs.test(l)));
    expect(found.filter(f => !own.has(f))).toEqual([]);
    expect([...own].filter(f => !found.includes(f))).toEqual([]);
  });
});
