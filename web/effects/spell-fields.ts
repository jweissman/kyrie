import { EffectPlan } from './effect-plan';
import type { Effect, Point } from './effect-types';

// A spell that is over so much of the floor: a name of its own; of what it is (substances); how long since it began,
// and how long it lasts in all, in seconds.
export interface Cast { key: string; of: string; since: number; lasts: number }
// From one place to another, so high: a ray, or a wall. And by way of several: a chain.
export interface Lined extends Cast { from: Point; to: Point; up?: number }
export interface Chained extends Cast { by: readonly Point[]; up: number }
// About a place, so far out, in squares; and out of a hand one way, so far.
export interface Round extends Cast { at: Point; far: number }
export interface Coned extends Round { up: number; way: Point }

// The marks of whatever a spell does to more than one place (OR-14113), beside those that fly (SpellMarks). Each is a
// few effects by plain values, none once it is over, and settles nothing. Nothing of them flashes: each comes up over
// a quarter of a second and goes in a third of one.
export class SpellFields {
  private static readonly comes = 0.28;
  private static readonly goes = 0.36;
  // A line from a hand to whoever it finds, which is there at once and then stays for as long as it lasts.
  static ray({ from, to, up = 0.8, ...cast }: Lined): readonly Effect[] {
    const strong = this.strong(cast), size = 0.08, { key, of: substance } = cast;
    if (!strong) { return []; }
    const [way, far] = this.way(from, to), gone = far * Math.min(1, cast.since / 0.12), many = Math.ceil(far / 2.5);
    const lit = Array.from({ length: many }, (_, i) => this.lit({ ...cast, key: `${key}/${i}` }, this.on(from, to, (i + 1) / many), 3));
    return [{ key, at: from, high: up, substance, shape: 'beam', size, long: gone / size, toward: way, strong, reach: 0 },
      ...lit];
  }
  // From one to the next, each a little after the last, and never straight.
  static chain({ by, up, ...cast }: Chained): readonly Effect[] {
    return by.slice(1).flatMap((to, i) => {
      const leg = { ...cast, key: `${cast.key}/${i}`, since: cast.since - i * 0.1 }, strong = this.strong(leg);
      if (!strong) { return []; }
      const points = this.crooked(leg.key, by[i]!, to);
      return [this.lit(leg, to, 3.2), ...points.slice(1).map((next, k): Effect => {
        const [toward, far] = this.way(points[k]!, next), size = k % 2 ? 0.035 : 0.055;
        return { key: `${leg.key}/${k}`, at: points[k]!, high: up, substance: cast.of, shape: 'beam', size,
          long: far / size, toward, strong, reach: 0 };
      })];
    });
  }
  // Along the floor, and up from it: in lengths, so that whoever stands before a part of it is seen before it.
  static wall({ from, to, up = 0, ...cast }: Lined): readonly Effect[] {
    const strong = this.strong(cast), [toward, far] = this.way(from, to), { key } = cast, size = 0.3;
    if (!strong) { return []; }
    const many = Math.max(1, Math.ceil(Math.abs(to[1] - from[1]) / 1.2)), lit = Math.ceil(far / 3);
    return [...Array.from({ length: many }, (_, i): Effect => ({ key: `${key}/${i}`, substance: cast.of,
      at: this.on(from, to, i / many), high: up, shape: 'beam', size, toward, strong, reach: 0,
      long: Math.max(0.1, far / many / size - (i < many - 1 ? 1.3 : 0)) })), ...Array.from({ length: lit }, (_, i) =>
      this.lit({ ...cast, key: `${key}/lit/${i}` }, this.on(from, to, (i + 0.5) / lit), 3.6))];
  }
  // Out of a hand, and wider the further.
  static cone({ at, up, way: [x, y], far, ...cast }: Coned): readonly Effect[] {
    const strong = this.strong(cast), grown = 0.3 + 0.7 * this.eased(cast.since / 0.35), size = far / 6.6 * grown;
    return strong ? [{ key: cast.key, at, high: up, substance: cast.of, shape: 'cone', size, toward: Math.atan2(-y, x),
      strong, reach: 0 }, this.lit(cast, [at[0] + x * far * 0.6, at[1] + y * far * 0.6], far)] : [];
  }
  // Everywhere within so far of a place, from the middle of it outward.
  static burst({ at, far, ...cast }: Round): readonly Effect[] {
    const many = Math.min(26, 6 + Math.round(far * 5)), lit = this.strong(cast), each = 1.1 * far / Math.sqrt(many);
    return [...Array.from({ length: many }, (_, i): Effect | undefined => {
      const out = Math.sqrt((i + 0.5) / many), turn = i * 2.39996, key = `${cast.key}/${i}`;
      const strong = this.strong({ ...cast, since: cast.since - out * 0.22 });
      const size = each * (1 + 0.9 * EffectPlan.own(key)[0] / 64);
      return strong ? { key, at: [at[0] + Math.cos(turn) * out * far, at[1] + Math.sin(turn) * out * far],
        substance: cast.of, shape: 'ball', size, strong, reach: 0 } : undefined;
    }).filter(e => e !== undefined), ...lit ? [this.lit(cast, at, far * 1.7)] : []];
  }
  // A ring upon the floor about whoever it goes with, who stands before all of it.
  static aura({ at: [x, y], far, ...cast }: Round): readonly Effect[] {
    const strong = this.strong(cast), size = 0.16;
    return strong ? [{ key: cast.key, at: [x, y - far], high: -far, substance: cast.of, shape: 'hoop', size,
      long: far / size, strong, reach: 0 }, this.lit(cast, [x, y], far * 1.5)] : [];
  }
  // Light with nothing to be seen of what gives it.
  private static lit(cast: Cast, at: Point, reach: number): Effect {
    const { key, of: substance } = cast;
    return { key: `${key}/lit`, at, substance, shape: 'none', size: 1, strong: this.strong(cast) * 0.7, reach };
  }
  private static strong({ since, lasts }: Cast): number {
    return since < 0 ? 0 : this.eased(0.1 + since / this.comes) * this.eased((lasts - since) / this.goes);
  }
  private static eased(part: number): number {
    const u = Math.max(0, Math.min(1, part));
    return u * u * (3 - 2 * u);
  }
  // Which way one place is from another, as an effect is told it, and how far off.
  private static way([x, y]: Point, [a, b]: Point): readonly [number, number] {
    return [Math.atan2(y - b, a - x), Math.hypot(a - x, b - y)];
  }
  private static on([x, y]: Point, [a, b]: Point, part: number): Point {
    return [x + (a - x) * part, y + (b - y) * part];
  }
  // The places it goes by between two, each thrown to one side by its own name.
  private static crooked(key: string, from: Point, to: Point): readonly Point[] {
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]), many = Math.max(2, Math.ceil(far / 0.45));
    const [dx, dy] = [(to[0] - from[0]) / (far || 1), (to[1] - from[1]) / (far || 1)];
    return Array.from({ length: many + 1 }, (_, i) => {
      const aside = i % many ? (EffectPlan.own(`${key}/bends/${i}`)[0] / 64 - 0.5) * 0.7 : 0;
      const [x, y] = this.on(from, to, i / many);
      return [x - dy * aside, y + dx * aside];
    });
  }
}
