import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, Place } from './hall-types';

// Burning Hands in a slot: a fan of flame out of the hand, the way one goes, on everyone who is in it. It waits for
// somebody, and so one has to go at them, or turn and stand.
export class HallFlames implements Stands {
  readonly ability = 'burning_hands';
  // The books' fifteen feet, in squares, and a quarter of a turn; and how many seconds to the next.
  static readonly far = 3;
  private static readonly half = Math.PI / 4;
  private static readonly every = 3;
  private ready = 0;
  // fire: told of where the flames have gone.
  constructor(private readonly around: Around, private readonly fire: (at: Place, far: number) => void) {}
  // How many ticks until it can go off again.
  rests(tick: number): number { return Math.max(0, this.ready - tick); }
  on(tick: number): void {
    const { around, around: { player: { at } } } = this, way = around.way();
    const caught = tick < this.ready ? [] : around.foes().filter(f => this.in(f, way));
    if (!caught.length) { return; }
    this.ready = tick + HallFlames.every * HallClock.ticks;
    around.say({ kind: 'fans', at, way, far: HallFlames.far });
    for (const foe of caught) { around.falls(this.ability, foe, String(tick)); }
    this.fire([at[0] + way[0] * HallFlames.far / 2, at[1] + way[1] * HallFlames.far / 2], HallFlames.far / 2);
  }
  private in({ at, round }: Body, [x, y]: Place): boolean {
    const { player: { at: from }, ground } = this.around, [dx, dy] = [at[0] - from[0], at[1] - from[1]];
    const far = HallSpace.far(from, at), aside = Math.atan2(round, far || 1);
    return far - round <= HallFlames.far && ground.clear(from, at)
      && Math.acos(Math.max(-1, Math.min(1, (dx * x + dy * y) / (far || 1)))) <= HallFlames.half + aside;
  }
}
