import { Draw } from './draw';
import { Terrain } from './terrain';
import { WorldShape } from '../world-shape';

// What a hex of the world is at its sketch, the least of what it is: how high it stands, what covers it, whether one
// can walk into it, and whose country it falls in. Read from the world's seed and where the hex lies alone, never from
// a stream of draws made in some order, so a hex is the same whoever comes there first and from whichever side, and the
// land on either side of a march agrees (doc/architecture/world-beyond-1201.md: the world as an infinite lattice of
// hexes, realised on demand). Nothing is kept: a sketch is cheaper to read again than to hold.
// A prototype behind its spec (test/small/world-lattice.test.ts), wired into nothing yet.
export type Sketched = 'sea' | 'lake' | 'mountain' | 'pass' | 'hills' | 'lowland' | 'fen' | 'desert';
export interface Sketch {
  height: number; cover: Sketched; passable: boolean;
  // The cell of the grid of countries (WorldGrid) whose country the hex falls in: the nearest country's heart, which
  // lies anywhere in its cell, so the march between two countries wanders where the land does, and is no wall.
  realm: [number, number];
}
// A hex of the world, as the page's map sets the land out (every other row half a hex to the east), counted from the
// first country's north-western hex; a country of the grid is a block of Terrain.size hexes.
export type Hex = [number, number];
export class Lattice {
  static readonly size = Terrain.size;
  // The heights' scales in hexes, and their weights: a range of hills across countries, the folds within one.
  private static readonly octaves = [[40, 0.55], [14, 0.3], [5, 0.15]] as const;
  // Below this a hollow of the land holds a lake; the seas are the world's great regions (see WorldShape).
  static readonly lake = 0.16;
  static readonly peak = 0.72;
  // How far a great region's shore wanders from the march of its cells, in hexes.
  private static readonly warp = 7;
  private static readonly seeds = new Map<string, number>();
  constructor(private readonly seed: string) {}
  // The hex's sketch.
  at([x, y]: Hex): Sketch {
    const height = this.height([x, y]), great = this.great([x, y]);
    const realm = this.realm([x, y]);
    if (great?.kind === 'sea') { return { height, cover: 'sea', passable: false, realm }; }
    if (height < Lattice.lake) { return { height, cover: 'lake', passable: false, realm }; }
    if (height > Lattice.peak) {
      const pass = this.pass([x, y]);
      return { height, cover: pass ? 'pass' : 'mountain', passable: pass, realm };
    }
    const cover: Sketched = great?.terrain === 'desert' ? 'desert' : height > 0.55 ? 'hills'
      : height < Lattice.lake + 0.1 ? 'fen' : 'lowland';
    return { height, cover, passable: true, realm };
  }
  // The hexes beside one: east and west, and the two above and below it, as its row lies.
  static beside([x, y]: Hex): Hex[] {
    const o = y & 1;
    return [[x + 1, y], [x - 1, y], [x - 1 + o, y - 1], [x + o, y - 1], [x - 1 + o, y + 1], [x + o, y + 1]];
  }
  // The cell of the grid of countries whose block a hex lies in.
  static cell([x, y]: Hex): [number, number] {
    return [Math.floor(x / Lattice.size.width), Math.floor(y / Lattice.size.height)];
  }
  // How high the hex stands, from 0 to 1: value noise over the whole world at three scales, each lattice point's value
  // its own hash, and the sea's great regions sunk below the shore.
  height(at: Hex): number {
    const [fx, fy] = Lattice.centre(at);
    let h = 0;
    Lattice.octaves.forEach(([scale, weight], k) => { h += weight * this.noise(fx / scale, fy / scale, k); });
    return Math.min(1, Math.max(0, (h - 0.5) * 1.6 + 0.5));
  }
  // The great region the hex is in (see WorldShape), read at a place nudged from it by a slow noise of its own, so a
  // shore wanders across the march of its cells instead of running down it.
  great(at: Hex): ReturnType<typeof WorldShape.at> {
    const [fx, fy] = Lattice.centre(at), w = Lattice.warp;
    const dx = (this.noise(fx / 9, fy / 9, 7) - 0.5) * 2 * w, dy = (this.noise(fx / 9, fy / 9, 8) - 0.5) * 2 * w;
    const [cx, cy] = Lattice.cell([Math.round(at[0] + dx), Math.round(at[1] + dy)]);
    return cx === 0 && cy === 0 ? undefined : WorldShape.at(cx, cy);
  }
  // Whether a mountain hex is a pass: on a narrow wandering line of a noise of its own, so every range is cut by
  // saddles somewhere, as no wall of peaks runs unbroken across the world.
  private pass(at: Hex): boolean {
    const [fx, fy] = Lattice.centre(at);
    return Math.abs(this.noise(fx / 11, fy / 11, 9) - 0.5) < 0.08;
  }
  // The country a hex falls in: of the hearts of the nine countries about its block, the nearest; each heart a point
  // of its cell drawn from the seed and the cell alone.
  realm(at: Hex): [number, number] {
    const [cx, cy] = Lattice.cell(at), [fx, fy] = Lattice.centre(at);
    let best: [number, number] = [cx, cy], least = Infinity;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const [hx, hy] = this.heart(cx + dx, cy + dy), d = (hx - fx) ** 2 + (hy - fy) ** 2;
        if (d < least) { least = d; best = [cx + dx, cy + dy]; }
      }
    }
    return best;
  }
  // A country's heart: somewhere in the middle seven tenths of its block, by the seed and the cell.
  heart(cx: number, cy: number): [number, number] {
    const { width, height } = Lattice.size;
    const hx = (cx + 0.15 + 0.7 * this.hash(cx, cy, 101)) * width;
    const hy = (cy + 0.15 + 0.7 * this.hash(cx, cy, 102)) * height;
    return Lattice.centre([hx, hy]);
  }
  // Value noise at a point: the hashes of the lattice points about it, smoothly blended.
  private noise(fx: number, fy: number, k: number): number {
    const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = Lattice.smooth(fx - x0), ty = Lattice.smooth(fy - y0);
    const top = Lattice.mix(this.hash(x0, y0, k), this.hash(x0 + 1, y0, k), tx);
    const bottom = Lattice.mix(this.hash(x0, y0 + 1, k), this.hash(x0 + 1, y0 + 1, k), tx);
    return Lattice.mix(top, bottom, ty);
  }
  // A number from 0 up to 1 for a lattice point of a layer, from the seed and the point alone.
  private hash(x: number, y: number, k: number): number {
    let h = this.own() ^ Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(k, 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  private own(): number {
    let s = Lattice.seeds.get(this.seed);
    if (s === undefined) { Lattice.seeds.set(this.seed, s = Draw.seed(`${this.seed}:lattice`)); }
    return s;
  }
  // Where a hex's centre lies, a hex a unit across: every other row half a hex east, the rows closer than the hexes.
  private static centre([x, y]: Hex): [number, number] { return [x + 0.5 * (Math.floor(y) & 1), y * 0.866]; }
  private static smooth(t: number): number { return t * t * (3 - 2 * t); }
  private static mix(a: number, b: number, t: number): number { return a + (b - a) * t; }
}
