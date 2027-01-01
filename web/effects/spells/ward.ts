import type { Point } from '../effect-types';
import { FireParts as F, type Shown } from './fire-parts';
import type { Piece } from './piece';
import { breaks } from './ward-body';
import { WardThrown } from './ward-thrown';
import { type OnPane, WardShape } from './ward-shape';

// A blow that it has turned aside: where on the pane that was, how many seconds since, how hard it was, from 0 to 1;
// whether it was an arrow, which is seen to go off it; and whether it is thrown back, for which the pane swells.
export interface Rung { key: string; at: OnPane; since: number; hard: number; thrown?: boolean; back?: boolean }
// A shield of force at a moment: whose it is, by where they stand; which way off them it is, a length of one, and
// which way it is turned, which is nearly the same; how clear it is, how much of it has risen, how worn it is, each
// from 0 to 1; the blows it rings with, the last first; and how many seconds since it broke, once it has, and whether
// that was inward, upon whoever is behind it. out: how much further off them it has gone than it stands; large: how
// many times its size it is, from the floor up.
export interface Warding { key: string; at: Point; off: Point; faces: Point; clear: number; rises: number; worn: number;
  rungs: readonly Rung[]; broke?: number; inward?: boolean; strong?: number; out?: number; large?: number }

// A shield of force as a painter of effects has it (OR-14335), a function of what it is just now and of nothing else.
export class Ward {
  // For how long flecks fly off a blow, in seconds, and for how long it rings.
  static readonly lasts = { flecks: 0.42, rings: 1.3, breaks: breaks.lasts } as const;
  private static readonly none: Rung = { key: '', at: [0, 0], since: 9, hard: 0 };
  // Where it stands on the floor.
  static place({ at: [x, y], off: [a, b], out = 0 }: Warding): Point {
    const far = out + WardShape.off - Ward.behind.near * Math.max(0, -b);
    return [x + a * far, y + b * far];
  }
  // Behind whoever it is for it is nearer to them, and its foot is on the floor, or it would be seen over their head.
  private static readonly behind = { near: 0.2, low: 0.14 } as const;
  // Which way one that stands so, in turns of a circle, is turned: that way, or as near to it as leaves something of
  // its breadth to be seen, or there would be nothing of it.
  static faces(way: number): Point {
    const across = Math.cos(way), down = Math.sin(way);
    const seen = Math.max(Ward.least, Math.abs(down)) * (down < 0 ? -1 : 1);
    return [(across < 0 ? -1 : 1) * Math.sqrt(1 - seen * seen), seen];
  }
  private static readonly least = 0.55;
  // How far it swells toward a blow that it throws back, in squares: it gives a little first, and then springs out, and
  // comes to rest.
  static swells(since: number): number {
    const { dents } = WardThrown.is, s = since - dents;
    return s < 0 ? -0.09 * Math.sin(Math.PI * Math.max(0, since) / dents)
      : 0.42 * Math.sin(Math.min(1, s * 24) * Math.PI / 2) * Math.exp(-s * 6) * Math.cos(s * 11);
  }
  static up({ off: [, b] }: Warding): number { return -this.behind.low * Math.max(0, -b); }
  static at(one: Warding): Shown {
    const { broke = -1, clear, rises, strong = 1, rungs: [last = Ward.none], key } = one, at = Ward.place(one);
    if (broke > breaks.lasts || rises <= 0) { return F.nothing; }
    const pane = this.pane(one, at), burst = 0.45 * Math.min(1, 0.4 + broke * 20) * Math.exp(-broke * 5);
    const lit = broke < 0 ? 0.03 + 0.1 * clear : burst;
    const rings = last.hard * 0.3 * Math.min(1, last.since * 25) * Math.exp(-last.since * 5);
    return { under: [], over: [], among: [pane, ...one.rungs.flatMap(r => this.flecks(one, r, at))].sort(F.rows),
      lights: [{ key: `${key}/light`, at, substance: 'force', shape: 'none', size: 1, reach: 2.6,
        bright: (lit + rings) * rises * strong }] };
  }
  private static pane(one: Warding, at: Point): Piece {
    const { faces: [x, y], clear, rises, worn, broke = -1, inward, strong = 1, key, rungs } = one;
    const [a = Ward.none, b = Ward.none] = rungs;
    const { half, top, foot, high } = WardShape.is, { large = 1 } = one;
    const more = broke >= 0 ? 0.75 : a.back ? 0.46 : 0.06;
    const wide = half + 0.1 + more;
    return { of: 'wardBody', at, up: this.up(one), box: [-wide * large, (high - foot - 0.5 - more) * large,
      wide * large, (high + top + 0.55 + more) * large],
      form: [x, y, clear, rises], turned: [...a.at, a.since, a.back ? 10 + this.swells(a.since) : a.hard],
      self: [worn, broke + (inward ? 10 : 0), ...b.at],
      stood: [F.own(key)[0] / 7, b.since, strong / 2 + Math.round((large - 1) * 100)] };
  }
  private static flown(from: Point, fast: Point, s: number): Point {
    return [from[0] + fast[0] * s, from[1] + fast[1] * s - 4.5 * s * s];
  }
  // They go off it the way that it faces, and along it, and fall.
  private static flecks(one: Warding, { key, at: on, since, hard, thrown }: Rung, at: Point): Piece[] {
    const { flecks: lasts } = this.lasts, out: Piece[] = [], { faces } = one, from = WardShape.put(on, faces);
    if (since >= lasts) { return out; }
    for (let i = 0; i < 7; i++) {
      const wood = i === 0 && !!thrown, [a, b] = F.own(`${key}/${i}`), [p, q] = [a / 32 - 1, b / 32 - 1];
      if (!wood && (i > 2 + 4 * hard)) { continue; }
      const fast: Point = [faces[0] * 1.6 - faces[1] * p * 3.2, -faces[1] * 1.6 - faces[0] * p * 1.6 + 1 + q * 1.4];
      const now = this.flown(from, fast, since), was = this.flown(from, fast, Math.max(0, since - 0.05));
      const turn = wood ? since * 17 + p : 0;
      const [dx, dy] = wood ? [Math.cos(turn), Math.sin(turn)] : [now[0] - was[0], now[1] - was[1]];
      const far = Math.hypot(dx, dy) || 1, long = wood ? 0.19 : 0.05 + far / 2, wide = wood ? 0.018 : 0.03;
      out.push({ of: 'wardFleck', at: [at[0] + now[0], at[1]], up: now[1] + this.up(one), row: at[1] + 0.01,
        box: [-long, -wide, long, wide], way: [dx / far, dy / far],
        form: [Math.min(1, (lasts - since) / 0.2), wood ? 1 : 0, 0, 0] });
    }
    return out;
  }
}
