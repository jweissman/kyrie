import type { Point } from 'kyr-cartographer';
import type { Effect } from '../../effects/effect-types';
import { HallRats, type Rat } from './hall-rats';

// One eye of a foe: where it is over the floor, how high, and how large, in squares.
export interface Eye { at: Point; up: number; wide: number; key: string }

// The eyes of the foes, which catch the light however dark it is, so that each is seen wherever it is, and which way it
// looks (OR-14296). Of one on two legs they are seen from before alone.
export class HallEyes {
  // How far ahead of its middle they are, how far to each side, how high, and how large, as each kind is drawn
  // (ArenaRatFigure, HallFoes).
  private static readonly is = { rat: { ahead: 0.21, aside: 0.05, up: 0.1, wide: 0.032 },
    slinger: { ahead: 0.05, aside: 0.06, up: 0.86, wide: 0.034 },
    ogre: { ahead: 0.1, aside: 0.13, up: 2.42, wide: 0.06 } } as const;
  // Of those within a part of the floor, by its two corners.
  static of(all: ReadonlyMap<number, Rat>, [left, top]: Point, [right, under]: Point): Eye[] {
    const out: Eye[] = [];
    for (const [n, rat] of all) {
      if (rat.dead !== undefined) { continue; }
      const at = HallRats.seen(rat), { ahead, aside, up, wide } = HallEyes.is[rat.kind];
      const [x, y] = [Math.cos(rat.facing), Math.sin(rat.facing)];
      if (at[0] < left || at[0] > right || at[1] < top || at[1] > under + up) { continue; }
      if (rat.kind !== 'rat' && y < -0.3) { continue; }
      // A hair nearer the eye than the rest of it, which would hide them; and put up again by as much.
      const near = 0.03 + Math.max(0, -y * ahead);
      for (const side of [-aside, aside]) {
        out.push({ key: `eye/${n}/${side}`, wide, up: up + near,
          at: [at[0] + x * ahead - y * side, at[1] + y * ahead * 0.8 + x * side * 0.8 + near] });
      }
    }
    return out;
  }
  static mark({ key, at, up, wide }: Eye): Effect {
    return { key, at, high: up, substance: 'eyes', shape: 'ball', size: wide, reach: 0 };
  }
}
