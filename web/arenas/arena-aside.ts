import type { ArenaBelow } from './arena-below';
import type { ArenaFloors } from './arena-floors';
import type { ArenaOpened } from './arena-opened';
import type { ArenaOver } from './arena-over';
import type { ArenaPainter, Frame } from './arena-painter';
import type { ArenaPlay } from './arena-play';
import type { ArenaStanding } from './arena-standing';
import type { ArenaStoreys } from './arena-storeys';

// An arena as it is shown by one painter: its tiles, with those of the other storeys where it is one of several; what
// is under them and what hangs over them; and all that stands there.
export interface Shown { by: ArenaPainter; floors: ArenaFloors; storeys?: ArenaStoreys; below: ArenaBelow;
  over: ArenaOver; standing: ArenaStanding; opened: ArenaOpened }
// Whoever makes that, a little at a time (wait: until the page has had its turn); what there is to draw of it now, and
// whether more of it is on its way; the next frame of the page; and until nobody is at anything there.
interface How { made(play: ArenaPlay, by: ArenaPainter, wait: () => Promise<unknown>): Promise<Shown>;
  told(shown: Shown): { frame: Frame; more: boolean }; next(): Promise<unknown>;
  still(): Promise<unknown> }

// What another painter would show, made, handed over and drawn out of sight, a little in each frame, while the one
// there is goes on; and kept for as long as it is put off. Made as it was asked for, the page stood four times, for a
// tenth of a second and more (OR-14214).
export class ArenaAside {
  // How many frames are waited for the tiles in view, at the most.
  private static readonly most = 90;
  private kept?: Shown;
  constructor(private readonly how: How) {}
  private holds(play: ArenaPlay, by: ArenaPainter): boolean {
    return this.kept?.by === by && this.kept.standing.play === play;
  }
  async make(play: ArenaPlay, by: ArenaPainter): Promise<void> {
    if (this.holds(play, by)) { return; }
    this.drop();
    const { how } = this, shown = await how.made(play, by, how.next);
    await this.settled(shown);
    // The first time that each thing is drawn is the dearest: so the floor goes first, and then what stands on it.
    for (const less of [{ things: [], over: [] }, { over: [] }, {}]) {
      await how.still();
      by.paint({ ...how.told(shown).frame, ...less });
      await how.next();
    }
    this.kept = shown;
  }
  // The tiles of the view as it is now, one of them in a frame.
  private async settled(shown: Shown): Promise<void> {
    for (let i = 0; i < ArenaAside.most && this.how.told(shown).more; i++) { await this.how.next(); }
  }
  // It is the page's from now on, drawn as all is now.
  async taken(play: ArenaPlay, by: ArenaPainter): Promise<Shown> {
    await this.make(play, by);
    const shown = this.kept!;
    await this.settled(shown);
    by.paint(this.how.told(shown).frame);
    this.kept = undefined;
    return shown;
  }
  put(shown: Shown): void { this.drop(); this.kept = shown; }
  drop(): void { if (this.kept) { ArenaAside.let(this.kept); } this.kept = undefined; }
  static let({ floors, below, over, standing, opened }: Shown): void {
    for (const part of [floors, below, over, standing, opened]) { part.drop(); }
  }
}
