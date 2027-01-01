import type { WayTold } from './way-words';

// Something that is carried from one thing to another by hand (DR-689, OR-14146): where it lies, by the place and the
// kind of thing there, and what is said at either end. id: what it is called by whoever carries it, and by the way
// that opens to them (ArenaLinks.keys).
export interface Errand { id: string; does: 'takes' | 'gives';
  // What is said of it there until it is done, and after that; and the word for doing it.
  title: string; says: string; verb: string; after: readonly string[] }

// Each letter that the king has sent, the first from his own altar to the riders who wait beyond the great gate.
export class Errands {
  // By the place and the kind of thing in it that is gone to, which there is one of.
  private static readonly all: Readonly<Record<string, Errand>> = {
    'hall-of-the-tree highaltar': { id: 'kings_letter', does: 'takes', title: 'A letter under the king\'s seal',
      says: 'On its cover: To the warden of the city. Let the great gate be opened to whoever carries this.',
      verb: 'Take the letter',
      after: ['It is sealed in red wax, and light in the hand.',
        'The great gate is at the far end of the arcade, south of the hall.'] },
    'the-kings-road obelisk': { id: 'kings_letter', does: 'gives', title: 'The riders\' stone',
      says: 'A letter left in the hollow of it is in the city before dawn.', verb: 'Leave the letter',
      after: ['The hollow is empty: a rider has the king\'s letter, and it is on its way.'] },
  };
  static of(place: string, kind: string): Errand | undefined { return this.all[`${place} ${kind}`]; }
  // What a way says to whoever carries what it opens to.
  private static readonly opens: Readonly<Record<string, WayTold>> = {
    'hall-of-the-tree great_gate': { title: 'The great gate', says: 'The bar is drawn back for the king\'s letter.' } };
  static opened(place: string, way: string): WayTold | undefined { return this.opens[`${place} ${way}`]; }
}
