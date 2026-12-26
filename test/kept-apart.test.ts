import { describe, expect, it } from 'bun:test';
import { KeptApart, type Apart } from '../src/kept/kept-apart';

// A value kept as it stands apart from another (KeptApart: a room's world from its country's), and whole again beside
// it: through its own text, as a file has it, and with nothing written that is the other's.
type Named = { id: string };
const [a, b, c, d, e] = ['a', 'b', 'c', 'd', 'e'].map(id => ({ id })) as [Named, Named, Named, Named, Named];
const kept = (now: unknown, was: unknown) => JSON.parse(JSON.stringify(KeptApart.of(now, was))) as Apart;
const again = (now: unknown, was: unknown) => JSON.stringify(KeptApart.whole(kept(now, was), was));
describe('a value kept apart from the one it grew out of', () => {
  it('writes a list by the runs it shares, and is the same list in the same order', () => {
    const was = [a, b, c, d], came = { id: 'came' };
    const lists: [unknown[], unknown][] = [
      [[...was], [[0, 4]]],
      [[...was, came], [[0, 4], { own: [came] }]],
      // Set among the others, as what is joined at its own place is (JoinOrder), and the rest going on after it.
      [[a, b, came, e, c, d], [[0, 2], { own: [came, e] }, [2, 2]]],
      [[b, d], [[1, 1], [3, 1]]],
      [[d, c, a, b], [[3, 1], [2, 1], [0, 2]]],
      [[a, a, b], [[0, 1], [0, 2]]],
      [[], []],
    ];
    for (const [now, runs] of lists) {
      expect(KeptApart.of(now, was)).toEqual({ list: runs } as Apart);
      expect(again(now, was)).toBe(JSON.stringify(now));
    }
    // One made anew is written, however like the other's it is; words and numbers are the same wherever they are.
    expect(KeptApart.of([{ id: 'a' }], was)).toEqual({ list: [{ own: [{ id: 'a' }] }] });
    expect(KeptApart.of(['x', 2, 'y'], ['x', 'y', 2])).toEqual({ list: [[0, 1], [2, 1], [1, 1]] });
  });
  it('writes of a record the parts that differ, and every part in its order where there are others', () => {
    const items = { rope: a, lamp: b }, was = { name: 'Oakhythe', items, seen: [a, b], gone: undefined, night: 3 };
    const now = { ...was, items: { ...items, lamp: c }, seen: [a, b, c] };
    expect(kept(now, was)).toEqual({ parts: { items: { parts: { lamp: { parts: { id: { is: 'c' } } } } },
      seen: { list: [[0, 2], { own: [c] }] } } });
    const others = [now, { ...was, name: undefined }, { night: 3, name: 'Oakhythe' }, { ...was, also: { deep: [d] } },
      { ...was, items: [a] }, { ...was, items: null }, { ...was, night: 0 }, {}];
    for (const other of others) { expect(again(other, was)).toBe(JSON.stringify(other)); }
    for (const [other, from] of [[a, undefined], [undefined, a], [null, a], [0, 1], ['', a], [[a], { a }]] as const) {
      expect(JSON.stringify(KeptApart.whole(KeptApart.of(other, from), from))).toBe(JSON.stringify(other));
    }
  });
  it('gives back lists of its own, so that one grown since is not the other grown', () => {
    const was = { entities: [a, b] }, taken = KeptApart.whole(KeptApart.of({ entities: [...was.entities] }, was), was);
    (taken as typeof was).entities.push(c);
    expect(was.entities).toEqual([a, b]);
    expect(KeptApart.of(taken, was)).toEqual({ parts: { entities: { list: [[0, 2], { own: [c] }] } } });
  });
});
