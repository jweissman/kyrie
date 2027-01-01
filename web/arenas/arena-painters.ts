import type { ArenaPainter, Frame } from './arena-painter';

// Whoever can draw an arena, the best first, and one of them drawing it. One that cannot be had is passed over, as
// where there is no WebGL; and one that fails as it draws is done without from then on. The last of them always can.
export class ArenaPainters {
  now: ArenaPainter;
  // taken: told of each painter as it takes the floor up, and again of the next.
  constructor(private others: readonly (() => ArenaPainter)[], private readonly taken: (by: ArenaPainter) => void) {
    this.now = this.next();
  }
  private next(): ArenaPainter {
    const [first, ...others] = this.others;
    if (!first) { throw new Error('Nobody can draw the arena.'); }
    this.others = others;
    try {
      const painter = first();
      this.taken(painter);
      return painter;
    } catch (e) { console.error('The arena is drawn by another painter', e); return this.next(); }
  }
  // Whether it wants another frame; nothing where it failed, and somebody else has the floor.
  paint(frame: Frame): boolean | undefined {
    try { return this.now.paint(frame); } catch (e) { console.error('The arena goes on with another painter', e); }
    this.now.canvas.remove();
    this.now.drop();
    this.now = this.next();
    return undefined;
  }
}
