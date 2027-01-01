import type { ArenaPainter, Frame } from './arena-painter';

// Whoever can draw an arena, the best first, and one of them drawing it. One that cannot be had is passed over, as
// where there is no WebGL; and one that fails as it draws is done without from then on. The last of them always can,
// and it is the last that begins, until the others are asked for (turned): what they add is not worth a slower hand
// (OR-14205).
export class ArenaPainters {
  now: ArenaPainter;
  private plain = true;
  // taken: told of each painter as it takes the floor up.
  constructor(private all: readonly (() => ArenaPainter)[], private readonly taken: (by: ArenaPainter) => void) {
    this.now = this.next();
  }
  private next(): ArenaPainter {
    const first = this.plain ? this.all.at(-1) : this.all[0];
    if (!first) { throw new Error('Nobody can draw the arena.'); }
    try {
      const painter = first();
      this.taken(painter);
      return painter;
    } catch (e) { console.error('The arena is drawn by another painter', e); this.without(); return this.next(); }
  }
  // Whether it has been found that there is no other to have.
  get alone(): boolean { return this.all.length < 2; }
  private without(): void { this.all = this.all.slice(1); this.plain = this.all.length < 2; }
  // The best there is in place of the plain one, or the plain one again. Whether there was another to have.
  turned(): boolean {
    if (this.all.length < 2) { return false; }
    this.plain = !this.plain;
    this.changed();
    return true;
  }
  private changed(): void {
    const was = this.now;
    this.now = this.next();
    was.canvas.remove();
    was.drop();
  }
  // Whether it wants another frame; nothing where it failed, and somebody else has the floor.
  paint(frame: Frame): boolean | undefined {
    try { return this.now.paint(frame); } catch (e) { console.error('The arena goes on with another painter', e); }
    this.without();
    this.changed();
    return undefined;
  }
}
