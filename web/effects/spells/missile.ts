import type { Effect, Point } from '../effect-types';
import { FireParts as F, type Held } from './fire-parts';
import { Force, type Struck } from './force';
import type { Piece } from './piece';

// A missile in the air: its name; the places it has lately come through, the last of them where it is; which way it is
// seen to go there, across the screen and down it, a length of one; and how far it has come.
export interface Flying { key: string; through: readonly Held[]; way: Point; flown: number }

// Magic Missile (OR-14319, DR-717), made by hand: a little light is drawn in to the palm; it leaves as the arm is
// thrown, slowly and then faster and faster along its bend; it breaks upon whoever it was sent after, on the side that
// it came from; and it throws them the way that it went (Force).
export class MagicMissile {
  // For how long it is drawn in at the hand, and how much later each of those goes that are loosed together; and how
  // much of its way is seen behind it; all in seconds.
  static readonly times = { gathers: 0.07, after: 0.035, trails: 0.15, breaks: 0.26 } as const;
  // For how long it is at the hand, of one that comes there at a time; so that one loosed at somebody near is as quick.
  static leaves(lands: number, after = 0): number { return Math.min(lands * 0.5, this.times.gathers + after); }
  // How far along its way one is, so long after it was loosed: its speed gathers as it goes.
  static flown(since: number, { long, lands, after = 0 }: { long: number; lands: number; after?: number }): number {
    const from = this.leaves(lands, after), u = Math.max(0, (since - from) / (lands - from));
    return long * (u < 1 ? 0.28 * u + 0.72 * u * u : 1 + (u - 1) * 1.72);
  }
  // The palm as one is drawn in there, so far through that.
  static gathers(key: string, { at, up }: Held, part: number): Piece[] {
    const out: Piece[] = [], tint = Force.tint('magic_missile');
    for (let i = 0; i < 5; i++) {
      const [a, b] = F.own(`${key}/in/${i}`), turn = a / 32 * Math.PI, far = (0.28 + b / 160) * (1 - F.soft(part));
      const [x, y] = [Math.cos(turn) * far, Math.sin(turn) * far];
      out.push(Force.bit({ at: [at[0] + x, at[1]], up: up + y }, [x * 0.55, y * 0.55],
        { ...tint, wide: 0.022 + 0.016 * part, much: F.soft(part * 3) }));
    }
    return out;
  }
  static flies({ key, through, way: [x, y], flown }: Flying): Piece[] {
    const { at, up } = through.at(-1)!, grown = F.soft(0.35 + flown / 1.1);
    return [...this.trails({ key, through, way: [x, y], flown }, grown), { of: 'forceDart', at, up, row: at[1] + 0.3,
      box: [-0.54 * grown, -0.2 * grown, 0.3 * grown, 0.2 * grown], way: [x, -y], form: [1, flown, 0, 0] }];
  }
  // Its ribbon, of so much strength; for one that has come there too, until the last of it has.
  static trails({ through, flown }: Flying, strong: number): Piece[] {
    const { at, up } = through.at(-1)!;
    const long = through.reduce((n, p, i) => i ? n + Math.hypot(...this.seen(through[i - 1]!, p)) : 0, 0);
    return strong <= 0 || long < 0.05 ? [] : [{ of: 'forceTrail', at, up, row: at[1] + 0.3, box: [0, 0, 0, 0],
      line: through, wide: 0.12, form: [strong, flown, long, 0] }];
  }
  private static seen(a: Held, b: Held): Point { return [b.at[0] - a.at[0], b.at[1] - b.up - a.at[1] + a.up]; }
  // Its light, as it flies: small, and the most of it near.
  static light(key: string, at: Point, flown: number): Effect {
    const on = F.soft(0.3 + flown / 1.2);
    return { key, at, substance: 'light of magic', shape: 'none', size: 1, reach: 1.35, bright: 0.5 * on,
      strong: 0.3 * on };
  }
  // Where it breaks upon somebody.
  static breaks(one: Struck): Piece[] {
    const strong = Force.strong(one), u = one.since / (this.times.breaks * (0.7 + 0.6 * strong));
    const { key, at, up, way: [x, y] } = one, far = 0.32 + 0.75 * strong, off = Math.hypot(x, y) || 1;
    return u >= 1 ? [] : [{ of: 'forceSplash', at, up, row: at[1] + 0.5, box: [-far, -far, far, far],
      way: [-x / off, y / off], form: [u, strong, 0, 0], self: [...F.own(key), 0, 1] }];
  }
}
