import { ModuleWriter, ObservationText, type Change, type Module, type Operator, type World } from 'kyr-lang';
import type { CombatEvent } from '../model';

// What an act did to the company, typed, from its committed change set and its events (OR-8131, OR-5203; the owner, 9
// December: "we can't tell the consequences or outcome of an action very clearly"; the critical path review of 9
// December: one spine, committed event, typed consequences, relevance, narration, every client). The one vocabulary of
// what came of an act, defined here once:
// - acquired, spent: a thing come into the company or gone out of it (ownedItem of a member; one passed between two of
//   them is neither), or what it holds of a kind (quantity: coin and goods) risen or fallen, by so much;
// - joined, parted: someone come into the company or gone (memberOf);
// - condition: a condition come on one of the company, or gone (a status, its end; weariness);
// - opened: a way the company could not pass before and can now;
// - learned: something the company knows now (knows), or a spell or art one of them has (learned);
// - moved: the company come somewhere (at);
// - fight-ended: a fight over, and how (its end event).
// Each carries how it is told (handled, see ConsequencePolicy): told by the engine's sentence after the act's own
// (ToldConsequences), or covered by a line that tells it already (the fall, the end, the arrival, "learns", a
// condition's words, the act's own words naming the thing, what is seen of a way opened). The census holds that
// nothing told goes untold (scripts/continuity-census.ts). name: as the world calls it now (or, of what has gone, as it
// did); owner: the member's, the same; left: what the company holds of a count after it.
export type Handling = 'told' | 'covered';
export type ActConsequence = (
  | { kind: 'acquired' | 'spent'; item: string; name: string; by: string; owner: string }
  | { kind: 'acquired' | 'spent'; of: string; name: string; quantity: number; left: number }
  | { kind: 'joined' | 'parted'; who: string; name: string }
  | { kind: 'opened'; way: string; name: string; through?: string[] }
  | { kind: 'condition'; who: string; condition: string; gained: boolean }
  | { kind: 'learned'; who: string; what: string }
  | { kind: 'moved'; to: string }
  | { kind: 'fight-ended'; outcome: string }) & { handled: Handling };
