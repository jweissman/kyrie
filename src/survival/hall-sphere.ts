import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Place } from './hall-types';

// Flaming Sphere in a slot: a ball of fire that rolls about whoever plays, so far off, and burns whoever it rolls into.
// Nobody between it and them is burned, and so one has to keep the crowd at its distance.
export class HallSphere implements Stands {
  readonly ability = 'flaming_sphere';
  // How far off it rolls, how wide it is from its middle, and how far it goes in a second: the books' thirty feet.
  private static readonly off = 3;
  static readonly round = 0.5;
  private static readonly pace = 6;
  at: Place;
  private turn = 0;
  // The tick from which it can burn each again, which is once in a round.
  private readonly next = new Map<string, number>();
  constructor(private readonly around: Around, private readonly fire: (at: Place, far: number) => void) {
    this.at = around.player.at;
  }
  on(tick: number): void {
    const { around: { player: { at: [x, y] }, ground, foes } } = this, { off, pace, round } = HallSphere;
    this.turn = (this.turn + pace / off / HallClock.ticks) % (2 * Math.PI);
    this.at = ground.stood([x + Math.cos(this.turn) * off, y + Math.sin(this.turn) * off], round);
    for (const foe of foes()) {
      const { fighter: { id } } = foe;
      if (HallSpace.far(foe.at, this.at) > round + foe.round || tick < (this.next.get(id) ?? 0)) { continue; }
      this.next.set(id, tick + HallClock.ticks);
      this.around.falls(this.ability, foe, String(tick));
    }
    this.fire(this.at, round);
  }
}
