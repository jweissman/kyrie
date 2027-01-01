// The king's messenger (DR-689, OR-14146), in plain values: who stands in the castle, and the letters that are carried
// among them, one at a time. Nothing here is known to the page but by what it is told (scripts/arenas/arena-told.ts).

// Somebody who stands at their work. place, room: where, and at how far from the corner of that room, in squares;
// facing: 0 east, 1 south, 2 west, 3 north. about: what is seen of them; says: what they say to whoever speaks to them;
// after: the same, once they have had their letter. out: how the hall is come to from where they stand, of one who is
// not in it. near: what they say of somebody to whom there is a shorter way than by the hall.
export interface PersonTold { id: string; name: string; place: string; room: string; at: readonly [number, number];
  facing: number; wears: string; about: string; says: string; after?: string; out?: string;
  near?: Readonly<Record<string, string>> }
// A letter: whose hand it is had from, and whose it is given into. cover: what is written on it; way: where they are,
// said to whoever stands in the hall; answer: what they say on reading it.
export interface LetterTold { id: string; from: string; to: string; cover: string; way: string;
  answer: readonly string[] }
// The whole of it: where it begins, before whom; what anybody says before the first letter is had; and the way that
// it ends at, with what that says.
export interface MessengerTold { begins: { place: string; before: string }; first: string;
  letters: readonly LetterTold[];
  ends: { place: string; way: string; title: string; says: string } }

export class Messenger {
  static readonly people: readonly PersonTold[] = [
    { id: 'king', name: 'The king', place: 'hall-of-the-tree', room: 'hall', at: [145, 6.4], facing: 1, wears: 'king',
      about: 'He stands before his own throne, as he does when he is waiting.',
      says: 'I built this hall for more people than have ever come to it.',
      after: 'Then I was right to have the place laid.' },
    { id: 'chaplain', name: 'The chaplain', place: 'hall-of-the-tree', room: 'chapel', at: [7.2, 5.7], facing: 1,
      wears: 'chaplain', about: 'She is trimming a wick, and does not hurry it.',
      says: 'Most who come here only want it to be quiet.', after: 'I have moved her candle nearer the door.',
      out: 'Out by the door, and you are in the hall behind the throne.',
      near: { king: 'He is on the other side of this wall, before his throne.' } },
    { id: 'librarian', name: 'The keeper of books', place: 'hall-of-the-tree', room: 'reading_room', at: [13, 10.5],
      facing: 1, wears: 'librarian', about: 'He stands between two tables, and is reading from both.',
      says: 'Take down any of them. They were written to be taken down.',
      after: 'I have left that page without a day on it. I am glad of it now.',
      out: 'Back along the gallery to the hall.' },
    { id: 'cook', name: 'The cook', place: 'hall-of-the-tree', room: 'kitchen', at: [8.6, 4.4], facing: 3, wears: 'cook',
      about: 'Her sleeves are rolled, and there is flour to the elbow.',
      says: 'That fire was lit by the cook before me, and by the one before her.',
      after: 'The bread is in. One loaf more than there are people.', out: 'Up the steps to the hall.' },
    { id: 'scullion', name: 'The scullion', place: 'hall-of-the-tree', room: 'grain_store', at: [6.5, 4.5], facing: 0,
      wears: 'scullion', about: 'He is watching the hole in the wall.',
      says: 'If that crate were pushed up to it, I could stop watching.',
      out: 'Up through the kitchen, and up the steps to the hall.',
      near: { cook: 'She is in the kitchen, through there, by the fire.' } },
    { id: 'drawer', name: 'The water-carrier', place: 'hall-of-the-tree', room: 'arcade', at: [37.6, 4.1], facing: 0,
      wears: 'drawer', about: 'She is resting her arms on the way back from the well.',
      says: 'The tree in the court was old when the well was dug.', out: 'North along the arcade to the hall.',
      near: { warden: 'South, to the very end of the arcade. The warden is at the gate.' } },
    { id: 'warden', name: 'The warden of the gate', place: 'hall-of-the-tree', room: 'arcade', at: [32.6, 88.4], facing: 3,
      wears: 'warden', about: 'She stands with her back to the gate, and is listening.',
      says: 'I know every voice that has ever asked me to open.',
      after: 'I will keep the bar in my own hand tonight. You have walked enough.',
      out: 'North along the arcade, the whole length of it, to the hall.' },
    { id: 'sexton', name: 'The keeper of the tombs', place: 'under-the-hall', room: 'r5', at: [5.6, 3.6], facing: 2,
      wears: 'sexton', about: 'He has a broom, and the floor about him is clean.',
      says: 'They ask for very little down here. A swept floor. A light.',
      after: 'I shall go on sweeping it. Somebody should.', out: 'Up the stair to the hall.' },
  ];
  static readonly told: MessengerTold = {
    begins: { place: 'hall-of-the-tree', before: 'king' },
    first: 'The king has a letter to send. He is before his throne, in the middle of the north wall of the hall.',
    letters: [
      { id: 'to_the_cook', from: 'king', to: 'cook', cover: 'To the cook, in the kitchens under the hall.',
        way: 'The steps to the kitchens go down from the south wall of the hall, at its west end.',
        answer: ['Bread for the whole house, and one place more than there are people.',
          'He has never asked me that before. Ask the keeper of books whom it is for.'] },
      { id: 'to_the_keeper_of_books', from: 'cook', to: 'librarian',
        cover: 'To the keeper of books, in the library beyond the hall.',
        way: 'The library is through the gallery in the east wall of the hall, toward its north end.',
        answer: ['There is one name here with no day written beside it. Edony, the king\'s sister, who rode out in the first snow.',
          'If the chapel keeps a candle for her, she is dead. Ask there.'] },
      { id: 'to_the_chaplain', from: 'librarian', to: 'chaplain',
        cover: 'To whoever keeps the candles, in the king\'s chapel.',
        way: 'The chapel is behind the throne, in the middle of the north wall of the hall.',
        answer: ['Her candle stands with the candles of the living. Nobody ever told me to move it.',
          'But a stone was cut for her, under the hall. Ask who lies there.'] },
      { id: 'to_the_keeper_of_the_tombs', from: 'chaplain', to: 'sexton',
        cover: 'To the keeper of the tombs, under the hall.',
        way: 'The stair to the tombs goes down by the south wall of the hall, near its east end.',
        answer: ['This is her stone. There is nobody under it.',
          'I have swept it every day, and every day been glad. Tell the gate.'] },
      { id: 'to_the_warden', from: 'sexton', to: 'warden', cover: 'To the warden of the great gate.',
        way: 'The arcade runs south from the middle of the hall, and the great gate is at the end of it.',
        answer: ['Nobody lies there. Then she is on the road.',
          'I will keep the bar in my own hand tonight, and it will be drawn for her.'] },
    ],
    ends: { place: 'hall-of-the-tree', way: 'great_gate', title: 'The great gate',
      says: 'It is barred until she knocks. The road beyond it is not open yet, and your letters end here.' },
  };
}
