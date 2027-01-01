import type { Around, Stands } from './hall-standing';

// Shield in a slot: cast on whoever plays, and again as soon as it is over. What it turns aside is the rules' to say.
export class HallWard implements Stands {
  readonly ability = 'force_shield';
  private static readonly is = 'shield_disk';
  constructor(private readonly around: Around) {}
  on(tick: number): void {
    const { player: { fighter: { statuses } } } = this.around;
    if (!statuses.some(s => s.id === HallWard.is)) { this.around.self(this.ability, String(tick)); }
  }
  ends(): void {
    const { player: { fighter } } = this.around;
    fighter.statuses = fighter.statuses.filter(s => s.id !== HallWard.is);
  }
}
