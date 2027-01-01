// Three corners of a face on a sheet: x, y of each.
export type Three = Float64Array;

// The points of a sheet that a face covers, each told with how much of the three corners there is in it.
export class Scan {
  static readonly at = new Float64Array(6);
  // put: told the point, and how much of the second corner and of the third; what is left is the first's.
  static over(wide: number, tall: number, put: (s: number, b: number, c: number) => void): void {
    const [ax, ay, bx, by, cx, cy] = Scan.at as unknown as [number, number, number, number, number, number];
    const ux = bx - ax, uy = by - ay, vx = cx - ax, vy = cy - ay, all = ux * vy - uy * vx;
    if (Math.abs(all) < 1e-6) { return; }
    const l = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)),
      r = Math.min(wide - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
    const t = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)),
      e = Math.min(tall - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
    const stepB = vy / all, stepC = -uy / all, x = l + 0.5 - ax;
    for (let j = t; j <= e; j++) {
      const y = j + 0.5 - ay;
      let b = (x * vy - y * vx) / all, c = (y * ux - x * uy) / all;
      for (let i = l; i <= r; i++, b += stepB, c += stepC) {
        if (b >= -1e-5 && c >= -1e-5 && b + c <= 1.00001) { put(j * wide + i, b, c); }
      }
    }
  }
}
