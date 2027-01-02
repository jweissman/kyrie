import { Field } from './field';
import { Shade } from './shade';
import type { Box } from '../plan-types';
import type { Brush, Colour } from './brush';

export type Vertex = readonly [number, number, number];

// A small depth buffer for one piece. Project each face twice. Seen from above, its height casts
// a shadow on the floor. Seen from the room, its nearest surface wins. Keep only the visible points,
// sorted into the rows Raised visits from near to far. A gap under a table has no surface there.
export class Surface {
  static readonly rise = 1.15;
  private readonly left: number;
  private readonly top: number;
  private readonly width: number;
  private readonly height: number;
  private readonly near: Float32Array;
  private readonly rgb: Uint8ClampedArray;
  // How a face stands to the sun of a window, the floor being one; and less than nothing where it shines of itself.
  private readonly sun: Float32Array;
  private facing = 0;
  glows = false;
  // By how much what is laid on a face now is before it, in points, so that it is that which is seen.
  before = 0;
  private readonly scale: number;
  constructor(private readonly on: Brush, [x, y, w, h]: Box, high: number) {
    const { unit, left, top } = on.from;
    this.left = Math.floor((x - left) * unit);
    this.top = Math.floor((y - top - high * Surface.rise) * unit);
    this.width = Math.ceil((x + w - left) * unit) - this.left;
    this.height = Math.ceil((y + h - top) * unit) - this.top;
    this.scale = unit < 80 ? 2 : 1;
    this.near = new Float32Array(this.width * this.height * this.scale ** 2).fill(-1);
    this.rgb = new Uint8ClampedArray(this.near.length * 3); this.sun = new Float32Array(this.near.length);
  }
  private shadow?: Field;
  // Project the branches along the light ray. Only the foot of the trunk touches the floor.
  tree(): void {
    const { on } = this, by = Shade.samples / on.unit;
    this.shadow = on.canopy ??= new Field(Math.round(on.wide * by), Math.round(on.tall * by));
  }
  private fallen([x, y, z]: Vertex): Vertex {
    const by = Shade.samples / this.on.unit, far = z * 0.8;
    return [(this.left + x + Shade.aside * far) * by, (this.top + y + far) * by, z];
  }
  point(x: number, y: number, z: number): Vertex {
    const { unit, left, top } = this.on.from;
    return [(x - left) * unit - this.left, (y - top) * unit - this.top, z * unit];
  }
  triangle(c: Colour, a: Vertex, b: Vertex, d: Vertex): void {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    const length = Math.sqrt(x * x + y * y + z * z);
    if (length < 0.00001) { return; }
    const sign = y * Surface.rise + z >= 0 ? 1 : -1;
    const { glows } = this, way = sign / length, to = (z * Shade.falls - x * Shade.aside - y) * way / Shade.falls;
    this.facing = glows ? -1 : Math.min(1.5, Math.max(0, to));
    const light = glows ? 1 : Math.min(1.23, 0.69 + 0.43 * Math.max(-0.53, (0.97 * z - 0.63 * x - 0.1 * y) * way));
    if (this.shadow) { this.scan(this.fallen(a), this.fallen(b), this.fallen(d)); }
    else if (Math.abs(z) > 0.00001) { this.scan(a, b, d); }
    this.scan(a, b, d, [c[0] * light, c[1] * light, c[2] * light]);
  }
  // From where to where a face lies along a line over the page, v below its first corner, from that corner on.
  private static readonly span: [number, number] = [0, 0];
  private static across(v: number, [dx, dy, ex, ey]: readonly [number, number, number, number], det: number): void {
    const { span } = this;
    span[0] = -Infinity; span[1] = Infinity;
    this.edge(ey / det, 1e-6 - v * ex / det); this.edge(-dy / det, 1e-6 + v * dx / det);
    this.edge((dy - ey) / det, 1.000001 - v * (dx - ex) / det);
  }
  private static edge(by: number, over: number): void {
    const { span } = this, at = -over / by;
    if (by > 0) { if (at > span[0]) { span[0] = at; } } else if (by < 0 && at < span[1]) { span[1] = at; }
  }
  private scan(a: Vertex, b: Vertex, c: Vertex, colour?: Colour): void {
    const rise = colour ? Surface.rise : 0, scale = colour ? this.scale : 1;
    const x = a[0], y = a[1] - a[2] * rise, dx = b[0] - x, ex = c[0] - x;
    const dy = b[1] - b[2] * rise - y, ey = c[1] - c[2] * rise - y, det = dx * ey - dy * ex;
    if (Math.abs(det) < 0.00001) { return; }
    const cast = colour ? undefined : this.shadow, face = [dx, dy, ex, ey] as const;
    const w = cast?.wide ?? this.width * scale, l = Math.max(0, Math.ceil((x + Math.min(0, dx, ex)) * scale - 0.5));
    const r = Math.min(w - 1, Math.floor((x + Math.max(0, dx, ex)) * scale - 0.5));
    const t = Math.max(0, Math.ceil((y + Math.min(0, dy, ey)) * scale - 0.5));
    const end = Math.min((cast?.tall ?? this.height * scale) - 1, Math.floor((y + Math.max(0, dy, ey)) * scale - 0.5));
    for (let j = t; j <= end; j++) {
      const v = (j + 0.5) / scale - y, span = Surface.span;
      Surface.across(v, face, det);
      // A point more on either hand than is reckoned to lie in it, each of them tried below.
      const from = Math.max(l, Math.floor((span[0] + x) * scale - 1.5));
      const to = Math.min(r, Math.ceil((span[1] + x) * scale + 0.5));
      for (let i = from; i <= to; i++) {
        const u = (i + 0.5) / scale - x, p = (u * ey - v * ex) / det, q = (v * dx - u * dy) / det;
        if (p < -1e-6 || q < -1e-6 || p + q > 1.000001) { continue; }
        if (cast) { cast.at[j * w + i] = 1; continue; }
        const z = a[2] + p * (b[2] - a[2]) + q * (c[2] - a[2]) + this.before;
        if (!colour) {
          if (this.left + i < 0 || this.left + i >= this.on.wide) { continue; }
          const s = (this.top + j) * this.on.wide + this.left + i;
          if (z > this.on.high[s]!) { this.on.high[s] = z; }
        } else {
          const s = j * w + i;
          if (z < this.near[s]!) { continue; }
          this.near[s] = z; this.sun[s] = this.facing;
          this.rgb[3 * s] = colour[0]; this.rgb[3 * s + 1] = colour[1]; this.rgb[3 * s + 2] = colour[2];
        }
      }
    }
  }
  finish(): void {
    const { scale, top, left, width, height, near, rgb, on } = this;
    for (let j = 0; j < height; j++) {
      if (j + top < 0 || j + top >= on.tall) { continue; }
      for (let i = Math.max(0, -left); i < Math.min(width, on.wide - left); i++) {
        let z = -1, r = 0, g = 0, b = 0, count = 0, sun = 0;
        for (let v = 0; v < scale; v++) {
          for (let u = 0; u < scale; u++) {
            const s = (j * scale + v) * width * scale + i * scale + u;
            if (near[s]! < 0) { continue; }
            z = Math.max(z, near[s]!);
            r += rgb[3 * s]!; g += rgb[3 * s + 1]!; b += rgb[3 * s + 2]!; sun += this.sun[s]!; count++;
          }
        }
        if (!count || (count === 1 && scale === 2 && on.unit >= 14)) { continue; }
        const foot = Math.min(height - 1, j + Math.round(z * Surface.rise)) + top;
        // Give the moving light a surface at the foot of each visible leaf, and only a
        // little ambient shade on the ground. The trunk itself has a contact shadow.
        if (this.shadow && foot >= 0 && foot < on.tall) {
          const s = foot * on.wide + left + i;
          on.high[s] = Math.max(on.high[s]!, z < on.unit * 0.28 ? z : on.unit * 0.09);
        }
        const rows = on.surfaces ??= new Map<number, number[]>();
        let row = rows.get(foot);
        if (!row) { row = []; rows.set(foot, row); }
        row.push(left + i, top + j, r / count, g / count, b / count, sun / count);
      }
    }
  }
}
