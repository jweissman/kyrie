import type { Held, Track } from './arts-held';

// What is done with a spear (DR-745, OR-14394): one springs, and comes down upon it; thrusts, each of three further
// than the last; is over-reached after them; gives ground, the point low and the shield up; has a blow turned by that;
// aims, side on, with the arm drawn back; lets it fly; and has it fly, or stand in the floor, in nobody's hand.
export type SpearArt = 'springs' | 'thrusts' | 'spent' | 'guards' | 'fends' | 'aims' | 'flings' | 'lies';
// Such a thing as it is at a moment: for how many seconds it lasts, or after how many it lands; since when; which of
// the three thrusts it is, from 0; and of one that lies in nobody's hand, how steep it is, up or down.
export interface Speared { art: SpearArt; lasts: number; since: number; nth?: number; steep?: number }

// How whoever has a spear holds themselves, as a warrior with their strokes does (Wields). What is about to come is
// told by the body alone: the elbow goes back before a thrust, and all of them before a throw.
export class SpearHeld {
  // How far its point is from the hand that has it, in hundredths of a square (PeopleMesh).
  static readonly long = 126;
  // What a captain is called, among those who are drawn, whose spear is not in their hand.
  static readonly unarmed = 'captain unarmed';
  static readonly guard: Held = [1.15, 58, 25, -0.14, -0.14, 0.55, 0.26, 15, -2, -0.95, 0, 1, 0];
  // Drawn back with the elbow high, and out at the whole length of the arm, by which of the three it is.
  private static readonly drawn: readonly Held[] = [
    [2.35, 82, 25, 0, -0.03, 0.85, -0.04, 7, 1.5, -0.5, 4, 1, 0],
    [2.45, 84, 27, 0, -0.02, 1, -0.1, 8, 2, -0.4, 6, 1, 0],
    [2.55, 88, 29, 0, 0.02, 1.2, -0.2, 9, 3, -0.3, 9, 1, 0]];
  private static readonly out: readonly Held[] = [
    [0.12, 80, 36, 0, -0.08, -0.3, 0.26, 9, 0, 0.5, 0, 1, 0],
    [0.08, 80, 38, 0, -0.1, -0.5, 0.36, 12, -1, 0.8, 0, 1, 0],
    [0.02, 76, 40, 0, -0.14, -0.75, 0.5, 16, -2, 1, -4, 1, 0]];
  // After the third: the weight all gone forward, and the point down upon the floor.
  private static readonly spent: Held = [0.05, 44, 39, 0.05, -0.34, -0.8, 0.68, 19, -2, 0.9, -4, 1, 0];
  private static readonly aimed: Held = [2.75, 103, 27, 0, 0.1, 1.35, -0.16, 5, 3, -1.05, 7, 1, 0];
  private static readonly flung: Held = [-0.35, 66, 36, -0.1, -0.3, -0.85, 0.46, 10, -2, 1, -3, 1, 0];
  // Off the floor, by parts of the time that they are: gathered, the spear up over the head, and the point down first.
  private static readonly springs: Track = [[0.12, [1.9, 72, 24, 0.5, 0.3, 0.5, 0.3, 8, 0, 0.3, 0, 1, 0]],
    [0.5, [0.9, 112, 14, 0, -0.35, 0.5, -0.22, 0, 0, -0.6, 0, 1, 0]],
    [0.85, [0.7, 114, 13, 0, -0.75, 0.35, -0.1, 0, 0, -0.5, 0, 1, 0]],
    [1, [0.35, 70, 33, 0, -1, -0.1, 0.45, 14, 0, 0.4, 0, 1, 0]]];
  private static readonly landed: Held = [0.3, 52, 32, 0, -0.95, -0.2, 0.62, 21, 0, 0.9, 0, 1, 0];
  // In seconds: how long a thrust is on its way out, and is held there, and comes back; for how long they are down as
  // they land; how long a throw takes the arm; and how long a turned blow shakes them.
  static readonly takes = { out: 0.08, held: 0.1, back: 0.24, lands: 0.3, rises: 0.25, flings: 0.07, after: 0.26,
    shakes: 0.22 } as const;
  static lasts({ art, lasts }: Speared): number {
    const { held, back, lands, rises, flings, after } = this.takes;
    switch (art) {
      case 'springs': return lasts + lands + rises;
      case 'thrusts': return lasts + held + back;
      case 'spent': return lasts;
      case 'flings': return flings + after + back;
      default: return Infinity;
    }
  }
  private static between(a: Held, b: Held, t: number): Held {
    return a.map((n, i) => n + (b[i]! - n) * t) as unknown as Held;
  }
  private static soft(u: number): number { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); }
  // rest: how they hold themselves before it and after.
  static held(what: Speared, rest: Held): Held {
    const { takes } = this, { art, lasts, since, nth = 0 } = what;
    switch (art) {
      case 'springs': return this.sprung(lasts, since, rest);
      case 'thrusts': return this.thrust([this.drawn[nth]!, this.out[nth]!], what, rest);
      case 'spent': {
        // They sink a little further for as long as it lasts, and come up at the end of it.
        const up = this.soft((since - lasts + takes.back) / takes.back);
        return this.between(this.between(this.out[2]!, this.spent, this.soft(since / 0.18)), rest, up);
      }
      case 'aims': return this.between(rest, this.aimed, 1 - (1 - Math.min(1, since / Math.min(0.3, lasts))) ** 2.6);
      case 'flings': {
        const t = since - takes.flings;
        return t < 0 ? this.between(this.aimed, this.flung, (since / takes.flings) ** 1.6)
          : this.between(this.flung, rest, this.soft((t - takes.after) / takes.back));
      }
      case 'fends': {
        const shaken = Math.exp(-since * 12) * Math.min(1, since * 50);
        return this.guard.map((n, i) => n + shaken * (this.shaken[i] ?? 0)) as unknown as Held;
      }
      case 'lies': return [0, 70, 0, 0, what.steep ?? 0, 0, 0, 0, 0, 0, 0, 1, 0];
      default: return this.guard;
    }
  }
  // What a blow upon the shield does to them: back, and the shield to them.
  private static readonly shaken: readonly number[] = [0, 2, -3, 0, 0.14, -0.3, -0.24, 4, 2, 0.35, 3];
  // Drawn back at once and then a little further; out quicker and quicker; and held there, for the eye to have it.
  private static thrust([drawn, out]: readonly [Held, Held], { lasts: up, since }: Speared, rest: Held): Held {
    const { out: goes, held, back } = this.takes, begins = Math.max(0.05, up - goes), t = since - up;
    if (since < begins) { return this.between(rest, drawn, 1 - (1 - since / begins) ** 3); }
    if (t < 0) { return this.between(drawn, out, ((since - begins) / (up - begins)) ** 1.6); }
    return this.between(out, rest, this.soft((t - held) / back));
  }
  private static sprung(lasts: number, since: number, rest: Held): Held {
    const { springs, landed, takes: { lands, rises } } = this, at = since / lasts;
    if (at >= 1) {
      const t = since - lasts, down = this.between(springs[3]![1], landed, 1 - (1 - Math.min(1, t / 0.07)) ** 2);
      return this.between(down, rest, this.soft((t - lands) / rises));
    }
    const n = springs.findIndex(([when]) => when >= at), [before, a] = springs[n - 1] ?? [0, rest];
    const [when, b] = springs[n]!;
    return this.between(a, b, this.soft((at - before) / (when - before)));
  }
  // How far the shield is across them, and not at their side, from 0 to 1.
  static shields({ art, since }: Speared): number {
    return art === 'fends' ? 1 : art === 'guards' ? this.soft(since / 0.2) : 0;
  }
  // How far their legs are drawn up under them, from 0 to 1.
  static tucked({ art, lasts, since }: Speared): number {
    return art === 'springs' && since < lasts ? Math.sin(Math.PI * Math.min(1, since / lasts * 1.04)) ** 0.5 : 0;
  }
}
