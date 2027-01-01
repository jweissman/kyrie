import type { Point } from 'kyr-cartographer';
import { ArenaDraft } from '../../src/topology/arenas/arena-draft';
import { ArenaSpace } from '../../src/topology/arenas/arena-space';
import { ArenaBook } from './arena-book';

// A study for the street. A bookseller brings the bindery with the shop. The garden can be private,
// reached through the bindery, or open to customers. Neither arrangement moves the street or the shop.
export class BooksellersRow {
  static street(): ArenaSpace {
    const d = new ArenaDraft('walk', [26, 8]);
    d.room('walk', ArenaDraft.box(1, 1, 24, 6), { sky: true, finish: 'setts' });
    d.mark(ArenaDraft.box(1, 1, 24, 2), { lies: 'slabs' });
    for (const x of [2, 10, 14, 22]) { d.thing('pillar', [x, 2]); }
    d.thing('bench', [10, 5], { size: [3, 1], facing: 3 });
    d.thing('brazier', [4, 1]).thing('brazier', [7, 1]);
    d.thing('tree', [2, 5]).thing('tree', [22, 5]);
    return ArenaSpace.of(this.laid(d, 'walk', [6, 4]), {
      shopfront: { room: 'walk', at: [6, 1], side: 3, wide: 2, seat: 0.5 }
    });
  }
  static shop(): ArenaSpace {
    const d = new ArenaDraft('shop', [12, 10]);
    d.room('shop', ArenaDraft.box(1, 1, 10, 8), { was: 'books', finish: 'boards' });
    for (const x of [1, 8]) { d.thing('shelf', [x, 1], { size: [3, 1] }); }
    d.thing('shelf', [1, 4], { size: [1, 4], facing: 0 });
    d.prop('table', ArenaBook.props.of('walnut-inlay'), [3, 5, 2, 1]);
    d.thing('stool', [3, 6]).thing('lectern', [9, 7]);
    return ArenaSpace.of(this.laid(d, 'shop', [6, 7]), {
      front: { room: 'shop', at: [6, 9], side: 1, wide: 2, seat: 0.5 },
      rear: { room: 'shop', at: [6, 1], side: 3, wide: 2, seat: 0.5 },
      customers: { room: 'shop', at: [11, 5], side: 0, wide: 2, seat: 0.5 }
    });
  }
  static bindery(): ArenaSpace {
    const d = new ArenaDraft('bindery', [12, 10]);
    d.room('bindery', ArenaDraft.box(1, 1, 10, 8), { was: 'work', finish: 'tiles' });
    d.thing('scrollrack', [2, 1], { size: [3, 1] }).thing('printingpress', [8, 2], { size: [2, 2] });
    d.thing('table', [2, 5], { size: [3, 1] }).thing('stool', [3, 6]);
    return ArenaSpace.of(this.laid(d, 'bindery', [6, 7]), {
      delivery: { room: 'bindery', at: [6, 9], side: 1, wide: 2, seat: 0.5 },
      staff: { room: 'bindery', at: [11, 5], side: 0, wide: 2, seat: 0.5 }
    });
  }
  static court(): ArenaSpace {
    const d = new ArenaDraft('court', [12, 10]);
    d.room('court', ArenaDraft.box(1, 1, 10, 8), { was: 'garden', sky: true, finish: 'paving' });
    d.mark(ArenaDraft.box(3, 3, 6, 4), { lies: 'grass' });
    d.prop('canopy', ArenaBook.props.of('pear-tree'), [5, 3, 3, 3]);
    d.thing('brazier', [2, 2]).thing('brazier', [9, 2]);
    for (const x of [2, 8]) { d.thing('bench', [x, 7], { size: [2, 1], facing: 3 }); }
    return ArenaSpace.of(this.laid(d, 'court', [2, 5]), {
      garden: { room: 'court', at: [1, 5], side: 2, wide: 2, seat: 0.5 }
    });
  }
  private static laid(d: ArenaDraft, kind: string, start: Point) {
    return d.done({ kind, name: kind, asks: 'A bookseller and a binder share a court.', start },
      { theme: 'manor', land: 'forest', wall: 1.9, thick: 0.5 });
  }
  static of(garden: 'customers' | 'staff', gap = 2): ArenaSpace {
    const home = this.shop().join('rear', this.bindery(), 'delivery', { id: 'work', name: 'to the bindery', gap: 2 });
    return this.street().join('shopfront', home, 'front', { id: 'sale', name: 'to the bookseller', gap: 2 })
      .join(garden, this.court(), 'garden', { id: 'gate', name: 'to the garden', gap });
  }
}
