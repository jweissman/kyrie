import { describe, expect, it } from 'bun:test';
import { LineIndex } from '../src/line-index';

// A module's lines are looked up (LineIndex) where a turn had gone through all of them for the two or three it told of
// (OR-13451): what is looked up is what going through the list gives, in the list's own order, the list read once.
interface Line { id: string; teaches?: string; place?: string; resolve?: { name: string } }
const lines: Line[] = Array.from({ length: 60 }, (_, i) => ({ id: `l${(i * 7) % 53}`,
  ...i % 3 ? { teaches: `f${(i * 5) % 11}` } : {}, ...i % 4 ? { place: `p${(i * 3) % 5}` } : {},
  ...i % 5 ? {} : { resolve: { name: `r${i % 2}` } } }));
// How many times a list has been gone through.
class Passes {
  n = 0;
  get(of: Line[], key: string | symbol, on: unknown): unknown {
    if (key === 'entries') { this.n++; }
    return Reflect.get(of, key, on);
  }
}

describe('a list of lines looked up', () => {
  it('gives what going through the list gives, in its order', () => {
    const by = LineIndex.of(lines), asked = [['l3', 'l50', 'l3', 'gone'], ['l0', 'l7', 'l14'], []];
    for (const ids of asked) {
      expect(by.picked(ids)).toEqual(lines.filter(l => ids.includes(l.id)));
      expect(ids.map(id => by.get(id))).toEqual(ids.map(id => lines.find(l => l.id === id)));
    }
    for (const facts of [['f1'], ['f10', 'f0', 'f4'], ['none'], []]) {
      expect(by.teaching(new Set(facts))).toEqual(lines.filter(l => l.teaches && facts.includes(l.teaches)));
    }
    expect(['p0', 'p4', 'nowhere'].map(p => by.placed(p))).toEqual(
      ['p0', 'p4', 'nowhere'].map(p => lines.filter(l => l.place === p)));
    expect(['r0', 'r1', 'r2'].map(r => by.resolving(r))).toEqual(
      ['r0', 'r1', 'r2'].map(r => lines.filter(l => l.resolve?.name === r)));
  });
  it('reads the list once, and again where it has grown', () => {
    const passes = new Passes(), list = new Proxy([...lines], passes);
    for (const id of ['l1', 'l2', 'l3']) { LineIndex.of(list).get(id); }
    expect(passes.n).toBe(1);
    list.push({ id: 'come', teaches: 'f1' });
    expect([LineIndex.of(list).get('come')?.id, LineIndex.of(list).teaching(['f1']).at(-1)?.id, passes.n]).toEqual(['come', 'come', 2]);
    expect(LineIndex.of<Line>(undefined).picked(['l1'])).toEqual([]);
  });
});
