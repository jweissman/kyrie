import type { Effect, Point } from '../effect-types';
import { FireParts as F, type Held, type Shown } from './fire-parts';
import { widths } from './jet-body';
import type { Piece } from './piece';

// Both hands at a moment of it: when, in seconds since they were first held out; where each is; and which way they were
// held then, a length of one along the floor. open: how far it is from the hands to what stands that way, such as a
// wall, where it is near.
export interface Aimed { t: number; hands: readonly [Held, Held]; way: Point; open?: number }
// Flames out of both hands (OR-14319, DR-717). aimed: the moments of it, the oldest first; far: how far they go; lasts:
// for how long they are held; large: how great they are, one being the least; burnt: the places of the floor that they
// have been over, and when; among: who stands there, and how wide.
export interface Jets { key: string; aimed: readonly Aimed[]; far: number; lasts: number;
  large: number; burnt: readonly { at: Point; t: number }[]; among: readonly { at: Point; round: number }[] }

// Burning Hands, made by hand: fire gathers in both palms; two streams of it roar out and are held, bent by every turn
// of whoever holds them, for what has left a hand goes on the way that it was sent. They fall to the floor, part round
// whoever stands there and roll up at their ends; and the floor smoulders where they have been.
export class BurningHands {
  // For how long it is gathered; how long what leaves a hand is on its way; for how long the floor smoulders; and the
  // whole of it after the hands are let down.
  static readonly times = { gathers: 0.16, runs: 0.34, smoulders: 3.4 } as const;
  private static readonly slows = 4.2;
  private static readonly nodes = 12;
  private static readonly carried = 0.85;
  // How far past the rules' own reach the last of it is thrown, where it is pieces alone.
  private static readonly past = 1.32;
  // How far one goes that its program is made for, in squares.
  private static readonly usual = 3;
  // How far out something is, so long after it left the hand, in parts of the whole.
  private static out(age: number): number {
    const { slows, times: { runs } } = this;
    return (1 - Math.exp(-age * slows)) / (1 - Math.exp(-runs * slows));
  }
  static over({ lasts }: Pick<Jets, 'lasts'>): number { return lasts + this.times.smoulders + 0.6; }
  // The moment before a time and the one after it, and how far it is from the one to the other. It is asked for a
  // hundred places of a stream in a frame (OR-14393), and so there is one of these, written again.
  private static readonly two: { a: Aimed; b: Aimed; u: number } = { a: undefined!, b: undefined!, u: 0 };
  private static when(aimed: readonly Aimed[], t: number): typeof BurningHands.two {
    const { two } = this;
    let i = aimed.length - 1;
    while (i > 0 && aimed[i - 1]!.t >= t) { i--; }
    two.b = aimed[i]!;
    two.a = aimed[i > 0 && two.b.t >= t ? i - 1 : i]!;
    two.u = two.a === two.b ? 0 : (t - two.a.t) / (two.b.t - two.a.t || 1);
    return two;
  }
  private static opened({ a, b, u }: typeof BurningHands.two): number {
    return b.open === undefined ? Infinity : (a.open ?? b.open) * (1 - u) + b.open * u;
  }
  private static mixed([a, b]: Point, [c, d]: Point, u: number): Point { return [a + (c - a) * u, b + (d - b) * u]; }
  // Where what left one of the hands so long ago is now. side: -1 for the left.
  private static place({ aimed, far }: Jets, t: number, { age, side }: { age: number; side: number }): Held {
    const n = side < 0 ? 0 : 1, then = this.when(aimed, t - age), { a, b, u } = then, open = this.opened(then);
    const out = this.out(age), one = a.hands[n], two = b.hands[n], up = one.up + (two.up - one.up) * u;
    const [p, q] = this.mixed(a.way, b.way, u), off = Math.sqrt(p * p + q * q) || 1, x = p / off, y = q / off;
    const from = this.mixed(one.at, two.at, u), now = this.when(aimed, t), { a: c, b: d } = now;
    // They go with whoever runs as they send them out, as what is thrown by a runner does.
    const at = this.mixed(from, this.mixed(c.hands[n].at, d.hands[n].at, now.u), this.carried);
    // They draw together, and then part a little.
    const all = far * this.past * out, go = Math.min(all, open), more = all - go;
    // What a wall stops spreads along it and climbs.
    const aside = side * (0.1 * Math.min(1, out * 4) + 0.62 * (far / this.usual) ** 1.7 * out ** 1.5 + 0.5 * more);
    // Down to the floor by the middle of its way, and up again as it slows and rolls.
    return { at: [at[0] + x * go - y * aside, at[1] + y * go + x * aside],
      up: up + (0.34 - up) * F.soft(out / 0.6) + 0.75 * F.soft((out - 0.68) / 0.32) ** 1.5 + 0.3 * more };
  }
  static at(one: Jets, t: number): Shown {
    const { gathers } = this.times, { aimed, lasts } = one;
    if (!aimed.length) { return F.nothing; }
    const among: Piece[] = [], lights: Effect[] = [];
    for (const side of [-1, 1]) {
      if (t < gathers + 0.1) { among.push(this.palm(one, t, side)); }
      for (const p of this.jet(one, t, side)) { among.push(p); }
    }
    const on = F.soft((t - gathers * 0.6) / 0.16) * (1 - F.soft((t - lasts) / 0.5));
    const waver = 1 + 0.1 * Math.sin(t * 19) * Math.sin(t * 7.3 + 1);
    for (const [i, age] of [0.03, 0.1, 0.24].entries()) {
      const { at } = this.place(one, t, { age: Math.min(age, t), side: 0.01 });
      if (on > 0.01) { lights.push(F.light(`${one.key}/${i}`, at, 2.1 + 0.9 * i, (0.9 + 0.35 * i) * on * waver)); }
    }
    return { under: this.floor(one, t), among: among.sort(F.rows), over: this.embers(one, t), lights };
  }
  private static palm({ key, aimed }: Jets, t: number, side: number): Piece {
    const { gathers } = this.times, { hands } = aimed.at(-1)!, part = F.soft(t / gathers);
    const off = 1 - F.soft((t - gathers) / 0.1);
    return F.ball(`${key}/palm/${side}`, hands[side < 0 ? 0 : 1], { R: 0.05 + 0.1 * part, long: 0.16, way: [0, 1],
      flow: t * 5, heat: 0.7 + 0.5 * part, strong: part * off });
  }
  // How old the last of a stream is that is still seen: what a wall has stopped is soon spent there, and no longer one
  // with what goes by the wall since. And where whoever holds them has turned so fast that what left them before lies
  // far aside of what left them after, it is torn off, or one length of it would be drawn across all between.
  private static whole({ aimed, far }: Jets, t: number, last: number): number {
    for (let age = 0, before = 0, p = 0, q = 0; age < last; age += 0.01) {
      const then = this.when(aimed, t - age), { a: { way: [x, y] }, b: { way: [v, w] }, u } = then;
      const all = far * this.past * this.out(age), go = Math.min(all, this.opened(then));
      const east = x + (v - x) * u, south = y + (w - y) * u, off = Math.sqrt(east * east + south * south) || 1;
      const aside = age && Math.sqrt((east / off - p) ** 2 + (south / off - q) ** 2) * go;
      const torn = Math.abs(go - before) > 0.14 * far || aside > 0.1 * far;
      if (torn || all - go > 0.55) { return Math.max(0, age - 0.01); }
      [before, p, q] = [go, east / off, south / off];
    }
    return last;
  }
  // One stream, in lengths by rows of the floor, so that whoever stands in it has some of it before them.
  private static jet(one: Jets, t: number, side: number): Piece[] {
    const { times: { gathers, runs }, nodes } = this, { key, lasts, far, large } = one, since = t - gathers;
    // Let go, they stay at the hands and fail from the far end back.
    const last = this.whole(one, t, Math.min(since, runs) * (1 - F.soft((t - lasts) / 0.34)));
    if (last < 0.02) { return []; }
    const ages = Array.from({ length: nodes + 1 }, (_, i) => last * (i / nodes) ** 1.35);
    const line = ages.map(age => this.place(one, t, { age, side })), { usual } = this, whole = usual * this.past;
    // All is told to the card as of one that goes the usual way, so that a longer one is larger in every part.
    const more = far / usual * (1 + (large - 1) * 0.25);
    const went = ages.map(age => whole * this.out(age)), [a, b] = F.own(`${key}/${side}`), out: Piece[] = [];
    const long = Math.max(0.3, went.at(-1)! / (last < runs ? 0.9 : 1)), met = this.met(one, line, went);
    for (let i = 0; i < nodes; i += 3) {
      const part = line.slice(i, i + 4), [from, to] = [went[i]!, went[i + 3]!];
      const row = part.reduce((n, p) => n + p.at[1], 0) / 4;
      out.push({ of: 'fireJet', at: part[0]!.at, up: part[0]!.up, row: row + 0.12, box: [0, 0, 0, 0], line: part,
        turns: [line[i - 1], line[i + 4]], wides: [this.wide(from) * more, this.wide(to) * more],
        form: [from, to, 1.12 * (1 - 0.5 * F.soft((t - lasts) / runs)), t * 7.5],
        turned: [...met[0]!, long], stood: met[1]!, self: [a, b, 0, more * usual / far] });
    }
    return out;
  }
  private static wide(far: number): number { return widths.root + widths.grows * far; }
  // The two who stand nearest the middle of a stream: how far along it, how far aside and how wide each is.
  private static met({ among, far }: Jets, line: readonly Held[], went: readonly number[]):
  (readonly [number, number, number])[] {
    const part = this.usual / far, all: { met: readonly [number, number, number]; least: number }[] = [];
    const room = this.wide(went.at(-1)!) / part;
    let [left, top, right, foot] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const { at: [x, y] } of line) {
      [left, top, right, foot] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(foot, y)];
    }
    for (const { at, at: [x, y], round } of among) {
      const by = room + round;
      if (x < left - by || x > right + by || y < top - by || y > foot + by) { continue; }
      const { along, aside, least } = this.nearest(at, line, went), wide = round * part;
      const near = Math.max(0, 1 - least * part / (this.wide(along) + wide));
      if (near && along > 0.3) { all.push({ met: [along, aside * part, wide * Math.min(1, near * 3)], least }); }
    }
    return [...all.sort((a, b) => a.least - b.least).slice(0, 2).map(({ met }) => met), [0, 0, 0], [0, 0, 0]];
  }
  // How far along a stream somebody stands, and how far off it and to its side.
  private static nearest([x, y]: Point, line: readonly Held[], went: readonly number[]):
  { along: number; aside: number; least: number } {
    let [along, aside, least] = [0, 0, Infinity];
    for (let i = 1; i < line.length; i++) {
      const { at: [ax, ay] } = line[i - 1]!, { at: [bx, by] } = line[i]!, dx = bx - ax, dy = by - ay;
      const off = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / off));
      const gap = Math.hypot(x - ax - dx * u, y - ay - dy * u);
      if (gap >= least) { continue; }
      least = gap;
      aside = ((x - ax) * dy - (y - ay) * dx) / Math.sqrt(off);
      along = went[i - 1]! + (went[i]! - went[i - 1]!) * u;
    }
    return { along, aside, least };
  }
  // Soot where they have been, with embers in it for a while, and a few small flames that are left behind.
  private static floor({ key, burnt }: Jets, t: number): Piece[] {
    const { smoulders } = this.times;
    return burnt.flatMap(({ at, t: from }, i): Piece[] => {
      const s = t - from, seen = F.soft(s / 0.2) * (1 - F.soft((s - smoulders + 1.4) / 1.4)), [a, b] = F.own(`${key}/soot/${i}`);
      return seen <= 0 ? [] : [{ of: 'fireFloor', at, box: [-0.85, -0.85, 0.85, 0.85],
        form: [0, 0.68, Math.max(0, 1 - s / (smoulders * 0.75)), 0.5], self: [a, b, t, seen] }];
    });
  }
  private static embers(one: Jets, t: number): Piece[] {
    const { times: { gathers } } = this, { key, lasts, large } = one, out: Piece[] = [], [c, d] = F.own(key);
    const seed = Math.round(c * 100) * 6400 + Math.round(d * 100);
    for (let i = 0; i < 26 * large ** 2; i++) {
      const every = 0.5 + 0.4 * F.drawn(seed, i), of = F.drawn(seed, i, 1), n = Math.floor((t - gathers) / every - of);
      const born = gathers + (n + of) * every, s = t - born, its = (i + 1) * 1000 + n,
        life = 0.35 + 0.5 * F.drawn(seed, its, 2);
      if (n < 0 || born > lasts || s > life) { continue; }
      const a = F.drawn(seed, its, 3), age = 0.1 + 0.3 * a, side = F.drawn(seed, its, 4) * 2 - 1;
      const from = this.place(one, Math.min(born, t), { age: Math.min(age, born), side: side < 0 ? -1 : 1 });
      const line: [Point, Point] = [this.blown(side, a * 64, Math.max(0, s - 0.05)), this.blown(side, a * 64, s)];
      out.push(F.streak(from, line, { wide: 0.04, heat: 1 - 0.8 * s / life, much: Math.min(1, (life - s) * 5) }));
    }
    return out;
  }
  // Where an ember is that was let go so long ago, across and up from there.
  private static blown(side: number, own: number, s: number): Point {
    return [side * s * 1.6, s * (1.2 + own / 40) - s * s * 1.4];
  }
  // For whoever asks for less motion: both streams as they are when they are whole, which come and pale.
  static still(one: Jets, t: number): Shown {
    const { lasts } = one, whole = this.at({ ...one, aimed: one.aimed.slice(-1).map(a => ({ ...a, t: 0 })) },
      Math.min(t, 0.9));
    const on = F.soft(t / 0.2) * (1 - F.soft((t - lasts) / 0.5));
    return { ...F.faint({ ...whole, under: [], over: [] }, on), under: this.floor(one, t) };
  }
}
