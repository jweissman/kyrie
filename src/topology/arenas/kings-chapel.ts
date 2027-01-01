import { ArenaDraft } from './arena-draft';
import type { ArenaWing } from './arena-wings';

// The king's own chapel, behind his seat: for one to kneel in. All the light in it is its one window's, which shows a
// king who has put down his crown; that falls down the middle of the floor to where one kneels. On the altar is a lamp
// that has long been out, and to come as far as that is enough to light it.
export class KingsChapel {
  static readonly size = [11, 13] as const;
  // door: the middle of the way to it, where the wall of what it is behind is; told in that one's frame.
  static behind([x, y]: readonly [number, number], room: string): ArenaWing {
    const { box } = ArenaDraft, d = new ArenaDraft('chapel', this.size);
    d.room('chapel', box(2, 2, 7, 9), { was: 'shrine', finish: 'fair', window: 'crown' });
    d.thing('highaltar', [4, 2.75], { size: [3, 1.4] });
    d.thing('kneeler', [6.9, 5.4], { facing: 3 });
    for (const a of [2.5, 7.5]) { d.thing('candles', [a, 2.3]); }
    d.thing('graveslab', [2.7, 7.4], { size: [1.2, 2.2] });
    d.comes('highaltar', { at: [5.5, 4.9], reach: 1.1, wakes: 'cleric' },
      { kind: 'lamp', at: [5.5, 3.39], wide: 0.17, high: 0.82, bright: 0.9, reach: 5 });
    const part = d.done({ kind: 'kings-chapel', name: "The king's chapel", start: [5.5, 9.5],
      asks: 'One window, one lamp, and one place to kneel.' }, { theme: 'dusk', land: 'under', wall: 1.9, thick: 0.6 });
    // Its floor ends so far behind that wall, which is as thick as so old a wall is.
    return { part, at: [x - 5.5, y - 3.5 - 11], ways: [{ id: 'chapel_door', name: 'the low door', a: room, b: 'chapel',
      kind: 'passage', mouth: [box(x - 0.75, y - 4.1, 1.5, 4.9)] }] };
  }
}
