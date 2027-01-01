import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { ArenaLens } from '../../web/arenas/arena-lens';
import type { Frame, Stood, Thing } from '../../web/arenas/arena-painter';
import { ArenaPlain } from '../../web/arenas/arena-plain';
import { FigureSheet } from '../../web/effects/figure-sheet';
import type { GlCard } from '../../web/effects/gl-card';
import { HallThings } from '../../web/effects/hall-things';
import { Both } from '../support/arena-both';

// Whatever stands loose in an arena is given to either painter, and each draws all of it (OR-14180): nothing is there
// under the one and gone under the other. Nothing is seen of it here: what a canvas
// and the card are asked for is kept.
describe('what stands loose in an arena', () => {
  const was = { Image: globalThis.Image, bitmap: globalThis.createImageBitmap, document: globalThis.document,
    css: globalThis.getComputedStyle, fetch: globalThis.fetch, location: globalThis.location }, drawn: unknown[] = [];
  beforeAll(() => {
    const canvas = { getContext: () => Both.any({ drawImage: (p: unknown) => { drawn.push(p); } }) };
    Object.assign(globalThis, { Image: class { decode = async () => Promise.resolve(); }, location: { protocol: 'http:' },
      fetch: async (src: string) => Promise.resolve({ ok: true, blob: async () => Promise.resolve({ src }) }),
      createImageBitmap: (image: { src: string }) => Promise.resolve({ of: image.src, width: 4, height: 8 }),
      document: { createElement: () => canvas }, getComputedStyle: () => ({ getPropertyValue: () => '' }) });
  });
  afterAll(() => { Object.assign(globalThis, { Image: was.Image, createImageBitmap: was.bitmap, document: was.document,
    getComputedStyle: was.css, fetch: was.fetch, location: was.location }); });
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
    const shown = (key: string): WebGLTexture => { given.add(key); return {}; };
    const hall = new HallThings(card as GlCard, undefined as never, undefined as never, shown);
    hall.things(things, { view: { x: 0, y: 0, scale: 10, wide: 300, tall: 200 }, deep: () => 0 } as never);
    expect([[...given], sent]).toEqual([keys, [keys.length]]);
  });
  test('is somebody by the card where it has their body, and else by their own hand', () => {
    const by: string[] = [], card = Both.any({ canvas: { width: 300, height: 200 },
      gl: Both.any({ getParameter: () => 4 }),
      target: () => ({ wide: 1024, tall: 512, picture: {}, frame: {} }) }) as GlCard;
    const sheet = new FigureSheet(card, { ahead: async () => Promise.resolve(), draws: one => !!one.body,
      draw: all => { by.push(...all.map(c => `${c.one.id} in the round`)); } });
    const somebody = (id: string, x: number, body?: Stood['body']): Stood => ({ id, at: [x, 5], put: [x * 20, 100],
      unit: 20, tall: 1.4, wide: 0.4, draw: () => { by.push(`${id} by hand`); }, ...(body && { body }) });
    const body = { of: 'mage', facing: 0, gone: 0, pace: 0 };
    // What lies loose and has a body is somebody too, where the card has that, and else the picture it was.
    const thing = { key: 'rats', at: [4, 5], wide: 0.5, body: { ...body, tall: 0.25 } } as unknown as Thing;
    const view = { x: 10, y: 0, scale: 20, wide: 300, tall: 200 };
    expect(sheet.raised(thing, view)).toMatchObject({ id: 'rats', put: [90, 100], unit: 20, tall: 0.25 });
    expect(new FigureSheet(card).raised(thing, view)).toBe(thing);
    const all = sheet.place([somebody('one', 3, body), somebody('rat', 5), somebody('two', 7, body),
      somebody('far', 40, body)]);
    expect(by).toEqual(['one in the round', 'two in the round', 'rat by hand']);
    expect(all.map(p => p.one.id)).toEqual(['one', 'rat', 'two']);
    // Each has their own room on it.
    expect(new Set(all.map(p => p.from.join())).size).toBe(3);
  });
});
