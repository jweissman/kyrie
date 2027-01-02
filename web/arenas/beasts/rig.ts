import { Bones } from '../figure/bones';
import { Space, type V } from '../figure/space';

// How a part has moved from where it is at rest: three rows of four, as the card has them (Bones).
export type Moved = readonly number[];
// Turned about its own beginning, in radians: its front lifted, brought aside to the left, or rolled over.
export interface Turn { lift?: number; aside?: number; over?: number }
// A limb of three lengths in the plane it goes in, as it is at rest: where it begins, its two bends, and its end; and
// which way the first of them bends, 1 being forward.
export interface Limb { first: number; places: readonly [V, V, V, V]; bend: 1 | -1 }
// Where the end of a limb is to be, over the floor; how far its last length is tipped, its end forward; how far the
// whole
// of it is held out to the side; and where to the side its end is, where that is not as at rest.
export interface Step { at: readonly [ahead: number, up: number]; tip?: number; out?: number; side?: number }

// The bones of one beast at one moment, each moved with the one that it hangs on: a beast is made facing east, in
// hundredths of a square, and its poses are rows of numbers as a person's are (Poses).
export class Rig {
  readonly rows = new Float32Array(Bones.wide);
  private readonly moved: Moved[] = [];
  static readonly still: Moved = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  constructor() { for (let n = 0; n < Bones.many; n++) { this.set(n, Rig.still); } }
  set(bone: number, moved: Moved): Moved {
    this.moved[bone] = moved;
    this.rows.set(moved, bone * 12);
    return moved;
  }
  of(bone: number): Moved { return this.moved[bone]!; }
  // A bone turned about a place of it, after whatever it hangs on has moved.
  hang(bone: number, on: number | Moved, at: V, turn: Turn = {}): Moved {
    return this.set(bone, Rig.then(typeof on === 'number' ? this.moved[on]! : on, Rig.turned(at, turn)));
  }
  // A limb whose end is brought to a place: its three bones one after another, from first on.
  reach({ first, places: [root, knee, heel, end], bend }: Limb, on: Moved,
    { at: [ahead, up], tip = 0, out = 0, side = end[1] }: Step): void {
    const body = out ? Rig.then(on, Rig.turned(root, { over: out })) : on, pitch = Math.atan2(on[8]!, on[0]!);
    const aim = Rig.back(body, [ahead, side, up]), last = tip - pitch;
    // The heel is wherever the last length leaves it.
    const [hx, hz] = [heel[0] - end[0], heel[2] - end[2]], c = Math.cos(last), s = Math.sin(last);
    const to: [number, number] = [aim[0] + hx * c - hz * s, aim[2] + hx * s + hz * c];
    const a = Rig.long(root, knee), b = Rig.long(knee, heel);
    const [x, z] = [to[0] - root[0], to[1] - root[2]], far = Math.hypot(x, z) || 1;
    const d = Math.max(Math.abs(a - b) + 0.5, Math.min(a + b - 0.1, far));
    const open = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
    const one = Math.atan2(z, x) + bend * open, [kx, kz] = [Math.cos(one) * a, Math.sin(one) * a];
    const two = Math.atan2(z / far * d - kz, x / far * d - kx);
    const turned = one - Rig.way(root, knee), lower = two - Rig.way(knee, heel);
    const upper = this.hang(first, body, root, { lift: turned });
    this.hang(first + 2, this.hang(first + 1, upper, knee, { lift: lower - turned }), heel, { lift: last - lower });
  }
  private static long(a: V, b: V): number { return Math.hypot(b[0] - a[0], b[2] - a[2]); }
  private static way(a: V, b: V): number { return Math.atan2(b[2] - a[2], b[0] - a[0]); }
  static turned([x, y, z]: V, { lift = 0, aside = 0, over = 0 }: Turn, [dx, dy, dz]: V = [0, 0, 0]): Moved {
    const [a, b, c, d, e, f] = [lift, aside, over].flatMap(n => [Math.cos(n), Math.sin(n)]) as
      [number, number, number, number, number, number];
    const rows: V[] = [[a * c, -d * e - b * c * f, d * f - b * c * e], [a * d, c * e - b * d * f, -c * f - b * d * e],
      [b, a * f, a * e]];
    const to = [x + dx, y + dy, z + dz];
    return rows.flatMap((r, i) => [...r, to[i]! - Space.dot(r, [x, y, z])]);
  }
  // Moved as the second is, and then with the first.
  static then(a: Moved, b: Moved): Moved {
    const out: number[] = [];
    for (let row = 0; row < 12; row += 4) {
      const x = a[row]!, y = a[row + 1]!, z = a[row + 2]!;
      for (let k = 0; k < 4; k++) { out.push(x * b[k]! + y * b[k + 4]! + z * b[k + 8]! + (k === 3 ? a[row + 3]! : 0)); }
    }
    return out;
  }
  // How far it has come from one moment to another, from 0 to 1, slowly at both ends.
  static eased(at: number, from: number, to: number): number {
    const u = Math.max(0, Math.min(1, (at - from) / (to - from)));
    return u * u * (3 - 2 * u);
  }
  static put(m: Moved, p: V): V {
    const [x, y, z] = p;
    return [m[0]! * x + m[1]! * y + m[2]! * z + m[3]!, m[4]! * x + m[5]! * y + m[6]! * z + m[7]!,
      m[8]! * x + m[9]! * y + m[10]! * z + m[11]!];
  }
  // Where a place was before it was so moved.
  static back(m: Moved, p: V): V {
    const o: V = [p[0] - m[3]!, p[1] - m[7]!, p[2] - m[11]!];
    return [0, 1, 2].map(i => m[i]! * o[0] + m[i + 4]! * o[1] + m[i + 8]! * o[2]) as unknown as V;
  }
}
