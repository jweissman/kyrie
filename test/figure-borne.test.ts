import { describe, expect, test } from 'bun:test';
import type { Body } from '../web/arenas/arena-painter';
import { ArenaWalk } from '../web/arenas/arena-walk';
import { Carriage } from '../web/arenas/figure/carriage';
import { Halts } from '../web/arenas/figure/halts';
import { Poses } from '../web/arenas/figure/poses';

// Whoever is played, each picture of them in turn: on is told which way they are headed, as a hand would, and moves
// them that way at once and at their full pace; the body comes after (DR-720).
class Led {
  readonly by = new Carriage();
  readonly body: Body = { of: 'mage', facing: 0, gone: 0, pace: 0 };
  private at: [number, number] = [0, 0];
  private seconds = 0;
  constructor(private readonly rate = 60) { this.by.on(this.body, this.at, 0); }
  on(seconds: number, heading?: number, each?: (by: Carriage, since: number) => void): this {
    const many = Math.round(seconds * this.rate), far = heading === undefined ? 0 : ArenaWalk.full / this.rate;
    for (let i = 1; i <= many; i++) {
      if (heading !== undefined) { this.body.facing = heading; }
      this.body.pace = far ? 1 : 0;
      this.at = [this.at[0] + Math.cos(this.body.facing) * far, this.at[1] + Math.sin(this.body.facing) * far];
      this.by.on(this.body, this.at, this.seconds += 1 / this.rate);
      each?.(this.by, i / this.rate);
    }
    return this;
  }
}
const mage = 'learned skirt staff empty', west = Math.PI;

describe('the body of whoever is played', () => {
  test('leans into a start and back from a stop, and is upright again within half a second', () => {
    const led = new Led(), ahead: number[] = [];
    const leans = (by: Carriage): void => { ahead.push(by.leans[0]); };
    led.on(0.5, 0, leans);
    expect(Math.max(...ahead)).toBeWithin(0.1, 0.3);
    expect(Math.min(...ahead)).toBeGreaterThan(-0.01);
    expect(Math.abs(ahead.at(-1)!)).toBeLessThan(0.02);
    ahead.length = 0;
    led.on(0.5, undefined, leans);
    expect(Math.min(...ahead)).toBeWithin(-0.3, -0.1);
    expect(Math.abs(ahead.at(-1)!)).toBeLessThan(0.02);
  });
  test('is brought about within two tenths of a second, and by the side toward whoever looks on', () => {
    for (const [from, to] of [[0, west], [west, 0]] as const) {
      const led = new Led().on(0.5, from), south: number[] = [];
      led.on(0.2, to, ({ facing }) => { south.push(Math.sin(facing)); });
      expect(Math.cos(led.by.facing - to)).toBeGreaterThan(0.99);
      expect(Math.min(...south)).toBeGreaterThan(-0.3);
      expect(Math.max(...south)).toBeGreaterThan(0.5);
    }
  });
  test('runs from the first picture after it is asked, and goes off from a foot that is under it', () => {
    const led = new Led().on(0.3).on(1 / 60, 0), { pace, gone } = led.by, { feet } = Poses.of(mage, 'run', gone);
    expect(pace).toBe(1);
    const down = feet.filter(f => f.up < 1);
    expect(down).toHaveLength(1);
    expect(Math.abs(down[0]!.ahead)).toBeLessThan(15);
  });
  test('is the same however many pictures there are to a second', () => {
    const [few, many] = [30, 144].map(rate => new Led(rate).on(0.5, 0).on(0.1, west).by) as [Carriage, Carriage];
    expect(few.leans[0]).toBeCloseTo(many.leans[0], 1);
    expect(Math.abs(few.facing - many.facing)).toBeLessThan(0.35);
  });
  test('comes to a stand, and is then at rest', () => {
    const led = new Led().on(0.43, 0).on(0.1);
    expect(led.by.stops?.part).toBeWithin(0.1, 0.4);
    led.on(Halts.lasts);
    expect(led.by.stops).toBeUndefined();
  });
});
describe('a stop', () => {
  // From wherever in a step it begins.
  const steps = Array.from({ length: Halts.steps }, (_, i) => i / Halts.steps);
  const feet = (step: number, part: number): readonly number[] => Halts.at(mage, step, part).feet.map(f => f.ahead);
  const high = (step: number, part: number): readonly number[] => Halts.at(mage, step, part).feet.map(f => f.up);
  test('begins as the run was, and ends as they stand', () => {
    for (const step of steps) {
      for (const [part, now] of [[0, Poses.of(mage, 'run', step)], [1, Poses.of(mage, 'stand', 0)]] as const) {
        for (const i of [0, 1] as const) { expect(feet(step, part)[i]).toBeCloseTo(now.feet[i].ahead, 3); }
        expect(Halts.at(mage, step, part).lean).toBeCloseTo(now.lean!, 3);
      }
    }
  });
  test('is held by one foot, which does not slide while the other is off the floor', () => {
    for (const step of steps) {
      const parts = [0.18, 0.25, 0.35, 0.45, 0.55], holds = feet(step, 0.3).indexOf(Math.max(...feet(step, 0.3)));
      for (const part of parts) {
        expect(feet(step, part)[holds], `${step} ${part}`).toBeCloseTo(feet(step, 0.3)[holds]!, 3);
        expect(high(step, part)[holds]).toBe(0);
      }
    }
  });
});
