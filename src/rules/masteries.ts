import type { Charmed } from './charms';

// What a level past the books' last gives (DR-737, OR-14366): each takes away a limit that all else is played under,
// and none is a number that is only more. second: one slot holds two spells. third: a spell has room for one charm
// more. twice: the signature is held twice before it is let go. will: a great spell goes off where one points, when
// one says so. answers: what stands in the reaction's slot goes off for any harm that comes, and not for a blow alone.
export const masteryNames = ['second', 'third', 'twice', 'will', 'answers'] as const;
export type MasteryName = typeof masteryNames[number];

export class Masteries {
  static has({ masteries = [] }: Charmed = {}, which: MasteryName): boolean { return masteries.includes(which); }
  // How many of each limit's things there may be, with what they have mastered.
  static spells(of: Charmed | undefined, most: number): number { return most + (this.has(of, 'second') ? 1 : 0); }
  static grafts(of: Charmed | undefined, most: number): number { return most + (this.has(of, 'third') ? 1 : 0); }
  static signatures(of: Charmed | undefined): number { return this.has(of, 'twice') ? 2 : 1; }
  // Whether what a creature has of them can be: each is there, and had once.
  static valid({ masteries = [] }: Charmed = {}): boolean {
    return new Set(masteries).size === masteries.length
      && masteries.every(m => (masteryNames as readonly string[]).includes(m));
  }
}
