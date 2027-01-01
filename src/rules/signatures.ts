import type { Charmed } from './charms';

// The signatures that can be chosen at the fifth level in place of the first, and are kept (DR-741, OR-14379). Three of
// them are one spell, Fireball, and exclude one another: one that is vast; a string of small ones; and one that stays
// where it fell, and burns.
export const signatureNames = ['vast', 'string', 'stays'] as const;
export type SignatureName = typeof signatureNames[number];
// The great spells, each from the level of a mage at which the books have it: whoever plays lets go the greatest that
// they have, by the same key held, when the second ring of what fills is full too.
export const greatNames = ['wall_of_fire', 'meteor_swarm'] as const;
export type GreatName = typeof greatNames[number];

export class Signatures {
  static readonly chosen = 5;
  private static readonly greats: Readonly<Record<GreatName, number>> = { wall_of_fire: 7, meteor_swarm: 17 };
  static great(level: number): GreatName | undefined { return greatNames.findLast(g => level >= this.greats[g]); }
  // The one that comes with a level, if any does.
  static comes(level: number): GreatName | undefined { return greatNames.find(g => this.greats[g] === level); }
  static valid({ signature }: Charmed = {}): boolean {
    return signature === undefined || (signatureNames as readonly string[]).includes(signature);
  }
}
