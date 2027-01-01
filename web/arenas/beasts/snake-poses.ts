import type { V } from '../figure/space';
import { Rig, type Moved } from './rig';
import { SnakeBone as B, type SnakeFrame } from './snake-frame';
import { Wings, type Spread } from './wings';

// How it lies at a moment: the ends of its lengths, from its neck back; how far its head is lifted from the way its
// neck goes, and turned aside; its jaw; and how far it is rolled over.
interface Held { line: readonly V[]; head?: number; look?: number; jaw?: number; over?: number; wings?: Spread }

// A serpent as it lies, goes, strikes, shrinks back and dies. It goes along the line that its head has gone, and so
// every length of it passes over the same floor.
export class SnakePoses {
  constructor(private readonly to: SnakeFrame) {}
  private get wave(): number { return this.to.m.long * (this.to.m.legs ? 0.9 : 0.46); }
  get strides(): readonly [walk: number, run: number] { return [this.wave / 100, this.wave / 100]; }
  private row({ line, head = 0, look = 0, jaw = 0, over = 0, wings = { up: 0, fold: 1 } }: Held): Float32Array {
    const rig = new Rig(), { to } = this;
    for (let i = 0; i < B.many; i++) { rig.set(B.body + i, this.laid(line[i]!, line[i + 1]!, i, over)); }
    const neck = line[0]!, from = line[1]!, aside = Math.atan2(neck[1] - from[1], neck[0] - from[0]);
    const at = to.line[0]!, by: V = [neck[0] - at[0], neck[1] - at[1], neck[2] - at[2]];
    rig.set(B.head, Rig.turned(at, { lift: head, aside: aside * 0.6 + look, over }, by));
    rig.hang(B.jaw, B.head, at, { lift: -jaw });
    Wings.hold(rig, rig.of(B.body + to.winged), to.wing, [to.m, wings]);
    return rig.rows;
  }
  // One length, brought from where it is at rest to lie between two places.
  private laid([x, y, z]: V, [tx, ty, tz]: V, i: number, over: number): Moved {
    const at = this.to.line[i]!, [dx, dy, dz] = [x - tx, y - ty, z - tz];
    return Rig.turned(at, { lift: Math.atan2(dz, Math.hypot(dx, dy)), aside: Math.atan2(dy, dx), over },
      [x - at[0], y - at[1], z - at[2]]);
  }
  // The line that it goes along, so far through one wave of it: where its neck is, and then back from there by its
  // lengths. wide: how far to either side, in parts of a wave; rises: how high its neck is, and over how many of its
  // lengths it comes down from that.
  private along(part: number, wide: number, [rises, over]: readonly [number, number] = [0, 1], ahead = 0): V[] {
    const { wave, to: { step, line, m: { aloft = 0 } } } = this, k = 2 * Math.PI / wave, out: V[] = [];
    let x = part * wave;
    const first = x, z = line[0]![2] + aloft;
    for (let i = 0; i <= B.many; i++) {
      const u = Math.max(0, 1 - i / over), high = rises * u * u * (3 - 2 * u), calm = 1 - 0.75 * u;
      out.push([x - first + line[0]![0] + ahead * u, Math.sin(x * k) * wide * wave * calm, z + high]);
      // So much less of a length goes along the floor as the line goes across it and up.
      const next = Math.max(0, 1 - (i + 1) / over),
        climbs = Math.min(0.9, Math.abs(high - rises * next * next * (3 - 2 * next)) / step);
      const across = Math.cos(x * k) * k * wide * wave * calm;
      x -= step * Math.sqrt(1 - climbs ** 2) / Math.hypot(1, across);
    }
    return out;
  }
  // How high it holds its head at rest.
  private get rears(): readonly [number,
    number] { const { long, rears } = this.to.m; return [long * rears, 2 + rears * 26]; }
  private beats(part: number): Spread | undefined {
    return this.to.m.aloft
      ? { up: 0.1 + 0.7 * Math.sin(part * 2 * Math.PI), hand: 0.4 * Math.sin(part * 2 * Math.PI - 0.9) } : undefined;
  }
  still(part: number): Float32Array {
    const t = part * 2 * Math.PI, [high, over] = this.rears, { legs, aloft } = this.to.m;
    return this.row({ line: this.along(aloft ? part : 0.1, legs ? 0.05 : 0.17,
      [high * (1 + 0.05 * Math.sin(t)), over]), look: 0.2 * Math.sin(t), head: -0.05, wings: this.beats(part) });
  }
  walk(part: number): Float32Array {
    const { legs } = this.to.m, [high, over] = this.rears;
    return this.row({ line: this.along(part, legs ? 0.05 : 0.13, [high * 0.5, over]), head: 0,
      wings: this.beats(part) });
  }
  run(part: number): Float32Array {
    const { legs } = this.to.m, [high, over] = this.rears;
    return this.row({ line: this.along(part, legs ? 0.04 : 0.1, [high * 0.25, over]), wings: this.beats(part) });
  }
  // Drawn back and up with its mouth open, and then thrown forward at its full height.
  strike(part: number): Float32Array {
    const back = Rig.eased(part, 0, 0.3) * (1 - Rig.eased(part, 0.32, 0.5)),
      home = Rig.eased(part, 0.34, 0.5) * (1 - Rig.eased(part, 0.62, 1));
    const [high, over] = this.rears, { long, legs } = this.to.m, most = Math.max(high, long * 0.1);
    const up = high + most * (0.4 * back) + (most * 0.55 - high) * home, reach = Math.max(over, 7);
    return this.row({ line: this.along(0.1, legs ? 0.05 : 0.17 - 0.05 * home, [up, reach],
      long * (0.17 * home - 0.07 * back)), head: 0.3 * back - 0.1 * home, jaw: 0.75 * Math.max(back, home),
      wings: this.beats(part) });
  }
  hurt(): Float32Array {
    const [high, over] = this.rears, { long, legs } = this.to.m;
    return this.row({ line: this.along(0.3, legs ? 0.1 : 0.24, [high * 1.15, over], -long * 0.1), head: 0.5, look: 0.6,
      jaw: 0.4, wings: this.beats(0.2) });
  }
  // It writhes, and lies still on its back with its belly up.
  falls(part: number): Float32Array {
    const [high, over] = this.rears, { aloft = 0, legs } = this.to.m, u = Rig.eased(part, 0, 0.8);
    const line = this.along(0.1 + 0.5 * u, (legs ? 0.05 : 0.17) + 0.08 * Math.sin(part * Math.PI),
      [high * (1 - u), over]).map(([x, y, z]): V => [x, y, z - aloft * u]);
    return this.row({ line, over: Math.PI * 0.85 * u, jaw: 0.3 * u, wings: { up: 0.5 * (1 - u), fold: 0.3 } });
  }
}
