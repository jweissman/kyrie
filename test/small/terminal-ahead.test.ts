import { afterEach, describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TerminalAhead } from '../../src/cli/terminal-ahead';
import { TerminalCreation } from '../../src/cli/terminal-creation';
import { EngineAhead } from '../../web/engine/engine-ahead';
import type { EngineHost } from '../../web/engine/engine-host';

// OR-7712: the terminal's New Game takes up the worlds made ahead in the checkout, as the page takes the site's: its
// seed the engine's (a seed of the pool where one is made), never one the terminal draws past it.
describe('the terminal takes up the worlds made ahead', () => {
  const was = EngineAhead.store;
  afterEach(() => { EngineAhead.store = was; });
  test('opens the store only where worlds were made ahead', () => {
    const root = mkdtempSync(join(tmpdir(), 'kyrie-terminal-ahead-'));
    try {
      EngineAhead.store = undefined;
      expect(TerminalAhead.open(root)).toBe(false);
      expect(EngineAhead.store).toBeUndefined();
      mkdirSync(join(root, TerminalAhead.dir), { recursive: true });
      writeFileSync(join(root, TerminalAhead.dir, `${EngineAhead.indexKey}.json`), '{}');
      expect(TerminalAhead.open(root)).toBe(true);
      expect(EngineAhead.store).toBeDefined();
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
  test('asks the engine for a new life\'s seed, and sets out in the country of that seed', async () => {
    const asked: { kind: string; seed?: string }[] = [];
    const host = { handle: (r: { kind: string; seed?: string }) => {
      asked.push(r);
      if (r.kind === 'seed') { return Promise.resolve('pufopude'); }
      if (r.kind === 'beginning') { return Promise.resolve({ ask: 'How?', chosen: 'roll', cards: [{ id: 'roll' }] }); }
      return Promise.resolve(undefined);
    } } as unknown as EngineHost;
    const lines = ['', '', ''], input = { question: () => Promise.resolve(lines.shift() ?? ''), close: () => undefined };
    await new TerminalCreation(input as never, () => undefined).begin(host).catch(() => undefined);
    expect(asked[0]).toEqual({ kind: 'seed' });
    expect(asked.some(r => r.kind === 'ahead')).toBe(false);
  });
});
