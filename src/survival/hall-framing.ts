import type { Place, Receipt } from './hall-types';

// Where a film is looked at from (HallFilm): as near as it can be, with all that is seen of it and whoever plays in
// the picture. Most of it is to one side of them, and then so is the view.
export class HallFraming {
  // No nearer than so many squares across; the room left on every side of what there is; how much of its own reach
  // may be past the edge, for a blast or a web; and how far up on the page whoever plays goes from where they stand.
  private static readonly is = { least: 7.5, room: 1.1, reach: 0.65, head: 1.9 } as const;
  // Left, top, right and bottom, from whoever plays.
  private readonly box: [number, number, number, number] = [0, -HallFraming.is.head, 0, 0];
  // most: how many squares across it is at the widest; tall: how tall its picture is, to its width.
  constructor(private readonly most: number, private readonly tall: number) {}
  // What has come of a tick of it, and where whoever plays was then.
  sees(receipts: readonly Receipt[], [x, y]: Place): void {
    const { most, tall, box } = this;
    for (const r of receipts) {
      if (r.kind === 'globes') { this.holds(0, 0, r.far); }
      if (!('at' in r) || !Array.isArray(r.at)) { continue; }
      const [left, up] = [r.at[0] - x, r.at[1] - y];
      if (Math.abs(left) > most / 2 || Math.abs(up) > most * tall / 2) { continue; }
      this.holds(left, up, 'far' in r && ['bursts', 'spins', 'stays', 'circles', 'gives'].includes(r.kind) ? r.far : 0);
    }
    box[1] = Math.min(box[1], -HallFraming.is.head);
  }
  // Somebody stands so far from whoever plays as it begins.
  begins([x, y]: Place): void { this.holds(x, y, 0); }
  private holds(x: number, y: number, far: number): void {
    const { box } = this, by = far * HallFraming.is.reach;
    Object.assign(box, [Math.min(box[0], x - by), Math.min(box[1], y - by), Math.max(box[2], x + by),
      Math.max(box[3], y + by)]);
  }
  // How many squares are seen across it, and where the middle of it is, from whoever plays.
  get view(): { across: number; off: Place } {
    const { box: [left, top, right, bottom], most, tall } = this, { least, room } = HallFraming.is;
    const wide = Math.max(right - left + 2 * room, (bottom - top + 1.4 * room) / tall);
    return { across: Math.min(most, Math.max(least, wide)), off: [(left + right) / 2, (top + bottom) / 2] };
  }
}
