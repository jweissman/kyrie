import { describe, expect, it } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { AssetCatalog } from '../../src/cli/asset-catalog';
import { FreshCopy } from '../support/fresh-copy';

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
  // A rebase had left it behind, and every life begun on the page's engine failed for a rule main had (1 January).
  it('is stale once anything it copies is written, added or taken away, and by nothing else', () => {
    const root = mkdtempSync(join(tmpdir(), 'fresh-copy-')), at = (path: string, time: number) => utimesSync(join(root, path), time, time);
    for (const dir of ['web', 'data/rules', 'data/catalog']) { mkdirSync(join(root, dir), { recursive: true }); }
    const files = ['data/rules/core.kyr', 'data/rules/notes.md', 'data/catalog/items.json', FreshCopy.file];
    for (const file of files) { writeFileSync(join(root, file), '{}'); }
    const settle = () => { for (const p of ['data/rules', 'data/catalog', 'data', ...files]) { at(p, 100); } at(FreshCopy.file, 200); };
    const after = (act: () => void) => { settle(); act(); return FreshCopy.stale(root); };
    expect([() => undefined, () => at('data/rules/notes.md', 300), () => at('data/catalog/items.json', 300)].map(after))
      .toEqual([false, false, false]);
    expect([() => at('data/rules/core.kyr', 300), () => rmSync(join(root, 'data/rules/core.kyr'))].map(after))
      .toEqual([true, true]);
  });
});
