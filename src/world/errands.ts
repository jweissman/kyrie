import type { WayTold } from './way-words';

// Something that is carried from one thing to another by hand (DR-689, OR-14146): where it lies, by the place and the
// kind of thing there, and what is said at either end. id: what it is called by whoever carries it, and by the way
// that opens to them (ArenaLinks.keys).
export interface Errand { id: string; does: 'takes' | 'gives';
  // What is said of it there until it is done, and after that; and the word for doing it.
  title: string; says: string; verb: string; after: readonly string[];
  // Where what is taken lies, across and down from the middle of the thing on the floor, if not on the top of it.
  lies?: readonly [number, number];
  // Of a flame, which is carried in the hand: the rooms it lives in. It goes out as whoever has it comes into any
  // other, and may be taken again.
  within?: readonly string[];
  // The calling whose crystal wakes at it.
  wakes?: string }

// Each letter that the king has sent, the first from his own altar to the riders who wait beyond the great gate; the
// light in his chapel; and that for the oven in his kitchen.
export class Errands {
  // By the place and the kind of thing in it that is gone to, which there is one of; with its room, where there is not.
  private static readonly all: Readonly<Record<string, Errand>> = {
    'hall-of-the-tree highaltar': { id: 'kings_letter', does: 'takes', title: 'A letter under the king\'s seal',
      says: 'On its cover: To the warden of the city. Let the great gate be opened to whoever carries this.',
      verb: 'Take the letter',
      after: ['It is sealed in red wax, and light in the hand.',
        'The great gate is at the far end of the arcade, south of the hall.'] },
    'hall-of-the-tree candlestand': { id: 'chapel_light', does: 'takes', title: 'The candle by the door',
      says: 'It burns low and steady, and the draught of the door bends it a little.', verb: 'Take a light from it',
      after: ['It burns as it did before. So small a light would not last beyond the chapel door.'],
      within: ['chapel', 'vestry'] },
    'hall-of-the-tree oillamp': { id: 'chapel_light', does: 'gives', title: 'The lamp by the altar',
      says: 'The bowl is full of oil, and black at the lip. It has been out for a long time.', verb: 'Light the lamp',
      after: ['It is lit, and the king in the window has somebody\'s light on his hands.'], wakes: 'cleric' },
    'hall-of-the-tree kitchen/hearth': { id: 'kitchen_light', does: 'takes', title: 'The kitchen fire',
      says: 'It burns low the whole length of the grate, and has not been out since the house was built.', verb: 'Take a light from it',
      after: ['The fire settles. The oven across the way is cold.'], within: ['kitchen'] },
    'hall-of-the-tree kitchen/coldoven': { id: 'kitchen_light', does: 'gives', title: 'The bread oven',
      says: 'It is swept and laid, and the dough beside it has risen. Nobody has lit it.', verb: 'Light the oven',
      after: ['The old meal on its floor flares and is gone. Before long the kitchen smells of bread.'] },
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
      says: 'The bar is up for the captain\'s letter. The King\'s Court is at the foot of the hill.' } };
  static opened(place: string, way: string): WayTold | undefined { return this.opens[`${place} ${way}`]; }
}
