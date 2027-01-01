import type { U, V } from './built-mesh';

// A flat face on which a place is told by how far along it and how far up it is: where that is in the town.
export class PlainWall {
  private readonly corner: V;
  private readonly first: U;
  // What one square along comes to, and what one up does.
  private readonly along: V;
  private readonly up: V;
  constructor(points: readonly V[], on: readonly U[]) {
    const [a, b, c] = [points[0]!, points[1]!, points.at(-1)!], [p, q, r] = [on[0]!, on[1]!, on.at(-1)!];
    const [qx, qy, rx, ry] = [q[0] - p[0], q[1] - p[1], r[0] - p[0], r[1] - p[1]], whole = qx * ry - qy * rx || 1;
    [this.corner, this.first] = [a, p];
    this.along = [0, 1, 2].map(i => ((b[i]! - a[i]!) * ry - (c[i]! - a[i]!) * qy) / whole) as unknown as V;
    this.up = [0, 1, 2].map(i => ((c[i]! - a[i]!) * qx - (b[i]! - a[i]!) * rx) / whole) as unknown as V;
  }
  put(u: number, v: number): V {
    const { corner, first: [x, y], along, up } = this;
    return [0, 1, 2].map(i => corner[i]! + along[i]! * (u - x) + up[i]! * (v - y)) as unknown as V;
  }
}
