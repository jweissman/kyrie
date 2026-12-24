import { afterEach, describe, expect, it, spyOn } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GeneratedText } from '../../scripts/quality/generated-text';
import { Quality } from '../../scripts/quality/quality';
import { SiteSnapshots } from '../../scripts/site-snapshots';
import type { BundleSource } from '../../src/campaign/bundle-source';
import { HeadDrafts, type HeadPart } from '../../src/campaign/head-drafts';
import { HeadsFile } from '../../src/campaign/heads-file';
import { HeadsText } from '../../src/campaign/heads-text';
import { HeadsMade } from '../../src/cli/heads-made';
import { Content } from '../../src/content';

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
  // OR-10827: read again as they were joined, in a tree a spec beside it had written into meanwhile, they were refused,
  // and the start asked for the whole of an adventure in a head's place.
  it('are joined to a world as it was told they were, though the tree has changed since', async () => {
    const lists = { kinds: [], entities: [], relations: [], measures: [], queries: [], initial: [] };
    const part = { lists, actors: [], creatures: [], record: { id: 'moor', seed: '["made","moor"]' }, imports: [],
      roles: [] } as unknown as HeadPart;
    const { built } = HeadDrafts, kept = [HeadsText.of({ moor: part })];
    HeadDrafts.built = { read: () => kept.shift() };
    try {
      expect([...HeadDrafts.ahead()]).toEqual(['moor']);
      const none = new Proxy({}, { get: () => { throw new Error('a file was asked for'); } }) as BundleSource;
      const draft = await HeadDrafts.of([{ id: 'moor', bundle: 'moor/module.json', head: true }], { seed: 'kite',
        module: { entities: [] } as never, installed: [], vocabulary: Content.vocabulary() }, none);
      expect(draft.heads?.map(h => [h.id, h.seed])).toEqual([['moor', '["kite","moor"]']]);
    } finally { if (built) { HeadDrafts.built = built; } else { delete HeadDrafts.built; } }
  });
});
