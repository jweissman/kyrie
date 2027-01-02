import { HallSpace } from './hall-space';
import type { Body, Ground, Place } from './hall-types';

// Into whom one is thrown (HallSeizing, HallLine): the way from a place in which the most of them stand, and of two
// that are alike the nearer to the way that is wanted.
export class HallThrowing {
  // How wide a line is that a body goes along; and how many stand in it before it is worth while.
  private static readonly line = { wide: 0.65, least: 1 } as const;
  // way: the one that is wanted, a length of one.
  static toward(from: Place, far: number, foes: readonly Body[], { ground, way: [x, y] }:
  { ground: Ground; way: Place }): Place | undefined {
    const { wide, least } = this.line;
    const all = foes.filter(f => HallSpace.far(from, f.at) < far && ground.clear(from, f.at));
    let best: Place | undefined, most = 0;
    for (const { at: on } of all) {
      const to = HallSpace.way(from, on), end: Place = [from[0] + to[0] * far, from[1] + to[1] * far];
      const many = all.filter(f => HallSpace.past(from, end, f.at) < wide + f.round
        && HallSpace.far(from, f.at) > 1).length;
      const worth = many + 0.4 * (to[0] * x + to[1] * y);
      if (many >= least && worth > most) { [best, most] = [to, worth]; }
    }
    return best;
  }
}
