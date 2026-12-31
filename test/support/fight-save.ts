import { EngineHost } from '../../web/engine/engine-host';
import { PlaySession } from '../../src/session/play-session';
import { DrawnWorld } from '../../src/composition/drawn-world';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { CreatureFacts } from '../../src/campaign/creature-facts';
import { Content } from '../../src/content';
import { Counted } from '../../src/counted';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import type { Member } from '../../src/creation/protocol';
import { ModuleWriter, World } from 'kyr-lang';

// The foes a fight is of: their kind, how many, and the level of each.
export interface Foes { kind: string; count: number; level: number }
type Save = ReturnType<PlaySession['checkpoint']>['save'];

// A fight of a stated shape, as the save a player opens (OR-4280): a new life in s0 of a company of one to five, put
// in the reference dungeon's hall of the bones with a band of one, three, five or six there, and whoever lives there
// gone; a candle lit there brings the band on at once. The owner's fight of 29 November (a thief and an elf ranger
// against three zombies) had run off the window's right edge; one warrior alone had fit. The first of the company has a
// candle to light: their own, as a life begun on the road into its first town carries one, or one given them, where
// their opening took it (the oubliette's lives come up with nothing: OR-8379).
// The band is made, and not looked for: one of the deep's that falls on whoever it sees, its members made afresh of the
// kind and number the case is for. Who lives in which room is drawn, and moves as the drawing does: the fixture had
// named three rooms' dwellers, and once the deep was peopled by level the first room had none (every fight against one
// threw) and the banshees' gallery held a lich, whom a warrior's blows bite.
export class FightSave {
  static readonly people = [{ name: 'Dunstan', raceId: 'human', classId: 'thief' },
    { name: 'Naivara', raceId: 'human', classId: 'ranger' }, { name: 'Hild', raceId: 'human', classId: 'cleric' },
    { name: 'Osric', raceId: 'human', classId: 'mage' }, { name: 'Merrin', raceId: 'human', classId: 'bard' }];
  // Bands by how many they are: a zombie, three banshees, five centipedes; six, banshees again (six centipedes had
  // felled a lone thief before the company's first turn, so that the fight was never drawn: OR-8672).
  static readonly bands: Record<number, Foes> = { 1: { kind: 'zombie', count: 1, level: 1 },
    3: { kind: 'banshee', count: 3, level: 1 }, 5: { kind: 'centipede', count: 5, level: 1 },
    6: { kind: 'banshee', count: 6, level: 1 } };
  private static kept = new Map<string, Promise<string>>();
  static async text(company: number, foes: number): Promise<string> {
    const key = `${company}x${foes}`;
    if (!FightSave.kept.has(key)) { FightSave.kept.set(key, FightSave.make(company, foes)); }
    return FightSave.kept.get(key)!;
  }
  // A candle for the first of the company, as the banshees' fight begins by lighting one: the one they carry, else one
  // given them, an item of the module as the riders' candles are, and of their kind. What to assert of the world is
  // returned.
  static candled(save: { module: { entities: { id: string; type?: string; name?: string }[] };
    creatures: { id: string; state: { inventory?: { id: string; definition: string }[] } }[] }, world: World) {
    const carrier = save.creatures.find(c => c.id === 'region__party_1')!, id = `${carrier.id}__candle`;
    if (carrier.state.inventory?.some(i => i.definition === 'candle')) { return []; }
    const like = save.module.entities.find(e => e.type === 'item' && /__candle$/.test(e.id))!;
    save.module.entities.push({ id, type: 'item', name: 'a candle' });
    carrier.state.inventory = [...carrier.state.inventory ?? [], { id, definition: 'candle' }];
    return [{ kind: 'assert' as const, call: ModuleWriter.call('itemKind', id, world.one('itemKind', like.id) ?? '') }];
  }
  private static make(company: number, foes: number): Promise<string> {
    const band = FightSave.bands[foes];
    if (!band) { throw new Error(`no band of ${foes} is stated`); }
    return FightSave.against(FightSave.people.slice(0, company), band);
  }
  // The save of a company in the hall of the bones, and the foes stated there with it.
  static async against(party: Member[], foes: Foes): Promise<string> {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'begin', campaign: 'world', seed: 's0', party });
    const held = host as unknown as { session: PlaySession }, kept = held.session.checkpoint(), save = kept.save;
    const room = 'region__s1_ud_halls_bone_hall', start = new World(save.module, save.state.world);
    const band = FightSave.band(save, start, foes), candle = FightSave.candled(save, start);
    const before = new World(save.module, save.state.world);
    const at = (id: string, place = before.one('at', id)) => ModuleWriter.call('at', id, place ?? '');
    const gone = save.definition!.actors.filter(a => a.id === band || before.one('at', a.id) === room);
    const world = before.apply([{ kind: 'assert', call: at('party', room) }, ...candle,
      ...gone.map(a => ({ kind: 'retract' as const, call: at(a.id) })), { kind: 'assert', call: at(band, room) }]);
    save.state.world = CreatureFacts.project(world, save.definition!.actors,
      new CreatureStore(ItemCatalog.of(save.module.catalog), save.creatures)).snapshot;
    held.session = DrawnWorld.again(PlaySession.resume(JSON.parse(JSON.stringify(kept)) as typeof kept),
      NodeBundleSource.shared);
    return await host.handle({ kind: 'checkpoint' }) as string;
  }
  // A band of the deep's that falls on whoever it sees (a savage one), no larger than is asked, made the foes stated:
  // each of its members made afresh of their kind, and as many more as they are to be. Its id is returned.
  private static band(save: Save, world: World, foes: Foes): string {
    const actor = save.definition!.actors.find(a => /_ud_\w+_dwellers$/.test(a.id) && a.members.length > 0
      && a.members.length <= foes.count && world.one('temperament', a.id) === 'temper_savage');
    if (!actor) { throw new Error(`no savage band of ${foes.count} or fewer in the deep to make ${foes.kind} of`); }
    const catalog = ItemCatalog.of(save.module.catalog), said = catalog.creature(foes.kind).name.toLowerCase();
    const entity = save.module.entities.find(e => e.creatureId === actor.members[0])!;
    for (let n = actor.members.length + 1; n <= foes.count; n++) {
      const id = `${actor.members[0]!}_made_${n}`;
      save.module.entities.push({ ...structuredClone(entity), id: `${entity.id}_made_${n}`, creatureId: id });
      actor.members.push(id); save.state.inhabitants[actor.id]?.push(id);
    }
    const name = (i: number) => foes.count > 1 ? `${catalog.creature(foes.kind).name} ${i + 1}` : `the ${said}`;
    const made = actor.members.map((id, i) => ({ ...new Content('fight-save').createCreature(catalog, id,
      { raceId: foes.kind, level: foes.level }), name: name(i) }));
    save.creatures = [...save.creatures.filter(c => !actor.members.includes(c.id)), ...made];
    for (const c of made) { save.module.entities.find(e => e.creatureId === c.id)!.name = c.name; }
    save.module.entities.find(e => e.id === actor.id)!.name = `the ${foes.count > 1 ? Counted.plural(said) : said}`;
    actor.called = said;
    return actor.id;
  }
}
