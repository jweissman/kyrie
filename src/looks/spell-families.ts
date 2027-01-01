import type { Parts, SubstanceName } from './parts';
import type { SpellFacts } from './spell-facts';

// The families of spell (OR-14336, DR-725), by how one goes and not by what it does: a missile seeks somebody; a ball
// goes to a place and bursts there; a ray goes straight, through all in its line; a cone goes out of the hand; a field
// lies upon the floor; a ward stands about whoever casts it; a servant goes about by itself; a touch is laid on
// somebody; and a change is of whoever casts it, or of a friend.
export const familyNames = ['missile', 'ball', 'ray', 'cone', 'field', 'ward', 'servant', 'touch', 'change'] as const;
export type Family = typeof familyNames[number];

// A spell in the list of them (data/catalog/spell-families.json): its family; what it is of; how far off it goes, how
// wide, in squares, and for how many seconds it stays, none being for good; and which of these were guessed at, for
// somebody to put right (spellHands, familyHands).
export interface Familiar { family: Family; of: SubstanceName; far: number; wide: number; lasts: number | null;
  guessed?: string }

// A line to a spell, by its key in the book, that the rule puts in the wrong family.
export const familyHands: Readonly<Record<string, Family>> = {
  // A spread in the book's words, that lies nowhere: it is a bead, and bursts.
  'delayed-blast-fireball': 'ball',
};

// The rule from a spell's parts to its family. It never reads a name.
export class SpellFamilies {
  static of({ shape, of, means }: Parts, { targets, duration, subschool, school, range }: SpellFacts): Family {
    const where = targets.toLowerCase();
    switch (shape) {
      case 'bolt': return 'missile';
      case 'ray': case 'line': return 'ray';
      case 'cone': return 'cone';
      case 'burst': return 'ball';
      case 'wall': return 'field';
      // A ball that is there for some rounds is rolled about; and what is over at once has burst.
      case 'spread': return /diameter sphere$/.test(where) ? 'servant' : /^instantaneous/i.test(duration) ? 'ball' : 'field';
      case 'aura': return means === 'help' ? 'ward' : 'field';
      case 'calling': return subschool === 'teleportation' ? 'change' : /\bsymbol\b/.test(where) ? 'field' : 'servant';
      case 'touch': return means !== 'help' && !/^personal/i.test(range) ? 'touch'
        : school === 'abjuration' || of === 'force' ? 'ward' : 'change';
    }
  }
}
