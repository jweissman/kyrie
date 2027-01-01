import type { Point } from 'kyr-cartographer';
import type { Tile } from '../arena-painter';
import type { HallFloor } from './hall-floor';
import { HallPictures } from './hall-pictures';
import { HallRats, type Rat } from './hall-rats';

// The rats that are beneath what hangs over a hall, as its tree does (OR-14059). Whoever plays must not be touched by
// any they could not see: the leaves are thinned for those who are near, and the line of each is seen through them.
export class HallUnder {
  // How near a rat is, in squares, when the leaves are thinned for it as they are for whoever plays.
  private static readonly reach = 10;
  static near(rats: HallRats, [x, y]: Point): Point[] {
    return HallUnder.alive(rats).map(HallRats.seen.bind(HallRats))
      .filter(at => Math.hypot(at[0] - x, at[1] - y) < HallUnder.reach);
  }
  // The line of each that is in view, from one corner of it to the other, laid over it all: where the leaves are thin,
  // a rat would still be as brown as they are.
  static lines(rats: HallRats, floor: HallFloor | undefined, { unit, lines }: { unit: number;
    lines: readonly HTMLCanvasElement[] }, [[l, t], [r, b]]: readonly [Point, Point]): Tile[] {
    const { across } = HallPictures.rat, out: Tile[] = [];
    for (const rat of HallUnder.alive(rats)) {
      if (rat.kind !== 'rat') { continue; }
      const at = HallRats.seen(rat), way = HallPictures.way(rat.facing);
      if (at[0] < l - 1 || at[0] > r + 1 || at[1] < t - 1 || at[1] > b + 1 || !floor?.hides?.(at)) { continue; }
      out.push({ key: `hall/line/${way}/${unit}`, picture: lines[way]!, part: 1,
        at: [at[0] - across / 2, at[1] - across / 2, across, across] });
    }
    return out;
  }
  private static alive(rats: HallRats): Rat[] { return [...rats.all.values()].filter(r => r.dead === undefined); }
}
