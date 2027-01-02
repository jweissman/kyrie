// How far past whoever walks it the view looks, for the sake of what a place has to show: in squares, to the north of
// them, or to the south where it is less than nothing. It comes to what the place asks for by and by, as one goes from
// one storey to the next; and it is never so far that they are near the edge of what is seen, however near that is. (On
// the king's Rose Terrace, 1 January, whoever had the view near was gone from it in one frame.)
export class ArenaLean {
  // The most of it, as a part of what is seen from top to foot; and how long most of the way takes, in milliseconds.
  static readonly most = 0.27;
  private static readonly slow = 450;
  private of?: string;
  private far = 0;
  // tall: how many squares are seen from top to foot; ms: since it was last asked, or none where it is to be there now.
  at(kind: string, asked: number, tall: number, ms = 0): number {
    const most = tall * ArenaLean.most, want = Math.max(-most, Math.min(most, asked));
    const on = this.of !== undefined && (ms > 0 || this.of !== kind);
    this.far = on ? want + (this.far - want) * Math.exp(-ms / ArenaLean.slow) : want;
    this.of = kind;
    return this.far;
  }
}
