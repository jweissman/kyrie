import { EngineHost } from '../../web/engine/engine-host';
import { PlaySession } from '../../src/session/play-session';
import { CreatureFacts } from '../../src/campaign/creature-facts';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { ModuleWriter, World } from 'kyr-lang';

// A fight of a stated shape, as the save a player opens (OR-4280): a new life in s0 of a company of one to four, put
// in the reference dungeon's hall of the bones with a band of one, three, five or six of its dwellers there, its keeper
// gone; a candle lit there brings the banshees on at once, and the others are attacked. The owner's fight of 29
// November (a thief and an elf ranger against three zombies) had run off the window's right edge; one warrior alone
// had fit.
export class FightSave {
  static readonly people = [{ name: 'Dunstan', raceId: 'human', classId: 'thief' },
    { name: 'Naivara', raceId: 'elf', classId: 'ranger' }, { name: 'Hild', raceId: 'dwarf', classId: 'cleric' },
    { name: 'Osric', raceId: 'human', classId: 'mage' }];
  // Bands by how many they are: the bone hall's keeper, the long gallery's banshees, the mourners' hall's centipedes
  // (five; six with one more of them, a copy of the last).
  static readonly bands: Record<number, string> = { 1: 'region__s1_ud_halls_bone_hall_dwellers',
    3: 'region__s1_ud_halls_gallery_dwellers', 5: 'region__s1_ud_halls_mourners_dwellers',
    6: 'region__s1_ud_halls_mourners_dwellers' };
  private static kept = new Map<string, Promise<string>>();
  static async text(company: number, foes: number): Promise<string> {
    const key = `${company}x${foes}`;
    if (!FightSave.kept.has(key)) { FightSave.kept.set(key, FightSave.make(company, foes)); }
    return FightSave.kept.get(key)!;
  }
  private static async make(company: number, foes: number): Promise<string> {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'begin', campaign: 'world', seed: 's0', party: FightSave.people.slice(0, company) });
    const held = host as unknown as { session: PlaySession }, kept = held.session.checkpoint(), save = kept.save;
    const halls = 'region__s1_ud_halls', room = `${halls}_bone_hall`, keeper = `${room}_dwellers`;
    const band = FightSave.bands[foes] ?? FightSave.bands[3]!;
    const actor = save.definition!.actors.find(a => a.id === band)!;
    for (let n = actor.members.length; n < foes; n++) {
      const last = save.creatures.find(c => c.id === actor.members.at(-1))!, id = `${last.id}_${n + 1}`;
      const name = last.name.replace(/\d+$/, String(n + 1));
      save.creatures.push({ ...structuredClone(last), id, name });
      const entity = save.module.entities.find(e => e.creatureId === last.id)!;
      save.module.entities.push({ ...structuredClone(entity), id: `${entity.id}_${n + 1}`, creatureId: id, name });
      actor.members.push(id); save.state.inhabitants[band]?.push(id);
    }
    const before = new World(save.module, save.state.world);
    const moved = band === keeper ? [] : [{ kind: 'retract' as const, call: ModuleWriter.call('at', keeper, room) },
      { kind: 'retract' as const, call: ModuleWriter.call('at', band, before.one('at', band) ?? '') },
      { kind: 'assert' as const, call: ModuleWriter.call('at', band, room) }];
    const world = before.apply([{ kind: 'assert', call: ModuleWriter.call('at', 'party', room) }, ...moved]);
    save.state.world = CreatureFacts.project(world, save.definition!.actors,
      new CreatureStore(ItemCatalog.of(save.module.catalog), save.creatures)).snapshot;
    held.session = PlaySession.resume(JSON.parse(JSON.stringify(kept)) as typeof kept);
    return await host.handle({ kind: 'checkpoint' }) as string;
  }
}
