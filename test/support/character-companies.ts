import { World, ModuleWriter } from 'kyr-lang';
import companies from '../../data/campaigns/companies.json';
import { EngineHost } from '../../web/engine/engine-host';
import { PlaySession } from '../../src/session/play-session';
import { DrawnWorld } from '../../src/composition/drawn-world';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { CreatureFacts } from '../../src/campaign/creature-facts';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import type { Creature } from '../../src/creature';

// Companies of one, three and five for the character's page (the owner, 4 December: OR-7412), each a new life in s0 as
// the engine host begins it, kept as a save the page takes up (kyrieMono.resume): one at the first level, whole; three
// at the second, two of them hurt and held by conditions; five at act II (the fourth level, the figures earned), the
// last of them known by an old master's painting, as one met in it and joined is (a half-length, its face high in it:
// Likeness.portrait's focus). The five are human, as whoever can be hired in a drawn country is, each a sitter's
// figure; one of the three is of a people nobody has sat for (DR-487). The members are the ready companies' own.
type Member = { name: string; raceId: string; classId: string; backgroundId?: string; level?: number };
// What the first member carries, in place of what they set out with, where the company is given a kit (the character
// page's section C, slice 4): each thing by its kind, worn or not; and a flame borne, by its condition and what is
// left of it in ticks.
type Kit = { gear: [string, boolean][]; flame?: [string, number] };
export interface CharacterCompany { id: string; caption: string; members: Member[]; hurt?: boolean;
  painted?: Record<string, string>; carries?: Kit
  // So many developments each has still to spend.
  develops?: number }
export class CharacterCompanies {
  static readonly pool: Member[] = (companies as { companies: { members: Member[] }[] }).companies
    .flatMap(c => c.members);
  static readonly all: CharacterCompany[] = [
    // Armed, armoured and ringed, a card worn and one carried, a lantern and torches packed, and a torch lit in the
    // dark of the morning and put out in daylight, with half an hour left of it (OR-8008).
    { id: 'one', caption: 'a company of one, first level, whole, with a kit',
      members: CharacterCompanies.pool.slice(0, 1),
      carries: { gear: [['longsword', true], ['leather', true], ['ring_of_minor_protection', true],
        ['lesser_spring', true], ['the_fool', false], ['lantern', false], ['torch', false], ['torch', false], ['rope', false],
        ['waterskin', false], ['bedroll', false], ['shortbow', false]], flame: ['torchlit', 3] } },
    { id: 'three', caption: 'a company of three, second level, hurt and held', hurt: true,
      members: CharacterCompanies.pool.slice(3, 6).map(m => ({ ...m, level: 2 })) },
    { id: 'five', caption: 'a company of five at act II (fourth level): the figures earned, one by an old master\'s painting',
      members: CharacterCompanies.pool.slice(6, 11).map(m => ({ ...m, raceId: 'human', level: 4 })),
      develops: 1, painted: Object.fromEntries(['sitting-soldier', 'sitting-noblewoman', 'sitting-rogue',
        'sitting-reader', 'adventurer'].map((art, i) => [CharacterCompanies.pool[i + 6]!.name, art])) }];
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
    if (company.hurt || company.painted || company.carries || company.develops) {
      const held = host as unknown as { session: PlaySession }, kept = held.session.checkpoint(), save = kept.save;
      const laid = company.hurt ? [['poisoned', 'weary'], ['bleeding', 'fevered']] : [];
      save.creatures.filter(c => company.members.some(m => m.name === c.name)).forEach((c, i) => {
        const painting = company.painted?.[c.name];
        if (painting) { c.likeness = painting; }
        if (i === 0 && company.carries) { CharacterCompanies.kit(c, company.carries); }
        if (company.develops) { c.state.advances = { qualities: company.develops, spells: 0, perks: 0 }; }
        const on = laid[i] ?? [];
        if (!on.length) { return; }
        c.state.hp = Math.max(1, Math.floor(c.base.maxHp / 3));
        c.state.conditions = [...c.state.conditions, ...on.map(id => ({ id, remaining: 30, clock: 'world-time' as const }))];
      });
      let world = new World(save.module, save.state.world);
      const report = world.related('tellsOfFoe').find(f => f.args[1] === 'red_dragon');
      if (!report) { throw new Error('The innkeeper has no account of the red dragon.'); }
      world = world.apply([{ kind: 'assert', call: ModuleWriter.call('knows', held.session.campaign.playerActor!, report.args[0]!) }]);
      save.state.world = CreatureFacts.project(world, save.definition!.actors,
        new CreatureStore(ItemCatalog.of(save.module.catalog), save.creatures)).snapshot;
      held.session = DrawnWorld.again(PlaySession.resume(JSON.parse(JSON.stringify(kept)) as typeof kept),
      NodeBundleSource.shared);
    }
    return await host.handle({ kind: 'checkpoint' }) as string;
  }
  private static kit(c: Creature, kit: Kit) {
    c.state.inventory = kit.gear.map(([definition, equipped], n) =>
      ({ id: `${c.id}__kit_${n}`, definition, ...equipped ? { equipped } : {} }));
    if (kit.flame) { c.state.conditions = [...c.state.conditions, { id: kit.flame[0], remaining: kit.flame[1], clock: 'world-time' }]; }
  }
}
