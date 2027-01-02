import { Conditions } from '../ports/conditions';
import type { Cast } from '../rules/charms';
import { Content } from '../content';
import { HallClock } from './hall-clock';
import { HallRested } from './hall-rested';
import { HallSpace } from './hall-space';
import { HallReturned } from './hall-returned';
import type { Around, Passing, Stands } from './hall-standing';
import type { Place } from './hall-types';

// A globe about whoever plays, which spells die on and everybody else walks through (DR-735, OR-14363). The rules lay
// it on them, for as many rounds as they have levels, and say which spells it stops (stopsSpell); the hall says only
// how far off them that is. Once it is gone it is a while before there is another.
export class HallGlobe extends HallRested implements Stands {
  // How far about them it stands, as the books have it, in squares; and how many seconds are between two.
  static readonly is = { far: 2, rests: 8 } as const;
  private readonly lays: string;
  private up = false;
  private readonly returned: HallReturned;
  private tick = 0;
  constructor(readonly ability: string, private readonly around: Around, cast: Cast) {
    super();
    this.returned = new HallReturned(around, cast);
    const laid = Content.abilities.find(a => a.id === ability)?.effects.find(e => e.kind === 'apply');
    if (laid?.kind !== 'apply') { throw new Error(`${ability} lays nothing on whoever casts it`); }
    this.lays = laid.status;
  }
  private get stands(): boolean { return this.around.player.fighter.statuses.some(s => s.id === this.lays); }
  on(tick: number): void {
    const { around, stands } = this;
    this.tick = tick;
    this.returned.on(tick);
    if (this.up && !stands) { this.up = false; this.gone(tick, HallGlobe.is.rests); }
    if (this.up || stands || !this.due(tick)) { return; }
    around.self(this.ability, String(tick));
    this.up = true;
    const rounds = around.player.fighter.statuses.find(s => s.id === this.lays)?.remaining ?? 0;
    around.say({ kind: 'globes', far: HallGlobe.is.far, until: tick + rounds * HallClock.ticks });
  }
  // Where a spell dies that goes from one place to another, if whoever cast it (by) stands outside, and it is one of
  // those that are stopped.
  stops({ ability, by, from, to, who }: Passing): Place | undefined {
    const { around: { player: { at } }, lays } = this, { far } = HallGlobe.is;
    const level = Content.abilities.find(a => a.id === ability)?.spell?.level, most = Conditions.of(lays)?.stopsSpell;
    if (!this.stands || level === undefined || typeof most !== 'number' || level > most) { return undefined; }
    if (HallSpace.far(by, at) <= far || HallSpace.past(from, to, at) > far) { return undefined; }
    const ends = HallSpace.round(from, to, [at, far]);
    this.returned.takes(ends, this.tick, { by: who, ability });
    return ends;
  }
  ends(): void {
    const { fighter } = this.around.player;
    fighter.statuses = fighter.statuses.filter(s => s.id !== this.lays);
  }
}
