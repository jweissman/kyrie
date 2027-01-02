import { Advancement } from '../rules/advancement';
import { HallClock } from './hall-clock';
import type { FoeKind } from './hall-types';

// How far a run goes (DR-737): the books' table ends at their twentieth level, and the body stays as it is from there;
// the hall goes on to its own last, which is where a run is won or lost.
export class HallLevels {
  // How many seconds there are at the least from a level to the next: a moment to play with what was chosen, and past
  // the tenth, by when the slots are full, a good while to use it all.
  private static readonly apart = { slots: 10, soon: 15, then: 28 } as const;
  static wait(level: number): number {
    const { slots, soon, then } = this.apart;
    return (level < slots ? soon : then) * HallClock.ticks;
  }
  static readonly last = 30;
  // How many levels a run has come past the books' last.
  static past(level: number): number {
    return Number.isFinite(Advancement.threshold(level)) ? 0 : this.past(level - 1) + 1;
  }
  // The level whose body whoever plays has.
  static body(level: number): number { return level - this.past(level); }
  // The level of those who come against whoever plays at one, in the books' own levels of such.
  static foes(level: number): number { return 1 + Math.max(0, Math.floor((level - 12) / 3)); }
  // A captain has two more than whoever plays.
  static captain(level: number): number { return this.body(level) + 2; }
  // Of one that comes alone, and grows with whoever plays.
  static alone(kind: FoeKind, level: number): number {
    return kind === 'captain' ? this.captain(level) : kind === 'boar' ? this.body(level) : 1;
  }
  // How many sparks make the next, by a table of our own: each more than the last, and past the books' by less, as no
  // more foes come there than did; and no number does past the last.
  static needs(level: number): number {
    const body = this.body(level), past = level - body;
    return level >= this.last ? Infinity : Math.round(12 + 14 * (body - 1) + 2 * (body - 1) ** 2 + 30 * past);
  }
}
