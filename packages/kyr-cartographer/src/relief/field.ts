// One number for every point of a picture, row by row; and what is asked of a whole one at once.
export class Field {
  readonly at: Float32Array;
  constructor(readonly wide: number, readonly tall: number, fill = 0) {
    this.at = new Float32Array(wide * tall);
    if (fill) { this.at.fill(fill); }
  }
  // Each point the mean of those about it, so many points off, over and over.
  blurred(reach: number, times = 2): Field {
    const r = Math.max(1, Math.round(reach * 0.95)), out = new Field(this.wide, this.tall),
      by = new Field(this.wide, this.tall);
    out.at.set(this.at);
    for (let n = 0; n < times; n++) { out.across(r, by); by.down(r, out); }
    return out;
  }
  private across(r: number, out: Field): void {
    const { wide, tall, at } = this, share = 1 / (2 * r + 1), to = out.at, last = wide - 1;
    for (let y = 0; y < tall; y++) {
      const row = y * wide, first = at[row]!, end = at[row + last]!;
      let sum = first * (r + 1);
      for (let x = 0; x < r; x++) { sum += at[row + Math.min(x, last)]!; }
      const whole = Math.max(0, wide - r - 1);
      for (let x = 0; x < wide; x++) {
        if (x > r && x < whole) { sum += at[row + x + r]! - at[row + x - r - 1]!; }
        else { sum += (x + r <= last ? at[row + x + r]! : end) - (x > r ? at[row + x - r - 1]! : first); }
        to[row + x] = sum * share;
      }
    }
  }
  // A row at a time, whatever lies on it added and what lies past it taken off, so that the picture is read in order.
  private down(r: number, out: Field): void {
    const { wide, tall, at } = this, share = 1 / (2 * r + 1), to = out.at, sum = new Float32Array(wide);
    for (let y = -r - 1; y < r; y++) {
      const row = Math.min(Math.max(y, 0), tall - 1) * wide;
      for (let x = 0; x < wide; x++) { sum[x]! += at[row + x]!; }
    }
    for (let y = 0; y < tall; y++) {
      const row = y * wide, on = Math.min(y + r, tall - 1) * wide, off = Math.max(y - r - 1, 0) * wide;
      for (let x = 0; x < wide; x++) {
        const v = sum[x]! + at[on + x]! - at[off + x]!;
        sum[x] = v; to[row + x] = v * share;
      }
    }
  }
  // So much of another added to it.
  more({ at }: Field, by: number): void { for (let s = 0; s < at.length; s++) { this.at[s]! += at[s]! * by; } }
  // At every point the more of this one and another.
  most({ at }: Field): void {
    for (let s = 0; s < at.length; s++) { if (at[s]! > this.at[s]!) { this.at[s] = at[s]!; } }
  }
  // The same drawn small: each point the mean of a few of this one's in the square it stands for.
  small(by: number, wide: number, tall: number): Field {
    const out = new Field(wide, tall), { at } = this, most = this.wide - 1;
    for (let j = 0, s = 0; j < tall; j++) {
      for (let i = 0; i < wide; i++, s++) {
        for (const v of Field.about) {
          const row = Math.min(this.tall - 1, Math.floor((j + v) * by)) * this.wide;
          for (const u of Field.about) { out.at[s]! += at[row + Math.min(most, Math.floor((i + u) * by))]! / 4; }
        }
      }
    }
    return out;
  }
  private static readonly about = [1 / 4, 3 / 4] as const;
  // How far each point is from the nearest that is more than half, and no farther than it is asked.
  far(most: number): Field {
    const { wide, tall, at } = this, out = new Field(wide, tall), to = out.at, d = Math.SQRT2;
    for (let s = 0; s < at.length; s++) { to[s] = at[s]! > 0.5 ? 0 : most; }
    for (let y = 0; y < tall; y++) {
      for (let x = 0, s = y * wide; x < wide; x++, s++) {
        let v = to[s]!;
        if (!v) { continue; }
        if (x) { v = Math.min(v, to[s - 1]! + 1); }
        if (y) { v = Math.min(v, to[s - wide]! + 1, x ? to[s - wide - 1]! + d : most,
          x < wide - 1 ? to[s - wide + 1]! + d : most); }
        to[s] = v;
      }
    }
    for (let y = tall - 1; y >= 0; y--) {
      for (let x = wide - 1, s = y * wide + x; x >= 0; x--, s--) {
        let v = to[s]!;
        if (!v) { continue; }
        if (x < wide - 1) { v = Math.min(v, to[s + 1]! + 1); }
        if (y < tall - 1) {
          v = Math.min(v, to[s + wide]! + 1, x ? to[s + wide - 1]! + d : most,
            x < wide - 1 ? to[s + wide + 1]! + d : most);
        }
        to[s] = v;
      }
    }
    return out;
  }
}
