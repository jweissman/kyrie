import { beforeEach, describe, expect, test } from 'bun:test';
import type { Happening } from '../src/survival/hall-types';
import { Peoples } from '../web/arenas/beasts/peoples';
import { Callings } from '../web/arenas/figure/callings';
import { SpearHeld } from '../web/arenas/figure/spear-held';
import { Wields } from '../web/arenas/figure/wielding';
import { HallBeasts } from '../web/arenas/hall/hall-beasts';
import { HallCaptain } from '../web/arenas/hall/hall-captain';
import type { Rat } from '../web/arenas/hall/hall-rats';

// What is seen of a captain with its spear (OR-14394, DR-745), by what the page is told of it.
const captain = (): Rat => ({ was: [0, 0], at: [0, 0], since: 0, facing: 0, gone: 0, stood: 9, held: false, large: 1,
  kind: 'captain' }) as unknown as Rat;
const who = 'captain-1', springs: Happening = { kind: 'springs', who, at: [0, 0], to: [5, 0], lasts: 0.8, wide: 2 };
const thrusts = (nth: number): Happening => ({ kind: 'thrusts', who, way: [1, 0], nth, up: 0.36, reach: 2 + nth / 2 });
let rat = captain();
beforeEach(() => { rat = captain(); });
const body = (): ReturnType<typeof HallBeasts.body> => HallBeasts.body(rat, false);
const on = (seconds: number): void => { HallCaptain.on(rat, seconds * 1000); };
// How far before them the point of its spear is, and how high, in hundredths of a square.
const point = (): readonly [number, number] => {
  const [, [, before, up]] = Wields.blade({ arms: [{ swing: 0, out: 0, bend: 0 }, { swing: 0, out: 0, bend: 0 }],
    feet: [{ ahead: 0, up: 0 }, { ahead: 0, up: 0 }] }, HallCaptain.wields(rat.captain!)!, SpearHeld.long);
  return [before, up];
};

describe('a captain with a spear', () => {
  test('leaves the floor, comes down when it was told to, and is soon up again', () => {
    HallCaptain.hears(rat, springs);
    expect(HallCaptain.up(rat)).toBe(0);
    on(0.4);
    expect(HallCaptain.up(rat)).toBeGreaterThan(1.8);
    on(0.39);
    expect(HallCaptain.up(rat)).toBeLessThan(0.2);
    // It comes down with the point before it, and low.
    expect(point()[1]).toBeLessThan(20);
    on(0.02);
    expect([HallCaptain.up(rat), !!rat.captain!.does]).toEqual([0, true]);
    on(0.6);
    expect(rat.captain!.does).toBeUndefined();
  });
  test('draws its elbow back before each thrust, and the next reaches further than the last', () => {
    const out = [0, 1, 2].map(nth => {
      HallCaptain.hears(rat, thrusts(nth));
      on(0.27);
      const [drawn] = point();
      on(0.1);
      const [far] = point();
      expect(far - drawn).toBeGreaterThan(40);
      on(0.5);
      return far - drawn;
    });
    expect(out).toEqual(out.toSorted((a, b) => a - b));
  });
  test('has its steel shine before the thrust lands, and never as it stands', () => {
    const shown = (): number => HallCaptain.shown(new Map([[1, rat]]), false).over.length;
    HallCaptain.hears(rat, thrusts(0));
    expect(shown()).toBe(0);
    on(0.2);
    expect(shown()).toBeGreaterThan(0);
    on(1);
    expect(shown()).toBe(0);
  });
  test('gives ground with its face to whoever plays and its shield before it', () => {
    HallCaptain.hears(rat, { kind: 'guards', who, set: true });
    on(0.3);
    expect(HallCaptain.faces(rat, [3, 4])).toEqual([3, 4]);
    expect(HallCaptain.backs(rat, [-1, 0])).toBe(true);
    expect(HallCaptain.backs(rat, [1, 0])).toBe(false);
    expect(SpearHeld.shields(HallCaptain.wields(rat.captain!) as never)).toBe(1);
    HallCaptain.hears(rat, { kind: 'guards', who, set: false });
    expect(HallCaptain.faces(rat, [3, 4])).toBeUndefined();
  });
  test('has no spear in its hand once that is thrown, and has it again when it is told so', () => {
    expect(body()!.of).toBe('captain');
    HallCaptain.hears(rat, { kind: 'aims', who, way: [0, 1], up: 0.5 });
    expect(HallCaptain.faces(rat)![1]).toBeCloseTo(1);
    on(0.5);
    HallCaptain.hears(rat, { kind: 'flings', who, at: [0, 0], to: [0, 6], lasts: 0.3 });
    expect(body()!.of).toBe(SpearHeld.unarmed);
    on(2);
    expect(rat.captain!.spear!.since).toBeGreaterThan(rat.captain!.spear!.lasts);
    HallCaptain.hears(rat, { kind: 'arms', who });
    expect(body()!.of).toBe('captain');
  });
  test('has its spear by hand with the lights off, and nobody else has one', () => {
    const [foot, tip, shield] = HallCaptain.spear(rat)!;
    expect(Math.hypot(tip[0] - foot[0], tip[1] - foot[1])).toBeGreaterThan(1.5);
    expect(shield).toBeUndefined();
    HallCaptain.hears(rat, { kind: 'guards', who, set: true });
    on(0.3);
    expect(HallCaptain.spear(rat)![2]).toBeDefined();
    expect(HallCaptain.spear({ ...rat, kind: 'rat' })).toBeUndefined();
  });
  test('wears a red that is not the cloak of a warrior', () => {
    const cloak = Callings.dressed('warrior', { back: 'war_cloak' }).look.inks!.cloak!;
    for (const { look: { inks } } of Peoples.crowd('captain')) {
      expect(Math.hypot(...inks!.hood!.map((n, i) => n - cloak[i]!))).toBeGreaterThan(20);
    }
  });
});
