import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { AssetCatalog } from '../../src/cli/asset-catalog';

// The page's bundle as data/ says it, in the push lane (30 November: main went red after a landing changed
// data/rules and its rebase left web/bundles.generated.json behind; test/repository holds the same, in CI's suite).
describe('the page\'s bundle', () => {
  it('holds what data/ says, as the build writes it', async () => {
    const root = resolve(import.meta.dir, '../..');
    const kept = JSON.parse(readFileSync(join(root, 'web/bundles.generated.json'), 'utf8')) as Record<string, string>;
    const now = await AssetCatalog.files(root);
    const stale = Object.keys({ ...kept, ...now }).filter(f => kept[f] !== now[f]);
    expect(stale, 'run `bun run web:build` to write the bundle again').toEqual([]);
  });
});
