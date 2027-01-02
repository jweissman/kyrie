import type { Point } from '../effect-types';
import { FireParts as F, type Held } from './fire-parts';
import { Force } from './force';
import { kinds } from './many-body';
import type { Piece } from './piece';

// A spell as it is seen going off (DR-737): a name for it; from where, or upon where; how far about; for how long it
// goes, and since when, in seconds; which way, or through which places; and for how long it has been going, if it lay
// there and is, and from where the fire came, if one did; burns: how much longer it
// burns than it else would. lit: where the light is that shines on it; slid: who slides
// in it.
export interface Went { key: string; at: Point; far: number; lasts: number; since: number; way?: Point;
  line?: readonly Held[]; gone?: number; burnt?: Point; burns?: number; lit?: Point; slid?: readonly Slid[] }
// Somebody who slides: a name for it; from where, and to where by now; for how many seconds; and how much of it is left
// to be seen.
export interface Slid { key: string; from: Point; to: Point; since: number; left: number }
type Rgb = readonly [number, number, number];
export const tints = { ice: { hue: [0.5, 0.68, 0.88], heart: [0.97, 1, 1.05] }, stone: { hue: [0.24, 0.24, 0.27],
  heart: [0.5, 0.5, 0.53] }, acid: { hue: [0.22, 0.45, 0.04], heart: [0.85, 1.05, 0.35] },
  leaf: { hue: [0.42, 0.3, 0.07], heart: [0.85, 0.66, 0.2] }, dry: { hue: [0.3, 0.16, 0.06], heart: [0.6, 0.36, 0.14] },
  dust: { hue: [0.36, 0.33, 0.3], heart: [0.56, 0.53, 0.5] }, grease: { hue: [0.3, 0.26, 0.17], heart: [0.9, 0.84,
    0.66] } } as const;
// How something is thrown: which way at first, and how far to either side; how fast along the floor, and up; and how
// long and how wide it is.
interface Thrown { turn: number; spread: number; fast: number; rise: number; wide: number; lives: number }

// What the many spells are made from, besides fire's own parts.
export class ManyParts {
  // Something straight through places in the air, in lengths by the rows of the floor; as wide all along, or from one
  // width to another.
  static ray(key: string, kind: keyof typeof kinds.ray, line: readonly Held[],
    { wide, strong, t }: { wide: number | Point; strong: number; t: number }): Piece[] {
    const went = [0], out: Piece[] = [], own = F.own(key)[0];
    for (let i = 1; i < line.length; i++) { went.push(went[i - 1]! + this.off(line[i - 1]!, line[i]!)); }
    const whole = went.at(-1)!, [first, rest] = typeof wide === 'number' ? [wide, 0]
      : [wide[0], wide[1] - wide[0]];
    for (let i = 0; i < line.length - 1 && strong > 0.01; i += 3) {
      const part = line.slice(i, i + 4), last = i + part.length - 1;
      out.push({ of: 'ray', at: part[0]!.at, row: Math.max(part[0]!.at[1], part.at(-1)!.at[1]) + 0.05, box: [0, 0, 0, 0],
        line: part, turns: [line[i - 1], line[last + 1]],
          wides: [first + rest * went[i]! / whole, first + rest * went[last]! / whole],
          form: [went[i]!, went[last]!, strong, t],
        turned: [kinds.ray[kind], whole, own, 0] });
    }
    return out;
  }
  static off(a: Held, b: Held): number { return Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1], a.up - b.up); }
  // So many places from one to another in the air, a straight way.
  static straight(a: Held, b: Held, each = 0.7): Held[] {
    const many = Math.max(1, Math.round(this.off(a, b) / each));
    return Array.from({ length: many + 1 }, (_, i) => this.between(a, b, i / many));
  }
  static between(a: Held, b: Held, u: number): Held {
    return { at: [a.at[0] + (b.at[0] - a.at[0]) * u, a.at[1] + (b.at[1] - a.at[1]) * u], up: a.up + (b.up - a.up) * u };
  }
  // A breath of something in the air. old: from 0 to 1; long: how much longer than high.
  static breath(key: string, { at, up }: Held, { R, thick, old, tint, hides = 0.6, long = 1 }: { R: number;
  thick: number;
    old: number; tint: Rgb; hides?: number; long?: number }): Piece {
    const [a, b] = F.own(key);
    return { of: 'mist', at, up, row: at[1] + 0.05, box: [-R * long, -R, R * long, R], form: [R, thick, old, long],
      turned: [...tint, hides], self: [a, b, 0, 1] };
  }
  static pool(key: string, at: Point, kind: keyof typeof kinds.pool, { far, come, seen, t, lit }: { far: number;
    come: number; seen: number; t: number; lit?: Point }): Piece[] {
    const [a, b] = F.own(key), R = far * (kind === 'grease' ? 1.6 : 1.25);
    return seen < 0.01 ? [] : [{ of: 'pool', at, box: [-R, -R, R, R], form: [far, come, kinds.pool[kind], seen],
      self: [a, b, t, 1], ...lit && { turned: [lit[0] - at[0], lit[1] - at[1], 1, 0] } }];
  }
  // Something hard, from a place on the screen to where it is.
  static hard(at: Held, from: Point, { tint, wide, much }: { tint: keyof typeof tints; wide: number; much: number }):
  Piece[] { return [Force.bit(at, from, Force.small({ ...tints[tint], shines: 0 }, wide), much)]; }
  // Something hard that was thrown from a place so long ago: it falls, leaps once, and lies there as it pales.
  static thrown(key: string, { at, up }: Held, t: number, { tint, turn, spread, fast, rise, wide, lives }: Thrown &
    { tint: keyof typeof tints }): Piece[] {
    const [a, b] = F.own(key), life = lives * (0.6 + 0.8 * F.part(`${key}/life`));
    if (t < 0 || t > life) { return []; }
    const go = turn + (a / 32 - 1) * spread, far = fast * (0.5 + b / 64), high = rise * (0.4 + 1.2 * F.part(`${key}/up`));
    const [now, was] = [this.flown(t, [far, high, up]), this.flown(Math.max(0, t - 0.05), [far, high, up])];
    const dx = (was[0] - now[0]) * Math.cos(go), dy = (was[0] - now[0]) * Math.sin(go);
    return [Force.bit({ at: [at[0] + Math.cos(go) * now[0], at[1] + Math.sin(go) * now[0]], up: now[1] },
      [dx, was[1] - now[1] - dy], Force.small({ ...tints[tint], shines: 0 }, wide * (0.6 + 0.8 * F.part(`${key}/wide`))),
      Math.min(1, (life - t) / (life * 0.4)))];
  }
  private static flown(t: number, [far, rise, up]: readonly [number, number, number]): readonly [number, number] {
    const weight = 13, first = (rise + Math.sqrt(rise * rise + 2 * weight * up)) / weight, next = t - first;
    return next < 0 ? [far * t, up + rise * t - weight * t * t / 2]
      : [far * (first + F.nears(next, 5) * 0.14), Math.max(0.02, rise * 0.3 * next - weight * next * next / 2)];
  }
}
