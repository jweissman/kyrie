import { Charms, type Cast } from '../rules/charms';
import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body } from './hall-types';

// A ward in the slot of reactions, as Shield is (DR-727): at a blow that would have landed a pane stands up on the side
// it comes from, and takes it. It stands for a moment and takes whatever else comes from there, and not from behind;
// and then it is a while before there is another.
export class HallWard implements Stands {
  // How many seconds it stands, and rests after; and how far to either side of it a blow still falls on it.
  private static readonly is = { stands: 1.6, rests: 5, covers: 1.35 } as const;
  // Which way each pane is from whoever plays, in turns of a circle; and until when they stand.
  private panes: number[] = [];
  private until = 0;
  private ready = 0;
  private tick = 0;
  constructor(readonly ability: string, private readonly around: Around, readonly cast: Cast) {}
  on(tick: number): void {
    this.tick = tick;
    if (this.panes.length && tick >= this.until) { this.falls(); }
  }
  private falls(): void {
    const { player: { fighter } } = this.around;
    [this.panes, this.ready] = [[], this.tick + HallWard.is.rests * HallClock.ticks];
    fighter.statuses = fighter.statuses.filter(s => !this.lays.has(s.id));
    this.lays.clear();
  }
  // What the spell has laid on whoever plays, by the rules, for as long as a pane stands.
  private readonly lays = new Set<string>();
  private laid(): void {
    const { around, around: { player: { fighter } }, tick } = this, had = new Set(fighter.statuses.map(s => s.id));
    around.self(this.ability, String(tick));
    for (const { id } of fighter.statuses) { if (!had.has(id)) { this.lays.add(id); } }
  }
  // Whether it takes a blow that comes from a place. A spell that lays something on whoever casts it lays that too.
  turns({ at: from, fighter: { id: who } }: Body): boolean {
    const { around: { player: { at } }, cast, tick } = this, { stands, covers } = HallWard.is;
    const [x, y] = HallSpace.way(at, from), way = Math.atan2(y, x);
    if (!this.panes.length) {
      if (tick < this.ready) { return false; }
      this.panes = Charms.turns(cast, false).map(turn => way + turn);
      this.until = tick + Math.round(stands * (cast.large + cast.stays / 4) * HallClock.ticks);
      this.laid();
    }
    const pane = this.panes.findIndex(p => Math.abs(Math.atan2(Math.sin(way - p), Math.cos(way - p))) <= covers);
    if (pane >= 0) { this.around.say({ kind: 'turned', who, from, pane, way: this.panes[pane]!, until: this.until }); }
    return pane >= 0;
  }
  get shown(): readonly number[] { return this.panes; }
  ends(): void { this.falls(); }
}
