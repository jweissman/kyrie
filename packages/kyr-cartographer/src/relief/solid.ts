import type { Colour } from './brush';
import { Surface, type Vertex } from './surface';
import type { Placed, ThingBrush } from './thing-brush';

// Dimensions are hundredths of a square about the centre of the footprint. A post is a beam, a rim
// is a turned section, a wheel is a beam with a short axle. The projection belongs to Surface alone.
export class Solid {
  protected readonly surface: Surface;
  protected readonly count: number;
  protected angle = 0;
  protected scale = 1;
  protected lift = 0;
  protected centre?: readonly [number, number];
  constructor(protected readonly it: Placed, protected readonly by: ThingBrush) {
    const { unit, from: { left, top }, wide, tall } = by.on;
    const bounds = by.turn === undefined ? it.box : [left, top, wide / unit, tall / unit] as const;
    const high = by.turn === undefined ? Math.max(1.9, Math.min(it.box[2], it.box[3]) * 1.3) : 0;
    this.surface = new Surface(by.on, bounds, high);
    this.count = by.on.unit < 16 ? 12 : by.on.unit < 32 ? 20 : 32;
  }
  finish(): void { this.surface.finish(); }
  protected point(x: number, y: number, z: number): Vertex {
    const angle = this.angle + (this.by.turn ?? 0);
    const c = Math.cos(angle) * this.scale / 100, s = Math.sin(angle) * this.scale / 100;
    const cx = this.centre?.[0] ?? this.it.cx, cy = this.centre?.[1] ?? this.it.cy;
    return this.surface.point(cx + x * c - y * s, cy + x * s + y * c, this.lift + z * this.scale / 100);
  }
  private join(c: Colour, a: Vertex[], b: Vertex[]): void {
    for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
      this.surface.triangle(c, a[j]!, b[j]!, a[i]!); this.surface.triangle(c, b[i]!, b[j]!, a[i]!);
    }
  }
  // Local front is +y. A long piece has to fit its bay even in plans with a default facing.
  protected align(axis: 'wide' | 'deep' | 'either' = 'wide'): [number, number] {
    const { facing, box: [, , w, h] } = this.it;
    const across = axis === 'either' || w === h ? !!(facing % 2) : (axis === 'wide') === (w > h);
    this.angle = (across ? facing === 3 ? 2 : 0 : facing === 2 ? 1 : -1) * Math.PI / 2;
    return across ? [w * 100, h * 100] : [h * 100, w * 100];
  }
  // A rectangular section with an optional bevel along the upper arris.
  protected block(c: Colour, ...[x, y, z, w, d, h, bevel = 0]:
    [number, number, number, number, number, number, number?]): void {
    const cut = Math.min(bevel, h, w / 2, d / 2);
    let last: Vertex[] | undefined;
    for (const [v, inset] of [[z, 0], [z + h - cut, 0], [z + h, cut]] as const) {
      const a = w / 2 - inset, b = d / 2 - inset;
      const ring = [this.point(x - a, y - b, v), this.point(x + a, y - b, v),
        this.point(x + a, y + b, v), this.point(x - a, y + b, v)];
      if (last) { this.join(c, last, ring); }
      last = ring;
      if (v === z + h) {
        this.surface.triangle(c, ring[0]!, ring[1]!, ring[2]!);
        this.surface.triangle(c, ring[2]!, ring[3]!, ring[0]!);
        break;
      }
    }
  }
  // Pairs of height and radius, in order around the section. A return down the inside leaves a hollow.
  protected turn(c: Colour, x: number, y: number, ...section: number[]): void {
    this.lathe(c, [x, y], section, this.count);
  }
  protected lathe(c: Colour, [x, y, ratio = 1]: number[], section: number[], n: number): void {
    let last: Vertex[] | undefined;
    for (let i = 0; i < section.length; i += 2) {
      const z = section[i]!, r = section[i + 1]!, ring: Vertex[] = [];
      for (let j = 0; j < n; j++) {
        const a = j * 2 * Math.PI / n;
        ring.push(this.point(x! + r * Math.cos(a), y! + ratio * r * Math.sin(a), z));
      }
      if (last) { this.join(c, last, ring); }
      last = ring;
    }
  }
  protected orb(c: Colour, ...[x, y, z, r, d = r, h = r]: [number, number, number, number, number?, number?]): void {
    const shape: number[] = [], n = this.count === 12 || r * this.scale * this.by.on.unit < 450 ? 4 : 8;
    for (let j = 0; j <= n; j++) {
      const t = Math.PI * j / n;
      shape.push(z - h * Math.cos(t), r * Math.sin(t));
    }
    this.lathe(c, [x, y, d / r], shape, n * 2);
  }
  // Cut between successive rows of vertices. A single fan across the outline fills the
  // gaps between the fingers of a glove or the feathers of a wing.
  // Trace in the floor plane, or stand the same outline up on a shield or a hanging.
  protected carve(colour: Colour, path: Vertex[], z: number, upright = false): void {
    const rows = [...new Set(path.map(p => p[1]))].sort((a, b) => a - b);
    for (let j = 1; j < rows.length; j++) {
      const top = rows[j - 1]!, bottom = rows[j]!, edges: [number, number][] = [];
      for (let i = 0; i < path.length; i++) {
        const [x, y] = path[i]!, [u, v] = path[(i + 1) % path.length]!;
        if (Math.min(y, v) > top || Math.max(y, v) < bottom) { continue; }
        const slope = (u - x) / (v - y);
        edges.push([x + (top - y) * slope, x + (bottom - y) * slope]);
      }
      edges.sort(([a, b], [c, d]) => a + b - c - d);
      for (let i = 1; i < edges.length; i += 2) {
        const [a, b] = edges[i - 1]!, [c, d] = edges[i]!;
        const l = this.plane(a, top, z, upright), r = this.plane(d, bottom, z, upright);
        this.surface.triangle(colour, l, r, this.plane(c, top, z, upright));
        this.surface.triangle(colour, l, r, this.plane(b, bottom, z, upright));
      }
    }
  }
  protected relief(c: Colour, path: Vertex[], z: number, depth: number): void {
    this.join(c, path.map(([x, y]) => this.point(x, y, z - depth)), path.map(([x, y]) => this.point(x, y, z)));
    this.carve(c, path, z);
  }
  private plane(x: number, y: number, z: number, upright: boolean): Vertex {
    return upright ? this.point(x, z, y) : this.point(x, y, z);
  }
  protected rod(c: Colour, r: number, a: Vertex, ...[b, endRadius = r]: [Vertex, number?]): void {
    const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], flat = Math.hypot(x, y);
    const u = flat ? x / flat : 1, v = flat ? y / flat : 0, len = Math.hypot(flat, z);
    if (!len) { return; }
    const n = r * this.scale * this.by.on.unit > 420 ? this.count : 8;
    const start: Vertex[] = [], end: Vertex[] = [], f = endRadius / r;
    for (let j = 0; j < n; j++) {
      const t = j * 2 * Math.PI / n, k = r * Math.cos(t), l = r * Math.sin(t) / len;
      const dx = -v * k - u * l * z, dy = u * k - v * l * z;
      start.push(this.point(a[0] + dx, a[1] + dy, a[2] + flat * l));
      end.push(this.point(b[0] + dx * f, b[1] + dy * f, b[2] + flat * l * f));
    }
    this.join(c, start, end);
    for (let j = 2; j < n; j++) {
      this.surface.triangle(c, start[0]!, start[j - 1]!, start[j]!);
      this.surface.triangle(c, end[0]!, end[j - 1]!, end[j]!);
    }
  }
}
