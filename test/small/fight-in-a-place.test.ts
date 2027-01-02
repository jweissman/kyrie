import { expect, test } from 'bun:test';
import type { Point } from 'kyr-cartographer';
import { HallBehind } from '../../web/arenas/hall/hall-behind';
import { HallRoom } from '../../web/arenas/hall/hall-room';
import type { Effect } from '../../web/effects/effect-types';
import { FireParts } from '../../web/effects/spells/fire-parts';
import { Flame } from '../../web/effects/spells/flame';
import { SolidGlows } from '../../web/solids/solid-glows';

// A fight is had in any place that is walked, as it stands (DR-772, OR-14437).
const place = { wide: 20, tall: 12, fine: 4, step: [20 * 12 * 16, 0], start: { at: [3, 3] as Point },
  spawns: [{ id: 'steps', at: [3, 9] as Point, facing: 0 as const, through: [4, 9, 2, 1] as const,
    steps: { at: [4, 8, 3, 2] as const, side: 0 as const }, to: { arena: 'above', way: 'steps' } }],
  loose: [{ name: 'urn', kind: 'urn', at: [10, 4] as Point, turn: 0, foot: 0.4, high: 0.7, of: 'clay', weight: 20 }],
  stands: [{ id: 'by_the_well', at: [14, 4] as Point, facing: 0 as const }, { id: 'empty', at: [17, 4] as Point, facing: 0 as const }],
  people: [{ id: 'somebody', stand: 'by_the_well', looks: ['dame', 0] as const, name: 'Somebody', note: '' }] };
type Told = Parameters<typeof HallRoom.told>[0];
const stood = (of: object, at: Point): number => {
  const [x, y] = HallRoom.ground(HallRoom.told(of as Told)).stood(at);
  return Math.hypot(x - at[0], y - at[1]);
};
test('whoever stands in a place, what is loose there and its stairs are gone round by a fight; an empty stand is not', () => {
  const built = { ...place, storeyed: {} };
  for (const at of [[10.3, 4], [14.2, 4], [5.5, 9]] as const) { expect(stood(built, at)).toBeGreaterThan(0.1); }
  expect(stood(built, [17, 4])).toBe(0);
});
test('in the hall, whose things its rules know nothing of, all is as it was', () => {
  for (const at of [[10.3, 4], [14.2, 4], [5.5, 9]] as const) { expect(stood(place, at)).toBe(0); }
});
test('past an edge nobody stands or is waited for, a bolt goes on, and it is known how deep it is there', () => {
  const room = HallRoom.told({ ...place, storeyed: {}, brinks: [{ at: [0, 9, 20, 2], deep: 2 }] } as unknown as Told);
  const ground = HallRoom.ground(room);
  // And what lies beyond it is come to by nobody.
  for (const at of [[3, 9.6], [3, 11.5]] as const) { expect(ground.stopped(at)).toBe(true); }
  expect(ground.stopped([3, 7])).toBe(false);
  expect(ground.clear([8, 8], [8, 10.5])).toBe(true);
  const deep = ([[8, 8], [8, 9.5], [8, 11.5]] as const).map(at => ground.deep?.(at));
  expect(deep).toEqual([undefined, 2, undefined]);
});
const told = { from: [2, 1], about: [5, 5], up: 3 } as const;
const light = (key: string, bright: number, at: Point = [7, 6]): Effect =>
  ({ key, at, substance: 'fire', shape: 'none', size: 1, reach: 4, bright });
test('solids are lit by the eight strongest lights of a fight, where the place has its own first square', () => {
  const all = SolidGlows.of(Array.from({ length: 12 }, (_, i) => light(`fire-${i}`, i)), told);
  expect(all).toHaveLength(64);
  expect(all.slice(0, 4)).toEqual([5, 5, 3.6, 4]);
  const reds = Array.from({ length: 8 }, (_, i) => all[i * 8 + 4]!);
  expect(reds).toEqual([11, 10, 9, 8, 7, 6, 5, 4]);
});
test('with no light in it there is none, and by day one is stronger, or the sun would hide it', () => {
  expect(SolidGlows.of([], told)).toEqual(SolidGlows.none);
  const [night, day] = [false, true].map(d => SolidGlows.of([light('fire', 1)], { ...told, day: d })[4]!);
  expect(day!).toBeGreaterThan(night! * 2);
});
test('no fire burns within what stands there, and what burns behind it or at its side is behind its top', () => {
  // A trough, four squares wide and one deep.
  const stopped = ([x, y]: Point): boolean => x >= 10 && x < 14 && y >= 5 && y < 6;
  const burns = (at: Point): readonly { row?: number }[] => HallBehind.of({ ...FireParts.nothing,
    among: [Flame.at('one', { at, up: 0 }, { wide: 0.3, high: 0.5, t: 1 })] }, stopped).among;
  expect(burns([12, 5.5])).toEqual([]);
  for (const at of [[12, 4.8], [9.8, 5.5]] as const) { expect(burns(at)[0]!.row!).toBeLessThan(4.8); }
  for (const at of [[12, 6.2], [20, 5.5]] as const) { expect(burns(at)[0]!.row!).toBeGreaterThan(at[1]); }
});
