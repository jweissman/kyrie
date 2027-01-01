import { describe, expect, test } from 'bun:test';
import type { Point } from 'kyr-cartographer';
import { HallFlights } from '../../web/arenas/hall/hall-flights';
import { HallShield } from '../../web/arenas/hall/hall-shield';
import type { Piece } from '../../web/effects/spells/piece';
import { Ward, type Warding } from '../../web/effects/spells/ward';
import { WardShape } from '../../web/effects/spells/ward-shape';

// A shield of force about whoever plays, by frames (OR-14335): it is there from the blow that it takes.
class Before {
  readonly shield = new HallShield();
  ways: number[] = [];
  static readonly at: Point = [0, 0];
  // A blow from a place, which the pane on that side takes, or one that stands already.
  struck(from: Point, way = Math.atan2(from[1], from[0])): this {
    this.shield.told({ kind: 'turned', who: 'rat-1', from, pane: 0, way, until: 99 }, Before.at);
    this.ways = [way];
    return this;
  }
  // So many frames of a sixtieth of a second, and what is seen after each.
  on(frames: number): (Warding | undefined)[] {
    return Array.from({ length: frames }, () => {
      this.shield.on(1000 / 60, this.ways);
      return this.shield.shown(Before.at, false)[0];
    });
  }
}
const pane = (one: Warding): Piece => Ward.at(one).among.find(p => p.of === 'wardBody')!;

describe('a shield of force', () => {
  test('is not there till a blow comes, and stands whole on that side within a tenth of a second', () => {
    const before = new Before();
    expect(before.on(30).filter(Boolean)).toEqual([]);
    const all = before.struck([-3, 0]).on(6);
    expect([all[0]!.rises > 0, all.at(-1)!.rises, all.at(-1)!.off[0]]).toEqual([true, 1, -1]);
    expect([all[0]!.rungs.length, all[0]!.worn]).toEqual([1, 0]);
  });
  test('has a place of its own before or behind them, never in them nor edge on to the eye', () => {
    for (const [from, down] of [[[0, 3], 1], [[0, -3], -1], [[3, 2], 1], [[-3, -2], -1], [[3, 0], 1]] as const) {
      const one = new Before().struck([...from]).on(6).at(-1)!, { row, at: [x, y] } = pane(one);
      expect(Math.sign(row ?? y) * down).toBeGreaterThanOrEqual(0);
      expect(Math.hypot(x, y)).toBeWithin(0.35, WardShape.off + 1e-6);
      // One behind them has its foot on the floor there, and is not seen over their head.
      if (down < 0) { expect(Ward.up(one) + WardShape.is.high - WardShape.is.foot).toBeLessThan(0.14); }
      expect(one.faces[1] * down).toBeGreaterThan(0.35);
    }
  });
  test('drops at once after a blow or two, and bursts at its end after more, more cracked with each', () => {
    for (const blows of [1, 2, 3, 4]) {
      const before = new Before(), worn: number[] = [];
      for (let i = 0; i < blows; i++) { worn.push(before.struck([0, 2]).on(12).at(-1)!.worn); }
      expect(worn).toEqual([...worn].sort((a, b) => a - b));
      expect(new Set(worn).size).toBe(blows);
      before.ways = [];
      const gone = before.on(90), last = gone.findIndex(one => !one);
      expect([blows, gone.some(one => one?.broke !== undefined), last > 0]).toEqual([blows, blows > 2, true]);
      if (blows < 3) { expect(last).toBeLessThan(12); }
    }
  });
  test('rings where the blow was, and they are pushed back from it a hair', () => {
    const before = new Before().struck([3, 0]), [x, y] = before.shield.pushed;
    expect([x < -0.02, x > -0.15, Math.abs(y) < 1e-9]).toEqual([true, true, true]);
    before.on(40);
    expect(Math.hypot(...before.shield.pushed)).toBeLessThan(0.002);
    const sides = [[2, 2], [2, -2]].map(from => before.struck(from as [number, number], 0).on(1)[0]!.rungs[0]!.at[0]);
    expect(Math.sign(sides[0]!)).not.toBe(Math.sign(sides[1]!));
  });
  // Nothing flashes (test/small/no-flash).
  test('throws a light that comes up over more than one frame, however many blows there are', () => {
    const before = new Before(), bright = (one?: Warding): number => one ? Ward.at(one).lights[0]?.bright ?? 0 : 0;
    let was = 0;
    for (let i = 0; i < 120; i++) {
      if (i % 20 === 0) { before.struck([0, 2]); }
      const now = bright(before.on(1)[0]);
      expect(Math.abs(now - was)).toBeLessThan(0.16);
      was = now;
    }
  });
  test('has nothing go to and fro for whoever would have that', () => {
    const before = new Before().struck([0, 2]);
    before.on(8);
    const [still] = before.shield.shown(Before.at, true);
    expect([still!.rungs, still!.rises, still!.broke]).toEqual([[], 1, undefined]);
  });
  test('sends off an arrow that would have met them, to lie on the floor; one it does not take stays in them', () => {
    for (const taken of [true, false]) {
      const stones = new HallFlights(), way: Point = [1, 0], who = 'archer-1';
      stones.told({ kind: 'throws', who, stone: 1, what: 'arrow', at: [-4, 0], way, far: 4 });
      if (taken) { stones.told({ kind: 'turned', who, from: [-4, 0], pane: 0, way: Math.PI, until: 9 }); }
      stones.told({ kind: 'breaks', stone: 1, at: [0, 0], in: taken ? 'floor' : 'body' });
      for (let i = 0; i < 90; i++) { stones.on(1000 / 60); }
      const [down] = stones.down;
      expect([down?.in, stones.down.length]).toEqual([taken ? 'floor' : 'body', 1]);
      if (taken) { expect(Math.hypot(...down!.at)).toBeWithin(0.6, 2); }
    }
  });
});
