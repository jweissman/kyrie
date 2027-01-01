import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from 'bun:test';
import { ArenaLens } from '../web/arenas/arena-lens';
import { ArenaOver } from '../web/arenas/arena-over';
import type { ArenaPainter } from '../web/arenas/arena-painter';
import { ArenaTiles } from '../web/arenas/arena-tiles';
import type { Arena } from '../web/arenas/arena-types';

// A picture, as far as one that only hands it on can tell.
class Bitmap { width = 10; height = 10; close(): void { /* nothing is held */ } }

// What hangs over the floor of an arena and is one picture, as an arch is (OR-14201).
describe('an arch over the floor', () => {
  const box = [0, 0, 40, 40] as const, size = [400, 400] as const;
  const arena = { kind: 'court', box, picture: { units: [12, 24, 48], tile: 480, over: 2 }, overhead: [{ of: 'arch',
    beneath: [[10, 10], [20, 10], [20, 14], [10, 14]],
    piece: { box: [9, 6, 12, 8], path: '/arch-0', units: [12, 24, 48] } }] } as unknown as Arena;
  const was = globalThis.ImageBitmap, asked: string[] = [];
  let missing = '', over: ArenaOver, lens: ArenaLens, now = 0;
  beforeEach(async () => {
    const clock = spyOn(performance, 'now'), pictures = spyOn(ArenaTiles, 'unpacked');
    globalThis.ImageBitmap = Bitmap as unknown as typeof ImageBitmap;
    asked.length = 0; missing = ''; now = 0;
    clock.mockImplementation(() => now);
    pictures.mockImplementation(async from => {
      asked.push(from);
      if (from === missing) { throw new Error('gone'); }
      return new Bitmap() as unknown as ImageBitmap;
    });
    lens = new ArenaLens(true); lens.of([...box], [...size]);
    over = new ArenaOver(arena, { ceiling: 1e6, painter: {} as ArenaPainter, wake: () => undefined, room: () => true,
      wait: async () => undefined });
    await over.ready();
  });
  afterEach(() => { globalThis.ImageBitmap = was; mock.restore(); });
  const seen = (by: [number, number][] = [], ms = 16) => over.laid({ lens, size, points: 1 }, by, ms).tiles;
  const near = (at: [number, number]): void => { [lens.scale, lens.at] = [24, at]; };
  const settled = async (): Promise<void> => { seen(); await Bun.sleep(0); seen(); now += ArenaTiles.slow; };
  it('is there at its smallest size from the first, drawn where it lies', () => {
    expect(seen()).toMatchObject([{ key: 'court/arch-0/12', at: [9, 6, 12, 8], part: 1 }]);
    expect(asked).toEqual(['made/court/arch-0/12.webp']);
  });
  it('comes in at a larger size over the smaller as it is come near to, and is then drawn once', async () => {
    near([15, 12]); seen(); await Bun.sleep(0);
    expect(seen().map(t => [t.key, t.part])).toEqual([['court/arch-0/12', 1], ['court/arch-0/24', 0]]);
    now += ArenaTiles.slow;
    expect(seen().map(t => [t.key, t.part])).toEqual([['court/arch-0/24', 1]]);
  });
  it('is not drawn out of view, and only its smallest size is kept', async () => {
    near([15, 12]); await settled();
    expect(over.bytes).toBe(800);
    near([35, 35]);
    expect(seen()).toEqual([]);
    expect(over.bytes).toBe(400);
  });
  it('stays as it is where a larger size does not come, and that is not asked for again', async () => {
    missing = 'made/court/arch-0/24.webp'; near([15, 12]);
    await settled(); await settled(); await settled();
    expect(seen().map(t => t.key)).toEqual(['court/arch-0/48']);
    expect(asked.filter(a => a === missing)).toHaveLength(1);
  });
  it('thins while somebody is beneath it, and closes when they have gone', () => {
    expect(seen([[15, 12]], 1000)[0]!.part).toBeCloseTo(0.16);
    expect(seen([[15, 20]], 1000)[0]!.part).toBe(1);
  });
  it('lies on a floor that asks for none of the tiles that nothing is on', async () => {
    asked.length = 0;
    const bare = { ...arena, picture: { ...arena.picture, tile: 240, tiles: ['12/0-0', '12/1-1'] } };
    const how = { ceiling: 1e6, painter: {} as ArenaPainter, wake: () => undefined, room: () => true,
      wait: async () => undefined };
    await new ArenaTiles(bare, how).ready();
    expect(asked).toEqual(['made/court/12/0-0.webp', 'made/court/12/1-1.webp']);
  });
});
