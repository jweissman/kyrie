import { describe, expect, it } from 'bun:test';
import { World } from 'kyr-lang';
import { CreatureDeclared } from '../../src/campaign/creature-declared';
import { CreatureFacts } from '../../src/campaign/creature-facts';
import { Body } from '../../src/campaign/creature-sources/body';
import type { Band, BandSource, BodySource, Source } from '../../src/campaign/creature-sources/source';
import type { Creature } from '../../src/creature';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { Tiny } from '../support/tiny';

// Each source says what it writes and what of a creature it reads (Source): watched at its work on a company of
// four callings, one of them hurt, so that what it says stays so for whoever adds the next (DR-704).
class Watched {
  readonly fields = new Set<string>();
  creature(c: Creature): Creature {
    return this.seen({ ...c, state: this.seen(c.state), base: this.seen(c.base) }, ['state', 'base', 'id', 'name']);
  }
  private seen<T extends object>(of: T, plain: readonly string[] = []): T {
    const { fields } = this;
    return new Proxy(of, { get(from, key) {
      if (typeof key === 'string' && !plain.includes(key)) { fields.add(key); }
      return Reflect.get(from, key) as unknown;
    } });
  }
}
const party = [['Ama', 'human', 'warrior'], ['Odo', 'elf', 'mage'], ['Wen', 'human', 'cleric'], ['Kit', 'catfolk', 'thief']]
  .map(([name, raceId, classId]) => ({ name: name!, raceId: raceId!, classId: classId!, level: 3 }));
describe('the sources of the creatures\' facts', () => {
  it('each write, and read, no more than they say', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room. Company party "You" of 4 at yard.
      Person rats "the rats" at yard { Role "rats". Species rat. Numbers 2. Temperament wary. }`, { party });
    const { save } = t.session.checkpoint(), catalog = ItemCatalog.of(save.module.catalog);
    save.creatures[0]!.state.hp = 1; save.creatures[0]!.state.experience = 900;
    save.creatures[1]!.state.advances = { qualities: 2, spells: 1, feats: 1, perks: 1 };
    const world = new World(save.module, save.state.world), store = new CreatureStore(catalog, save.creatures);
    const other: Record<string, string[]> = {};
    for (const source of CreatureFacts.sources as readonly (Source & Partial<BandSource & BodySource>)[]) {
      const told = new Watched(), scope = { ...CreatureDeclared.of(world.module), world, catalog };
      const wrote = new Set<string>();
      for (const actor of save.definition!.actors) {
        const members = actor.members.map(id => told.creature(store.peek(id)));
        const band: Band = { actor, members, joined: [], scope };
        for (const c of [...source.of?.(band) ?? [], ...members.flatMap(m => source.each?.(new Body(m, band)) ?? [])]) {
          wrote.add(c.call.name);
        }
      }
      const known = [...source.writes, ...source.corrects ?? []];
      const unsaid = [...[...wrote].filter(w => !known.includes(w)).map(w => `writes ${w}`),
        ...[...told.fields].filter(f => !source.creature.includes(f) && !(source.creature.includes('state')
          && f in save.creatures[1]!.state)).map(f => `reads ${f} of them`)];
      if (unsaid.length) { other[source.constructor.name] = unsaid; }
    }
    expect(other).toEqual({});
  });
  it('write each relation once, one source to each', () => {
    const written = CreatureFacts.sources.flatMap(s => [...s.writes]);
    expect(written.filter((w, i) => written.indexOf(w) !== i)).toEqual([]);
  });
});
