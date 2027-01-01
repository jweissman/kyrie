import type { ArenaAbility, Module, World } from 'kyr-lang';
import { CreatureDeclared } from './creature-declared';
import { CreatureFacts } from './creature-facts';
import { Relief } from './creature-sources/relief';
import { Skills } from './creature-sources/skills';
import type { CampaignActor } from './definition';
import type { Creature } from '../creature';
import type { ItemCatalog } from '../item-catalog';
import { PartyCapabilities } from '../rules/party-capabilities';
import { OutsideFight } from '../rules/outside-fight';
import { DeclaredJoined } from './declared-joined';
import { Tempers } from './tempers';
type Entity = Module['entities'][number];

// What a module joined to the world's (an installation) changes of what a creature's projection reads of the module
// (CreatureDeclared, and the temperaments' words), and so whose facts it can change (OR-5060, OR-4970): a
// crossing into the country beyond had projected every actor of the world again at each of its installs (590 actors,
// some 210 ms each, eight times over), and a created life's Play every actor again at its last, for a module changed
// had been taken as everything changed. What a projection reads of the facts the installation writes is found as
// before, by what differs (Projection); this is the rest, read off the two modules' declarations:
//   - everyone, where it changes a relation or measure the projection writes or reads or an ability (which anyone's
//     could turn on), takes away a capability or a kind, or changes the words a temperament is spoken in;
//   - the company, where it adds a kind (what the company could wield);
//   - one a kind it adds would do good, used up on them (a healing draught, for one who is hurt; a potion of barkskin,
//     for anyone), for what relieves them alone (see relieved);
//   - one who has, is granted, brings or could take up a capability it adds (the stars, for one who reads them);
//   - one whose things, calling, people or binding to the world it declares otherwise.
// Its own newcomers are projected anyway, never having been.
export interface Joined {
  all: boolean; company: boolean; remedies: ArenaAbility[]; capabilities: string[]; items: Set<string>;
  callings: Set<string>; ancestries: Set<string>; references: Set<string>;
}
// Where an actor stands, as its projection reads it (see the Capabilities source).
interface Standing { world: World; catalog: ItemCatalog; environment?: string }
export class Redeclared {
  static between(was: Module, is: Module, catalog: ItemCatalog): Joined {
    const a = CreatureDeclared.of(was), b = CreatureDeclared.of(is), carried = DeclaredJoined.added(a, b);
    // What is added, and whether anything is gone: in whatever order they are listed, which a fact written as it was
    // does not change. Of declarations carried from the others (DeclaredJoined), read off what the join added alone:
    // nothing is gone, and only what it adds can differ (a world's thousands of things and bindings compared whole at
    // each join, three times on a1's way to the tower).
    const kinds = carried ? this.fresh(carried, 'itemkind', a.kinds) : this.added(a.kinds.map(k => k.id), b.kinds.map(k => k.id));
    const capabilities = carried ? this.fresh(carried, 'capability', a.capabilities)
      : this.added(a.capabilities.map(c => c.id), b.capabilities.map(c => c.id));
    const relief = (kinds ?? []).flatMap(k => Relief.of(catalog, k) ?? []);
    const all = CreatureFacts.reads.some(n => a.has.has(n) !== b.has.has(n) || a.measures.has(n) !== b.measures.has(n))
      || !this.same(a.abilityIds, b.abilityIds) || !capabilities || !kinds
      || this.changed(Tempers.words(was, CreatureDeclared.afresh), Tempers.words(is, CreatureDeclared.afresh)).size > 0;
    return { all, company: !!kinds?.length, remedies: relief, capabilities: capabilities ?? [],
      items: carried ? new Set(carried.filter(e => e.type === 'item' && !a.itemIds.has(e.id)).map(e => e.id))
        : this.differ(a.itemIds, b.itemIds),
      callings: this.changed(a.callings, b.callings), ancestries: this.changed(a.ancestries, b.ancestries),
      references: carried ? new Set(carried.filter(e => e.creatureId && a.references.get(e.creatureId) !== e.id
        && b.references.get(e.creatureId) === e.id).map(e => e.creatureId!))
        : this.changed(a.references, b.references) };
  }
  // The ids of the entities of a type a join added that were not there before, in the order they are listed.
  private static fresh(added: readonly Entity[], type: string, was: readonly Entity[]): string[] {
    const ids = added.filter(e => e.type === type).map(e => e.id);
    if (!ids.length) { return []; }
    const before = new Set(was.map(e => e.id));
    return [...new Set(ids.filter(id => !before.has(id)))];
  }
  // Whether an actor's facts read what the installation declares otherwise (see between).
  static reads(joined: Joined, actor: CampaignActor, members: readonly Creature[], at: Standing): boolean {
    return this.others(joined, actor, members, at) || this.relieved(joined, members);
  }
  // Whether it reads the installation's declarations for anything but a remedy it adds (see relieved).
  static others(joined: Joined, actor: CampaignActor, members: readonly Creature[], at: Standing): boolean {
    return (joined.company && !!actor.player) || members.some(c => joined.references.has(c.id)
      || (!!c.classId && joined.callings.has(c.classId)) || joined.ancestries.has(c.raceId)
      || (!!joined.items.size && (c.state.inventory ?? []).some(i => joined.items.has(i.id))))
      || (!!joined.capabilities.length && this.capable(joined.capabilities, actor, members, at));
  }
  // Whether a remedy it adds would help one of them: of all their facts, only what relieves them (the
  // Relief source) reads it (OR-8418: an elixir of strength or a salve a company brings had read every actor of a kept
  // country again, 232 of its 315, for the one relation). One that is no remedy helps whoever takes it: a potion of
  // barkskin in a hoard over the march had every actor of the world read whole at the crossing, 699 of them.
  static relieved(joined: Joined, members: readonly Creature[]): boolean {
    return members.some(c => joined.remedies.some(r => !Relief.remedy(r) || OutsideFight.helps(r, c)));
  }
  // Whether it has, is granted, brings or could take up a capability added: else it is written of it as it was, not
  // capable (the Capabilities and Skills sources).
  private static capable(added: string[], actor: CampaignActor, members: readonly Creature[], at: Standing): boolean {
    const { world, catalog, environment } = at, placed = environment ? { environment } : {}, all = [...members];
    const granted = new Set(world.related('granted', actor.id).map(f => f.args[1]));
    return added.some(id => granted.has(id) || PartyCapabilities.has(catalog, id, all, placed)
      || members.some(c => PartyCapabilities.brings(catalog, id, c, placed)
        || Skills.among(catalog, c).includes(id)));
  }
  // What is listed now and was not, or undefined where something listed before is not now.
  private static added(was: string[], is: string[]): string[] | undefined {
    const now = new Set(is), before = new Set(was);
    return was.every(k => now.has(k)) ? is.filter(k => !before.has(k)) : undefined;
  }
  private static same(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
    return a.size === b.size && [...a].every(x => b.has(x));
  }
  private static differ(a: ReadonlySet<string>, b: ReadonlySet<string>): Set<string> {
    return new Set([...[...a].filter(x => !b.has(x)), ...[...b].filter(x => !a.has(x))]);
  }
  // The keys whose values differ between the two (a calling given another id, a creature bound to another).
  private static changed<V extends string | string[]>(a: ReadonlyMap<string, V>, b: ReadonlyMap<string, V>)
    : Set<string> {
    const out = new Set<string>();
    for (const [k, v] of b) { if (this.said(a.get(k)) !== this.said(v)) { out.add(k); } }
    for (const k of a.keys()) { if (!b.has(k)) { out.add(k); } }
    return out;
  }
  private static said(v: string | string[] | undefined): string | undefined {
    return Array.isArray(v) ? v.join('\u0000') : v;
  }
}
