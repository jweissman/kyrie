import type { ArenaAbility, Module } from 'kyr-lang';
import { CreatureFacts } from './creature-facts';
import type { CampaignActor } from './definition';
import type { Creature } from '../creature';
import type { ItemCatalog } from '../item-catalog';

// What a module joined to the world's (an installation) changes of what a creature's projection reads of the module
// (CreatureFacts.declared, and the temperaments' words), and so whose facts it can change (OR-5060, OR-4970): a
// crossing into the country beyond had projected every actor of the world again at each of its installs (590 actors,
// some 210 ms each, eight times over), and a created life's Play every actor again at its last, for a module changed
// had been taken as everything changed. What a projection reads of the facts the installation writes is found as
// before, by what differs (Projection); this is the rest, read off the two modules' declarations:
//   - everyone, where it changes a relation or measure the projection writes or reads, an ability or a capability
//     (which anyone's could turn on), a kind used up that relieves whoever takes it, or the words a temperament is
//     spoken in;
//   - the company, where it adds a kind (what the company could wield);
//   - one a kind it adds would do good, used up on them (a healing draught, for one who is hurt: see relieves);
//   - one whose things, calling, people or binding to the world it declares otherwise.
// Its own newcomers are projected anyway, never having been.
export interface Joined {
  all: boolean; company: boolean; remedies: ArenaAbility[]; items: Set<string>; callings: Set<string>;
  ancestries: Set<string>; references: Set<string>;
}
export class Redeclared {
  static between(was: Module, is: Module, catalog: ItemCatalog): Joined {
    const a = CreatureFacts.declared(was), b = CreatureFacts.declared(is);
    const kinds = this.added(a.kinds.map(k => k.id), b.kinds.map(k => k.id));
    const relief = (kinds ?? []).flatMap(k => CreatureFacts.relief(catalog, k) ?? []);
    const all = CreatureFacts.reads.some(n => a.has.has(n) !== b.has.has(n) || a.measures.has(n) !== b.measures.has(n))
      || !this.same(a.abilityIds, b.abilityIds)
      || !this.sameList(a.capabilities.map(c => c.id), b.capabilities.map(c => c.id))
      || !kinds || relief.some(r => !CreatureFacts.remedy(r))
      || this.changed(CreatureFacts.words(was), CreatureFacts.words(is)).size > 0;
    return { all, company: !!kinds?.length, remedies: relief, items: this.differ(a.itemIds, b.itemIds),
      callings: this.changed(a.callings, b.callings), ancestries: this.changed(a.ancestries, b.ancestries),
      references: this.changed(a.references, b.references) };
  }
  // Whether an actor's facts read what the installation declares otherwise (see between).
  static reads(joined: Joined, actor: CampaignActor, members: readonly Creature[]): boolean {
    return (joined.company && !!actor.player) || members.some(c => joined.references.has(c.id)
      || (!!c.classId && joined.callings.has(c.classId)) || joined.ancestries.has(c.raceId)
      || (!!joined.items.size && (c.state.inventory ?? []).some(i => joined.items.has(i.id)))
      || joined.remedies.some(r => CreatureFacts.helps(r, c)));
  }
  // The kinds added after those there were, or undefined where those there were are not all still there in order.
  private static added(was: string[], is: string[]): string[] | undefined {
    return was.every((k, i) => is[i] === k) ? is.slice(was.length) : undefined;
  }
  private static same(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
    return a.size === b.size && [...a].every(x => b.has(x));
  }
  private static sameList(a: string[], b: string[]): boolean {
    return a.length === b.length && a.every((x, i) => b[i] === x);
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
