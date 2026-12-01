import { describe, expect, it } from 'bun:test';
import { KeyedList } from '../../src/campaign/keyed-list';

// A list's index by key kept with the lists joined from it (OR-5320): the union reads what the left had indexed
// already, keyed by what it adds; a list added to at its end is caught up; the list an index was moved from is indexed
// afresh, and answers for itself.
interface Named { id: string; n: number }
describe('a list\'s index, kept with the lists joined from it', () => {
  it('joins what the right adds, each once, the left\'s first kept', () => {
    let keyed = 0;
    const list = new KeyedList<Named>(v => { keyed++; return v.id; });
    const a = [{ id: 'a', n: 1 }, { id: 'b', n: 1 }], b = [{ id: 'b', n: 2 }, { id: 'c', n: 2 }, { id: 'c', n: 3 }];
    const joined = list.union(a, b);
    expect(joined.map(v => `${v.id}${v.n}`)).toEqual(['a1', 'b1', 'c2']);
    expect(joined[0]).toBe(a[0]!);
    keyed = 0;
    const again = list.union(joined, [{ id: 'd', n: 4 }]);
    expect(keyed).toBe(1);
    expect(list.index(again).get('d')?.n).toBe(4);
  });
  it('catches up what is added to a list\'s end, and indexes afresh the list its index left', () => {
    const list = new KeyedList<Named>(v => v.id), a = [{ id: 'a', n: 1 }];
    const joined = list.union(a, [{ id: 'b', n: 2 }]);
    joined.push({ id: 'e', n: 5 });
    expect(list.index(joined).get('e')?.n).toBe(5);
    expect([...list.index(a).keys()]).toEqual(['a']);
    expect([...list.index(joined).keys()]).toEqual(['a', 'b', 'e']);
  });
});
