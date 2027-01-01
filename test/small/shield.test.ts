import { describe, expect, test } from 'bun:test';
import type { Point } from 'kyr-cartographer';
import { HallFlights } from '../../web/arenas/hall/hall-flights';
import { HallShield } from '../../web/arenas/hall/hall-shield';
import type { Piece } from '../../web/effects/spells/piece';
import { Ward, type Warding } from '../../web/effects/spells/ward';
import { WardThrown } from '../../web/effects/spells/ward-thrown';
import { WardShape } from '../../web/effects/spells/ward-shape';

// A shield of force about whoever plays, by frames (OR-14335): it is there from the blow that it takes.
class Before {
  readonly shield = new HallShield();
  ways: number[] = [];
  static readonly at: Point = [0, 0];
  // A blow from a place, which the pane on that side takes, or one that stands already.
  struck(from: Point, way = Math.atan2(from[1], from[0]), covers = 1.35): this {
    this.shield.told({ kind: 'turned', who: 'rat-1', from, pane: 0, way, covers, until: 99 }, Before.at);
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
// So many blows from the right, that are all given back, a tenth of a second apart.
const fed = (blows: number): Before => {
  const before = new Before();
  for (let n = 1; n <= blows; n++) {
    before.shield.told({ kind: 'returns', who: 'rat-1', from: Before.at, to: [1.2, 0] }, Before.at);
    before.struck([1.2, 0], 0, 1.35 + n * 0.15).on(6);
  }
  return before;
};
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
      if (taken) { stones.told({ kind: 'turned', who, from: [-4, 0], pane: 0, way: Math.PI, covers: 1, until: 9 }); }
      stones.told({ kind: 'breaks', stone: 1, at: [0, 0], in: taken ? 'floor' : 'body' });
      for (let i = 0; i < 90; i++) { stones.on(1000 / 60); }
      const [down] = stones.down;
      expect([down?.in, stones.down.length]).toEqual([taken ? 'floor' : 'body', 1]);
      if (taken) { expect(Math.hypot(...down!.at)).toBeWithin(0.6, 2); }
    }
  });
});

// One that gives back what it takes (OR-14348).
describe('a shield of force that gives back', () => {
  test('swells where it was struck, and throws a light at whoever struck it, and through them', () => {
    const before = new Before();
    before.shield.told({ kind: 'returns', who: 'rat-1', from: Before.at, to: [4, 0] }, Before.at);
    const all = before.struck([4, 0]).on(24), far: number[] = [];
    expect(Math.max(Ward.swells(0.1), Ward.swells(0.12))).toBeGreaterThan(0.2);
    expect([all.every(one => one!.worn === 0), all[0]!.rungs[0]!.back]).toEqual([true, true]);
    const again = fed(1);
    for (let i = 0; i < 12; i++) {
      for (const one of again.shield.given.thrown(false)) { far.push(WardThrown.where(one)?.at[0] ?? 0); }
      again.on(1);
    }
    expect(far.every((x, i) => i === 0 || x === 0 || x > far[i - 1]!)).toBe(true);
    expect(far.some(x => x > 1.9)).toBe(true);
  });
  test('has more of it stand up beside the first the more it is fed, till they are all round', () => {
    const many = [1, 4, 7, 11].map(blows => fed(blows).shield.shown(Before.at, false).length);
    expect(many).toEqual([1, 3, 5, 6]);
  });
  test('drops where it has nothing to let go, and never breaks for what it took', () => {
    const before = fed(6);
    before.ways = [];
    expect(before.on(60).some(one => one?.broke !== undefined)).toBe(false);
  });
  test('goes out as a ring of panes as far as the rules say, and they burst there', () => {
    const before = fed(6);
    before.ways = [];
    before.shield.told({ kind: 'gives', at: Before.at, far: 3.4, blows: 6 }, Before.at);
    const off = (): number[] => before.shield.shown(Before.at, false).map(one => Math.hypot(...Ward.place(one)));
    expect(off().length).toBe(12);
    before.on(23);
    for (const far of off()) { expect(far).toBeWithin(2.8, 3.5); }
    expect(before.on(12).every(one => one?.broke !== undefined)).toBe(false);
    expect(before.shield.shown(Before.at, false).every(one => one.broke !== undefined)).toBe(true);
    before.on(60);
    expect(before.shield.shown(Before.at, false)).toEqual([]);
  });
  test('is broken inward by a club, and by nothing else', () => {
    const before = fed(2);
    before.shield.told({ kind: 'shatters', who: 'ogre-1', pane: 0, way: 0 }, Before.at);
    before.ways = [];
    expect(before.on(3).at(-1)).toMatchObject({ inward: true });
  });
});
