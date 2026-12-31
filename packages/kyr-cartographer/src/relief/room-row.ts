import type { Finish } from './finishes';
import type { Sheet } from './sheet';

// How the rooms along a row of the picture are finished: the light of each on its floor and on the walls that face it,
// and what those are of. A row is asked for from the foot of the picture up, and worked out where a square begins.
export class RoomRow {
  readonly floor: Float32Array;
  readonly wall: Float32Array;
  // What the wall over each column of squares is finished in.
  readonly faces: (Finish | undefined)[] = [];
  private at = -1;
  private under = -1;
  constructor(private readonly sheet: Sheet) {
    this.floor = new Float32Array(sheet.wide).fill(1); this.wall = new Float32Array(sheet.wide).fill(1);
  }
  // A wall that is plastered: darker by the foot, where it is rubbed, with a line over that.
  static plaster(up: number): number { return up < 0.09 ? 0.62 : up < 0.3 ? 0.84 : up < 0.34 ? 0.7 : 1.02; }
  read(y: number): void {
    const { finishes, unit } = this.sheet;
    if (!finishes) { return; }
    // The face of a wall is that of the room at its foot.
    const [at, under] = [Math.floor(y / unit), Math.floor(y / unit + 0.3)];
    if (at !== this.at) { this.at = at; this.fill(this.floor, at); }
    if (under !== this.under) { this.under = under; this.fill(this.wall, under, this.faces); }
  }
  private fill(row: Float32Array, down: number, faces?: (Finish | undefined)[]): void {
    const { sheet } = this, { unit, finishes, from: { across } } = sheet;
    for (let i = 0; i < across; i++) {
      const own = finishes!.at(sheet.square(i, down));
      row.fill(own?.air ?? 1, i * unit, (i + 1) * unit);
      if (faces) { faces[i] = own; }
    }
  }
}
