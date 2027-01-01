import { describe, expect, it } from 'bun:test';
import { ModuleWriter, World, type Change } from 'kyr-lang';
import { CreatureDeclared } from '../../src/campaign/creature-declared';
import { CreatureFacts } from '../../src/campaign/creature-facts';
import { Body } from '../../src/campaign/creature-sources/body';
import type { Band, BandSource, BodySource, Source } from '../../src/campaign/creature-sources/source';
import type { Creature } from '../../src/creature';
import { Projection } from '../../src/campaign/projection';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { Tiny } from '../support/tiny';

// Each source says what it writes, and what of a creature and of the world it reads (Source): watched at its work
// on a company of four callings, one of them hurt, so that what it says stays so for whoever adds the next (DR-704).
class Watched {
  readonly fields = new Set<string>();
  readonly asked = new Set<string>();
  creature(c: Creature): Creature {
    return this.seen({ ...c, state: this.seen(c.state), base: this.seen(c.base) }, ['state', 'base', 'id', 'name']);
  }
  // The world, keeping what relations and measures it is asked of.
  world(of: World): World {
    const { asked } = this;
    return new Proxy(of, { get(from, key) {
      const own = Reflect.get(from, key, from) as unknown;
      if (typeof own !== 'function') { return own; }
      return (...args: unknown[]) => {
        const [first] = args, name = typeof first !== 'string' ? (first as { name?: string })?.name
          : first.startsWith('[') ? (JSON.parse(first) as string[])[0] : first;
        if (name) { asked.add(name); }
        return (own as (...a: unknown[]) => unknown).apply(from, args);
      };
    } });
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
// The shared rules that declare what the sources write.
const rules = ['belongings', 'inhabitants', 'care', 'station', 'canon'];
describe('the sources of the creatures\' facts', () => {
  it('each write, and read, no more than they say', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room. Company party "You" of 4 at yard.
      Person rats "the rats" at yard { Role "rats". Species rat. Numbers 2. Temperament wary. }`,
    { party, horizon: rules, unread: true });
    const { save } = t.session.checkpoint(), catalog = ItemCatalog.of(save.module.catalog);
    save.creatures[0]!.state.hp = 1; save.creatures[0]!.state.experience = 900;
    save.creatures[1]!.state.advances = { qualities: 2, spells: 1, feats: 1, perks: 1 };
    const world = new World(save.module, save.state.world), store = new CreatureStore(catalog, save.creatures);
    const other: Record<string, string[]> = {};
    for (const source of CreatureFacts.sources as readonly (Source & Partial<BandSource & BodySource>)[]) {
      const told = new Watched(), scope = { ...CreatureDeclared.of(world.module), world: told.world(world), catalog };
      const wrote = new Set<string>();
      for (const actor of save.definition!.actors) {
        const members = actor.members.map(id => told.creature(store.peek(id)));
        const band: Band = { actor, members, joined: [], scope };
        for (const c of [...source.of?.(band) ?? [], ...members.flatMap(m => source.each?.(new Body(m, band)) ?? [])]) {
          wrote.add(c.call.name);
        }
      }
      const known = [...source.writes, ...source.corrects ?? []];
      const met = [...known, ...source.world ?? [], ...source.again === 'place' ? ['at', 'been'] : []];
      const unsaid = [...[...wrote].filter(w => !known.includes(w)).map(w => `writes ${w}`),
        ...[...told.asked].filter(a => !met.includes(a)).map(a => `reads ${a} of the world`),
        ...[...told.fields].filter(f => !source.creature.includes(f) && !(source.creature.includes('state')
          && f in save.creatures[1]!.state)).map(f => `reads ${f} of them`)];
      if (unsaid.length) { other[source.constructor.name] = unsaid; }
    }
    expect(other).toEqual({});
  });
  // A card that binds its holder withholds a skill (data/rules/arcana.kyr), and a commoner comes to be called a hero
  // (data/standing): neither fact was among those a band is read again for, so that the skill was had, and the old
  // station went on being spoken of, until something else of them changed (OR-14225).
  it('are asked again where the world withholds a skill, or a company\'s station is another', async () => {
    const t = await Tiny.start('Place yard "the yard" is room. Company party "You" of 4 at yard.',
      { party, horizon: rules, unread: true });
    const { save } = t.session.checkpoint(), { actors } = save.definition!, read = new Projection();
    const store = new CreatureStore(ItemCatalog.of(save.module.catalog), save.creatures);
    const at = read.refresh(new World(save.module, save.state.world), actors, store);
    const held = at.related('capable', 'party').map(r => r.args[1]!);
    const [skill] = held, withheld: Change = { kind: 'assert', call: ModuleWriter.call('renounced', 'party', skill!) };
    const after = read.refresh(at.apply([withheld]), actors, store);
    expect(after.related('capable', 'party').map(r => r.args[1]!)).toEqual(held.filter(h => h !== skill));
    expect(CreatureFacts.reads).toContain('stationOf');
  });
  it('write each relation once, one source to each', () => {
    const written = CreatureFacts.sources.flatMap(s => [...s.writes]);
    expect(written.filter((w, i) => written.indexOf(w) !== i)).toEqual([]);
  });
});
