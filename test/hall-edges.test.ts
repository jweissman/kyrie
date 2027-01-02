import { describe, expect, test } from 'bun:test';
import { ArenaBook } from '../scripts/arenas/arena-book';
import { HallBands } from '../src/survival/hall-bands';
import { HallCast } from '../src/survival/hall-cast';
import { HallCrowd } from '../src/survival/hall-crowd';
import { HallDraws } from '../src/survival/hall-draws';
import { HallTide } from '../src/survival/hall-tide';
import type { Body, FoeKind, Place } from '../src/survival/hall-types';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { ArenaLens } from '../web/arenas/arena-lens';
import { HallRats } from '../web/arenas/hall/hall-rats';
import { HallRoom } from '../web/arenas/hall/hall-room';
import { SolidPlaces } from '../web/solids/solid-places';

// At the ends of a small place, as the quay is (OR-14437).
const sheet = (k: string): ReturnType<typeof ArenaSheets.sheet> => ArenaSheets.sheet(ArenaBook.all.laid(k, 'one'));
const { seen, at: [left], of } = sheet('harbour-bay').storeyed!.solids!;
const lens = new ArenaLens(), size: [number, number] = [1622, 1138];
lens.given(size, 67);

describe('the view at either end of the quay', () => {
  const along = Array.from({ length: 441 }, (_, i): Place => [1 + i / 20, 10.5]);
  test('stops at the edge of what there is to see, and whoever plays goes on off the middle of it', () => {
    const [from, , wide] = seen!;
    for (const [who, off] of [[along[0]!, -5], [along.at(-1)!, 5]] as const) {
      lens.at = lens.over(who, seen!);
      expect(lens.square([0, 0])[0]).toBeGreaterThanOrEqual(from - 1e-9);
      expect(lens.square(size)[0]).toBeLessThanOrEqual(from + wide + 1e-9);
      expect((who[0] - lens.at[0]) / off).toBeGreaterThan(1);
      // What is pointed at is where it is seen.
      expect(lens.square(lens.view([who[0], 9]))).toEqual([expect.closeTo(who[0]), expect.closeTo(9)]);
    }
  });
  test('goes with them evenly: never faster than they do, never back, and never all at once to a stop', () => {
    const steps = along.slice(1).map((who, i) => lens.over(who, seen!)[0] - lens.over(along[i]!, seen!)[0]);
    for (const [i, by] of steps.entries()) {
      expect(by).toBeWithin(-1e-9, 0.05 + 1e-9);
      expect(Math.abs(by - (steps[i - 1] ?? by))).toBeLessThan(0.002);
    }
    expect(lens.over([11, 10.5], seen!)[0]).toBeCloseTo(11);
  });
  test('has wall and water in all of it, and none of the mist that the place ends in', () => {
    const { lo, hi } = SolidPlaces.of(of)!, [from, , wide] = seen!;
    expect(from).toBeGreaterThanOrEqual(left + lo[0] + 4.2);
    expect(from + wide).toBeLessThanOrEqual(left + hi[0] - 4);
  });
  test('rests over the middle of a place that is no wider than it is', () => {
    expect(lens.over([3, 9], [0, 0, 20, 15])).toEqual([10, 7.5]);
  });
});
test('a press of foes puts none of them over the edge', () => {
  const ground = HallRoom.ground(HallRoom.sheet('harbour-bay', sheet)), you = { at: [12, 12.4] as Place, round: 0.42 };
  const foes = Array.from({ length: 70 }, (_, i): Body => HallCast.foe(i + 1, [8 + i % 10 * 0.8, 10 + i / 10 * 0.35]));
  const crowd = new HallCrowd(ground);
  for (let i = 0; i < 240; i++) { crowd.comes(foes, you, () => you); }
  expect(foes.filter(f => ground.stopped(f.at))).toEqual([]);
});
test('on the quay twice as many come of those who harm from afar, and by the way furthest off', () => {
  const told = HallRoom.sheet('harbour-bay', sheet), none = (): number => 0;
  const quay = HallRoom.floor(told as Parameters<typeof HallRoom.floor>[0]);
  const many = (kind: FoeKind, at: number, throws?: number): number =>
    HallBands.come(at * 30, none, throws).filter(b => b.kind === kind).length;
  expect([many('slinger', 30), many('slinger', 30, quay.throws), many('goblin', 75, quay.throws)]).toEqual([1, 2, 6]);
  const tide = new HallTide(new HallDraws('one'), HallRoom.ground(quay), quay), [east, west] = quay.doors;
  expect([3, 21].map(x => tide.place([x, 11], [14, 10], 0.25, 'far').at)).toEqual([east!, west!]);
});
test('one who is dead before they were ever told of is seen dead, and is gone in a while', () => {
  const rats = new HallRats(), foe = HallCast.foe(7, [3, 3]);
  rats.told(new Float32Array([...HallRats.telling({ ...foe, fighter: { ...foe.fighter, hp: 0 } }),
    ...HallRats.telling(HallCast.foe(8, [5, 3]))]));
  expect([7, 8].map(n => rats.all.get(n)!.dead)).toEqual([0, undefined]);
  for (let i = 0; i < 70; i++) { rats.on(100); }
  expect([...rats.all.keys()]).toEqual([8]);
});
