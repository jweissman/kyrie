import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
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
    const ogre = (x: number, since: number): Rat => one({ kind: 'ogre', raised: { at: [x, 4], wide: 1, since } });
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
      ({ wide: 600, tall: 900, feet: [300, 800], draw: () => undefined });
    const all = ['a', 'b', 'a', 'c', 'd', 'e', 'f', 'b', 'g'].map(key => kept.slot(key, drawing));
    expect(sent.length).toBe(6);
    // Beside what is made anew for every frame, and never over it.
    expect(Math.min(...sent)).toBeGreaterThan(KeptPoses.room.left);
    expect([all[2], all[7]]).toEqual([all[0], all[1]]);
    expect(all[8]).toBeUndefined();
  });
});
