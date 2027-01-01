import { Conditions } from '../ports/conditions';
import { Content } from '../content';
import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Around, Passing, Stands } from './hall-standing';
import type { Place } from './hall-types';

// A globe about whoever plays, which spells die on and everybody else walks through (DR-735, OR-14363). The rules lay
// it on them, for as many rounds as they have levels, and say which spells it stops (stopsSpell); the hall says only
// how far off them that is. Once it is gone it is a while before there is another.
export class HallGlobe implements Stands {
  // How far about them it stands, as the books have it, in squares; and how many seconds are between two.
  static readonly is = { far: 2, rests: 8 } as const;
  private readonly lays: string;
  private ready = 0;
  private up = false;
  constructor(readonly ability: string, private readonly around: Around) {
    const laid = Content.abilities.find(a => a.id === ability)?.effects.find(e => e.kind === 'apply');
    if (laid?.kind !== 'apply') { throw new Error(`${ability} lays nothing on whoever casts it`); }
    this.lays = laid.status;
  }
  private get stands(): boolean { return this.around.player.fighter.statuses.some(s => s.id === this.lays); }
  on(tick: number): void {
    const { around, stands } = this;
    if (this.up && !stands) { [this.up, this.ready] = [false, tick + HallGlobe.is.rests * HallClock.ticks]; }
    if (this.up || stands || tick < this.ready) { return; }
    around.self(this.ability, String(tick));
    this.up = true;
    const rounds = around.player.fighter.statuses.find(s => s.id === this.lays)?.remaining ?? 0;
    around.say({ kind: 'globes', far: HallGlobe.is.far, until: tick + rounds * HallClock.ticks });
  }
  // Where a spell dies that goes from one place to another, if whoever cast it (by) stands outside, and it is one of
  // those that are stopped.
  stops({ ability, by, from, to }: Passing): Place | undefined {
    const { around: { player: { at } }, lays } = this, { far } = HallGlobe.is;
    const level = Content.abilities.find(a => a.id === ability)?.spell?.level, most = Conditions.of(lays)?.stopsSpell;
    if (!this.stands || level === undefined || typeof most !== 'number' || level > most) { return undefined; }
    return HallSpace.far(by, at) > far && HallSpace.past(from, to, at) <= far ? HallGlobe.met(from, to, at) : undefined;
  }
  // Where it comes to the round of it; or where it is, if they have gone toward it and it is within that already.
  private static met(from: Place, to: Place, at: Place): Place {
    let [out, in_] = [0, 1];
    for (let i = 0; i < 12; i++) {
      const half = (out + in_) / 2;
      if (HallSpace.far(this.on(from, to, half), at) > this.is.far) { out = half; } else { in_ = half; }
    }
    return this.on(from, to, in_);
  }
  private static on(from: Place, to: Place, part: number): Place {
    return [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part];
  }
  ends(): void {
    const { fighter } = this.around.player;
    fighter.statuses = fighter.statuses.filter(s => s.id !== this.lays);
  }
}
