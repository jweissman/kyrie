import { describe, expect, it } from 'bun:test';
import { KeptJoins, type KeptJoinOrder } from '../../src/campaign/kept-joins';
import { JoinLookups } from '../../src/campaign/join-lookups';

// What JoinOrder reads of the lists it places, kept from one placement to the next (OR-9363): each answer the one a
// whole reading of the list gives, whatever the lists are (keys named twice, a slot's list that does not begin as the
// longer ones do, lists read again after another order), over seeded draws.
interface E { id: string }
const key = (x: unknown) => `e:${(x as E).id}`;
class Draws {
  constructor(private seed: number) {}
  next(n: number): number { this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff; return this.seed % n; }
}
describe('what a placement reads of the lists it places', () => {
  it('shares equal prefixes only within an opening of the same list (OR-7850)', () => {
    const restore = new KeptJoins(), entities = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    const slot = (runs: KeptJoinOrder['slots'][number]['module'][string]) => ({
      id: 'den', rank: 1, module: { entities: runs }, definition: {}, catalog: {}, creatures: [],
      world: { relations: [], measures: [] } });
    const keys = { module: { entities: ['e', 'id'] }, definition: {} };
    const read = (reader: KeptJoins, list: E[], kept = slot([[0, 2]])) =>
      KeptJoins.read(reader.held(kept, { module: { entities: list }, definition: {}, creatures: [] } as unknown as
        Parameters<KeptJoins['held']>[1], keys).module, 'entities');
    const first = read(restore, entities);
    expect(first).toEqual(entities.slice(0, 2));
    expect(first[0]).toBe(entities[0]!);
    expect(read(restore, entities)).toBe(first);
    expect(read(restore, [...entities])).not.toBe(first);
    expect(read(new KeptJoins(), entities)).not.toBe(first);
    expect(read(restore, entities, slot([[0, 3]]))).not.toBe(entities);
    expect(read(restore, entities, slot([[1, 3]]))).toEqual(entities.slice(1));
    expect(read(restore, entities, slot([[0, 1], { x: 'gone' }, [2, 3]]))).toEqual([entities[0], 'gone', entities[2]]);
  });
  it('finds the entries of these keys, and whether a slot holds an entry, as reading them whole does', () => {
    const draws = new Draws(7), rand = draws.next.bind(draws);
    for (let round = 0; round < 60; round++) {
      const look = new JoinLookups(), pool = Array.from({ length: 40 }, (_, i) => ({ id: `x${i % 30}` }));
      let list: E[] = pool.slice(0, 10);
      // The slots' lists: each the list as it stood, the world's joined by appending, one now and then set otherwise.
      const slots: E[][] = [];
      for (let step = 0; step < 12; step++) {
        const added = Array.from({ length: rand(4) }, () => pool[rand(pool.length)]!);
        slots.push(rand(5) ? [...list] : [...list].reverse());
        const now = [...list, ...added], n = list.length, keys = [...new Set(added.concat(list.slice(0, 3)).map(key))];
        const found = look.among('e', now, n, { keys, key });
        const whole = now.slice(0, n).filter(x => keys.includes(key(x)));
        if (found) { expect(new Set(found)).toEqual(new Set(whole)); expect(found.length).toBe(whole.length); }
        else { expect(keys.some(k => whole.filter(x => key(x) === k).length > 1)).toBe(true); }
        for (const slot of slots) {
          const all = () => slots, holds = look.holds(slot, { key, slots: all });
          const byKey = look.holds(slot, { key, slots: all, keyed: true });
          for (const x of pool) {
            expect(holds(x)).toBe(slot.includes(x));
            expect(byKey(x)).toBe(slot.some(y => key(y) === key(x)));
          }
        }
        const placed = rand(2) ? [...now].reverse() : now;
        look.placed('e', now, placed, key);
        list = placed;
      }
    }
  });
});
