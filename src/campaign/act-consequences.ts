import { ModuleWriter, ObservationText, type Change, type Module, type Operator, type World, type WorldDelta } from 'kyr-lang';
import type { CombatEvent } from '../model';
import { RegardConsequences } from './regard-consequences';
import { ToldWitness, type Witness } from './told-witness';

// What an act did to the company, typed, from its committed change set and its events (OR-8131, OR-5203; the owner, 9
// December: "we can't tell the consequences or outcome of an action very clearly"; the critical path review of 9
// December: one spine, committed event, typed consequences, relevance, narration, every client). The one vocabulary of
// what came of an act, defined here once:
// - acquired, spent: a thing come into the company or gone out of it (ownedItem of a member; one passed between two of
//   them is neither), or what it holds of a kind (quantity: coin and goods) risen or fallen, by so much;
// - joined, parted: someone come into the company or gone (travelsWith, the act's own write, of whoever joined it;
//   memberOf, of a member's body, where nothing of theirs travelling says it already);
// - condition: a condition come on one of the company, or gone: weariness and hunger, the company's, from the world;
//   the rest, a creature's (a torch's light, a fever), read as experience is (BodyConsequences);
// - opened: a way the company could not pass before and can now;
// - learned: something the company knows now (knows), or a spell or art one of them has (learned), by its typed
//   identity: told by the engine unless its lesson's line (a learn event, "Wenna learns Meteor Swarm.") or the act's
//   own words naming it say it already;
// - moved: the company come somewhere (at);
// - fight-ended: a fight over, and how (its end event);
// - experience, mana: one of the company's risen or fallen (amount, signed), and a level earned by it, not yet taken
//   (level-ready), or one taken (level): read from what the command changed of its creatures (BodyConsequences,
//   OR-10210), by its creature;
// - health: one of the company's hit points risen or fallen (amount, signed; left of most), read the same way
//   (OR-10271);
// - regard: how someone the company could see think it thinks of it now: their standing with it risen or fallen
//   (amount, signed), or their gratitude come or gone (RegardConsequences, OR-9681).
// Each carries how it is told (handled, see ConsequencePolicy): told by the engine's sentence after the act's own
// (ToldConsequences), or covered by a line that tells it already, which it names (witness, ToldWitness: the fight's
// record, the arrival, the act's own words naming the thing or the one who joins, a rule's that wrote it, what is seen
// of a way opened). The witness is checked as the command's result closes (CommandResult.close), and one the result
// does not hold leaves the engine to tell it: a cover is never a silence. The census holds that nothing told goes
// untold (scripts/continuity-census.ts). name: as the world calls it now (or, of what has gone, as it did); owner: the
// member's, the same; left: what the company holds of a count after it.
export type Handling = { handled: 'told' } | { handled: 'covered'; witness: Witness };
export type ActConsequence = (
  | { kind: 'acquired' | 'spent'; item: string; name: string; by: string; owner: string }
  | { kind: 'acquired' | 'spent'; of: string; name: string; quantity: number; left: number }
  | { kind: 'joined' | 'parted'; who: string; name: string }
  | { kind: 'opened'; way: string; name: string; through?: string[] }
  | { kind: 'condition'; who: string; name?: string; condition: string; gained: boolean }
  | { kind: 'learned'; who: string; what: string; name?: string; owner?: string }
  | { kind: 'moved'; to: string }
  | { kind: 'fight-ended'; outcome: string }
  | { kind: 'experience' | 'mana'; who: string; name: string; amount: number; left: number }
  | { kind: 'health'; who: string; name: string; amount: number; left: number; most: number }
  | { kind: 'level-ready' | 'level'; who: string; name: string; level: number }
  | { kind: 'regard'; who: string; name: string; amount: number; grateful?: boolean }) & Handling;
