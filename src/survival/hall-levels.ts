import { Advancement } from '../rules/advancement';

// How far a run goes (DR-737): the books' table ends at their twentieth level, and the body stays as it is from there;
// the hall goes on to its own last, which is where a run is won or lost.
export class HallLevels {
  static readonly last = 30;
  // How many levels a run has come past the books' last.
  static past(level: number): number {
    return Number.isFinite(Advancement.threshold(level)) ? 0 : this.past(level - 1) + 1;
  }
  // The level whose body whoever plays has.
  static body(level: number): number { return level - this.past(level); }
  // How many sparks make the next, by a table of our own: each more than the last, and past the books' by less, as no
  // more foes come there than did; and no number does past the last.
  static needs(level: number): number {
    const body = this.body(level), past = level - body;
    return level >= this.last ? Infinity : Math.round(12 + 14 * (body - 1) + 2 * (body - 1) ** 2 + 30 * past);
  }
}
