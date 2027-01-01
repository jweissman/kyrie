import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { HallDangers } from '../../web/arenas/hall/hall-dangers';
import { HallFalls } from '../../web/arenas/hall/hall-falls';
import { HallPoses } from '../../web/arenas/hall/hall-poses';
import type { Rat } from '../../web/arenas/hall/hall-rats';
import { KeptPoses } from '../../web/effects/kept-poses';
import type { GlCard, Target } from '../../web/effects/gl-card';
import { Both } from '../support/arena-both';

// A hundred foes at once are laid as pictures that the card has already, and not drawn by hand in every frame
// (OR-14296).
describe('the few ways that a foe is drawn in', () => {
  const was = globalThis.document;
  const canvas = { width: 0, height: 0, getContext: (): unknown => Both.any({ canvas,
    getImageData: (_x: number, _y: number, width: number, height: number) =>
      ({ width, height, data: new Uint8ClampedArray(width * height * 4).fill(255) }) }) };
  beforeAll(() => { Object.assign(globalThis, { document: { createElement: () => canvas } }); });
  afterAll(() => { Object.assign(globalThis, { document: was }); });
  const one = (more: Partial<Rat> = {}): Rat => ({ kind: 'slinger', was: [3, 4], at: [3, 4], since: 0, facing: 0.1,
    gone: 0, stood: 0, ...more });
  test('are as few as its ways to face and the parts of its step, however far it has gone', () => {
    const keys = Array.from({ length: 4000 }, (_, i) =>
      HallPoses.nearest(one({ facing: i * 0.37 - 200, gone: i * 0.13 })).key);
    expect(new Set(keys).size).toBe(16 * 8);
    // Where it stands is no part of it; a step taken on the spot is none.
    expect(HallPoses.nearest(one({ was: [9, 9], at: [9, 9] })).key).toBe(HallPoses.nearest(one()).key);
    expect(HallPoses.nearest(one({ stood: 900, gone: 0.4 })).key).toBe(HallPoses.nearest(one({ stood: 900 })).key);
  });
  test('show what it is about to do, and where', () => {
    const ogre = (x: number, since: number): Rat => one({ kind: 'ogre', raised: { at: [x, 4], wide: 1, since, up: 600 } });
    const [right, left] = [HallPoses.nearest(ogre(9, 400)), HallPoses.nearest(ogre(-9, 400))];
    expect(right.key).not.toBe(left.key);
    expect([right.rat.raised!.at[0], left.rat.raised!.at[0]]).toEqual([1, -1]);
    // Once it is up it is the same drawing for as long as it is held there.
    expect(HallPoses.nearest(ogre(9, 900)).key).toBe(right.key);
  });
  test('are each drawn once, until there is no room for one more', () => {
    const sent: number[] = [], card = Both.any({ gl: Both.any({ texSubImage2D: (...told: number[]) => {
      sent.push(told[2]!); } }) }) as GlCard, kept = new KeptPoses(card);
    kept.onto({} as Target);
    const drawing = (): { wide: number; tall: number; feet: [number, number]; draw(): void } =>
      ({ wide: 600, tall: 1500, feet: [300, 1400], draw: () => undefined });
    const all = ['a', 'b', 'a', 'c', 'd', 'e', 'f', 'b', 'g'].map(key => kept.slot(key, drawing));
    expect(sent.length).toBe(6);
    // Beside what is made anew for every frame, and never over it.
    expect(Math.min(...sent)).toBeGreaterThan(KeptPoses.room.left);
    expect([all[2], all[7]]).toEqual([all[0], all[1]]);
    expect(all[8]).toBeUndefined();
    // No more than three in a frame: one more of somebody who has been drawn is their last one for that while.
    kept.clear();
    kept.onto({} as Target);
    const [first, , , late, other] = [['ogre', 'a'], ['rat', 'b'], ['rat', 'c'], ['ogre', 'd'], ['new', 'e']]
      .map(([who, key]) => kept.of(who!, key!, drawing));
    expect(late).toBe(first);
    expect(other).not.toBe(first);
  });
  test('are thrown by a blow and come back, and by their last one further, and then are gone', () => {
    const struck = (since: number, dead?: number): Rat => one({ struck: { since, way: [1, 0], hard: 1, share: 1,
      with: 'melee', kills: false, last: false }, ...dead !== undefined && { dead } });
    const out = [0, 90, 340, 900].map(since => HallFalls.at(struck(since), false)[0] - 3);
    // Held for a frame or two before they go.
    expect([out[0], out[1]! > 0.2, out[2]! < 0.12, out[3]]).toEqual([0, true, true, 0]);
    expect(HallFalls.at(struck(900, 900), false)[0] - 3).toBeGreaterThan(out[1]!);
    // Ash in their own shape, which has crumbled away three seconds after.
    const burnt = [0, 400, 1700, 3000].map(dead => Math.round(HallFalls.burnt(struck(dead, dead)) * 10));
    expect(burnt).toEqual([0, 0, 5, 10]);
    // For whoever asks for less motion it is where it stood, no paler, and nothing shakes.
    expect([HallFalls.at(struck(90), true), HallFalls.pale(struck(20), true)]).toEqual([[3, 4], 0]);
    const ogre = one({ kind: 'ogre', smote: { at: [3, 4], wide: 1, since: 40, up: 600 } }), all = new Map([[1, ogre]]);
    expect([HallFalls.shakes(all, [3, 4], true), HallFalls.shakes(all, [30, 4], false)]).toEqual([[0, 0], [0, 0]]);
    expect(Math.hypot(...HallFalls.shakes(all, [3, 4], false))).toBeGreaterThan(1);
  });
  test('tell where a club shall fall, and when: a ring is as wide as the blow as it comes', () => {
    const ring = (since: number): number => {
      const all = new Map([[1, one({ kind: 'ogre', raised: { at: [9, 9], wide: 1.25, since, up: 600 } })]]);
      const { long, size } = HallDangers.marks(all, false).find(m => m.shape === 'hoop')!;
      return long! * size;
    };
    expect([ring(0) > ring(500), ring(500) > ring(1000)]).toEqual([true, true]);
    expect(ring(1000)).toBeCloseTo(1.25);
  });
});
