import type { Effect, Point } from '../effect-types';
import { FireBurst, type Burst } from './fire-burst';
import { FireParts as F, type Shown } from './fire-parts';
import { Flame } from './flame';
import { Force } from './force';
import type { Four, Piece } from './piece';

// A ball that rolls, as it is now: where on the floor, how wide from its middle, how it is turned, how fast it goes of
// late, in squares a second, and for how many seconds it has.
export interface Rolled { key: string; at: Point; round: number; spin: Four; goes: Point; t: number }
// A length of the fire that it has left: from where to where, for how long it has burnt, and for how long it does.
export interface Trail { key: string; from: Point; at: Point; t: number; lasts: number }

// Flaming Sphere, as it is seen (DR-749, OR-14411): a ball that turns as it rolls, with its fire streaming behind it;
// the line that it leaves on the stones; and its burst.
export class Rolling {
  // How long it takes to come to its size, in seconds; and how long soot is seen after the fire on it is out.
  private static readonly grows = 0.16;
  static readonly soot = 2.2;
  static ball({ key, at, round, spin, goes: [u, v], t }: Rolled, still: boolean): Shown {
    const grown = still ? 1 : 0.25 + 0.75 * F.soft(t / this.grows), R = round * grown, [a, b] = F.own(key);
    const now = still ? 0.4 : t, back: Point = [-u * 0.055, -v * 0.055], m = R * 2;
    const waver = still ? 1 : 1 + 0.1 * Math.sin(t * 19 + a);
    const body: Piece = { of: 'roll', at, up: R, box: [-m, -m, m, m], form: [R, now, back[0] * 1.6, 0.42 - back[1] * 1.1],
      turned: [a, b, 1, 1], self: still ? [0, 0, 0, 1] : spin };
    // Its crown burns behind its shoulder, and is carried back.
    const crown = Flame.at(`${key}/crown`, { at, up: R, row: at[1] - 0.03 }, { wide: R * 0.95, high: R * 2, foot: R * 0.8,
      t: now, lean: [back[0] * 2.4, back[1] * 2.4], sparks: 4 });
    return { under: [], among: [crown, body], over: still ? [] : this.sparks({ key, at, goes: [u, v], t, R }),
      lights: [F.light(`${key}/light`, at, 3.6, 1.15 * waver * grown)] };
  }
  // Where one of those is after so long, from where it was struck off: on its way, and up and down again.
  private static thrown([a, b]: Point, rise: number, s: number): Point {
    return [a * s, b * s + Math.max(0, rise * s - 6 * s * s)];
  }
  // What the stones strike off it, thrown up behind.
  private static sparks({ key, at: [x, y], goes: [u, v], t, R }: Pick<Rolled, 'key' | 'at' | 'goes' | 't'> & { R: number }):
  Piece[] {
    const out: Piece[] = [], fast = Math.hypot(u, v) / 6;
    for (let i = 0; i < 9 && fast > 0.2; i++) {
      const own = F.part(`${key}/strikes/${i}`), turn = t / 0.45 + own * 7, s = turn % 1 * 0.45, n = Math.floor(turn);
      const side = F.drawn(i, n) - 0.5, rise = (1.4 + 2.2 * F.drawn(i, n, 1)) * fast, from = -0.45 * R;
      const goes: Point = [-u * 0.75 - v * side * 0.9, v * 0.75 - u * side * 0.9];
      const at: Point = [x + from * u / 6 / fast, y + from * v / 6 / fast];
      out.push(F.streak({ at, up: 0.05 }, [this.thrown(goes, rise, Math.max(0, s - 0.03)), this.thrown(goes, rise, s)],
        { wide: 0.032, heat: 0.95 - s * 1.2, much: Math.min(1, (0.45 - s) * 5) }));
    }
    return out;
  }
  // Fire that comes up where it has been, low and uneven, and goes out tongue by tongue over soot.
  static line(all: readonly Trail[], still: boolean): Shown {
    const under: Piece[] = [], among: Piece[] = [], lights: Effect[] = [];
    for (const [i, { key, from, at, t, lasts }] of all.entries()) {
      const mid: Point = [(from[0] + at[0]) / 2, (from[1] + at[1]) / 2], [a, b] = F.own(key), own = F.part(key);
      const strong = F.soft(t / 0.25) * (1 - F.soft((t - lasts * (0.55 + 0.25 * own)) / (lasts * 0.35)));
      const far = 0.62, seen = F.soft(t / 0.2) * (1 - F.soft((t - lasts - 0.6) / (this.soot - 0.6)));
      under.push({ of: 'fireFloor', at: mid, box: [-far, -far, far, far], form: [0, 0.46, strong, 0.75], self: [a, b, t, seen] });
      if (strong < 0.02) { continue; }
      // Each length lies as it was rolled: the more across the floor, the wider.
      const wide = 0.2 + 0.55 * Math.abs(at[0] - from[0]) / 2 + 0.08 * own;
      among.push(Flame.at(key, { at: mid, up: 0 }, { wide, high: 0.42 + 0.34 * own,
        t: still ? 0.4 + own : t + own * 3, strong, sparks: i % 2 }));
      if (i % 3 === 0) { lights.push(F.light(`${key}/light`, mid, 1.9, 0.42 * strong)); }
    }
    return { under, among: among.sort(F.rows), over: [], lights: Force.shared(lights, 1.5) };
  }
  // For whoever would have nothing move, it is as it is at its fullest, and pales.
  static burst(one: Burst, t: number, still: boolean): Shown {
    return still ? F.faint(FireBurst.at(one, 0.42), F.soft(t / 0.2) * (1 - F.soft(t - 0.5))) : FireBurst.at(one, t);
  }
}
