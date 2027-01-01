import type { Ink, Solids } from './solids';
import { Space, type Turned, type V } from './space';

// A ring of a limb, a trunk or a cloth: about a place, so wide across and so deep, pushed forward so far. square: how
// far its corners are filled, 1 being round and less being fuller.
export interface Ring { at: V; r: V; f: V; w: number; d: number; push?: number; square?: number }
// How thick something is at a part of its length, from 0 to 1: across, through, and how far before its middle.
export type Thick = readonly [part: number, wide: number, deep?: number, push?: number];
type Four = readonly [number, number, number, number];

// The few shapes that a figure and its clothes are made of, each of rings with a skin over them.
export class Lofts {
  // fine: how many sides a round thing has, against the 28 of one looked at closely.
  constructor(readonly solids: Solids, readonly fine = 1) {}
    // The number of a colour, told once for each.
  private inked(told: Record<string, number>, ink: Ink): number {
    return told[`${ink.rgb.join()} ${ink.of}`] ??= this.solids.ink(ink);
  }
  // ink: one, or one for each part of the way along and about. open: whether its ends are left open, as a sleeve's.
  skin(rings: readonly Ring[], ink: Ink | ((along: number, about: number) => Ink), open = false): void {
    const { solids } = this, n = Math.max(8, Math.round(28 * this.fine)), last = rings.length - 1;
        const inks: Record<string, number> = {};
    
    const about = rings.map(g => Array.from({ length: n }, (_, j) => Lofts.out(g, j / n)));
    const at = rings.map((g, i) => about[i]!.map((off, j) => solids.corner(g.at, off,
      this.faces(rings, about, [i, j]))));
    for (let i = 1; i <= last; i++) {
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n, [a, b] = [at[i - 1]!, at[i]!],
          own = this.inked(inks, typeof ink === 'function' ? ink((i - 0.5) / last, (j + 0.5) / n) : ink);
        solids.face(own, a[j]!, b[j]!, a[k]!);
        solids.face(own, b[k]!, b[j]!, a[k]!);
      }
    }
    if (open) { return; }
    for (const [end, by] of [[0, 1], [last, last - 1]] as const) {
      const g = rings[end]!, way = Space.unit(Space.from(rings[by]!.at, g.at));
      const own = this.inked(inks, typeof ink === 'function' ? ink(end / last, 0) : ink);
      const edge = about[end]!.map(off => solids.corner(g.at, off, way));
      const middle = solids.corner(g.at, Space.plus([0, 0, 0], g.f, g.push ?? 0), way);
      for (let j = 0; j < n; j++) { solids.face(own, edge[j]!, edge[(j + 1) % n]!, middle); }
    }
  }
  private static out({ r, f, w, d, push = 0, square = 1 }: Ring, part: number): V {
    const c = Math.cos(part * 2 * Math.PI), s = Math.sin(part * 2 * Math.PI);
    return Space.plus(Space.plus([0, 0, 0], r, Math.sign(c) * Math.abs(c) ** square * w),
      f, Math.sign(s) * Math.abs(s) ** square * d + push);
  }
  // Which way the skin is turned at a place of it: square to the lines along it and about it, and outward.
  private faces(rings: readonly Ring[], about: readonly V[][], [i, j]: readonly [number, number]): V {
    const n = about[i]!.length, lo = Math.max(0, i - 1), hi = Math.min(rings.length - 1, i + 1);
    const along = Space.from(Space.plus(rings[lo]!.at, about[lo]![j]!), Space.plus(rings[hi]!.at, about[hi]![j]!));
    const round = Space.from(about[i]![(j + n - 1) % n]!, about[i]![(j + 1) % n]!),
      way = Space.unit(Space.cross(round, along));
    const { f, push = 0 } = rings[i]!, out = Space.dot(way, Space.plus(about[i]![j]!, f, -push));
    return out < 0 ? [-way[0], -way[1], -way[2]] : way;
  }
  ball(ink: Ink, at: V, { r, f, u }: Turned, [wide, deep, high]: V): void {
    const n = Math.max(5, Math.round(10 * this.fine));
    this.skin(Array.from({ length: n + 1 }, (_, i) => {
      const t = Math.PI * i / n, out = Math.sin(t) + 0.001;
      return { at: Space.plus(at, u, -high * Math.cos(t)), r, f, w: wide * out, d: deep * out };
    }), ink, true);
  }
  // A limb along some places, the first and last of them its ends, rounded where it turns.
  // The places told of a limb with others between them: fewer of one that is seen small.
  smooth(told: readonly Thick[]): Four[] { return Lofts.smooth(told, this.fine < 0.7 ? 2 : 3); }
  limb(ink: Parameters<Lofts['skin']>[1], places: readonly V[], front: V, thick: readonly Thick[]): void {
    const spots = places.map((p, i) => [i / (places.length - 1), ...p] as Four);
    this.skin(this.smooth(thick).map(([part, w, d, push]): Ring => {
      const at = Lofts.along(spots, part), way = Space.unit(Space.from(Lofts.along(spots, part - 0.04),
        Lofts.along(spots, part + 0.04)));
      const f = Space.square(front, way);
      return { at, r: Space.cross(f, way), f, w, d, push };
        }), ink);
  }
  // A place so far along a smooth way through some.
  private static along(spots: readonly Four[], part: number): V {
    const last = spots.length - 1, t = Math.max(0, Math.min(1, part)) * last, i = Math.min(last - 1, Math.floor(t));
    const own = Math.max(-1, Math.min(2, part * last - i));
    if (own < 0 || own > 1) {
      const [a, b] = [spots[i]!, spots[i + 1]!];
      return [1, 2, 3].map(k => a[k]! + (b[k]! - a[k]!) * own) as unknown as V;
    }
    const four = [spots[Math.max(0, i - 1)]!, spots[i]!, spots[i + 1]!, spots[Math.min(last, i + 2)]!];
    return [1, 2, 3].map(k => this.curve(four.map(s => s[k]!), own)) as unknown as V;
  }
  static curve([p = 0, q = 0, r = 0, s = 0]: readonly number[], t: number): number {
    return q + t / 2 * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p)));
  }
  // Between the places told, some more each time, so that what is told by a few has no corners.
  static smooth(told: readonly Thick[], more = 3): Four[] {
    const all = told.map(([part, w, d = w, push = 0]): Four => [part, w, d, push]), out: Four[] = [];
    for (let i = 0; i + 1 < all.length; i++) {
      const four = [all[Math.max(0, i - 1)]!, all[i]!, all[i + 1]!, all[Math.min(all.length - 1, i + 2)]!];
      for (let n = 0; n < more; n++) { out.push([0, 1, 2, 3].map(k => this.curve(four.map(f => f[k]!),
        n / more)) as unknown as Four); }
    }
    return [...out, all.at(-1)!];
  }
}
