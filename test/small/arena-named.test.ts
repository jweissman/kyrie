import { describe, expect, test } from 'bun:test';
import type { Point, Pointed } from 'kyr-cartographer';
import { ArenaPicked } from '../../web/arenas/arena-picked';
import { ArenaWords } from '../../web/arenas/arena-words';

// What answers when an arena is pointed at (OR-14119): from far off the room, and from near the thing in it.
class Floor {
  static box(x: number, y: number, w: number, h: number): Point[] {
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  }
  static of(name: string, what: Pointed['what'], kind: string, at: Pointed['at']): Pointed {
    return { name, what, kind, at, outline: this.box(...at), ...what === 'room' ? {} : { room: 'books' } };
  }
  static readonly all = [this.of('shelf', 'thing', 'shelf', [2, 1, 3, 1]), this.of('pier', 'pier', 'pier', [8, 4, 2, 2]),
    this.of('books', 'room', 'library', [0, 0, 20, 12]), this.of('hall', 'room', 'plain', [20, 0, 20, 12])];
  static said(at: Point, scale: number): string {
    const p = ArenaPicked.at(this.all, at, scale);
    const { title, lines } = p ? ArenaWords.of(p, this.all.find(r => r.name === p.room)) : { title: 'nothing', lines: [] };
    return [title, ...lines].join('. ');
  }
}

describe('an arena pointed at', () => {
  test('answers by its room from far off, and by the pillar or the shelf from near', () => {
    expect([4, 40].map(scale => Floor.said([3, 1.5], scale))).toEqual(['Library', 'Shelf. In the library']);
    expect([4, 40].map(scale => Floor.said([9, 5], scale))).toEqual(['Library', 'Pillar. In the library']);
    // A room with no name of its own says nothing, as the dark about them all does.
    expect([Floor.said([30, 5], 40), Floor.said([60, 5], 40)]).toEqual(['nothing', 'nothing']);
  });
  test('calls what stands broader than any pillar a wall, and a guard\'s room by its name', () => {
    const wall = Floor.of('range', 'pier', 'pier', [0, 0, 12, 5]), guard = Floor.of('guard', 'room', 'guard', [0, 0, 9, 9]);
    expect(ArenaWords.of(wall, guard)).toEqual({ title: 'Wall', lines: ['In the guardroom'] });
  });
  test('says nothing for a floor that is all one room, which is the arena itself', () => {
    expect(ArenaPicked.at(Floor.all.slice(0, 3), [15, 9], 40)).toBeUndefined();
  });
  test('by the keys is whatever the walker stands before, and not what is behind them', () => {
    expect([Math.PI, 0].map(facing => ArenaPicked.by(Floor.all, [10.8, 5], facing)?.name)).toEqual(['pier', 'books']);
  });
  test('from one\'s own eyes is what is looked at first: whoever stands behind a bar, over it, and the bar under it', () => {
    const bar = { ...Floor.of('bar', 'thing', 'counter', [3, 0, 1, 4]), high: 1.36 };
    const host = { ...Floor.of('host', 'thing', 'somebody', [4.5, 1.7, 0.6, 0.6]), high: 1.42 };
    const looks = (rises: number, wall = 9): string | undefined => ArenaPicked.before([bar, host], ([x]) => x > wall,
      { from: [1, 2, 1.5], way: [1, 0, rises], far: 8 })?.name;
    expect([-0.03, -0.3, 0.4].map(r => looks(r))).toEqual(['host', 'bar', undefined]);
    // Nobody is seen through a wall, and nothing from too far off.
    expect(looks(-0.03, 2)).toBeUndefined();
  });
});
