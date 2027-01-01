import { EffectPlan } from './effect-plan';
import { EffectMoments } from './moments';
import type { Effect, Point } from './effect-types';

// A bolt in the air: its own name; of what it is (substances); where it is over the floor, and how high; which way it
// is seen to go, across the screen and down it, a length of one; and how far it has come, in squares.
export interface Flown { key: string; of: string; at: Point; up: number; way: Point; flown: number }
// Where one has landed: on what it broke, and how long since, in seconds.
export interface Broken { key: string; of: string; at: Point; up: number; since: number }

// The marks by which a spell is seen for what it is, each drawn from what the rules have said of it and settling
// nothing (OR-14113). They are effects as any other, and so light the floor and whoever is near. Nothing of them
// flashes: each comes up over a few frames and pales as it goes.
export class SpellMarks {
  // How large the head of a bolt is, and how far its light goes; how wide it breaks; all in squares.
  private static readonly bolts = { size: 0.2, reach: 3.6, breaks: 0.75 } as const;
  // How far it goes from the hand before it is as bright as it will be.
  private static readonly grows = 1.2;
  static bolt({ key, of, at, up, way: [x, y], flown }: Flown): Effect {
    const { size, reach } = this.bolts, strong = 0.4 + 0.6 * Math.min(1, flown / this.grows);
    return { key, at, high: up, substance: of, shape: 'dart', size, reach, strong, toward: Math.atan2(y, -x) };
  }
  // One length of its trail, from a place on the way that it has come to the next: a part of its strength, unlit.
  static trail({ key, of, at, up }: Pick<Flown, 'key' | 'of' | 'at' | 'up'>, next: { at: Point; up: number },
    part: number): Effect {
    const [dx, dy] = [next.at[0] - at[0], next.at[1] - next.up - at[1] + up], size = this.bolts.size * part;
    return { key, at, high: up, substance: of, shape: 'beam', size, long: Math.hypot(dx, dy) / size,
      toward: Math.atan2(-dy, dx), strong: part ** 1.5, reach: 0 };
  }
  // What flies out of it as it breaks, so many pieces: each by the way it goes, and how long since.
  static pieces({ key, of, at: [x, y], up, since }: Broken, many: number): Effect[] {
    const part = since / 0.34, out = 0.12 + 0.62 * (1 - (1 - part) ** 2);
    return part >= 1 ? [] : Array.from({ length: many }, (_, i): Effect => {
      const turn = i / many * 2 * Math.PI + EffectPlan.own(`${key}/${i}`)[0] / 64, size = 0.045 * (1 - 0.6 * part);
      return { key: `${key}/${i}`, at: [x + Math.cos(turn) * out, y], high: up + Math.sin(turn) * out, substance: of,
        shape: 'beam', size, long: 0.26 * (1 - part) / size, toward: turn, strong: 1 - part, reach: 0 };
    });
  }
  // None once it is over.
  static burst({ key, of, at, up, since }: Broken): Effect | undefined {
    const { breaks, reach } = this.bolts;
    return EffectMoments.at({ key: `${key}/breaks`, at, high: up, substance: of, shape: 'burst', size: breaks,
      reach }, since, at, ['breaks']);
  }
}
