import { HallClock } from './hall-clock';
import type { Around, Stands } from './hall-standing';

// Fork alone in the aura: mirror images stand about whoever has it, by the spell of that name, each of which takes a
// blow as the rules have it (Images); and there are more of them a while after the last has gone.
export class HallImages implements Stands {
  static readonly spell = 'mirror_image';
  private static readonly is = { status: 'mirror_images', rests: 6 } as const;
  readonly ability = HallImages.spell;
  private ready = 0;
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
