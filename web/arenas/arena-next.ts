import { ArenaAside, type Shown } from './arena-aside';
import type { ArenaPainter } from './arena-painter';
import type { ArenaPlay } from './arena-play';

interface Kept { play: ArenaPlay; by: ArenaPainter; shown: Promise<Shown | undefined> }

// The arena that is likeliest to be shown next, made ready while nobody waits for it, and held until it is shown or
// another is likelier (OR-14392): where a way leads that whoever walks comes near to, and the one that they have just
// come out of, which was made anew before, for half a second, each time somebody went back. There is never more than
// one of them, for each holds as much of its pictures as the one that is shown.
export class ArenaNext {
  private kept?: Kept | undefined;
  // makes: in its turn, a little in each frame.
  constructor(private readonly makes: (play: ArenaPlay, by: ArenaPainter) => Promise<Shown | undefined>) {}
  private has(play: ArenaPlay, by: ArenaPainter): boolean { return this.kept?.play === play && this.kept.by === by; }
  nears(play: ArenaPlay, by: ArenaPainter): void {
    if (this.has(play, by)) { return; }
    this.drop();
    const kept: Kept = { play, by, shown: this.makes(play, by).catch(() => undefined) };
    this.kept = kept;
    // One that could not be made is asked for again, and not taken for one that is there.
    void kept.shown.then(shown => { if (!shown && this.kept === kept) { this.kept = undefined; } });
  }
  put(shown: Shown): void {
    this.drop();
    this.kept = { play: shown.standing.play, by: shown.by, shown: Promise.resolve(shown) };
  }
  // It is the page's from now on; nothing where another was made, or for another painter.
  async take(play: ArenaPlay, by: ArenaPainter): Promise<Shown | undefined> {
    const { kept } = this;
    if (!kept || !this.has(play, by)) { return undefined; }
    this.kept = undefined;
    return kept.shown;
  }
  drop(): void {
    const { kept } = this;
    this.kept = undefined;
    void kept?.shown.then(shown => { if (shown) { ArenaAside.let(shown); } });
  }
}
