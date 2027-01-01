import { EffectMoments } from './moments';
import type { Effect, Point } from './effect-types';

// A bolt in the air: its own name; of what it is (substances); where it is over the floor, and how high; which way it
// goes; and how far it has come, in squares.
export interface Flown { key: string; of: string; at: Point; up: number; way: Point; flown: number }
// Where one has landed: on what it broke, and how long since, in seconds.
export interface Broken { key: string; of: string; at: Point; up: number; since: number }

// The marks by which a spell is seen for what it is, each drawn from what the rules have said of it and settling
// nothing (OR-14113). They are effects as any other, and so light the floor and whoever is near. Nothing of them
// flashes: each comes up over a few frames and pales as it goes.
export class SpellMarks {
  // How large the head of a bolt is, and how far its light goes; how wide it breaks; all in squares.
  private static readonly bolts = { size: 0.13, reach: 3.4, breaks: 0.6 } as const;
  // How far it goes from the hand before it is as bright as it will be.
  private static readonly grows = 1.2;
  static bolt({ key, of, at, up, way: [x, y], flown }: Flown): Effect {
    const { size, reach } = this.bolts, strong = 0.4 + 0.6 * Math.min(1, flown / this.grows);
    return { key, at, high: up, substance: of, shape: 'dart', size, reach, strong, toward: Math.atan2(-y, -x) };
  }
  // None once it is over.
  static burst({ key, of, at, up, since }: Broken): Effect | undefined {
    const { breaks, reach } = this.bolts;
    return EffectMoments.at({ key: `${key}/breaks`, at, high: up, substance: of, shape: 'burst', size: breaks,
      reach }, since, at, ['breaks']);
  }
}
