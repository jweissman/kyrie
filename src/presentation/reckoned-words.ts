import type { Danger } from './danger-sense';

// What is to be said of a fight: the foe as its subject (they: "it is") and its object (them), and by a word (it); who
// could fall in it (who); alone; and what its reckoning made of it (DangerSense.judge).
interface Told { they: string; them: string; it: string; who: string; alone: boolean; likely: boolean; apt: boolean;
  downed: boolean; risked: boolean; cost: boolean }
// A fight's forecast in words, before it is joined: what it holds for the one who reads it, in as few words as say it
// (OR-13042; impatient-presser-v3-9, P84: "you would likely beat it, but you could fall", of a fight the one who plays
// fell in two times in five, was read as one he would win, and ended him in three rounds).
export class ReckonedWords {
  static beyond(alone: boolean): string { return `more than ${alone ? 'you' : 'the company'} can take`; }
  // The same told after a clause of its own ("Fail, and they fall on you first: more than the company can take, by
  // Thamior's reckoning."), and by whom, where it is not the one who plays (OR-14109).
  static fallen(how: string, by?: string): string {
    return `${how}${by ? `, by ${by}'s reckoning` : ''}.`;
  }
  static of(t: Told): Record<Danger, string> {
    const { they, them, who, alone } = t;
    return { deadly: `${they} ${ReckonedWords.beyond(alone)}`,
      // Lost one time in four or more, and often oftener than it is won: "could be lost" had been said of it, which is
      // true of nearly every fight.
      grave: `you may well lose to ${them}`,
      hard: ReckonedWords.hard(t),
      fair: `you should beat ${them}${t.downed ? `, though ${who} could go down`
        : t.risked ? `, though ${alone ? `${t.it} could bring you down` : 'it could go against you'}`
          : t.cost ? ', though not unhurt' : ''}`,
      slight: `${they} no match for you` };
  }
  // "Likely" is said of a fight won three times in four that the one who plays comes out of on their feet as often: one
  // they fall in oftener (apt) they may well fall in, and no hope of theirs is said before it.
  private static hard({ them, who, likely, apt, alone }: Told): string {
    if (apt) { return `you could beat ${them}, but you may well fall`; }
    return `${likely ? `you would likely beat ${them}, but` : `you could beat ${them}, but it could go against you, and`} ${
      who} could fall${alone ? ', with no one to get you up' : ''}`;
  }
  // A fight the company is told it would win, in which the foes win back a quarter of their strength or more on the
  // mean (a captain's Second Wind, twice in a fight), says so (OR-10020: Morrow came back to unhurt twice, and the
  // company that was told it would likely beat him fled).
  static readonly mending = 0.25;
  static mends(fight: { mended: number }, who: string): string {
    return fight.mended >= ReckonedWords.mending ? ` ${who} can heal in the fight.` : '';
  }
  // A fight in which most of what the company lands is shrugged off is a long one, whoever wins it, and says so
  // before it is begun, with what would serve better where the foe is the worse for something (PT-23).
  static grind(fight: { blunted: number; hurtBy: string[] }, them: string): string {
    if (fight.blunted <= 0.5) { return ''; }
    const better = fight.hurtBy.filter(k => k !== 'all');
    return ` It will be long: your weapons barely bite ${them}${better.length ? `; ${better.join(' or ')} would serve better`
      : ''}.`;
  }
}
