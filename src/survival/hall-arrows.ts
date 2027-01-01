import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Place } from './hall-types';

// Protection from Arrows in the aura (DR-735): whatever is shot at whoever plays stops in the air an arm's length off
// them, hangs there and drops. The rules lay it on them, and say how much harm it takes before it is worn out
// (missileWard); then it is a while before there is another. Spells, clubs and teeth come through it as ever.
export class HallArrows implements Stands {
  // How far off they stop, in squares; and how many seconds are between two.
  static readonly is = { far: 1.05, rests: 9, lays: 'arrow_ward' } as const;
  private ready = 0;
  private up = false;
  constructor(readonly ability: string, private readonly around: Around) {}
  // How much harm it would take yet.
  get left(): number {
    return this.around.player.fighter.statuses.find(s => s.id === HallArrows.is.lays)?.amount ?? 0;
  }
  on(tick: number): void {
    const { around, left } = this;
    if (this.up && !left) { [this.up, this.ready] = [false, tick + HallArrows.is.rests * HallClock.ticks]; }
    if (left || tick < this.ready) { return; }
    this.ends();
    around.self(this.ability, String(tick));
    this.up = true;
  }
  // Where something that is shot from one place to another, in a tick, stops in the air, if it does.
  hangs(from: Place, to: Place): Place | undefined {
    const { around: { player: { at } } } = this, { far } = HallArrows.is;
    if (!this.left || HallSpace.past(from, to, at) > far) { return undefined; }
    return HallSpace.round(from, to, [at, far]);
  }
  ends(): void {
    const { fighter } = this.around.player;
    fighter.statuses = fighter.statuses.filter(s => s.id !== HallArrows.is.lays);
  }
}
