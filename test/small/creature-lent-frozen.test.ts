import { afterEach, describe, expect, it } from 'bun:test';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import type { Creature } from '../../src/creature';

// No creature's record is changed where it lies (OR-10220): the store lends its live records uncopied for reading
// (peek, live, a lent lease: a rehearsal's), and a caller that changed one in place would change it unseen by its
// version and by the command's delta (OR-10214). Under the specs every record lies frozen where the store lends it, so
// that such a write throws where it is made; what a caller may change is a copy (get, a lease), committed through the
// store's one write.
const made = () => {
  const content = new Content('lent-frozen');
  const one = (id: string) => content.createCreature(ItemCatalog.canon, id, { raceId: 'human', classId: 'warrior' });
  return new CreatureStore(ItemCatalog.canon, [one('tam'), one('wenna')]);
};
afterEach(() => { CreatureStore.guard = undefined; });
describe('a record the store lends', () => {
  it('is guarded under the specs', () => { expect(CreatureStore.guarded).toBe(true); });
  it('throws where a caller changes it in place, by peek, live or a lent lease', () => {
    const store = made(), lent = store.acquire(['wenna'], true);
    const writes: [string, () => void][] = [
      ['peek', () => { store.peek('tam').state.hp = 1; }],
      ['peek, nested', () => { store.peek('tam').state.conditions.push({ id: 'poisoned', remaining: 1 }); }],
      ['live', () => { (store.live[0] as Creature).state.experience += 5; }],
      ['live, a thing held', () => { store.live[0]!.state.inventory?.forEach(i => { i.equipped = !i.equipped; }); }],
      ['a lent lease', () => { lent.creatures[0]!.state.gold = 99; }]];
    const thrown = writes.filter(([, write]) => { try { write(); return false; } catch { return true; } });
    expect(thrown.map(([w]) => w)).toEqual(writes.map(([w]) => w));
    lent.release();
    expect([store.peek('tam').state.hp > 1, store.peek('wenna').state.gold]).toEqual([true, 0]);
  });
  it('is copied where it is to be changed, and the change committed moves its version', () => {
    const store = made(), was = store.versionOf('tam');
    const copy = store.get('tam');
    copy.state.hp = 1;
    const lease = store.acquire(['tam']);
    lease.creatures[0]!.state.experience += 5;
    lease.commit(lease.creatures); lease.release();
    expect([store.peek('tam').state.experience, store.versionOf('tam') > was, Object.isFrozen(store.peek('tam'))])
      .toEqual([5, true, true]);
  });
  it('lies unfrozen where the store is not guarded (in play: no walk of every record written)', () => {
    CreatureStore.guard = false;
    const store = made();
    expect(Object.isFrozen(store.peek('tam'))).toBe(false);
  });
});
