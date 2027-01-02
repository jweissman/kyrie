import { HallParts, type BoltParts } from '../../../src/survival/hall-parts';
import type { Effect, Point } from '../effect-types';
import { FireParts as F, type Held } from './fire-parts';
import { Force } from './force';
import type { Four, Piece } from './piece';

// What is thrown, as it is seen: by what, which is its colour alone; and its parts (HallParts).
export interface Made { with: string; parts: BoltParts }
// One in the air: the places it has lately come through, the last of them where it is; which way it is seen to go
// there, across the screen and down it, a length of one; how far it has come, in squares, and of its whole way.
export interface Flying extends Made { through: readonly Held[]; way: Point; flown: number; part: number }
// One that has ended: a name for it; where; and how many seconds since.
export interface Ended extends Made, Held { key: string; since: number }
// What stays of one, where that is.
export interface Left { key: string; at: Point; since: number; with: string; far: number; lasts: number }

// Every bolt there is, drawn by its parts alone (OR-14434): a plain ball of light that bursts on whoever it meets, and
// for each part that it has one thing about it that is seen.
export class Bolts {
  // For how long it is drawn in at the hand, and how much later each of those goes that are loosed together, in
  // seconds.
  static readonly times = { gathers: 0.07, after: 0.035 } as const;
  // How large a plain one is, from its middle to its edge, in squares.
  private static readonly round = 0.16;
  // For how long it is at the hand, of one that comes there at a time; so that one loosed at somebody near is as quick.
  static leaves(lands: number, after = 0): number { return Math.min(lands * 0.5, this.times.gathers + after); }
  // How far along its way one is, so long after it was loosed: its speed gathers as it goes.
  static flown(since: number, { long, lands, after = 0 }: { long: number; lands: number; after?: number }): number {
    const from = this.leaves(lands, after), u = Math.max(0, (since - from) / (lands - from));
    return long * (u < 1 ? 0.28 * u + 0.72 * u * u : 1 + (u - 1) * 1.72);
  }
  static large({ weight }: BoltParts): number { return this.round * (1 + 0.34 * weight); }
  // How much of its way is seen behind it, in seconds: nothing of a plain one's.
  static trails({ speed, seeking }: BoltParts): number {
    return Math.min(0.3, 0.05 * speed + (seeking ? 0.14 + 0.04 * seeking : 0));
  }
  private static inks(what: string, much: number): { turned: Four; self: Four } {
    const { hue: [r, g, b], heart } = Force.tint(what);
    return { turned: [r, g, b, much], self: [...heart, 0] };
  }
  // The palm as one is made there, so far through that: it grows, and has no shape yet.
  static gathers(what: string, { at, up }: Held, part: number): Piece {
    return this.body({ with: what, parts: HallParts.none }, { at, up }, { way: [1, 0], part: 0,
      size: 0.3 + 0.7 * F.soft(part) });
  }
  static flies(one: Flying): Piece[] {
    const on = one.through.at(-1)!, tail = this.tail(one, 1), body = this.body(one, on, { way: one.way, part: one.part,
      size: 1 });
    return tail ? [tail, body] : [body];
  }
  private static body({ with: what, parts }: Made, { at, up }: Held, { way: [x, y], size, part }: { way: Point;
    size: number; part: number }): Piece {
    const { through, speed, parting, burst } = parts, R = this.large(parts) * size;
    // It is the more cleft the nearer it is to parting.
    const near = 0.45 + 0.55 * F.soft(part), cleft = Math.min(1, parting) * 0.75 * near;
    const across = Math.max(0, Math.min(1, parting - 1)) * 0.2 * near, { turned, self: [r, g, b] } = this.inks(what, 1);
    const long = 1 + 0.55 * through, fore = long + 0.7, back = long * (1 + 0.75 * speed) + 0.7;
    const side = 1.75 + 0.2 * cleft;
    return { of: 'bolt', at, up, row: at[1] + 0.3, box: [-back * R, -side * R, fore * R, side * R], way: [x, -y],
      form: [through, speed, cleft, burst], turned, self: [r, g, b, across], stood: [back, fore, side] };
  }
  // Its ribbon, of so much strength; for one that has ended too, until the last of it has come there.
  static tail({ with: what, parts, through }: Pick<Flying, 'with' | 'parts' | 'through'>, strong: number): Piece
    | undefined {
    const { at, up } = through.at(-1)!, much = strong * Math.min(1, 0.45 + 0.15 * (parts.speed + parts.seeking));
    const long = this.trails(parts) && through.reduce((n, p, i) => i ? n + this.far(through[i - 1]!, p) : 0, 0);
    return strong <= 0 || long < 0.05 ? undefined : { of: 'boltTail', at, up, row: at[1] + 0.3, box: [0, 0, 0, 0],
      line: through, wide: this.large(parts) * 0.8, form: [much, 0, 0, 0], ...this.inks(what, 1) };
  }
  private static far(a: Held, b: Held): number {
    return Math.hypot(b.at[0] - a.at[0], b.at[1] - b.up - a.at[1] + a.up);
  }
  // Its light, as it flies: small, and the most of it near.
  static light(key: string, at: Point, flown: number): Effect {
    const on = F.soft(0.3 + flown / 1.2);
    return { key, at, substance: 'light of magic', shape: 'none', size: 1, reach: 1.35, bright: 0.5 * on,
      strong: 0.3 * on };
  }
  // For how long it is seen to burst, in seconds.
  static bursting({ burst, weight }: BoltParts): number { return 0.24 + 0.04 * burst + 0.03 * weight; }
  // Where it bursts.
  static bursts({ key, at, up, since, with: what, parts }: Ended): Piece | undefined {
    const u = since / this.bursting(parts), [a, b] = F.own(key);
    const far = (0.46 + 0.36 * parts.burst) * (this.large(parts) / this.round) ** 0.75;
    return u >= 1 ? undefined : { of: 'boltBurst', at, up, row: at[1] + 0.5, box: [-far, -far, far, far],
      form: [u, parts.burst, 0, 0], ...this.inks(what, 1), stood: [a, b, far] };
  }
  // What stays of it there, on the floor: so far about, for so many seconds.
  static left({ key, at, since, with: what, far, lasts }: Left): Piece | undefined {
    const much = F.soft(since / 0.12) * (1 - F.soft((since - lasts + 0.5) / 0.5)), [a, b] = F.own(key);
    return much < 0.01 ? undefined : { of: 'boltLeft', at, box: [-far, -0.62 * far, far, 0.62 * far],
      form: [much, since, 0, 0], ...this.inks(what, 1), stood: [a, b, far] };
  }
}
