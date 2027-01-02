import type { Skin, Skins } from '../../../src/survival/hall-types';
import { HallWave } from '../../../src/survival/hall-wave';
import type { Effect, Point } from '../effect-types';
import { FireParts as F, type Shown } from './fire-parts';
import type { Piece } from './piece';

// One that has been let go: from where, how far it goes, how long after, and for how long since, in seconds; what it is
// clothed in; and how far out the walls stop it, in squares, in sixteen ways about, from the right and on round.
export interface Let { key: string; at: Point; far: number; after: number; skins: Skins; stops: readonly number[];
  t: number }
// How far out a shell is, and how much of it is seen.
interface Shell { wide: number; seen: number }
type Eight = [number, number, number, number, number, number, number, number];

// The nova, as it is seen (OR-14414): one sphere with a side beyond and a side before whoever is in it, as far out at
// any time as the rules have it there (HallWave), and what it leaves on the stones.
export class Nova {
  // For how long what it leaves is seen, in seconds; and how long it takes one that stands to go.
  private static readonly is = { left: 2.4, goes: 0.5 } as const;
  static ends({ after, far, skins: { goes } }: Let): number {
    return after + HallWave.lasts(far) + (goes === 'stands' ? HallWave.is.stands : 0) + this.is.left;
  }
  // The spheres there are of it: the one that goes; before it, where they are drawn in, one that closes; and the one
  // that stays, where one does.
  private static shells(one: Let, still: boolean): Shell[] {
    const { t, after, far, skins: { goes } } = one, since = t - after;
    const all = still ? [this.stays(far, since)] : since > 0 ? [this.grows(far, since),
      ...goes === 'stands' ? [this.stands(far, since)] : []] : goes === 'draws' ? [this.closes(far, since)] : [];
    return all.filter(s => s.seen > 0.01);
  }
  // For whoever would have nothing move.
  private static stays(far: number, since: number): Shell {
    return { wide: far * 0.8, seen: F.soft(since / 0.2) * (1 - F.soft((since - 0.5) / 0.8)) };
  }
  private static closes(far: number, since: number): Shell {
    const u = 1 + since / HallWave.is.draws;
    return { wide: far * 0.92 * (1 - u * u) + 0.6, seen: 0.75 * F.soft(u * 2.2) };
  }
  // It is thinner the further it has gone, and goes out a little beyond.
  private static grows(far: number, since: number): Shell {
    const u = since / HallWave.lasts(far);
    return { wide: HallWave.wide(u, far) + Math.max(0, u - 1) * far * 0.12,
      seen: F.soft(since / 0.05) * (1 - F.soft((u - 0.72) / 0.53)) };
  }
  private static stands(far: number, since: number): Shell {
    const { wall, stands } = HallWave.is, { goes } = this.is;
    const on = since - this.reaches(wall, far) * HallWave.lasts(far);
    return { wide: wall, seen: 0.85 * F.soft(on / 0.12) * (1 - F.soft((on - stands + goes) / goes)) };
  }
  // The part of its time at which it has come so far.
  private static reaches(wide: number, far: number): number {
    const { from } = HallWave.is;
    return 1 - Math.sqrt(Math.max(0, 1 - (wide - from) / (far - from)));
  }
  private static readonly skins: readonly Skin[] = ['fire', 'cold', 'lightning'];
  // Two to a number, each to an eighth of a square.
  private static packed(stops: readonly number[]): Eight {
    return Array.from({ length: 8 }, (_, n) => this.told(stops[n * 2]!) * 128 + this.told(stops[n * 2 + 1]!)) as Eight;
  }
  private static told(off: number): number { return Math.min(127, Math.round(off * 8)); }
  private static piece(one: Let, wide: number, [side, seen]: Point, row: number): Piece {
    const { key, at, stops, t, skins: { all } } = one, tall = HallWave.is.tall * wide + 0.05;
    const [a, b, c, d, e, f, g, h] = this.packed(stops), of = this.skins.map(s => all.includes(s) ? 1 : 0);
    return { of: 'nova', at, row, box: [-wide, -tall, wide, side ? wide : tall],
      form: [wide, t + F.part(key) * 9, side, seen], turned: [of[0]!, of[1]!, of[2]!, h],
      self: [a, b, c, d], stood: [e, f, g] };
  }
  static at(one: Let, still: boolean): Shown {
    const { at, key, skins: { all } } = one, among: Piece[] = [], lights: Effect[] = [];
    for (const [n, { wide, seen }] of this.shells(one, still).entries()) {
      const off = wide * HallWave.is.tall;
      among.push(this.piece(one, wide, [-1, seen], at[1] - off), this.piece(one, wide, [1, seen], at[1] + off));
      lights.push({ key: `${key}/${n}`, at, substance: `light of ${all[0] ?? 'magic'}`, shape: 'none', size: 1,
        reach: wide * 1.5 + 2, bright: 1.35 * seen });
    }
    return { under: this.left(one, still), among, over: [], lights };
  }
  // What it leaves on the stones, where it has been.
  private static left(one: Let, still: boolean): Piece[] {
    const { far, t, after, at } = one, since = t - after, lasts = HallWave.lasts(far);
    const seen = F.soft(since / 0.15) * (1 - F.soft((since - lasts) / this.is.left));
    const wide = still ? far : HallWave.wide(since / lasts, far);
    return seen > 0.01 ? [this.piece({ ...one, t: 0 }, wide, [0, seen], at[1])] : [];
  }
}
