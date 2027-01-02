import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { ArenaBelow } from '../../web/arenas/arena-below';
import { ArenaLens } from '../../web/arenas/arena-lens';
import type { ArenaPainter, Frame, Stood, Thing } from '../../web/arenas/arena-painter';
import { ArenaPlain } from '../../web/arenas/arena-plain';
import type { Arena } from '../../web/arenas/arena-types';
import { FigureSheet } from '../../web/effects/figure-sheet';
import { GlCard } from '../../web/effects/gl-card';
import { HallThings } from '../../web/effects/hall-things';
import { Both } from '../support/arena-both';

// Whatever stands loose in an arena is given to either painter, and each draws all of it (OR-14180): nothing is there
// under the one and gone under the other. Nothing is seen of it here: what a canvas
// and the card are asked for is kept.
describe('what stands loose in an arena', () => {
  const was = { Image: globalThis.Image, bitmap: globalThis.createImageBitmap, document: globalThis.document,
    css: globalThis.getComputedStyle, fetch: globalThis.fetch, location: globalThis.location }, drawn: unknown[] = [],
    made: unknown[] = [];
  beforeAll(() => {
    const canvas: object = { getContext: (_: string, how?: CanvasRenderingContext2DSettings) => Both.any({ canvas,
      kept: !!how?.willReadFrequently, drawImage: (p: unknown) => { drawn.push(p); } }) };
    Object.assign(globalThis, { Image: class { decode = async () => Promise.resolve(); }, location: { protocol: 'http:' },
      fetch: async (src: string) => Promise.resolve({ ok: true, blob: async () => Promise.resolve({ src }) }),
      createImageBitmap: (image: { src: string }) => Promise.resolve({ of: image.src, width: 4, height: 8 }),
      document: { createElement: () => { made.push(canvas); return canvas; } }, getComputedStyle: () => ({ getPropertyValue: () => '' }) });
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
    const card = Both.any({ canvas: { width: 300, height: 200 }, wide: 300, tall: 200,
      boxes: (all: Float32Array) => { sent.push(all.length / GlCard.box.wide); } });
    const shown = (key: string): WebGLTexture => { given.add(key); return {}; };
    const hall = new HallThings(card as GlCard, undefined as never, undefined as never, shown);
    hall.things(things, { view: { x: 0, y: 0, scale: 10, wide: 300, tall: 200 }, deep: () => 0 } as never);
    expect([[...given], sent]).toEqual([keys, [keys.length]]);
  });
  // OR-14323: an arena whose sheet was older than the page could not be gone into at all.
  test('a floor below that is told in an older way is not shown, and the arena is gone into without it', async () => {
    const older = { path: '/below.webp', unit: 12, strength: 0.78 }, arena = { kind: 'under-the-hall', below: older };
    const below = new ArenaBelow(arena as unknown as Arena, new Set(),
      { painter: { bitmaps: true } as unknown as ArenaPainter, wake: () => undefined });
    await below.ready();
    expect(below.laid()).toEqual([]);
  });
  // A browser keeps on the card whatever it makes of each new shape: a walk's were all let go at once (OR-14214).
  test('is somebody whose steps the card has as one picture, by the plain painter, and no canvas is made for them', () => {
    const view = new ArenaLens(true), on: unknown[] = [], plain = new ArenaPlain();
    view.of([0, 0, 30, 20], [300, 200]);
    const step = (x: number): Stood => ({ id: 'one', at: [5, 5], put: [x, 60.5], unit: 10, tall: 1.4, wide: 0.4,
      draw: (by, put) => { on.push([(by as unknown as { kept: boolean }).kept, ...put]); } });
    const arena = { pointed: [] }, paint = (who: Stood[]) => plain.paint({ view, points: 1, arena, canvas: [300, 200],
      tiles: [], over: [], rings: [], holes: [], things: who, who } as unknown as Frame);
    [drawn.length, made.length] = [0, 0];
    for (const x of [50.25, 51.5, 52.75]) { paint([step(x)]); }
    // Once on the floor itself, as the arena is come into: the card stands over the first of such shapes.
    expect(on.shift()).toEqual([false, 50.25, 60.5]);
    // As far past a whole point there as on the floor, and so as sharp.
    expect(on).toEqual([0.25, 0.5, 0.75].map(part => [true, 13 + part, 20.5]));
    expect([drawn.length, made.length]).toEqual([3, 0]);
    // A crowd is drawn on the floor itself, all of it: the two ways in one frame are the dearest. One of them who comes
    // and goes at the edge of the view does not change the way of it, until they have been gone for a while.
    const crowd = [10, 20, 30, 40, 50].map(step), by = (who: Stood[]) => {
      on.length = 0;
      paint(who);
      return [...new Set(on.map(one => (one as [boolean])[0]))];
    };
    for (let i = 0; i < 6; i++) { expect(by(i % 2 ? crowd.slice(1) : crowd)).toEqual([false]); }
    const after = Array.from({ length: 90 }, () => by(crowd.slice(1))).flat();
    expect([after.indexOf(true) > 50, after.lastIndexOf(false) < after.indexOf(true)]).toEqual([true, true]);
  });
  test('is somebody by the card where it has their body, and else by their own hand', () => {
    const by: string[] = [], card = Both.any({ canvas: { width: 300, height: 200 }, wide: 300, tall: 200,
      gl: Both.any({ getParameter: () => 4 }),
      target: () => ({ wide: 1024, tall: 512, picture: {}, frame: {} }) }) as GlCard;
    const sheet = new FigureSheet(card, { ahead: async () => Promise.resolve(), draws: one => !!one.body,
      stand: () => undefined,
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
      somebody('far', 40, body)], view);
    expect(by).toEqual(['one in the round', 'two in the round', 'rat by hand']);
    expect(all.map(p => p.one.id)).toEqual(['one', 'rat', 'two']);
    // Each has their own room on it.
    expect(new Set(all.map(p => p.from.join())).size).toBe(3);
  });
});
