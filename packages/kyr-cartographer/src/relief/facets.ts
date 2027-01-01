// Some faces evenly round a middle: how many; how far round the first is, in parts of the step between two; how far off
// the middle they are at what height; and how far each looks up, in degrees.
export type Ring = readonly [n: number, turn: number, r: number, high: number, up: number];
type At = readonly [x: number, y: number];
export type Three = readonly [x: number, y: number, z: number];
type Face = readonly [x: number, y: number, z: number, off: number];
// Where a line goes in and where it comes out, how far along it, and by which faces; and how near to an edge it goes in
// and comes out.
export interface Through { from: number; to: number; into: number; out: number; edge: number; far: number }

// A solid with flat faces, all of it on the one side of each.
export class Facets {
  readonly faces: readonly Face[];
  readonly low: number;
  readonly high: number;
  // at: where its middle stands; lean: how far it goes off that for each square up; flat: how deep it is for its
  // breadth.
  constructor({ rings, low, high, at: [ax, ay] = [0, 0], lean: [lx, ly] = [0, 0], flat = 1 }: { rings: readonly Ring[];
    low: number; high: number; at?: At; lean?: At; flat?: number }) {
    this.low = low; this.high = high;
    const all = [...rings.flatMap(([n, turn, r, z, up]) => Array.from({ length: n }, (_, i): Face => {
      const a = (i + turn) / n * 2 * Math.PI, e = up * Math.PI / 180;
      return [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e) / flat, Math.sin(e), r * Math.cos(e) + z
        * Math.sin(e)];
    })), [0, 0, 1, high] as Face, [0, 0, -1, -low] as Face];
    this.faces = all.map(([x, y, z, off]): Face => {
      const nz = z - x * lx - y * ly, long = Math.hypot(x, y, nz);
      return [x / long, y / long, nz / long, (off + x * ax + y * ay) / long];
    });
  }
  // A line from a point going so far for each step of it.
  through([px, py, pz]: Three, [dx, dy, dz]: Three): Through | undefined {
    const { faces } = this;
    let from = -Infinity, to = Infinity, into = -1, out = -1;
    for (let i = 0; i < faces.length; i++) {
      const f = faces[i]!, over = f[3] - px * f[0] - py * f[1] - pz * f[2], by = dx * f[0] + dy * f[1] + dz * f[2];
      if (Math.abs(by) < 1e-9) { if (over < 0) { return undefined; } continue; }
      const t = over / by;
      if (by < 0) { if (t > from) { from = t; into = i; } } else if (t < to) { to = t; out = i; }
      if (from >= to) { return undefined; }
    }
    return { from, to, into, out, edge: this.near([px + dx * from, py + dy * from, pz + dz * from], into),
      far: this.near([px + dx * to, py + dy * to, pz + dz * to], out) };
  }
  // How far a point of one face is from the nearest other.
  private near([px, py, pz]: Three, own: number): number {
    return this.faces.reduce((least, [x, y, z, off], i) =>
      i === own ? least : Math.min(least, off - px * x - py * y - pz * z), 1);
  }
}
