import type { How, U, V } from './built-mesh';
import { BuiltStuffs } from './built-stuffs';
import { PlainWall } from './plain-wall';

type Ink = readonly [number, number, number];
// A flat piece of a building in one colour: its corners, the way it faces, how high its foot is; the panes of its
// windows, lit or dark, two colours of them at the most; and the beams on it, from one end to the other.
export interface PlainFace { line: readonly V[]; way: V; ink: string;
  panes: readonly { ink: string; lines: readonly V[][] }[];
  beams: readonly (readonly [V, V])[] }

// The faces of buildings for whoever draws them with no card (BuiltMesh for one who has one): of one colour each, by
// what it is made of and how the sky's light falls on it.
export class PlainFaces {
  readonly all: PlainFace[] = [];
  get faces(): number { return this.all.length; }
  face(points: readonly V[], on: readonly U[], how: How): void {
    if (points.length < 3) { return; }
    const way = PlainFaces.way(points, how.out), stuff = BuiltStuffs.all[how.stuff]!, own = (how.own ?? 0) / 255;
    const wall = Math.abs(way[2]) < 0.5 && !!how.size, at = new PlainWall(points, on);
    this.all.push({ line: points, way, ink: PlainFaces.lit(PlainFaces.ink(stuff, own), way),
      panes: wall ? PlainFaces.panes(on, how, own, at) : [], beams: wall && stuff === 'timber' ? PlainFaces.beams(on, how, at) : [] });
  }
  private static reach(on: readonly U[]): U { const up = on.map(p => p[1]); return [Math.min(...up), Math.max(...up)]; }
  // The same windows, and the same of them lit, as the card has (built-surface, windowed).
  private static panes(on: readonly U[], { windows = 0, storeys = 1, size }: How, own: number,
    at: PlainWall): PlainFace['panes'] {
    const [long, high] = size!, [low, top] = this.reach(on), kind = BuiltStuffs.windows[windows];
    if (!kind || kind === 'none' || kind === 'door' || long < 0.9) { return []; }
    const tall = high / storeys, many = Math.max(1, Math.floor(long / 1.55)), each = long / many;
    const half = Math.min(0.4, tall * 0.36);
    const lit: V[][] = [], dark: V[][] = [];
    for (let row = 0; row < storeys; row++) {
      const middle = (row + 0.54) * tall, [l, h] = [middle - half, middle + half];
      if (middle < low || middle > top) { continue; }
      for (let bay = 0; bay < many; bay++) {
        const x = (bay + 0.5) * each, there = (this.chance(bay + 37 * row, row * 7 + 1) + own * 3.7) % 1;
        const [a, b] = [x - 0.27, x + 0.27];
        (there < 0.42 ? lit : dark).push([at.put(a, l), at.put(b, l), at.put(b, h), at.put(a, h)]);
      }
    }
    return [{ ink: 'rgb(232, 150, 70)', lines: lit }, { ink: 'rgb(24, 28, 40)', lines: dark }].filter(p => p.lines.length);
  }
  private static beams(on: readonly U[], { size }: How, at: PlainWall): PlainFace['beams'] {
    const [long, high] = size!, [low, reach] = this.reach(on), top = Math.min(high, reach), out: [V, V][] = [];
    if (top <= low) { return []; }
    for (let u = 0; u <= long; u += 1.15) { out.push([at.put(u, low), at.put(u, top)]); }
    for (let v = Math.ceil(low / 2) * 2; v <= top; v += 2) { out.push([at.put(0, v), at.put(long, v)]); }
    return out;
  }
  private static chance(x: number, y: number): number {
    let n = Math.imul(x + 1048576, 1597334677) ^ Math.imul(y + 1048576, 3812015801);
    n ^= n >>> 15; n = Math.imul(n, 2246822519); n ^= n >>> 13; n = Math.imul(n, 3266489917);
    return ((n ^ n >>> 16) >>> 0) / 2 ** 32;
  }
  private static readonly inks: Partial<Record<(typeof BuiltStuffs.all)[number], Ink>> = { ashlar: [131, 124, 112],
    rubble: [112, 104, 92], brick: [104, 71, 60], slate: [76, 77, 81], tile: [111, 73, 57], earth: [88, 78, 65],
    boards: [98, 72, 50], lead: [84, 90, 98] };
  private static ink(stuff: (typeof BuiltStuffs.all)[number], own: number): Ink {
    if (stuff !== 'timber' && stuff !== 'plaster') { return this.inks[stuff] ?? [110, 104, 94]; }
    const [pale, deep, part] = own * 29 % 1 < 0.6 ? [[206, 188, 152], [178, 148, 108], own * 7 % 1] as const
      : [[184, 128, 96], [158, 160, 148], own * 13 % 1] as const;
    return pale.map((n, i) => (n + (deep[i]! - n) * part) * 0.9) as unknown as Ink;
  }
  // As the card lights it (ward-shader).
  private static lit(ink: Ink, [x, y, z]: V): string {
    const toward = 0.95 * Math.max(0, -0.5 * x + 0.42 * y + 0.757 * z), about = 0.2 + 0.24 * z;
    const left = ink.map((n, i) =>
      ((n / 255) ** 2.2 * (toward * [0.86, 0.92, 1.1][i]! + about * [0.72, 0.84, 1.3][i]!)) ** 0.4545);
    return `rgb(${left.map(n => Math.round(Math.min(1, n * 0.92) * 255)).join(', ')})`;
  }
  private static way([a, b, c]: readonly V[], out: V): V {
    const u = [0, 1, 2].map(i => b![i]! - a![i]!), v = [0, 1, 2].map(i => c![i]! - a![i]!);
    const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!] as const;
    const long = Math.hypot(...n) * (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 : 1);
    return Math.abs(long) < 1e-7 ? out : [n[0] / long, n[1] / long, n[2] / long];
  }
}
