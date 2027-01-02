import { beforeEach, describe, expect, test } from 'bun:test';
import type { Happening } from '../src/survival/hall-types';
import { BeastMade } from '../web/arenas/beasts/beast-made';
import { Beasts } from '../web/arenas/beasts/beasts';
import { FourBone, FourFrame } from '../web/arenas/beasts/four-frame';
import { FourPoses } from '../web/arenas/beasts/four-poses';
import type { Four } from '../web/arenas/beasts/kinds';
import { HallBeasts } from '../web/arenas/hall/hall-beasts';
import { HallBoar } from '../web/arenas/hall/hall-boar';
import type { Rat } from '../web/arenas/hall/hall-rats';

// What is seen of a great boar that charges (OR-14438, DR-772), by what the page is told of it.
const who = 'boar-1', lowers: Happening = { kind: 'lowers', who, way: [1, 0], up: 0.95 };
const lines: Happening = { kind: 'lines', who, at: [0, 0], to: [12, 0], wide: 0.7, up: 0.6 };
const rushes: Happening = { kind: 'rushes', who, at: [0, 0], to: [12, 0], lasts: 0.86 };
const crashes: Happening = { kind: 'crashes', who, at: [12, 0], way: [1, 0], lasts: 2.2 };
let rat: Rat;
beforeEach(() => {
  rat = { was: [0, 0], at: [0, 0], since: 0, facing: 0, gone: 0, stood: 9, held: false, large: 1, kind: 'boar' } as unknown as Rat;
});
const on = (seconds: number): void => { HallBoar.on(rat, seconds * 1000); };
const body = (): NonNullable<ReturnType<typeof HallBeasts.body>> => HallBeasts.body(rat, false)!;
const told = (...all: readonly Happening[]): void => { for (const r of all) { HallBoar.hears(rat, r); } };

describe('a great boar', () => {
  test('is the largest on four legs in the hall, and larger than a wolf by half at the least', () => {
    const room = (name: 'great_boar' | 'wolf'): number => BeastMade.room(Beasts.all[name]).tall;
    expect(room('great_boar')).toBeGreaterThan(room('wolf') * 1.5);
  });
  test('has its head down as long as it is told to, looks along its line, and then runs', () => {
    told(lowers);
    on(0.3);
    expect(body().swing).toBeCloseTo(0.18, 5);
    told(lines);
    on(0.6);
    expect([body().swing! > 0.1, HallBoar.faces(rat)]).toEqual([true, [12, 0]]);
    told(rushes);
    expect([body().pace, body().swing]).toEqual([1, 0]);
  });
  test('its line ends where its run does, is seen for all of both, and never comes and goes', () => {
    const seen = (): boolean => !!rat.boar?.line;
    told(lowers);
    expect(seen()).toBe(false);
    told(lines);
    for (let i = 0; i < 17; i++) { on(1 / 30); expect(seen()).toBe(true); }
    told(rushes);
    for (let i = 0; i < 25; i++) { on(1 / 30); expect(seen()).toBe(true); }
    expect(rat.boar!.line!.to).toEqual([12, 0]);
    told(crashes);
    expect(seen()).toBe(false);
  });
  test('by a wall it is stunned for as long as the rules have it so, and not a moment more', () => {
    told(lowers, lines, rushes, crashes);
    for (let i = 1; i < 11; i++) { on(0.2); expect(body().dazed).toBeCloseTo(i / 11, 5); }
    on(0.3);
    expect(body().dazed).toBeUndefined();
  });
  test('stunned, its head is near the floor, and goes to one side and the other, slowly', () => {
    const frame = new FourFrame(Beasts.all.great_boar as Four), goes = new FourPoses(frame), row = FourBone.head * 12;
    // Where the end of its snout is: how far to a side, and how high.
    const head = (rows: Float32Array): [number, number] => {
      const [x, y, z] = frame.face;
      const put = (n: number): number => rows[row + n]! * x + rows[row + n + 1]! * y + rows[row + n + 2]! * z
        + rows[row + n + 3]!;
      return [put(4), put(8)];
    };
    const [, stands] = head(goes.still(0)), all = Array.from({ length: 33 }, (_, i) => head(goes.dazed(i / 32)));
    for (const [, up] of all.slice(5, 27)) { expect(up).toBeLessThan(stands * 0.6); }
    const sides = all.slice(3, 28).map(([side]) => Math.sign(side));
    expect(sides.filter((s, i) => i && s !== sides[i - 1]).length).toBeLessThanOrEqual(5);
    expect(Math.max(...all.map(a => a[0])) - Math.min(...all.map(a => a[0]))).toBeGreaterThan(15);
  });
  test('is at nothing of it any more once it is thrown, or a web has it', () => {
    told(lowers, lines);
    rat.held = true;
    on(0.1);
    expect([rat.boar!.does, rat.boar!.line]).toEqual([undefined, undefined]);
  });
});
