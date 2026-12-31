import type { Field } from './field';

// A field drawn small, read as large as the picture is: what changes only slowly over it, and need be worked out no
// finer.
export class Coarse {
  private readonly left: Int32Array;
  private readonly part: Float32Array;
  // The field's own row at the height of the picture's.
  private readonly level: Float32Array;
  readonly row: Float32Array;
  // by: how many of the picture's points go to one of the field's.
  constructor(private readonly field: Field, private readonly by: number, wide: number) {
    this.left = new Int32Array(wide); this.part = new Float32Array(wide); this.row = new Float32Array(wide);
    this.level = new Float32Array(field.wide);
    for (let x = 0; x < wide; x++) {
      const u = Math.min(field.wide - 1.001, Math.max(0, (x + 0.5) / by - 0.5));
      this.left[x] = Math.floor(u); this.part[x] = u - Math.floor(u);
    }
  }
  // One row of the picture, read into row.
  read(y: number): Float32Array {
    const { field: { at, wide, tall }, left, part, level, row } = this,
      v = Math.min(tall - 1.001, Math.max(0, (y + 0.5) / this.by - 0.5));
    const over = Math.floor(v) * wide, t = v - Math.floor(v);
    for (let i = 0, s = over; i < wide; i++, s++) { level[i] = at[s]! + (at[s + wide]! - at[s]!) * t; }
    for (let x = 0; x < row.length; x++) {
      const i = left[x]!, a = level[i]!;
      row[x] = a + (level[i + 1]! - a) * part[x]!;
    }
    return row;
  }
}
