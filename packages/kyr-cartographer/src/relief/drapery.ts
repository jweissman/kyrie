import type { PlanHanging } from '../plan-types';
import type { Motif } from '../prop-patterns';
import type { Colour } from './brush';
import { Dice } from './dice';
import { motifs, type Stroke } from './motifs';
import { Solid } from './solid';
import { Surface, type Vertex } from './surface';
import type { ThingBrush } from './thing-brush';

const gilt: Colour = [252, 194, 84], silk: Colour = [255, 232, 164], oak: Colour = [111, 64, 34];
type Seam = (u: number) => Vertex;

// The inward face of the far wall is the one visible in relief. The other three come into view on turning.
export class Drapery extends Solid {
  static hang({ at: [cx, cy], wide, high, side, cloth }: PlanHanging, by: ThingBrush): void {
    if (side !== 3) { return; }
    const w = Math.min(wide, cloth.cut === 'banner' ? 1.95 : 4.2);
    const on = new Drapery({ cx, cy, box: [cx - w / 2, cy, w, 0.32], across: true, facing: 1,
      dice: new Dice(0), face: cloth.colour }, by);
    const z = Math.min(180, high * 94 / Surface.rise), r = w * 50 - 6;
    for (const x of [-r, r]) {
      on.rod(oak, 2, [x, 0, z], [x, 10, z]);
      on.rod(gilt, 4, [x - 3, 10, z], [x + 3, 10, z]);
    }
    if (cloth.cut === 'pennants') { on.pennants(r, z); }
    else {
      on.rod(oak, 2.3, [-r, 10, z], [r, 10, z]);
      if (cloth.cut === 'drape') { on.drape(r, z); }
      else { on.banner(r, z, cloth.devices); }
    }
    on.finish();
  }
  // A hem follows the same folds as the cloth it binds.
  private strip(colour: Colour, upper: Seam, lower: Seam, n = 32): void {
    let a = upper(0), b = lower(0);
    for (let i = 1; i <= n; i++) {
      const c = upper(i / n), d = lower(i / n);
      this.surface.triangle(colour, a, b, c); this.surface.triangle(colour, b, d, c);
      a = c; b = d;
    }
  }
  private sag(z: number, t: number): number { return z * (1 - 0.18 * Math.sin(Math.PI * t)); }
  private pennants(r: number, z: number): void {
    const dyes: Colour[] = [this.it.face, [213, 56, 44], gilt, [51, 145, 158], silk];
    const n = Math.max(3, Math.round(r / 20));
    for (let i = 0; i < n; i++) {
      const l = r * (i * 2 / n - 1), h = l + 2 * r / n,
        a = this.sag(z, i / n), b = this.sag(z, (i + 1) / n);
      this.rod(gilt, 1.6, [l, 10, a], [h, 10, b]);
      const tip = this.point((l + h) / 2 - 1.5, 14, Math.min(a, b) - Math.min(z * 0.52, (h - l) * 1.32));
      const mid = this.point((l + h) / 2, 14, (a + b) / 2), colour = dyes[i % dyes.length]!;
      this.surface.triangle(colour, this.point(l + 2, 10, a), mid, tip);
      this.surface.triangle(colour, mid, this.point(h - 2, 10, b), tip);
    }
  }
  private fold(u: number): number { return 10 + 4 * Math.sin(7 * Math.PI * u); }
  private drape(r: number, z: number): void {
    for (const side of [-r, r]) {
      this.strip(this.it.face, u => this.point(side * (0.3 + u * 0.67), this.fold(u), z),
        u => this.tie(side, z, u));
      this.strip(this.it.face, u => this.tie(side, z, u), u => this.hem(side, z, u));
      this.strip(gilt, u => this.hem(side, z, u, 3), u => this.hem(side, z, u));
      this.block(gilt, side * 0.84, 13, z * 0.36, r * 0.23, 7, 5);
    }
    this.strip(this.it.face, u => this.point((u * 2 - 1) * (r - 4), 13, z), u => this.valance(r, z, u));
    this.strip(gilt, u => this.valance(r, z, u, 3), u => this.valance(r, z, u));
  }
  private tie(r: number, z: number, u: number): Vertex {
    return this.point(r * (0.74 + u * 0.2), 10 + u, z * 0.38);
  }
  private hem(r: number, z: number, u: number, h = 0): Vertex {
    return this.point(r * (0.61 + 0.36 * u), this.fold(u), z * 0.07 + h + this.fold(u) / 3);
  }
  private valance(r: number, z: number, u: number, h = 0): Vertex {
    return this.point((u * 2 - 1) * (r - 4), 19 + 2 * Math.cos(12 * Math.PI * u),
      z * (0.87 - 0.23 * Math.sin(Math.PI * u)) + h);
  }
  private silk(w: number, z: number, u: number): Vertex {
    return this.point(w * (u * 2 - 1), 10 + Math.sin(8 * Math.PI * u) * 2, z);
  }
  private fringe(w: number, z: number, u: number, h = 0): Vertex {
    return this.silk(w, z * (0.08 + 0.2 * Math.abs(u * 2 - 1)) + h, u);
  }
  private banner(r: number, z: number, devices: PlanHanging['cloth']['devices']): void {
    const w = Math.min(r - 6, z * 0.84);
    this.strip(this.it.face, u => this.silk(w, z - 5, u), u => this.fringe(w, z, u));
    this.strip(gilt, u => this.fringe(w, z, u, 3), u => this.fringe(w, z, u));
    for (const x of [-0.87, 0, 0.87]) { this.block(gilt, w * x, 10, z - 8, 7, 7, 10); }
    const size = Math.min(w * 1.15, z * 0.63);
    this.device(devices[0], 0, z * 0.59, size);
    for (const s of [-1, 1]) {
      this.block(gilt, s * (w - 4), 13, z * 0.3, 2, 2, z * 0.7 - 7);
      if (w > 0.57 * z) { this.device(devices[1], s * w * 0.65, z * 0.55, w * 0.44); }
    }
  }
  private device(name: Motif, x: number, z: number, size: number): void {
    const design = motifs[name];
    if (!Array.isArray(design)) { return; }
    const step = size / 10;
    design.forEach(({ points, width, radius, colour }: Stroke, i) => {
      const thread = colour[0] < 65 && colour[1] < 125 ? this.it.face : colour[1] > 180 ? silk : gilt;
      const depth = 14 + i * 0.4;
      const path = points.map((p): Vertex => [x + (Math.floor(p / 10) - 5) * step, depth, z + (5 - p % 10) * step]);
      const a = path[0]!;
      if (radius) { this.rod(thread, radius * step, a, [a[0], depth + 0.2, a[2]]); }
      else if (width) {
        for (let j = 1; j < path.length; j++) { this.stitch(thread, step * width, path[j - 1]!, path[j]!); }
      } else { this.carve(thread, path.map(([u, , v]) => [u, v, 0]), depth, true); }
    });
  }
  private stitch(thread: Colour, width: number, [x, y, z]: Vertex, [u, , v]: Vertex): void {
    const k = width / (2 * Math.hypot(u - x, v - z)), dx = (v - z) * k, dz = (x - u) * k;
    this.carve(thread, [[x - dx, z - dz, 0], [x + dx, z + dz, 0],
      [u + dx, v + dz, 0], [u - dx, v - dz, 0]], y, true);
  }
}
