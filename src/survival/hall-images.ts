import { HallClock } from './hall-clock';
import type { Around, Stands } from './hall-standing';
import type { Body } from './hall-types';

// Fork alone in the aura: mirror images stand about whoever has it, by the spell of that name, each of which takes a
// blow as the rules have it (Images); and there are more of them a while after the last has gone.
export class HallImages implements Stands {
  static readonly spell = 'mirror_image';
  private static readonly is = { status: 'mirror_images', rests: 6, most: 4 } as const;
  readonly ability = HallImages.spell;
  private ready = 0;
  private had = 0;
  // How many have been struck away since this was last asked.
  lost(): number {
    const { many, had } = this;
    this.had = many;
    return Math.max(0, had - many);
  }
  // One has been caught, and is no more.
  spends(): void {
    const one = this.around.player.fighter.statuses.find(s => s.id === HallImages.is.status);
    if (one?.images) { one.images--; }
  }
  // One more, of those that stand there; or all of them anew, where none does.
  joins(tick: number): void {
    const one = this.around.player.fighter.statuses.find(s => s.id === HallImages.is.status);
    if (one?.images) { one.images = Math.min(HallImages.is.most, one.images + 1); } else { this.ready = tick; }
  }
  // A blow from one who goes by the nose, whom they do not deceive, falls as if they were not there: they are put
  // aside for it, and are for whoever asked to put back.
  apart(): Body['fighter']['statuses'] {
    const { fighter } = this.around.player, kept = fighter.statuses.filter(s => s.id === HallImages.is.status);
    fighter.statuses = fighter.statuses.filter(s => s.id !== HallImages.is.status);
    return kept;
  }
  again(tick: number): void { this.ready = tick; }
  constructor(private readonly around: Around) {}
  get many(): number {
    return this.around.player.fighter.statuses.find(s => s.id === HallImages.is.status)?.images ?? 0;
  }
  on(tick: number): void {
    const { fighter } = this.around.player;
    if (this.many) { this.ready = tick + HallImages.is.rests * HallClock.ticks; return; }
    if (tick < this.ready) { return; }
    fighter.statuses = fighter.statuses.filter(s => s.id !== HallImages.is.status);
    this.around.self(this.ability, String(tick));
  }
  ends(): void {
    const { fighter } = this.around.player;
    fighter.statuses = fighter.statuses.filter(s => s.id !== HallImages.is.status);
  }
}
