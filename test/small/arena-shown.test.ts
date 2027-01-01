import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { ArenaLens } from '../../web/arenas/arena-lens';
import type { Frame } from '../../web/arenas/arena-painter';
import { ArenaPlain } from '../../web/arenas/arena-plain';
import type { GlCard } from '../../web/effects/gl-card';
import { HallThings } from '../../web/effects/hall-things';
import { Both } from '../support/arena-both';

// Whatever stands loose in an arena is given to either painter, and each draws all of it (OR-14180): nothing is there
// under the one and gone under the other. Nothing is seen of it here: what a canvas
// and the card are asked for is kept.
describe('what stands loose in an arena', () => {
  const was = { Image: globalThis.Image, bitmap: globalThis.createImageBitmap, document: globalThis.document,
    css: globalThis.getComputedStyle }, drawn: unknown[] = [];
  beforeAll(() => {
    const canvas = { getContext: () => Both.any({ drawImage: (p: unknown) => { drawn.push(p); } }) };
    Object.assign(globalThis, { Image: class { decode = async () => Promise.resolve(); },
      createImageBitmap: (image: { src: string }) => Promise.resolve({ of: image.src, width: 4, height: 8 }),
      document: { createElement: () => canvas }, getComputedStyle: () => ({ getPropertyValue: () => '' }) });
  });
  afterAll(() => { Object.assign(globalThis, { Image: was.Image, createImageBitmap: was.bitmap, document: was.document,
    getComputedStyle: was.css }); });
  test('is a crystal on its stand, its light over it where it is awake, and all of it for either painter', async () => {
    const things = await Both.things(), keys = things.map(t => t.key);
    expect(keys).toEqual(['barrel', 'spire', 'spire-lit', 'fan']);
    const view = new ArenaLens(true);
    view.of([0, 0, 30, 20], [300, 200]);
    drawn.length = 0;
    new ArenaPlain().paint({ view, points: 1, arena: { pointed: [] }, canvas: [300, 200], tiles: [], over: [],
      rings: [], holes: [], things, who: [] } as unknown as Frame);
    // Each of them, and its shadow before it.
    expect(drawn.map(p => (p as { of: string }).of)).toEqual([...keys, ...keys].map(k => `made/${k}`));
    const given = new Set<string>(), sent: number[] = [];
    const card = Both.any({ canvas: { width: 300, height: 200 },
      draw: (all: Float32Array) => { sent.push(all.length / 120); } });
    const hall = new HallThings(card as GlCard, undefined as never, key => { given.add(key); return {}; });
    hall.things(things, { view: { x: 0, y: 0, scale: 10, wide: 300, tall: 200 }, deep: () => 0 } as never);
    expect([[...given], sent]).toEqual([keys, [keys.length]]);
  });
});
