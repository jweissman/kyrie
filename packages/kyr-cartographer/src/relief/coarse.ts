import type { Field } from './field';

// A field drawn small, read as large as the picture is: what changes only slowly over it, and need be worked out no
// finer.
export class Coarse {
  private readonly left: Int32Array;
  private readonly part: Float32Array;
  readonly row: Float32Array;
  // by: how many of the picture's points go to one of the field's.
  constructor(private readonly field: Field, private readonly by: number, wide: number) {
    this.left = new Int32Array(wide); this.part = new Float32Array(wide); this.row = new Float32Array(wide);
    for (let x = 0; x < wide; x++) {
      const u = Math.min(field.wide - 1.001, Math.max(0, (x + 0.5) / by - 0.5));
      this.left[x] = Math.floor(u); this.part[x] = u - Math.floor(u);
    }
  }
  // One row of the picture, read into row.
  read(y: number): Float32Array {
    const { field: { at, wide, tall }, left, part, row } = this,
      v = Math.min(tall - 1.001, Math.max(0, (y + 0.5) / this.by - 0.5));
    const over = Math.floor(v) * wide, t = v - Math.floor(v);
    for (let x = 0; x < row.length; x++) {
      const s = over + left[x]!, u = part[x]!, a = at[s]! + (at[s + 1]! - at[s]!) * u;
      row[x] = a + (at[s + wide]! + (at[s + wide + 1]! - at[s + wide]!) * u - a) * t;
    }
    return row;
  }
}
