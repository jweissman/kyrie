import { describe, expect, it } from 'bun:test';
import { ArenaBook } from '../scripts/arenas/arena-book';
import { SeenBelow } from '../scripts/arenas/seen-below';
import { ArenaPerson } from '../web/arenas/arena-person';
import { ArenaPlay } from '../web/arenas/arena-play';
import type { Arena } from '../web/arenas/arena-types';

// The floor at the foot of a stair as it is seen from over it (DR-703): what hides it, and what of it is known.
describe('the floor below', () => {
  const laid = (kind: string) => ArenaBook.all.laid(kind, 'one');
  it('is that which the stair goes down to, come into by its foot, and there is none where none goes down', () => {
    const under = SeenBelow.under(laid('hall-of-the-tree'));
    expect([under?.laid.kind, under?.way.id]).toEqual(['the-undercroft', 'up']);
    expect(SeenBelow.under(laid('great-hall'))).toBeUndefined();
  });
  it('is as strong as it is shown where the floor over it is bare, and less the more that hides it', () => {
    // Two points of it, one past the corner of what is over it, and one under a point that hides half.
    const rgba = new Uint8ClampedArray([9, 9, 9, 200, 9, 9, 9, 200]), box = [0, 0, 1, 1] as const;
    const below = { wide: 2, tall: 1, rgba, box };
    SeenBelow.bared(below, { wide: 1, tall: 1, rgba: new Uint8ClampedArray([0, 0, 0, 51]) }, [-1, 0]);
    expect([below.rgba[3], below.rgba[7]]).toEqual([156, 125]);
  });
  it('is known by the rooms and the ways that whoever walks there has stood in, and by no other of them', () => {
    const square = (x: number) => [[x, 0], [x + 4, 0], [x + 4, 4], [x, 4]] as const;
    const arena = { key: 'one', kind: 'cellar', name: '', asks: '', box: [0, 0, 12, 4], start: { at: [2, 2] }, wide: 12,
      tall: 4, fine: 2, step: [24 * 8], picture: { units: [12], tile: 480, over: 2 },
      pointed: ['first', 'second', 'third'].map((name, i) => ({ name, what: i === 1 ? 'way' : 'room', kind: 'cell',
        at: [i * 4, 0, 4, 4], outline: square(i * 4) })) } as unknown as Arena;
    const person = new ArenaPerson(), play = new ArenaPlay(arena, person);
    play.tick();
    expect([...person.been('cellar')]).toEqual(['first']);
    play.head([1, 0]);
    for (let i = 0; i < 400 && play.walk.at[0] < 5; i++) { play.tick(); }
    expect([...person.been('cellar')]).toEqual(['first', 'second']);
    expect([...person.been('elsewhere')]).toEqual([]);
  });
});
