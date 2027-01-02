import type { V } from './space';

// A length of a limb: from where to where it was as it was struck; and by their numbers, whose movement is its own,
// and whose is that of whatever it hangs on.
export interface Length { at: number; on: number; from: V; to: V }

// How parts have moved, twelve numbers to each, three rows of four (Bones), one after another in one long row: some
// hundreds are reckoned in a frame, and nothing is made for any of them.
export class Swing {
  private static readonly turn = new Float64Array(9);
  static readonly spare = new Float64Array(3);
  // How a length has moved that goes with whatever it hangs on, and has then been swung, by the shortest way, to lie
  // from one place to another: it is turned about itself by no more than that is. ends: those two places.
  static to(all: Float64Array, { at, on, from: a, to: b }: Length, ends: Float64Array): void {
    const n = at * 12, o = on * 12, p = b[0] - a[0], q = b[1] - a[1], r = b[2] - a[2];
    let ux = all[o]! * p + all[o + 1]! * q + all[o + 2]! * r, uy = all[o + 4]! * p + all[o + 5]! * q + all[o + 6]! * r,
      uz = all[o + 8]! * p + all[o + 9]! * q + all[o + 10]! * r;
    let vx = ends[3]! - ends[0]!, vy = ends[4]! - ends[1]!, vz = ends[5]! - ends[2]!;
    const long = 1 / (Math.sqrt(ux * ux + uy * uy + uz * uz) || 1),
      far = 1 / (Math.sqrt(vx * vx + vy * vy + vz * vz) || 1);
    ux *= long; uy *= long; uz *= long; vx *= far; vy *= far; vz *= far;
    // Straight back there is no shortest way, and it is stopped just short of that.
    const c = Math.max(-0.999, ux * vx + uy * vy + uz * vz), k = 1 / (1 + c), { turn } = Swing;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    turn[0] = c + x * x * k; turn[1] = x * y * k - z; turn[2] = x * z * k + y;
    turn[3] = x * y * k + z; turn[4] = c + y * y * k; turn[5] = y * z * k - x;
    turn[6] = x * z * k - y; turn[7] = y * z * k + x; turn[8] = c + z * z * k;
    for (let i = 0; i < 3; i++) {
      const s = turn[i * 3]!, t = turn[i * 3 + 1]!, w = turn[i * 3 + 2]!, m = n + i * 4;
      for (let j = 0; j < 3; j++) { all[m + j] = s * all[o + j]! + t * all[o + j + 4]! + w * all[o + j + 8]!; }
      all[m + 3] = ends[i]! - all[m]! * a[0] - all[m + 1]! * a[1] - all[m + 2]! * a[2];
    }
  }
  // Where a place comes to that moves as one of them does.
  static put(all: Float64Array, which: number, [x, y, z]: V, to: Float64Array): void {
    for (let i = 0, n = which * 12; i < 3; i++, n += 4) {
      to[i] = all[n]! * x + all[n + 1]! * y + all[n + 2]! * z + all[n + 3]!;
    }
  }
  // Moved as the second is, and then with the first, straight into a row of them: a, b and out are each where one
  // begins there.
  static then({ of, a }: { of: Float64Array; a: number }, { by, b }: { by: Float64Array | Float32Array; b: number },
    to: Float64Array | Float32Array, out: number): void {
    for (let row = 0; row < 12; row += 4) {
      const x = of[a + row]!, y = of[a + row + 1]!, z = of[a + row + 2]!, n = out + row;
      to[n] = x * by[b]! + y * by[b + 4]! + z * by[b + 8]!;
      to[n + 1] = x * by[b + 1]! + y * by[b + 5]! + z * by[b + 9]!;
      to[n + 2] = x * by[b + 2]! + y * by[b + 6]! + z * by[b + 10]!;
      to[n + 3] = x * by[b + 3]! + y * by[b + 7]! + z * by[b + 11]! + of[a + row + 3]!;
    }
  }
}
