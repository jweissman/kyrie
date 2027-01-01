import type { Point } from 'kyr-cartographer';
import { HallFalls } from './hall-falls';
import { HallRats, type Rat } from './hall-rats';

// One eye of a foe: where it is over the floor, how high, and how large, in squares.
export interface Eye { at: Point; up: number; wide: number }

// The eyes of the foes, which catch the light however dark it is, so that each is seen wherever it is, and which way it
// looks (OR-14296). Of one on two legs they are seen from before alone.
export class HallEyes {
  // How far ahead of its middle they are, how far to each side, how high, and how large, as each kind is drawn
  // (RatMesh, Beasts).
  private static readonly is = { rat: { ahead: 0.21, aside: 0.055, up: 0.1, wide: 0.046 },
    slinger: { ahead: 0.14, aside: 0.045, up: 0.5, wide: 0.03 },
    ogre: { ahead: 0.34, aside: 0.06, up: 1.5, wide: 0.05 },
    goblin: { ahead: 0.13, aside: 0.05, up: 0.58, wide: 0.03 },
    wolf: { ahead: 0.5, aside: 0.05, up: 0.58, wide: 0.032 },
    zombie: { ahead: 0.16, aside: 0.04, up: 0.98, wide: 0.03 },
    gnoll: { ahead: 0.2, aside: 0.05, up: 1.1, wide: 0.034 } } as const;
  // How much lighter than the dusk one is drawn, the staff's light being on it: most who are near, and everybody a
  // little; a rat more than the rest, being small and grey; and more and more as it gathers itself to bite, so that it
  // is seen before it does (OR-14332).
  private static readonly lit = { near: [0.38, 3], far: [0.18, 11], rest: 0.5, gathers: 0.34 } as const;
  static pale(rat: Rat, [x, y]: Point): number {
    if (rat.dead !== undefined) { return 0; }
    const { near: [most, from], far: [least, to], rest, gathers } = HallEyes.lit, [ax, ay] = HallRats.seen(rat);
    const off = Math.max(0, Math.min(1, (Math.hypot(ax - x, ay - y) - from) / (to - from)));
    const light = (most + (least - most) * off) * (rat.kind === 'rat' ? 1 : rest);
    return light + gathers * HallEyes.gathers(rat);
  }
  // How far one has gathered itself to bite or to spring, from 0 to 1.
  static gathers({ crouches }: Rat): number {
    return crouches === undefined ? 0 : Math.min(1, (1 - crouches / HallRats.crouches) * 2.5);
  }
  // Of those within a part of the floor, by its two corners.
  static of(all: ReadonlyMap<number, Rat>, [[left, top], [right, under]]: readonly [Point, Point],
    still: boolean): Eye[] {
    const out: Eye[] = [];
    for (const rat of all.values()) {
      if (rat.dead !== undefined) { continue; }
      const at = HallFalls.at(rat, still), { large = 1 } = rat, is = HallEyes.is[rat.kind];
      const [ahead, aside, up] = [is.ahead * large, is.aside * large, is.up * large];
      const wide = is.wide * large * (1 + 0.8 * HallEyes.gathers(rat));
      const [x, y] = [Math.cos(rat.facing), Math.sin(rat.facing)];
      if (at[0] < left || at[0] > right || at[1] < top || at[1] > under + up) { continue; }
      if (rat.kind !== 'rat' && y < -0.3) { continue; }
      // A hair nearer the eye than the rest of it, which would hide them; and put up again by as much.
      const near = 0.03 + Math.max(0, -y * ahead);
      for (const side of [-aside, aside]) {
        out.push({ wide, up: up + near,
          at: [at[0] + x * ahead - y * side, at[1] + y * ahead * 0.8 + x * side * 0.8 + near] });
      }
    }
    return out;
  }
}
