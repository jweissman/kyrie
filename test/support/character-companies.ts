import { World } from 'kyr-lang';
import companies from '../../data/campaigns/companies.json';
import { EngineHost } from '../../web/engine/engine-host';
import { PlaySession } from '../../src/session/play-session';
import { CreatureFacts } from '../../src/campaign/creature-facts';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';

// Companies of one, three and five for the character's page (the owner, 4 December: OR-7412), each a new life in s0 as
// the engine host begins it, kept as a save the page takes up (kyrieMono.resume): one at the first level, whole; three
// at the second, two of them hurt and held by conditions; five at act II (the fourth level, the figures earned), the
// last of them known by an old master's painting, as one met in it and joined is (a half-length, its face high in it:
// Likeness.portrait's focus). Every playable people and calling has a portrait of its own, so none is drawn by an
// initial. The members are the ready companies' own.
type Member = { name: string; raceId: string; classId: string; backgroundId?: string; level?: number };
export interface CharacterCompany { id: string; caption: string; members: Member[]; hurt?: boolean;
  painted?: Record<string, string> }
export class CharacterCompanies {
  static readonly pool: Member[] = (companies as { companies: { members: Member[] }[] }).companies
    .flatMap(c => c.members);
  static readonly all: CharacterCompany[] = [
    { id: 'one', caption: 'a company of one, first level, whole', members: CharacterCompanies.pool.slice(0, 1) },
    { id: 'three', caption: 'a company of three, second level, hurt and held', hurt: true,
      members: CharacterCompanies.pool.slice(3, 6).map(m => ({ ...m, level: 2 })) },
    { id: 'five', caption: 'a company of five at act II (fourth level): the figures earned, one by an old master\'s painting',
      members: CharacterCompanies.pool.slice(6, 11).map(m => ({ ...m, level: 4 })),
      painted: { [CharacterCompanies.pool[10]!.name]: 'adventurer' } }];
  private static kept = new Map<string, Promise<string>>();
  static save(company: CharacterCompany): Promise<string> {
    const had = CharacterCompanies.kept.get(company.id);
    if (had) { return had; }
    const made = CharacterCompanies.made(company);
    CharacterCompanies.kept.set(company.id, made);
    return made;
  }
  private static async made(company: CharacterCompany): Promise<string> {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'begin', campaign: 'world', seed: 's0', party: company.members });
    if (company.hurt || company.painted) {
      const held = host as unknown as { session: PlaySession }, kept = held.session.checkpoint(), save = kept.save;
      const laid = company.hurt ? [['poisoned', 'weary'], ['bleeding', 'fevered']] : [];
      save.creatures.filter(c => company.members.some(m => m.name === c.name)).forEach((c, i) => {
        const painting = company.painted?.[c.name];
        if (painting) { c.likeness = painting; }
        const on = laid[i] ?? [];
        if (!on.length) { return; }
        c.state.hp = Math.max(1, Math.floor(c.base.maxHp / 3));
        c.state.conditions = [...c.state.conditions, ...on.map(id => ({ id, remaining: 30, clock: 'world-time' as const }))];
      });
      save.state.world = CreatureFacts.project(new World(save.module, save.state.world), save.definition!.actors,
        new CreatureStore(ItemCatalog.of(save.module.catalog), save.creatures)).snapshot;
      held.session = PlaySession.resume(JSON.parse(JSON.stringify(kept)) as typeof kept);
    }
    return await host.handle({ kind: 'checkpoint' }) as string;
  }
}
