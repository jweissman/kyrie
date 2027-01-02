import { ForestLie } from './forest-lie';
import { SolidChance } from './solid-chance';
import { SquaredBody } from './solid-body';
import type { U, V } from './solid-types';
import { Ways } from './solid-ways';
import type { Solids } from './solids';

// One hedge of the fields by the forest road, along its line: of one piece from end to end, uneven all over, and going
// down round at its ends.
export class ForestHedge {
  private readonly long: readonly number[];
  private readonly whole: number;
  constructor(private readonly line: readonly U[]) {
    this.long = line.slice(1).map(([c, d], i) => Math.hypot(c - line[i]![0], d - line[i]![1]));
    this.whole = this.long.reduce((a, b) => a + b, 0);
  }
  put(of: Solids): void {
    const { whole } = this;
    of.hung({ many: [14, Math.ceil(whole / 0.55)], stuff: 'leaf', cast: true, shade: 0.9, whole: true,
      about: this.foot.bind(this), at: this.at.bind(this) });
    for (let s = 0.7; s < whole - 0.7; s += 0.7) {
      const [x, y, z] = this.foot(s / whole);
      of.bodies.push(new SquaredBody([x, y, z + 0.6], [0.5, 0.5, 0.9], Ways.plain));
    }
  }
  private foot(b: number): V {
    const [x, y] = this.middle(Math.min(1, b) * this.whole);
    return [x, y, ForestLie.one.high(x, y)];
  }
  // Where its middle is so far along it, by how long each part of it is.
  private middle(far: number): U {
    const { line, long } = this;
    let [i, left] = [0, Math.max(0, far)];
    while (i < long.length - 1 && left > long[i]!) { left -= long[i]!; i++; }
    const [[a, b], [c, d]] = [line[i]!, line[i + 1]!], t = Math.min(1, left / long[i]!);
    return [a + (c - a) * t, b + (d - b) * t];
  }
  private at(a: number, b: number): V {
    const { whole } = this, { noise } = SolidChance, part = Math.max(0, Math.min(1, b)), s = part * whole;
    const [x, y, z] = this.foot(part), near = Math.min(1, Math.min(s, whole - s) / 0.7);
    const end = Math.sqrt(Math.max(0.0004, 1 - (1 - near) ** 2));
    const turn = (a - 0.25) * 2 * Math.PI, [c, n] = [Math.cos(turn), Math.sin(turn)];
    const uneven = 1 + 0.2 * noise(s * 0.9, c * 1.6 + 4, n * 1.6) + 0.1 * noise(s * 2.3, c * 4, n * 4);
    const out = 0.62 / (c ** 4 + n ** 4) ** 0.25 * uneven * end;
    const [p, q] = [this.middle(s - 0.1), this.middle(s + 0.1)], far = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [x - (q[1] - p[1]) / far * c * out, y + (q[0] - p[0]) / far * c * out, z + 0.72 * end + n * out * 1.55];
  }
}
