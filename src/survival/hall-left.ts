import { HallSpace } from './hall-space';
import type { Ground, Place } from './hall-types';

// Where whatever somebody leaves lies who has fallen (HallSparks, HallThings): a little aside of them, and always where
// it can be come to. What would lie in a wall, behind one, or past an edge with nothing beneath it, lies at the nearest
// place to where they fell that has a floor.
export class HallLeft {
  // How many ways it is looked for, each so many squares further out than the last.
  private static readonly looks = { ways: 12, by: 0.5, most: 24 } as const;
  constructor(private readonly ground: Ground, private readonly from: Place, private readonly round: number) {}
  // turn, aside: which way from them, and how far.
  at({ turn, aside }: { turn: number; aside: number }): Place {
    const { ways, by, most } = HallLeft.looks, { from } = this, first = this.off(aside, turn);
    if (this.fits(first)) { return first; }
    for (let n = 0; n <= most; n++) {
      const near = Array.from({ length: n ? ways : 1 }, (_, i) => this.off(n * by, turn + i * 2 * Math.PI / ways))
        .filter(one => this.fits(one)).sort((a, b) => HallSpace.far(a, from) - HallSpace.far(b, from))[0];
      if (near) { return near; }
    }
    return first;
  }
  private off(far: number, way: number): Place {
    const { ground, from: [x, y], round } = this;
    return ground.stood([x + Math.cos(way) * far, y + Math.sin(way) * far], round);
  }
  private fits(one: Place): boolean {
    return this.bare(one) && (!this.bare(this.from) || this.ground.clear(this.from, one));
  }
  private bare(at: Place): boolean { return !this.ground.stopped?.(at) && this.ground.deep?.(at) === undefined; }
}
