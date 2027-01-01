import type { ArenaPainter, Frame } from './arena-painter';

// Whoever can draw an arena, the best first, and one of them drawing it. One that cannot be had is passed over, as
// where there is no WebGL; and one that fails as it draws is done without from then on. The last of them always can,
// and it is the last that begins, and that takes over from one that failed, until the best is asked for (turned): what
// it adds is not worth a slower hand (OR-14205).
export class ArenaPainters {
  now: ArenaPainter;
  private plain = true;
  // The best there is, once it has been made. It is kept while it is put off: a card stands half a second over its
  // programs (OR-14214).
  private best?: ArenaPainter;
  // taken: told of each painter as it takes the floor up.
  constructor(private all: readonly (() => ArenaPainter)[], private readonly taken: (by: ArenaPainter) => void) {
    this.now = this.last();
    this.taken(this.now);
  }
  private last(): ArenaPainter {
    const last = this.all.at(-1);
    if (!last) { throw new Error('Nobody can draw the arena.'); }
    return last();
  }
  // Whether it has been found that there is no other to have.
  get alone(): boolean { return this.all.length < 2; }
  // Whoever would draw it if it were turned now, where there is another to have.
  other(): ArenaPainter | undefined {
    if (!this.plain) { return this.last(); }
    while (!this.alone && !this.best) {
      try { this.best = this.all[0]!(); } catch (e) { this.without('The arena is drawn by another painter', e); }
    }
    return this.best;
  }
  // The best there is, made ready before it is asked for.
  async ready(...how: Parameters<NonNullable<ArenaPainter['ahead']>>): Promise<void> {
    if (!this.plain) { return; }
    try { await this.other()?.ahead?.(...how); } catch (e) { this.without('The arena is drawn by another painter', e); }
  }
  // What was wrong with the last that could not be had, or that failed as it drew.
  why = '';
  private without(said: string, e: unknown): void {
    console.error(said, e);
    this.why = e instanceof Error ? e.message : String(e);
    [this.all, this.best] = [this.all.slice(1), undefined];
  }
  // The best there is in place of the plain one, or the plain one again. Whether there was another to have.
  turned(by = this.other()): boolean {
    if (!by) { return false; }
    this.plain = !this.plain;
    this.takes(by);
    return true;
  }
  private takes(by: ArenaPainter): void {
    const was = this.now;
    this.now = by;
    this.taken(by);
    was.canvas.remove();
    if (was === this.best && was.ahead) { return; }
    if (was === this.best) { this.best = undefined; }
    was.drop();
  }
  // Whether it wants another frame; nothing where it failed, and somebody else has the floor.
  paint(frame: Frame): boolean | undefined {
    try { return this.now.paint(frame); } catch (e) { this.without('The arena goes on with another painter', e); }
    this.plain = true;
    this.takes(this.last());
    return undefined;
  }
}
