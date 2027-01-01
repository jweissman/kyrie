import { ArenaDraft } from './arena-draft';
import { ArenaSpace } from './arena-space';

// The king's own chapel, behind his seat: for one to kneel in. Its one window shows a king who has put down his crown,
// and the light of that falls down the middle of the floor to where one kneels. There is a candle by the door that is
// always burning, and a lamp by the altar that has long been out, which whoever carries a light from the one to the
// other may light (Errands). At the altar's side is the vestry, which has no other way out.
export class KingsChapel {
  static readonly size = [18, 13] as const;
  static space(): ArenaSpace {
    const { box } = ArenaDraft, d = new ArenaDraft('chapel', this.size), there = { room: 'vestry' } as const;
    d.room('chapel', box(2, 2, 7, 9), { was: 'shrine', finish: 'fair', window: 'crown' });
    d.room('vestry', box(11.5, 2, 4, 4), { was: 'shrine', finish: 'boards' });
    d.way('vestry_door', ['chapel', 'vestry'], box(8.5, 3.5, 3.5, 1.3));
    d.thing('highaltar', [4, 2.75], { size: [3, 1.4] });
    d.thing('kneeler', [6.9, 6], { facing: 3 });
    d.thing('graveslab', [2.7, 7.4], { size: [1.2, 2.2] });
    d.thing('oillamp', [2.5, 2]).thing('candlestand', [7.5, 9]);
    d.thing('vestments', [11.5, 2], { ...there, size: [2, 1] }).thing('washstand', [11.5, 5], there);
    d.thing('shelf', [14.5, 3], { ...there, size: [1, 2], facing: 2 });
    const part = d.done({ kind: 'kings-chapel', name: "The king's chapel", start: [5.5, 9.5],
      asks: 'One window, one lamp, and one place to kneel.' }, { theme: 'dusk', land: 'under', wall: 1.9, thick: 0.6 });
    // Its floor ends so far behind that wall, which is as thick as so old a wall is.
    return ArenaSpace.of(part, {
      nave: { room: 'chapel', at: [5.5, 11], side: 1, wide: 1.5, seat: 0.6 }
    });
  }
}
