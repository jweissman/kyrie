import { Charms } from '../rules/charms';
import { HallCasting } from './hall-casting';
import { HallSpace } from './hall-space';
import type { Body, Place } from './hall-types';

// A cone in a slot, as Burning Hands is: short, fierce and often, out of the hand at the nearest foe there is in reach,
// on everyone who is in it. So one learns to let them come close.
export class HallFlames extends HallCasting {
  // How far it goes, in squares; to either side, a quarter of a turn between them; and how many seconds to the next.
  static readonly far = 2.8;
  private static readonly half = Math.PI / 4;
  protected readonly every = 1.5;
  private get far(): number { return HallFlames.far * this.cast.large; }
  protected wants(): boolean { return !!this.nearest(this.around.player.at); }
  private nearest(from: Place): Body | undefined {
    const all = this.around.foes().filter(f => this.reaches(from, f));
    if (!all.length) { return undefined; }
    return all.reduce((a, b) => HallSpace.far(a.at, from) <= HallSpace.far(b.at, from) ? a : b);
  }
  private reaches(from: Place, { at, round }: Body): boolean {
    return HallSpace.far(from, at) - round <= this.far && this.around.ground.clear(from, at);
  }
  protected goes(from: Place, force: number, tick: number): void {
    const { around, far, cast } = this, foe = this.nearest(from), met = new Set<Body>();
    if (!foe) { return; }
    const way = HallSpace.way(from, foe.at);
    for (const turn of Charms.turns(cast, false)) {
      const on = HallCasting.turned(way, turn);
      around.say({ kind: 'fans', at: from, way: on, far });
      for (const one of around.foes().filter(f => !met.has(f) && this.in(f, from, on))) {
        met.add(one);
        around.falls(this.ability, one, { when: String(tick), force, from });
      }
      around.fire([from[0] + on[0] * far / 2, from[1] + on[1] * far / 2], far / 2);
    }
  }
  private in(foe: Body, from: Place, [x, y]: Place): boolean {
    const { at, round } = foe, far = HallSpace.far(from, at), aside = Math.atan2(round, far || 1);
    const on = ((at[0] - from[0]) * x + (at[1] - from[1]) * y) / (far || 1);
    return this.reaches(from, foe) && Math.acos(Math.max(-1, Math.min(1, on))) <= HallFlames.half + aside;
  }
}
