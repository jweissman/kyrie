import { Scan } from './scan';
import { Solids } from './solids';
import { Space, type V } from './space';

// Where the light of the floor reaches on a figure: seen first from where it comes, so that an arm darkens the side it
// hangs by; and the shadow it leaves on the floor, which falls as every other does there (Shade.aside).
export class FigureLight {
  static readonly aside = 0.62;
  private static readonly fall = 0.8;
  private static readonly to = Space.unit(Space.lamp);
  private static readonly across = Space.unit([FigureLight.to[2], 0, -FigureLight.to[0]]);
  private static readonly down: V = Space.cross(FigureLight.to, FigureLight.across);
  private readonly far: Float32Array;
  private readonly by: number;
  // size: how many points the light's own sheet has each way.
  constructor(private readonly solids: Solids, private readonly size: number) {
    this.far = new Float32Array(size * size).fill(-1e9);
    this.by = size / 230;
    const { faces, made } = solids, { far } = this, at = [0, 0, 0];
    for (let n = 0; n < made; n++) {
      for (let k = 0; k < 3; k++) {
        const [x, y, near] = this.seen(faces[n * 4 + k]!);
        Scan.at[k * 2] = x; Scan.at[k * 2 + 1] = y; at[k] = near;
      }
      const [a, b, c] = at as [number, number, number];
      Scan.over(size, size, (s, u, v) => {
        const near = a + u * (b - a) + v * (c - a);
        if (near > far[s]!) { far[s] = near; }
      });
    }
  }
  // A corner as the light sees it: where on its sheet, and how near the light.
  seen(corner: number): V {
    const { corners } = this.solids, s = corner * Solids.wide + 6,
      at: V = [corners[s]!, corners[s + 1]!, corners[s + 2]!];
    return [Space.dot(at, FigureLight.across) * this.by + this.size / 2,
      Space.dot(at, FigureLight.down) * this.by + this.size * 0.55, Space.dot(at, FigureLight.to)];
  }
  // How much of the light reaches a place on its sheet, so near to it.
  reaches(x: number, y: number, near: number): number {
    const { far, size } = this, s = Math.round(y) * size + Math.round(x), off = Math.max(1, Math.round(this.by * 1.1));
    let out = 0;
    for (let n = 0; n < 5; n++) {
      const at = n === 0 ? s : s + (n < 3 ? off : off * size) * (n % 2 ? 1 : -1);
      if (!(far[at]! > near + 2.8)) { out++; }
    }
    return out / 5;
  }
  // The shadow on the floor: where of a sheet there is any, its place at (left, top), so many points to a square.
  static shadow(solids: Solids, [wide, tall]: readonly [number, number], [left, top]: readonly [number, number],
    unit: number): Uint8ClampedArray<ArrayBuffer> {
    const dark = new Float32Array(wide * tall), { corners, faces, made } = solids, by = unit / 100;
    for (let n = 0; n < made; n++) {
      for (let k = 0; k < 3; k++) {
        const s = faces[n * 4 + k]! * Solids.wide + 6, high = Math.max(0, corners[s + 2]!) * this.fall;
        Scan.at[k * 2] = left + (corners[s]! + this.aside * high) * by;
        Scan.at[k * 2 + 1] = top + (corners[s + 1]! + high) * by;
      }
      Scan.over(wide, tall, s => { dark[s] = 1; });
    }
    const soft = this.soft(this.soft(dark, [wide, tall], 1, unit * 0.03), [wide, tall], wide, unit * 0.03);
    const out = new Uint8ClampedArray(wide * tall * 4);
    for (let s = 0; s < dark.length; s++) { out.set([8, 8, 12, soft[s]! * 112], s * 4); }
    return out;
  }
  // Softened along one way, points being so far apart there.
  private static soft(from: Float32Array, [wide, tall]: readonly [number, number], step: number,
    by: number): Float32Array {
    const out = new Float32Array(from.length), r = Math.max(1, Math.round(by)), long = step === 1 ? wide : tall;
    for (let s = 0; s < from.length; s++) {
      const at = step === 1 ? s % wide : Math.floor(s / wide);
      let all = 0;
      for (let k = -r; k <= r; k++) { if (at + k >= 0 && at + k < long) { all += from[s + k * step]!; } }
      out[s] = all / (2 * r + 1);
    }
    return out;
  }
}
