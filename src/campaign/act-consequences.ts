import { ModuleWriter, ObservationText, type Change, type World } from 'kyr-lang';
import type { CombatEvent } from '../model';

// What an act did to the company, typed, from its committed change set (OR-8131; the owner, 9 December: "we can't tell
// the consequences or outcome of an action very clearly"): read off the world's writes as the act was committed
// (World.changesSince), never off its words. A thing come into the company or gone out of it (ownedItem of one of its
// members; one passed between two of them is neither), what it holds of a kind changed (quantity: coin and goods), and
// someone come into it or gone (memberOf the company). The narration tells them (ToldConsequences); the census holds
// that none goes untold (scripts/continuity-census.ts). name: as the world calls it now (or, of what has gone, as it
// did); owner: the member's, the same.
export type ActConsequence =
  | { kind: 'gained' | 'lost'; item: string; name: string; by: string; owner: string }
  | { kind: 'quantity'; of: string; name: string; delta: number }
  | { kind: 'joined' | 'parted'; who: string; name: string }
  | { kind: 'opened'; way: string; name: string };
export class ActConsequences {
  static of(company: string | undefined, before: World, after: World): ActConsequence[] {
    if (!company) { return []; }
    const changes = after.changesSince(before), members = this.members(company, before, after);
    return [...this.things(changes, members, before, after), ...this.held(changes, members, before, after),
      ...this.people(changes, company, before, after), ...this.opened(changes, company, before, after)];
  }
  // As the committed event carries them: none, where the act did nothing to the company.
  static on(company: string | undefined, before: World, after: World): { consequences?: ActConsequence[] } {
    const consequences = this.of(company, before, after);
    return consequences.length ? { consequences } : {};
  }
  // A thing taken by a resolution's gain (Items.take) is told by that event's own line: none is told twice.
  static untold(consequences: readonly ActConsequence[], events: readonly CombatEvent[]): ActConsequence[] {
    const told = new Set(events.flatMap(e => e.type === 'gain' && e.item ? [e.item] : []));
    return consequences.filter(c => c.kind !== 'gained' || !told.has(c.item));
  }
  private static members(company: string, before: World, after: World): Set<string> {
    return new Set([company, ...this.of_(before, company), ...this.of_(after, company)]);
  }
  private static of_(w: World, company: string): string[] {
    return w.relates('memberOf') ? w.related('memberOf').filter(r => r.args[1] === company).map(r => r.args[0]!) : [];
  }
  private static owned(changes: readonly Change[], kind: 'assert' | 'retract',
    members: Set<string>): Map<string, string> {
    return new Map(changes.filter(c => c.kind === kind && c.call.name === 'ownedItem' && members.has(c.call.args[1]!))
      .map(c => [c.call.args[0]!, c.call.args[1]!]));
  }
  private static things(changes: readonly Change[], members: Set<string>, before: World,
    after: World): ActConsequence[] {
    const came = this.owned(changes, 'assert', members), went = this.owned(changes, 'retract', members);
    return [...[...came].filter(([item]) => !went.has(item)).map(([item, by]) => ({ kind: 'gained' as const, item,
      name: ObservationText.label(after, item), by, owner: ObservationText.label(after, by) })),
    ...[...went].filter(([item]) => !came.has(item)).map(([item, by]) => ({ kind: 'lost' as const, item,
      name: ObservationText.label(before, item), by, owner: ObservationText.label(before, by) }))];
  }
  private static held(changes: readonly Change[], members: Set<string>, before: World,
    after: World): ActConsequence[] {
    const by = new Map<string, number>();
    for (const c of changes) {
      if (c.kind !== 'set' || c.call.name !== 'quantity' || !members.has(c.call.args[0]!)) { continue; }
      const of = c.call.args[1]!, delta = after.number(c.call) - before.number(c.call);
      by.set(of, (by.get(of) ?? 0) + delta);
    }
    return [...by].filter(([, delta]) => delta !== 0).map(([of, delta]) => ({ kind: 'quantity' as const, of, delta,
      name: ObservationText.label(after, of) }));
  }
  // A way the company could not pass before and can now (passable), of those whose state, or a thing's on it (what
  // bars it), the act changed: the rope dropped, the web cut, the door unbolted.
  private static opened(changes: readonly Change[], company: string, before: World, after: World): ActConsequence[] {
    const changed = new Set(changes.filter(c => c.call.name === 'state').map(c => c.call.args[0]!));
    if (!changed.size || !after.module.queries.some(q => q.name === 'passable')) { return []; }
    const on = new Set(after.relates('on') ? after.related('on').filter(r => changed.has(r.args[0]!))
      .map(r => r.args[1]!) : []);
    const ways = new Set(after.module.entities.filter(e => e.type === 'passage').map(e => e.id));
    return [...new Set([...changed, ...on])].filter(way => ways.has(way)
      && !this.passable(before, way, company) && this.passable(after, way, company))
      .map(way => ({ kind: 'opened' as const, way, name: ObservationText.label(after, way) }));
  }
  private static passable(w: World, way: string, company: string): boolean {
    return w.test(ModuleWriter.call('passable', way, company));
  }
  private static moved(changes: readonly Change[], kind: 'assert' | 'retract', company: string): string[] {
    return changes.filter(c => c.kind === kind && c.call.name === 'memberOf' && c.call.args[1] === company)
      .map(c => c.call.args[0]!);
  }
  private static people(changes: readonly Change[], company: string, before: World, after: World): ActConsequence[] {
    return [...this.moved(changes, 'assert', company).map(who => ({ kind: 'joined' as const, who,
      name: ObservationText.label(after, who) })),
    ...this.moved(changes, 'retract', company).map(who => ({ kind: 'parted' as const, who,
      name: ObservationText.label(before, who) }))];
  }
}
