import type { Moved } from '../beasts/rig';
import type { V } from './space';

// How a length has moved that was from one place to another, goes with whatever it hangs on, and has then been swung,
// by the shortest way, to lie from one place to another: it is turned about itself by no more than that is. Of numbers
// alone, as some hundreds are reckoned in a frame.
export class Swing {
  static to(on: Moved, [a, b]: readonly [V, V], [from, to]: readonly [V, V]): Moved {
    const p = b[0] - a[0], q = b[1] - a[1], r = b[2] - a[2];
    let ux = on[0]! * p + on[1]! * q + on[2]! * r, uy = on[4]! * p + on[5]! * q + on[6]! * r,
      uz = on[8]! * p + on[9]! * q + on[10]! * r;
    let vx = to[0] - from[0], vy = to[1] - from[1], vz = to[2] - from[2];
    const long = 1 / (Math.sqrt(ux * ux + uy * uy + uz * uz) || 1),
      far = 1 / (Math.sqrt(vx * vx + vy * vy + vz * vz) || 1);
    ux *= long; uy *= long; uz *= long; vx *= far; vy *= far; vz *= far;
    // Straight back there is no shortest way, and it is stopped just short of that.
    const c = Math.max(-0.999, ux * vx + uy * vy + uz * vz), k = 1 / (1 + c);
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    const turn = [c + x * x * k, x * y * k - z, x * z * k + y, x * y * k + z, c + y * y * k, y * z * k - x,
      x * z * k - y, y * z * k + x, c + z * z * k], out: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 3; i++) {
      const s = turn[i * 3]!, t = turn[i * 3 + 1]!, w = turn[i * 3 + 2]!, n = i * 4;
      for (let j = 0; j < 3; j++) { out[n + j] = s * on[j]! + t * on[j + 4]! + w * on[j + 8]!; }
      out[n + 3] = from[i]! - out[n]! * a[0] - out[n + 1]! * a[1] - out[n + 2]! * a[2];
    }
    return out;
  }
}