export type ActConsequenceKind = ActConsequence['kind'];
export type Thing = Extract<ActConsequence, { item: string }>;
export type Person = Extract<ActConsequence, { kind: 'joined' | 'parted' }>;
export type Held = Extract<ActConsequence, { of: string }>;
export type Bodily = Extract<ActConsequence, { kind: 'experience' | 'mana' }>;
export type Health = Extract<ActConsequence, { kind: 'health' }>;
export type Regard = Extract<ActConsequence, { kind: 'regard' }>;
export type Condition = Extract<ActConsequence, { kind: 'condition' }>;
// What of the act is read beside its writes: its events; the act (id); the things its own words, as they were said,
// name (said), and the relations it wrote where it said words of its own (wrote: a topic's "Sib stays at the tally
// room" retracting travelsWith).
// regarded: whose regard for the company its own changes wrote (RegardConsequences), its words said or not.
// delta: the command's own (World.delta, OR-9505), carried live with it: what the act did is read from it, never from
// a second comparison of the two worlds (OR-9912).
export interface Act { combat?: readonly CombatEvent[]; id?: string; said?: readonly string[];
  wrote?: readonly string[]; regarded?: readonly string[]; delta?: WorldDelta }
// A measure's value before the act and after it, as the delta holds them (its fact gone, its fact come).
type Measured = Map<string, { before: number; after: number }>;
export class ActConsequences {
  static of(company: string | undefined, before: World, after: World, act: Act = {}): ActConsequence[] {
    if (!company) { return []; }
    const delta = act.delta ?? after.delta(before), { changes, measured } = this.read(delta);
    const members = this.members(company, before, after);
    const combat = act.combat ?? [], said = new Set(act.said ?? []), worded = act.wrote?.includes('travelsWith');
    const words = ToldWitness.act(act.id ?? '');
    return [...this.given(this.things(changes, members, before, after), combat).map(c => 'item' in c && said.has(c.item)
      ? this.covered(c, words) : c), ...this.counted(measured, members, after),
      ...this.people(changes, company, before, after).map(c => worded || said.has(c.who)
        ? this.covered(c, words) : c),
      ...this.opened(changes, company, before, after),
      ...this.conditions(changes, members, before, after),
      ...this.learned(changes, members, after, { combat, said, words }),
      ...RegardConsequences.of(delta, company, { before, after, done: act.regarded }),
      ...this.moved(changes, company), ...this.ended(combat)];
  }
  static covered<C extends ActConsequence>(c: C, witness: Witness): C { return { ...c, handled: 'covered', witness }; }
  // Things in the order they were given, where a gain says so (the lantern, then the flasks: "You take a lantern and
  // two flasks of lamp oil"), the rest after them as the delta has them.
  private static given(things: ActConsequence[], combat: readonly CombatEvent[]): ActConsequence[] {
    const order = combat.flatMap(e => e.type === 'gain' && e.item ? [e.item] : []);
    return things.map((c, i) => ({ c, i, at: this.at(order, c) })).sort((a, b) => a.at - b.at || a.i - b.i)
      .map(x => x.c);
  }
  private static at(order: readonly string[], c: ActConsequence): number {
    const i = 'item' in c ? order.indexOf(c.item) : -1;
    return i < 0 ? order.length : i;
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
  // Of those, what its line names (Typed's names): not a thing the words it was told in left out, which the engine
  // tells.
  static named(action: Operator, event: { result: string; consequences?: readonly ActConsequence[] }): string[] {
    return this.said(action, event.result === 'success').filter(n => !event.consequences?.some(c => 'item' in c
      && c.item === n && c.handled === 'told'));
  }
  // Of a command's act done and settled: its own delta, and, where something was learned by it, what the rules did in
  // answer to that as well (seen: Perceptions.settle), which had made no consequence. words: the act's own words, where
  // they are among what is told of it (none, broken off, the shelter unsafe or the company down: others in their
  // place): what they name (ActionParts.account), and what the act wrote, which they tell of (whoever joins or leaves,
  // the author's: see people).
  static done(host: { playerActor: string | undefined; world: World }, by: { before: World; delta: WorldDelta;
    seen: { noted: WorldDelta }; combat: readonly CombatEvent[]; action: Operator; success: boolean;
    words: false | { names: readonly string[] } }): ActConsequence[] {
    const { before, combat, action, success, words } = by, world = host.world;
    const written = success ? action.success : action.failure;
    return this.of(host.playerActor, before, world, { combat, id: action.id,
      regarded: written.flatMap(c => RegardConsequences.relations.has(c.call.name) ? [c.call.args[0]!] : []),
      delta: by.seen.noted.changes.length ? world.delta(before) : by.delta, ...words ? { said: words.names,
        wrote: written.map(c => c.call.name) } : {} });
  }
  // A way opened that the company saw open, by what is seen of it or of what barred it as it is now (an observation
  // about either, perceived as the act was told: "Where the arch was bricked there is a doorway"), is covered by those
  // words. Read as the act's perceptions are settled, and set on it (Campaign.execute).
  static perceived<P extends { id: string }>(event: { consequences?: ActConsequence[]; perceptions?: P[] },
    perceptions: P[] | undefined, module: Module): void {
    if (!perceptions) { return; }
    event.perceptions = perceptions;
    if (!event.consequences?.some(c => c.kind === 'joined' || c.kind === 'parted' || c.kind === 'opened')) { return; }
    const heard = new Map(perceptions.map(p => [p.id.split('@')[0]!, p.id]));
    // Whoever a rule's words, heard, brought into the company or sent from it ("Usk stops at his own door"): told by
    // them. The rule that moved that one, not any that moves someone.
    const ruled = (module.rules ?? []).filter(r => heard.has(r.id)).flatMap(r => r.effects
      .filter(c => c.call.name === 'travelsWith').map(c => ({ who: c.call.args[0]!, id: heard.get(r.id)! })));
    const about = new Map((module.observations ?? []).filter(o => heard.has(o.id) && o.about)
      .map(o => [o.about!, heard.get(o.id)!]));
    event.consequences = event.consequences.map(c => {
      if (c.kind === 'joined' || c.kind === 'parted') {
        const by = ruled.find(r => r.who === c.who || (r.who.startsWith('?') && this.bound(r.id).includes(c.who)));
        return by ? this.covered(c, `rule:${by.id}`) : c;
      }
      const seen = c.kind === 'opened' ? [c.way, ...c.through ?? []].map(x => about.get(x)).find(x => x) : undefined;
      return seen ? this.covered(c, `observation:${seen}`) : c;
    });
  }
  // Who a rule's instance was heard of (rule@who,where).
  private static bound(id: string): string[] { return id.split('@')[1]?.split(',') ?? []; }
  // A light put out by an act that puts one out (Resolve douse) is told by the act's own words; nothing of the record
  // says it.
  static doused(event: { action: string; response?: string }, body: ActConsequence[], module: Module):
    ActConsequence[] {
    if (!event.response || !body.some(this.quenched)) { return body; }
    const words = ToldWitness.act(event.action), act = module.actions.find(a => ToldWitness.act(a.id) === words);
    return act?.resolve?.name === 'douse' ? body.map(c => this.quenched(c) ? this.covered(c, words) : c) : body;
  }
  private static quenched(this: void, c: ActConsequence): boolean {
    return c.kind === 'condition' && !c.gained && c.handled === 'told';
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
  // The delta as the readers below take it: each fact come or gone, each measure moved once, with its values.
  private static read(delta: WorldDelta): { changes: Change[]; measured: Measured } {
    const changes: Change[] = [], measured: Measured = new Map();
    for (const c of delta.changes) {
      const call = ModuleWriter.call(c.name, ...c.args);
      if (c.value === undefined) { changes.push({ kind: c.sign === '+' ? 'assert' : 'retract', call }); continue; }
      const key = JSON.stringify([c.name, ...c.args]), was = measured.get(key);
      if (!was) { changes.push({ kind: 'set', call, value: { kind: 'number', value: 0 } }); }
      const m = was ?? { before: 0, after: 0 };
      if (c.sign === '+') { m.after = c.value; } else { m.before = c.value; }
      measured.set(key, m);
    }
    return { changes, measured };
  }
  // What the company holds of a kind risen or fallen, by the delta's values before and after (OR-9912).
  private static counted(measured: Measured, members: Set<string>, after: World): ActConsequence[] {
    const by = new Map<string, number>();
    for (const [key, m] of measured) {
      const [name, who, of] = JSON.parse(key) as string[];
      if (name !== 'quantity' || !who || !of || !members.has(who)) { continue; }
      by.set(of, (by.get(of) ?? 0) + m.after - m.before);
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
  // Someone come into the company or gone: whoever travels with it now, by the act's own write (recruit's travelsWith:
  // Dai in the adit had joined unsaid, OR-8574), and a member's body come or gone (memberOf) where whoever it is one of
  // (joinedAs) is not told already, so that none is told twice.
  private static people(changes: readonly Change[], company: string, before: World, after: World): Person[] {
    const travelling = (['assert', 'retract'] as const).flatMap(k => this.came(changes, k, 'travelsWith')
      .filter(c => c.call.args[1] === company).map(c => this.person(k, c.call.args[0]!, before, after)));
    const told = new Set(travelling.map(c => c.who));
    const bodies = (['assert', 'retract'] as const).flatMap(k => this.came(changes, k, 'memberOf')
      .filter(c => c.call.args[1] === company && ![before, after].some(w => told.has(this.whose(w, c.call.args[0]!))))
      .map(c => this.person(k, c.call.args[0]!, before, after)));
    return [...travelling, ...bodies].sort((a, b) => Number(a.kind === 'parted') - Number(b.kind === 'parted'));
  }
  private static person(k: 'assert' | 'retract', who: string, before: World, after: World): Person {
    return k === 'assert' ? { kind: 'joined', who, name: ObservationText.label(after, who), handled: 'told' }
      : { kind: 'parted', who, name: ObservationText.label(before, who), handled: 'told' };
  }
  // Whoever a member's body is one of, having joined (joinedAs).
  private static whose(w: World, reference: string): string {
    return (w.relates('joinedAs') ? w.one('joinedAs', reference) : undefined) ?? '';
  }
  // Weariness and hunger, the company's, come on or gone: the engine's to tell (LastingTold).
  private static conditions(changes: readonly Change[], members: Set<string>, before: World,
    after: World): ActConsequence[] {
    return ['weary', 'hungry'].flatMap(condition => (['assert', 'retract'] as const).flatMap(k =>
      this.came(changes, k, condition, members).map(c => ({ kind: 'condition' as const, who: c.call.args[0]!,
        name: ObservationText.label(k === 'assert' ? after : before, c.call.args[0]!), condition,
        gained: k === 'assert', handled: 'told' as const }))));
  }
  // Something come to be known (the journal's, noted), or a spell or art had: covered by its lesson's line (a learn
  // event of the member it was taught to, of that ability: CombatPresenter's "learns") or by the act's own words naming
  // it; else the engine's to tell (a wonder's lesson had been assumed told: OR-8575).
  private static learned(changes: readonly Change[], members: Set<string>, after: World,
    act: { combat: readonly CombatEvent[]; said: ReadonlySet<string>; words: Witness }): ActConsequence[] {
    const lessons = new Set(act.combat.flatMap(e => e.type === 'learn' ? ToldWitness.fight(e) : []));
    return [...this.came(changes, 'assert', 'knows', members).map(c => ({ kind: 'learned' as const,
      who: c.call.args[0]!, what: c.call.args[1]!, handled: 'covered' as const,
      witness: `note:${c.call.args[1]!}` as const })),
    ...this.came(changes, 'assert', 'learned', members).map(l => {
      const [who, what] = l.call.args as [string, string];
      const body = after.module.entities.find(e => e.id === who)?.creatureId ?? who;
      const lesson = [body, who].map(x => `fight:learn:${x}:${what}` as const).find(x => lessons.has(x));
      const by = lesson ?? (act.said.has(what) ? act.words : undefined);
      const c: ActConsequence = { kind: 'learned', who, what, name: ObservationText.label(after, what),
        owner: ObservationText.label(after, who), handled: 'told' };
      return by ? this.covered(c, by) : c;
    })];
  }
  // The company come somewhere: covered by the place it comes to (the arrival's own telling).
  private static moved(changes: readonly Change[], company: string): ActConsequence[] {
    return this.came(changes, 'assert', 'at', new Set([company]))
      .map(c => ({ kind: 'moved' as const, to: c.call.args[1]!, handled: 'covered' as const,
        witness: `at:${c.call.args[1]!}` as const }));
  }
  // A fight over: covered by its end, the fight's own line (LineMoments: concluded).
  private static ended(combat: readonly CombatEvent[]): ActConsequence[] {
    return combat.flatMap(e => e.type === 'end' ? [{ kind: 'fight-ended' as const, outcome: e.outcome,
      handled: 'covered' as const, witness: 'fight:end' as const }] : []);
  }
}
