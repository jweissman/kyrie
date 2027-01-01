import type { WayTold } from './way-words';

// Something that is carried from one thing to another by hand (DR-689, OR-14146): where it lies, by the place and the
// kind of thing there, and what is said at either end. id: what it is called by whoever carries it, and by the way
// that opens to them (ArenaLinks.keys).
export interface Errand { id: string; does: 'takes' | 'gives';
  // What is said of it there until it is done, and after that; and the word for doing it.
  title: string; says: string; verb: string; after: readonly string[];
  // Where what is taken lies, across and down from the middle of the thing on the floor, if not on the top of it.
  lies?: readonly [number, number] }

// Each letter that the king has sent, the first from his own altar to the riders who wait beyond the great gate.
export class Errands {
  // By the place and the kind of thing in it that is gone to, which there is one of; with its room, where there is not.
  private static readonly all: Readonly<Record<string, Errand>> = {
    'hall-of-the-tree highaltar': { id: 'kings_letter', does: 'takes', title: 'A letter under the king\'s seal',
      says: 'On its cover: To the warden of the city. Let the great gate be opened to whoever carries this.',
      verb: 'Take the letter',
      after: ['It is sealed in red wax, and light in the hand.',
        'The great gate is at the far end of the arcade, south of the hall.'] },
    'the-kings-road obelisk': { id: 'kings_letter', does: 'gives', title: 'The riders\' stone',
      says: 'A letter left in the hollow of it is in the city before dawn.', verb: 'Leave the letter',
      after: ['The hollow is empty: a rider has the king\'s letter, and it is on its way.'] },
    'under-the-hall throne': { id: 'captains_letter', does: 'takes', title: 'A letter that was never sent',
      says: 'On its cover: To the captain over the lower gate. Let the road down the hill be opened to its bearer.',
      verb: 'Take the letter', lies: [0, -0.72],
      after: ['The dust keeps the shape of it on the seat.',
        'The road down the hill begins at the riders\' stone, beyond the great gate.'] },
    'gatehouse-over captains_room/table': { id: 'captains_letter', does: 'gives', title: 'The captain\'s table',
      says: 'The king\'s orders are kept here under a stone, and the last of them is old.', verb: 'Leave the letter',
      after: ['The letter is under the stone with the others, and the captain has the king\'s orders at last.'] },
  };
  static of(place: string, kind: string, room = ''): Errand | undefined {
    return this.all[`${place} ${kind}`] ?? this.all[`${place} ${room}/${kind}`];
  }
  // What a way says to whoever carries what it opens to.
  private static readonly opens: Readonly<Record<string, WayTold>> = {
    'hall-of-the-tree great_gate': { title: 'The great gate', says: 'The bar is drawn back for the king\'s letter.' },
    'the-kings-road city_road': { title: 'The road down the hill',
      says: 'The bar is up for the captain\'s letter. The gatehouse is at the foot of the hill.' } };
  static opened(place: string, way: string): WayTold | undefined { return this.opens[`${place} ${way}`]; }
}
