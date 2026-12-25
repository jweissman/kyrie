import type { Promoted, Why } from './glance-types';

// What one who goes with the company has asked of it (a favour: OR-11135), and waits to hear: an answer owed that is
// also an end of their story, so that each answer stands as a row (OR-11112).
export class AskedFirst {
  static owed(x: { whys?: readonly Why[] }): boolean { return !!x.whys?.includes('answer') && x.whys.includes('ends'); }
  // The four in their order: the gold first, after nothing but such answers. The way on had led the company off from
  // whoever had just asked it for help.
  static ordered(acts: Promoted[]): Promoted[] {
    const gold = acts.find(a => a.continues), owed = gold ? acts.filter(a => a !== gold && this.owed(a)) : [];
    return gold ? [...owed, gold, ...acts.filter(a => a !== gold && !owed.includes(a))] : acts;
  }
}
