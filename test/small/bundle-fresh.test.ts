import { describe, expect, it } from 'bun:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { AssetCatalog } from '../../src/cli/asset-catalog';

// The page's bundle as data/ says it, in the push lane (30 November: main went red after a landing changed
// data/rules and its rebase left web/bundles.generated.json behind; test/repository holds the same, in CI's suite).
describe('the page\'s bundle', () => {
  it('holds what data/ says, as the build writes it', async () => {
    const root = resolve(import.meta.dir, '../..');
    await AssetCatalog.write(root);
    const kept = JSON.parse(readFileSync(join(root, 'web/bundles.generated.json'), 'utf8')) as Record<string, string>;
    expect(kept['data/rules/core.kyr']).toBe(readFileSync(join(root, 'data/rules/core.kyr'), 'utf8'));
  });
  it('can build concurrently without leaving partial files', async () => {
    const root = resolve(import.meta.dir, '../..');
    await Promise.all([AssetCatalog.write(root), AssetCatalog.write(root)]);
    expect(JSON.parse(readFileSync(join(root, 'web/bundles.generated.json'), 'utf8'))['data/rules/core.kyr'])
      .toBe(readFileSync(join(root, 'data/rules/core.kyr'), 'utf8'));
    expect(readdirSync(join(root, 'web')).filter(file => /^bundles\.generated\.json\..*\.tmp$/.test(file))).toEqual([]);
  });
});
