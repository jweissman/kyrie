import { Coarse } from './coarse';
import { Field } from './field';
import { Grain } from './grain';
import type { Sheet } from './sheet';
import type { Walls } from './walls';

// A floor from without: whatever is lowest on the page of it, wall or floor, stands on a foot of its own, whose face is
// seen below it; and past the foot its shadow lies, to the right.
export class Outside {
  // How far down its face each point is, in points, from 1 at the top; nothing where there is none.
  readonly low: Uint16Array;
  // How much shadow lies on the ground there.
  readonly cast: Coarse;
  readonly deep: number;
  private static readonly aside = 0.62;
  constructor(sheet: Sheet, { high }: Walls) {
    const { wide, tall, unit, open, wall: { foot, worn } } = sheet;
    this.deep = foot ? Math.max(1, Math.round(unit * foot)) : 0; this.low = new Uint16Array(wide * tall);
    const { low, deep } = this, since = new Int32Array(wide).fill(deep);
    for (let y = 0, s = 0; y < tall; y++) {
      for (let x = 0; x < wide; x++, s++) {
        if (high[s] || open.at[s]! > 0.5) { since[x] = 0; } else if (++since[x]! <= deep) { low[s] = since[x]!; }
      }
    }
    if (worn) { this.fallen(sheet); }
    this.cast = new Coarse(this.shadow(sheet, high), unit / 4, wide);
  }
  // Its shadow, drawn small: it has no hard edge.
  private shadow({ wide, tall, unit, open, from: { across, down }, wall: { foot } }: Sheet, high: Uint16Array): Field {
    const out = new Field(across * 4, down * 4), full = Math.max(foot, 1) * 6.4, { aside } = Outside, by = unit / 4;
    let last = new Float32Array(out.wide), now = new Float32Array(out.wide);
    // What has no foot is no higher than the land, and lays no shadow on it.
    for (let j = 0, s = 0; foot && j < out.tall; j++) {
      const row = Math.min(tall - 1, Math.floor((j + 0.5) * by)) * wide;
      for (let i = 0; i < out.wide; i++, s++) {
        const at = row + Math.min(wide - 1, Math.floor((i + 0.5) * by));
        now[i] = high[at] || open.at[at]! > 0.5 ? full
          : Math.max(0, last[i]! * (1 - aside) + (i ? last[i - 1]! : 0) * aside - 1);
        out.at[s] = now[i]! / full;
      }
      [last, now] = [now, last];
    }
    return out;
  }
  // Where the foot of it is broken, less of it is seen.
  private fallen(sheet: Sheet): void {
    const { unit, wide, tall } = sheet, { low, deep } = this;
    const grain = Grain.of(unit * 1.4, 28), row = sheet.row();
    for (let y = 0, s = 0; y < tall; y++) {
      sheet.grain(grain, y, row);
      for (let x = 0; x < wide; x++, s++) { if (low[s]! > deep * Math.min(1, 0.35 + row[x]! * 1.3)) { low[s] = 0; } }
    }
  }
}
