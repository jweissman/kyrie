import type { Motif } from '../prop-patterns';
import type { Colour } from './brush';
import type { Stroke } from './motifs';
import type { Vertex } from './surface';
import type { Placed } from './thing-brush';
import { Treasury } from './treasury';

const oak: Colour = [150, 90, 49], dark: Colour = [84, 46, 31], gold: Colour = [215, 159, 70];
const teal: Colour = [23, 72, 71], brass: Colour = [136, 85, 39], steel: Colour = [151, 170, 176];
const ivory: Colour = [213, 196, 159], ink: Colour = [38, 34, 39], red: Colour = [163, 32, 38];

// The work surface and the things lying on it are drawn together. The same stamp can be
// carved into a panel, with a low relief, or modelled in the round on a bench.
export class Craft extends Treasury {
  part(draw: Motif, strokes: readonly Stroke[], placed: Placed, [lift, angle, width]: Vertex): void {
    this.centre = [placed.cx, placed.cy];
    this.lift = lift;
    this.angle = angle;
    this.scale = placed.box[2];
    if (draw === 'bench') { this.table(width); return; }
    if (draw === 'dais') { this.plaque(width); return; }
    if (!this.panel) {
      this.angle += this.it.dice.either(0.24);
      if (this.piece(draw) || this.tool(draw)) { return; }
    }
    let z = 2;
    for (const stroke of strokes) {
      this.stamp(stroke, z);
      z += this.panel ? 2.6 : 3.8;
    }
  }
  private panel = false;
  private table(width: number): void {
    const w = 90 * width / this.scale;
    for (const x of [10 - w / 2, w / 2 - 10]) {
      for (const y of [-30, 30]) { this.block(dark, x, y, 0, 11, 11, 39); }
      this.block(oak, x, 0, 9, 7, 68, 7);
    }
    this.block(dark, 0, 0, 31, w - 6, 74, 7);
    for (const y of [-27, 0, 27]) { this.block(oak, 0, y, 37, w, 26, 5); }
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - 7);
      this.block(brass, x, 0, 42, 6, 80, 1);
      for (const y of [-32, 32]) { this.orb(gold, x, y, 43, 2.7); }
    }
  }
  private plaque(width: number): void {
    this.panel = true;
    const w = 94 * width / this.scale;
    this.block([89, 78, 67], 0, 0, 0, w, 85, 8);
    this.block([163, 141, 106], 0, 0, 8, w - 12, 75, 20);
    this.block(ivory, 0, 0, 28, w, 87, 6);
    this.block(brass, 0, 0, 34, w - 8, 79, 3);
    this.block(teal, 0, 0, 37, w - 13, 73, 2);
    for (const s of [-1, 1]) {
      this.block(gold, s * w * 0.185, 0, 39, 2, 70, 1);
      for (const y of [-31, 31]) { this.orb(gold, s * (w / 2 - 13), y, 40, 3.4); }
    }
  }
  private stamp({ points, width, colour, radius }: Stroke, z: number): void {
    const path = points.map((p): Vertex => [(Math.floor(p / 10) - 5) * 9, (p % 10 - 5) * 9, z]);
    if (radius) {
      const [x, y] = path[0]!, r = radius * 9;
      this.turn(colour, x, y, z - 2, r, z + 1, r, z + 2, r * 0.88, z + 2, 0);
      return;
    }
    if (width) {
      for (let i = 1; i < path.length; i++) { this.rod(colour, width * 4, path[i - 1]!, path[i]!); }
      return;
    }
    this.carve(colour, path, z);
  }
  // Cut between successive rows of vertices. A single fan across the outline fills the
  // gaps between the fingers of a glove or the feathers of a wing.
  private carve(colour: Colour, path: Vertex[], z: number): void {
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
        const l = this.point(a, top, z), r = this.point(d, bottom, z);
        this.surface.triangle(colour, l, r, this.point(c, top, z));
        this.surface.triangle(colour, l, r, this.point(b, bottom, z));
      }
    }
  }
  private tool(kind: Motif): boolean {
    switch (kind) {
      case 'scroll': case 'ledger': case 'notes': this.scroll(kind); break;
      case 'seal': case 'candle': case 'flask': case 'vase': case 'cup': case 'bowl': this.vessel(kind); break;
      case 'hammer': case 'axe': case 'key': case 'lens': this.held(kind); break;
      case 'boots': this.boots(); break;
      case 'scales': this.balance(); break;
      default: return false;
    }
    return true;
  }
  private boots(): void {
    for (const x of [-19, 18]) {
      this.orb(dark, x, 8, 4, 15, 28, 4);
      this.orb(oak, x, 15, 9, 14, 21, 10);
      this.turn(dark, x, -5, 5, 14, 24, 12, 39, 15);
      this.turn(oak, x, -5, 33, 16, 43, 16, 43, 11);
      this.turn(ink, x, -5, 42, 11, 42, 0);
      this.block(gold, x + 6, 7, 23, 8, 3, 6);
    }
  }
  private held(kind: 'hammer' | 'axe' | 'key' | 'lens'): void {
    this.angle += 0.63;
    this.rod(kind === 'key' ? gold : oak, 5, [0, -22, 6], [0, 42, 6]);
    if (kind === 'hammer') { this.block(steel, 0, -22, 1, 54, 19, 19); }
    if (kind === 'axe') {
      this.block(steel, 0, -22, 2, 28, 17, 12);
      this.rod(steel, 7, [5, -22, 9], [34, -22, 9], 17);
    }
    if (kind === 'key' || kind === 'lens') {
      const r = kind === 'key' ? 16 : 23;
      this.turn(gold, 0, -19, 5, r, 12, r, 12, r - 6, 4, r - 6);
      if (kind === 'lens') { this.orb([72, 144, 182], 0, -19, 11, 17, 17, 5); this.orb(ivory, -5, -22, 16, 4); }
      else { for (const y of [24, 37]) { this.block(gold, 7, y, 2, 23, 6, 9); } }
    }
  }
  private vessel(kind: Motif): void {
    if (kind === 'candle') {
      this.turn(gold, 0, 0, 0, 25, 6, 25, 6, 0);
      this.turn(ivory, 0, 0, 6, 11, 51, 11, 51, 0);
      this.rod(ink, 1.7, [0, 0, 50], [2, 0, 58]);
    } else if (kind === 'seal') {
      this.turn(brass, 0, 0, 0, 23, 9, 23, 17, 8, 33, 7);
      this.orb(red, 0, 0, 38, 14);
    } else if (kind === 'flask' || kind === 'vase') {
      this.turn(kind === 'vase' ? teal : steel, 0, 0, 0, 15, 20, 26, 37, 22, 46, 10, 56, 10, 58, 14, 58, 0);
      this.turn(gold, 0, 0, 23, 26, 27, 26);
      this.turn(kind === 'vase' ? ink : oak, 0, 0, 59, 8, 59, 0);
    } else {
      const z = kind === 'cup' ? 28 : 6;
      this.turn(gold, 0, 0, 0, 19, 5, 19, 7, 6, z, 6, z + 13, 24, z + 29, 27, z + 29, 22, z + 9, 11);
      this.turn(dark, 0, 0, z + 21, 21, z + 21, 0);
    }
  }
  private scroll(kind: Motif): void {
    this.block(kind === 'ledger' ? red : dark, 0, 0, 0, 61, 76, 6);
    this.block(ivory, 0, 0, 6, 55, 71, 2);
    for (const y of [-20, -10, 0, 10, 20]) { this.block(ink, 0, y, 8, y === 20 ? 23 : 39, 2.8, 1); }
    if (kind === 'scroll') {
      for (const y of [-32, 32]) { this.rod(ivory, 8, [-34, y, 9], [34, y, 9]); }
      this.orb(red, 16, 14, 11, 9, 9, 4);
    }
  }
  private balance(): void {
    this.turn(brass, 0, 0, 0, 22, 6, 22, 10, 5, 63, 4);
    this.rod(gold, 3, [-35, 0, 59], [35, 0, 59]);
    for (const x of [-27, 27]) {
      for (const s of [-1, 1]) { this.rod(brass, 1.6, [x, 0, 59], [x + s * 13, 0, 26]); }
      this.turn(gold, x, 0, 17, 5, 26, 17, 26, 0);
    }
  }
}
