import { describe, expect, it } from 'bun:test';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { Persona } from '../../src/ports/persona';

// Of a world's four hundred people the golden walk meets five (OR-7432): a person a campaign makes as it loads has
// their persona drawn when it is first read, keyed by who they are, so it is the same read first, last or at once.
const asked = [
  { id: 'smith', context: { raceId: 'human', classId: 'warrior' } },
  { id: 'carter', context: { raceId: 'human', classId: 'thief', name: 'Ebba' } },
  { id: 'wolf', context: { raceId: 'wolf' } },
] as const;
const eager = () => asked.map(a => new Content('deferred').createCreature(ItemCatalog.canon, a.id, a.context, a.id));
const deferred = () => {
  const made = asked.map(a => new Content('deferred').createDeferred(ItemCatalog.canon, a.id, a.context, a.id));
  return new CreatureStore(ItemCatalog.canon).with(ItemCatalog.canon, made.map(m => m.creature), undefined,
    new Map(made.flatMap(m => m.persona ? [[m.creature.id, m.persona] as const] : [])));
};
const order = (s: CreatureStore, ids: string[]) => ids.map(id => s.get(id));

describe('a person\'s persona drawn on first read', () => {
  it('is the person made at once, whether read first or last', () => {
    const at = eager(), store = deferred();
    expect(store.undrawn('smith')).toBe(true);
    expect(store.undrawn('wolf')).toBe(false);
    expect(Persona.valid(at[0]!.persona)).toBe(true);
    const first = order(deferred(), ['smith', 'carter', 'wolf']), last = order(deferred(), ['wolf', 'carter', 'smith']);
    const byId = (cs: { id: string }[]) => Object.fromEntries(cs.map(c => [c.id, JSON.stringify(c)]));
    const kept = new CreatureStore(ItemCatalog.canon, at);
    expect(byId(first)).toEqual(byId(order(kept, ['smith', 'carter', 'wolf'])));
    expect(byId(last)).toEqual(byId(first));
    // A save keeps every one drawn, its keys where they lie.
    expect(JSON.stringify(store.snapshot)).toBe(JSON.stringify(kept.snapshot));
    expect(store.undrawn('carter')).toBe(false);
  });
  it('is not drawn by reading who is where (live), nor by projecting them, and a save draws it', () => {
    const store = deferred();
    expect(store.live.find(c => c.id === 'smith')!.persona).toBeUndefined();
    expect(store.bare('smith').persona).toBeUndefined();
    expect(store.undrawn('smith')).toBe(true);
    expect(store.settled.every(c => c.raceId === 'wolf' || Persona.valid(c.persona))).toBe(true);
  });
  it('is each campaign\'s own: a copy draws its own, and the other is untouched', () => {
    const store = deferred(), copy = store.copied();
    const drawn = copy.get('smith').persona;
    expect(store.undrawn('smith')).toBe(true);
    expect(copy.undrawn('smith')).toBe(false);
    expect(store.get('smith').persona).toBe(drawn);
    expect(copy.peek('carter')).not.toBe(store.peek('carter'));
  });
});