export type ActConsequenceKind = ActConsequence['kind'];
export type Thing = Extract<ActConsequence, { item: string }>;
export type Held = Extract<ActConsequence, { of: string }>;
// What of the act is read beside its writes: its events, and the things its own words name (said).
export interface Act { combat?: readonly CombatEvent[]; said?: readonly string[] }
export class ActConsequences {
  static of(company: string | undefined, before: World, after: World, act: Act = {}): ActConsequence[] {
    if (!company) { return []; }
    const changes = after.changesSince(before), members = this.members(company, before, after);
    const combat = act.combat ?? [], said = new Set(act.said ?? []);
    return [...this.things(changes, members, before, after).map(c => 'item' in c && said.has(c.item)
      ? { ...c, handled: 'covered' as const } : c), ...this.counted(changes, members, before, after),
      ...this.people(changes, company, before, after), ...this.opened(changes, company, before, after),
      ...this.conditions(changes, members, combat), ...this.learned(changes, members),
      ...this.moved(changes, company), ...this.ended(combat)];
  }
  // As the committed event carries them: none, where the act did nothing to the company.
  static on(company: string | undefined, before: World, after: World,
    act: Act = {}): { consequences?: ActConsequence[] } {
    const consequences = this.of(company, before, after, act);
    return consequences.length ? { consequences } : {};
  }
  // What is the engine's to tell: those told (not covered), less a thing taken by a resolution's gain (Items.take),
  // told by that event's own line: none is told twice.
  static untold(consequences: readonly ActConsequence[], events: readonly CombatEvent[]): ActConsequence[] {
    const told = new Set(events.flatMap(e => e.type === 'gain' && e.item ? [e.item] : []));
    return consequences.filter(c => c.handled === 'told' && !(c.kind === 'acquired' && 'item' in c
      && told.has(c.item)));
  }
  // What the act's own words name ("{spent} is used up."), by the entities its Result (or Otherwise, or the words told
  // in their place) refers to: a thing of these that comes or goes is covered by the author's sentence.
  static said(action: Operator, success: boolean): string[] {
    const texts = [success ? action.report : action.otherwise, ...(action.told ?? []).filter(t => !t.failed === success)
      .map(t => t.text)];
    return texts.flatMap(t => t ? ObservationText.names(t) : []);
  }
  // A way opened that the company saw open, by what is seen of it or of what barred it as it is now (an observation
  // about either, perceived as the act was told: "Where the arch was bricked there is a doorway"), is covered by those
  // words. Read as the act's perceptions are settled, and set on it (Campaign.execute).
  static perceived<P extends { id: string }>(event: { consequences?: ActConsequence[]; perceptions?: P[] },
    perceptions: P[] | undefined, module: Module): void {
    if (!perceptions) { return; }
    event.perceptions = perceptions;
    const ids = new Set(perceptions.map(p => p.id.split('@')[0]!));
    const about = new Set((module.observations ?? []).filter(o => ids.has(o.id) && o.about).map(o => o.about!));
    if (!about.size || !event.consequences) { return; }
    event.consequences = event.consequences.map(c => c.kind === 'opened' && [c.way, ...c.through ?? []]
      .some(x => about.has(x)) ? { ...c, handled: 'covered' as const } : c);
  }
  static thing(this: void, c: ActConsequence): c is Thing { return 'item' in c; }
  static held(this: void, c: ActConsequence): c is Held { return 'of' in c; }
  private static members(company: string, before: World, after: World): Set<string> {
    return new Set([company, ...this.member(before, company), ...this.member(after, company)]);
  }
  private static member(w: World, company: string): string[] {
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
    return [...[...came].filter(([item]) => !went.has(item)).map(([item, by]) => ({ kind: 'acquired' as const, item,
      name: ObservationText.label(after, item), by, owner: ObservationText.label(after, by), handled: 'told' as const })),
    ...[...went].filter(([item]) => !came.has(item)).map(([item, by]) => ({ kind: 'spent' as const, item,
      name: ObservationText.label(before, item), by, owner: ObservationText.label(before, by),
      handled: 'told' as const }))];
  }
  private static counted(changes: readonly Change[], members: Set<string>, before: World,
    after: World): ActConsequence[] {
    const by = new Map<string, number>();
    for (const c of changes) {
      if (c.kind !== 'set' || c.call.name !== 'quantity' || !members.has(c.call.args[0]!)) { continue; }
      const of = c.call.args[1]!, delta = after.number(c.call) - before.number(c.call);
      by.set(of, (by.get(of) ?? 0) + delta);
    }
    // left: what the company holds of it now, all of its members together.
    return [...by].filter(([, delta]) => delta !== 0).map(([of, delta]) => ({
      kind: delta > 0 ? 'acquired' as const : 'spent' as const, of, quantity: Math.abs(delta),
      left: [...members].reduce((n, m) => n + after.number(ModuleWriter.call('quantity', m, of)), 0),
      name: ObservationText.label(after, of), handled: 'told' as const }));
  }
  // A way the company could not pass before and can now (passable), of those whose state, or a thing's on it (what
  // bars it), the act changed: the rope dropped, the web cut, the door unbolted. Only a way from where the company is
  // (connects): one opened elsewhere as time passed is nothing to it here.
  private static opened(changes: readonly Change[], company: string, before: World, after: World): ActConsequence[] {
    const changed = new Set(changes.filter(c => c.call.name === 'state').map(c => c.call.args[0]!));
    if (!changed.size || !after.module.queries.some(q => q.name === 'passable')) { return []; }
    const on = after.relates('on') ? after.related('on').filter(r => changed.has(r.args[0]!)) : [];
    const here = after.one('at', company), ways = new Set(here && after.relates('connects') ? after.related('connects')
      .filter(r => r.args[1] === here).map(r => r.args[0]!) : []);
    return [...new Set([...changed, ...on.map(r => r.args[1]!)])].filter(way => ways.has(way)
      && !this.passable(before, way, company) && this.passable(after, way, company)).map(way => {
      const through = on.filter(r => r.args[1] === way).map(r => r.args[0]!);
      return { kind: 'opened' as const, way, name: ObservationText.label(after, way),
        ...through.length ? { through } : {}, handled: 'told' as const };
    });
  }
  private static passable(w: World, way: string, company: string): boolean {
    return w.test(ModuleWriter.call('passable', way, company));
  }
  private static came(changes: readonly Change[], kind: 'assert' | 'retract', name: string,
    of?: ReadonlySet<string>): Change[] {
    return changes.filter(c => c.kind === kind && c.call.name === name && (!of || of.has(c.call.args[0]!)));
  }
  private static people(changes: readonly Change[], company: string, before: World, after: World): ActConsequence[] {
    return [...this.came(changes, 'assert', 'memberOf').filter(c => c.call.args[1] === company).map(c => ({
      kind: 'joined' as const, who: c.call.args[0]!, name: ObservationText.label(after, c.call.args[0]!),
      handled: 'told' as const })),
    ...this.came(changes, 'retract', 'memberOf').filter(c => c.call.args[1] === company).map(c => ({
      kind: 'parted' as const,
      who: c.call.args[0]!, name: ObservationText.label(before, c.call.args[0]!), handled: 'told' as const }))];
  }
  // A condition come on one of the company or gone, by its event (a status, its removal, its end) or the world's
  // (weary): covered by its own line, which says it (CombatPresenter: "Wenna gains poisoned …"; the narrator's
  // weariness).
  private static conditions(changes: readonly Change[], members: Set<string>,
    combat: readonly CombatEvent[]): ActConsequence[] {
    return [...combat.flatMap(e => (e.type === 'status' || e.type === 'remove' || e.type === 'expire')
      && members.has(e.target) ? [{ kind: 'condition' as const, who: e.target, condition: e.detail,
        gained: e.type === 'status', handled: 'covered' as const }] : []),
    ...(['assert', 'retract'] as const).flatMap(k => this.came(changes, k, 'weary', members).map(c => ({
      kind: 'condition' as const, who: c.call.args[0]!, condition: 'weary', gained: k === 'assert',
      handled: 'covered' as const })))];
  }
  // Something come to be known (the journal's, noted) or a spell or art had (its line: "learns").
  private static learned(changes: readonly Change[], members: Set<string>): ActConsequence[] {
    return [...this.came(changes, 'assert', 'knows', members), ...this.came(changes, 'assert', 'learned', members)]
      .map(c => ({ kind: 'learned' as const, who: c.call.args[0]!, what: c.call.args[1]!,
        handled: 'covered' as const }));
  }
  // The company come somewhere: covered by the place it comes to (the arrival's own telling).
  private static moved(changes: readonly Change[], company: string): ActConsequence[] {
    return this.came(changes, 'assert', 'at', new Set([company]))
      .map(c => ({ kind: 'moved' as const, to: c.call.args[1]!, handled: 'covered' as const }));
  }
  // A fight over: covered by its end, the fight's own line (LineMoments: concluded).
  private static ended(combat: readonly CombatEvent[]): ActConsequence[] {
    return combat.flatMap(e => e.type === 'end' ? [{ kind: 'fight-ended' as const, outcome: e.outcome,
      handled: 'covered' as const }] : []);
  }
}
