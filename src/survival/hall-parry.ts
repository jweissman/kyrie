import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { HallStance } from './hall-stance';
import type { Armed } from './hall-standing';
import type { Body, Place } from './hall-types';

// What stands in the slot of reactions for one who fights with arms (DR-737, OR-14369): a blow of the hand that would
// have landed is turned by the blade, and whoever struck it is answered at once. Stones and arrows are not, until it is
// learned again; those are turned too then, and nobody is answered. Then it is a while before there is another.
export class HallParry {
  // From one to the next, in seconds, how much sooner for a level, and how soon at the least; and from how near a blow
  // is one of the hand.
  private static readonly is = { every: 1.8, less: 0.03, least: 0.8, near: 1.1 } as const;
  private ready = 0;
  private tick = 0;
  shots = false;
  constructor(private readonly around: Armed, private readonly stance: HallStance,
    private readonly answers: (way: Place, tick: number) => void) {}
  on(tick: number): void { this.tick = tick; }
  turns({ at: from, round, fighter: { id: who } }: Body): boolean {
    const { around: { player, level, say }, tick } = this, { every, less, least, near } = HallParry.is;
    const shot = HallSpace.far(from, player.at) - round - player.round > near;
    if (this.stance.time < this.ready || (shot && !this.shots)) { return false; }
    const way = HallSpace.way(player.at, from);
    this.ready = this.stance.time + Math.round(Math.max(least, every - less * level()) * HallClock.ticks);
    say({ kind: 'parries', who, at: player.at, way, shot });
    if (!shot) { this.answers(way, tick); }
    return true;
  }
}
