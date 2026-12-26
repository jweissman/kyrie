import { afterEach, describe, expect, it, spyOn } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GeneratedText } from '../../scripts/quality/generated-text';
import { Quality } from '../../scripts/quality/quality';
import { SiteSnapshots } from '../../scripts/site-snapshots';
import { type Module, ModuleSource, ParseCache } from 'kyr-lang';
import { HeadDrafts } from '../../src/campaign/head-drafts';
import { HeadsFile } from '../../src/campaign/heads-file';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { HeadsMade } from '../../src/cli/heads-made';
import { AdventureHeads } from '../../src/world/adventure-heads';
import { Provinces } from '../../src/world/provinces';
import type { Region } from '../../src/world/region-writer';

// The adventures' heads are made before anything that would draw a world without them (HeadsMade, OR-9541). The
// nightly's quality job asked for the worlds made ahead in a checkout where nothing had made them, and stopped there.
describe('the adventures\' heads, before the worlds that need them', () => {
  const dirs: string[] = [], spies: { mockRestore(): void }[] = [];
  const empty = () => { const d = mkdtempSync(join(tmpdir(), 'kyrie-heads-')); dirs.push(d); return d; };
  const asked = (order: string[]) => {
    spies.push(spyOn(HeadsMade, 'sure').mockImplementation(async () => {
      await Promise.resolve();
      order.push('heads');
    }));
  };
  afterEach(() => {
    for (const s of spies.splice(0)) { s.mockRestore(); }
    for (const d of dirs.splice(0)) { rmSync(d, { recursive: true, force: true }); }
  });
  it('are asked for before the first world made ahead for the site', async () => {
    const order: string[] = [];
    asked(order);
    spies.push(spyOn(Bun, 'spawnSync').mockImplementation(((cmd: string[]) => {
      order.push(cmd[3]!);
      return { exitCode: 1 };
    }) as unknown as typeof Bun.spawnSync));
    expect(await SiteSnapshots.main([empty(), '--seeds', 'kite'])).toBe(1);
    expect(order).toEqual(['heads', 'one']);
  });
  it('are asked for before the experience gate reads anything', async () => {
    const order: string[] = [];
    asked(order);
    spies.push(spyOn(GeneratedText, 'read').mockImplementation(async () => {
      await Promise.resolve();
      order.push('text');
      return { value: 0, note: '' };
    }));
    await Quality.read(['text']);
    expect(order).toEqual(['heads', 'text']);
  });
  it('are made once for a tree, and a failure to make them is said', async () => {
    const root = empty(), made: string[] = [];
    let exited = 0;
    spies.push(spyOn(Bun, 'spawn').mockImplementation(((cmd: string[]) => {
      made.push(cmd[1]!);
      if (!exited) { new HeadsFile(root).write('{}'); }
      return { exited: Promise.resolve(exited) };
    }) as unknown as typeof Bun.spawn));
    exited = 1;
    await expect(HeadsMade.sure(root)).rejects.toThrow('heads were not made');
    exited = 0;
    await HeadsMade.sure(root);
    await HeadsMade.sure(root);
    expect(made).toEqual([1, 2].map(() => join(root, 'scripts/heads-build.ts')));
  });
  // Kept between processes by the adventure's words alone, a head written as its Kyr (the differential harness's way)
  // had been handed to a world whose files are written as values, and the other way about.
  it('are kept apart as they are written: as values, and as their Kyr', async () => {
    const kept = new Map<string, unknown>(), was = ParseCache.store, { built } = HeadDrafts;
    const country = Provinces.country('longman');
    spies.push(spyOn(AdventureHeads, 'files').mockImplementation(base => Promise.resolve({ bundle: '', read: [],
      files: { [base.resolve(`data/adventures/${country.bundle}`).replace(/[^/]*$/, 'head/it.kyr')]:
        ModuleSource.mode } })));
    const drawn = async (asText: boolean) => {
      const files: Record<string, string> = {};
      ModuleSource.asText = asText;
      await AdventureHeads.drawn(NodeBundleSource.shared, { provinces: [{ country: country.id }] } as Region, files);
      return Object.values(files);
    };
    try {
      delete HeadDrafts.built;
      ParseCache.store = { get: key => kept.get(key) as Module | undefined, set: (key, m) => { kept.set(key, m); } };
      expect([await drawn(false), await drawn(true), await drawn(false)]).toEqual([['lines'], ['text'], ['lines']]);
      // Of the heads alone: a text read beside them is kept in the store too, where no other file has read it yet.
      expect([...kept.keys()].filter(k => k.startsWith('\u0006head:')).length).toBe(2);
    } finally {
      ModuleSource.asText = false; ParseCache.store = was; if (built) { HeadDrafts.built = built; }
    }
  });
});
