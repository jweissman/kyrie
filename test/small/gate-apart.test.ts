import { afterEach, beforeEach, describe, expect, it, spyOn } from 'bun:test';
import { Quality } from '../../scripts/quality/quality';
import { QualityBands } from '../../scripts/quality/bands';
import { HeadsMade } from '../../src/cli/heads-made';

// The gate's censuses are read in a process apart from what it times (OR-13624): held in one, the lives of both had
// come to eight GB, and the heap's snapshot, taken last, brought the engine down before a reading was printed.
describe('the gate\'s censuses, read apart', () => {
  let spawned: ReturnType<typeof spyOn<typeof Bun, 'spawnSync'>>;
  // The adventures' heads are not made here, though the engine's source has changed since they were (they had been, at
  // ten seconds and more, and the spec ran out of time in any tree with an edit of it).
  let heads: ReturnType<typeof spyOn<typeof HeadsMade, 'sure'>>;
  beforeEach(() => {
    spawned = spyOn(Bun, 'spawnSync');
    heads = spyOn(HeadsMade, 'sure').mockImplementation(() => Promise.resolve());
  });
  afterEach(() => { spawned.mockRestore(); heads.mockRestore(); });
  const answers = (text: string, exitCode = 0) => {
    spawned.mockImplementation((() => ({ exitCode, stdout: Buffer.from(text) })) as unknown as typeof Bun.spawnSync);
  };
  it('times nothing there', () => {
    expect(Quality.censused.filter(m => QualityBands.timed.has(m))).toEqual([]);
    expect(Quality.censused).toContain('breaches');
  });
  it('asks one process for those wanted, and takes what it read', async () => {
    answers('a line of the census\n{"words":{"value":12,"note":"a note"}}\n');
    expect(await Quality.read(['words'])).toEqual({ words: { value: 12, note: 'a note' } });
    expect(spawned.mock.calls.map(c => (c[0] as unknown as string[]).at(-1))).toEqual(['--counted=words']);
  });
  it('fails loudly where that process does, and starts none where no census is wanted', async () => {
    answers('', 134);
    await expect(Quality.read(['told'])).rejects.toThrow('the censuses failed (134): told');
    spawned.mockClear();
    await Quality.read([]);
    expect(spawned.mock.calls.length).toBe(0);
  });
});
