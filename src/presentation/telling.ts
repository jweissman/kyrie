import { type Call, type Change, type Changed, Delta, type Module, ModuleWriter, type Operator, type Predicate, Reads,
  World, type WorldDelta, WorldMemo, type WorldRule } from 'kyr-lang';
import { Beliefs } from '../narrative/beliefs';
import { Outcome, type Foreseeing } from './outcome';

// What a telling would move someone to do (CL-31; the critical path's third gate, causal telling): a thing the company
// can say only because it learned it, said to someone whose rule then acts on what was said. Inferred from what Kyr
// does, never from a facet an author declares: the act is said to someone (its speaker, the listener); its legality
// reads a fact the company knows (`when knows(actor, forged)`: the evidence); its success writes something of the
// world, not the company's own knowing; and that write wakes a rule of the world's, not woken now, whose changes
// write of someone other than the company (the reeve takes the book off Mardle). Read once from the act, on the world
// as it stands, as Outcome reads what an act teaches, never by trying it: what the rule's condition reads besides what
// the telling writes must be the company's to tell (Foreseeing), so that no row says what the company could not.
// - consequence: the listener's act writes of someone or something besides the listener and the company;
// - influence: it writes only of the listener (and the company): how they stand, not what they do to the world.
// Its witness links the three: the evidence, the telling and the act it causes. Said again once the rule has acted (its
// condition holds already, or its latch is set), a telling wakes nothing, and claims no consequence twice.
export interface Moved {
  kind: 'consequence' | 'influence';
  // The facts the telling's legality reads that the company knows, the act told, who hears it, and the rule it wakes.
  evidence: string[]; telling: string; listener: string; act: string;
}
// What has changed since the company last spoke with someone, a command at a time, and who that is of; the world put
// back as it was then in what has been asked of so far (was), and the relations and measures put back in it (back).
export interface Since { deltas: readonly WorldDelta[]; about: ReadonlySet<string>; was?: World; back: Set<string> }
export class Telling {
  private static readonly waiting = new WeakMap<Module, Map<string, WorldRule[]>>();
  // Read once for each world, act and teller, what it read noted again wherever it is used again (WorldMemo): kept
  // bare, a keeper that found it kept read nothing of the rule it wakes nor the evidence.
  private static readonly kept = new WorldMemo<Moved | null>();
  static moved(world: World, action: Operator, company: Foreseeing): Moved | undefined {
    const listener = action.speaker, actor = action.bindings?.actor ?? company.actor;
    if (!listener || !action.topic) { return undefined; }
    return this.kept.of(world, `${actor}|${action.id}`,
      () => this.read(world, action, { actor, listener, company })
        ?? this.shaken(world, action, { actor, listener, company }) ?? null) ?? undefined;
  }
  // What the telling rests on: the facts its legality reads that the company knows.
  private static evidence(world: World, action: Operator, actor: string): string[] {
    return [...new Set(this.held(world, action.requires).flatMap(c => c.name === 'knows'
      && c.args[0] === actor && c.args[1] && world.test(c) ? [c.args[1]] : []))];
  }
  // Or a belief it would shake (DR-416): evidence they have not heard, against a claim they hold (refutes, believes;
  // belief.kyr's refuted_heard, a rule for anyone and any claim, which the plain conditions read above are not).
  private static shaken(world: World, action: Operator, at: { actor: string; listener: string; company: Foreseeing }):
    Moved | undefined {
    const evidence = this.evidence(world, action, at.actor);
    const told = Beliefs.news(world, action).filter(f => evidence.includes(f));
    return Beliefs.against(world, at.listener, told).some(c => at.company.foresees(c)) ? { kind: 'influence', evidence,
      telling: action.id.replace(/\(.*$/, ''), listener: at.listener, act: 'refuted_heard' } : undefined;
  }
  private static read(world: World, action: Operator, at: { actor: string; listener: string; company: Foreseeing }):
    Moved | undefined {
    const evidence = this.evidence(world, action, at.actor);
    if (!evidence.length) { return undefined; }
    const success = world.due([...action.success ?? []]);
    const keys = new Set(success.filter(c => this.writes(c) && !Outcome.learnt.has(c.call.name))
      .map(c => this.key(c.call)));
    if (!keys.size) { return undefined; }
    const woken = [...new Set([...keys].flatMap(k => this.index(world.module).get(k) ?? []))];
    if (!woken.length) { return undefined; }
    let after: World;
    try { after = world.apply([...success]); } catch { return undefined; }
    const groups = this.groups(world.module);
    for (const r of woken) {
      if (world.test(r.when) || !after.test(r.when)) { continue; }
      if (!this.calls(r.when).every(c => keys.has(this.key(c)) || at.company.foresees(c))) { continue; }
      const named = this.named(r, groups, at.actor);
      if (!named.length) { continue; }
      return { kind: named.every(n => n === at.listener) ? 'influence' : 'consequence', evidence,
        telling: action.id.replace(/\(.*$/, ''), listener: at.listener, act: r.id };
    }
    return undefined;
  }
  // Whom a rule's changes write of besides the company: someone (a group: the people of the world are), or anything
  // else its writes name, beside them. A latch with nothing named (its own `once`) names no one.
  private static named(r: WorldRule, groups: ReadonlySet<string>, actor: string): string[] {
    const written = r.effects.filter(c => this.writes(c) && !Outcome.learnt.has(c.call.name));
    const args = [...new Set(written.flatMap(c => c.call.args).filter(a => a !== actor && !a.startsWith('?')))];
    return args.some(a => groups.has(a)) ? args : [];
  }
  private static groups(module: Module): ReadonlySet<string> {
    return new Set(module.entities.filter(e => e.type === 'group').map(e => e.id));
  }
  private static writes(c: Change): boolean { return c.kind === 'assert' || c.kind === 'retract' || c.kind === 'set'
    || c.kind === 'increase' || c.kind === 'decrease'; }
  // The rules of the world that could be woken by a write, by what their condition reads: plain conditions only (one
  // with a variable to bind is read as the world's tick reads it, not here), and only those that change something.
  private static index(module: Module): Map<string, WorldRule[]> {
    const had = this.waiting.get(module);
    if (had) { return had; }
    const out = new Map<string, WorldRule[]>();
    for (const r of module.rules ?? []) {
      if (World.variables(r.when) || !r.effects.some(c => this.writes(c))) { continue; }
      for (const key of new Set(this.calls(r.when).map(c => this.key(c)))) { out.set(key, [...out.get(key) ?? [], r]); }
    }
    this.waiting.set(module, out);
    return out;
  }
  private static key(c: Call): string { return `${c.name}(${c.args[0] ?? ''})`; }
  // The calls a condition requires to hold as the world stands (never one under a not; of an `or`, the sides that
  // hold): what its legality reads the company to know ("the drowned four, or the count written over").
  private static held(world: World, p: Predicate): Call[] {
    return p.kind === 'call' ? [p] : p.kind === 'and' ? [...this.held(world, p.left), ...this.held(world, p.right)]
      : p.kind === 'or' ? [p.left, p.right].filter(x => world.test(x)).flatMap(x => this.held(world, x)) : [];
  }
  // Whether something that holds now did not before what has changed since (Anew, OR-12411): the world put back as it
  // was then in whatever the condition reads, by the first change there was of each fact, and asked. One world for all
  // that is asked of it, only what they read put back: the rest was three parts in four of the reading's cost. The hour
  // is as it is now, and so is where the company stands, and whoever it is of (about): that is no news of theirs.
  static newly(world: World, when: Predicate, since: Since): boolean {
    const names = Reads.names(world.module, [when]).filter(n => !since.back.has(n));
    for (const n of names) { since.back.add(n); }
    since.was = (since.was ?? world).apply(names.flatMap(n => this.undone(since, n)));
    return since.was !== world && !since.was.test(when);
  }
  private static undone({ deltas, about }: Since, name: string): Change[] {
    const first = new Map<string, Changed>();
    for (const c of deltas.flatMap(d => Delta.named(d, name))) {
      const key = c.args.join(',');
      if (!first.has(key) && !(name === 'at' && about.has(c.args[0]!))) { first.set(key, c); }
    }
    return [...first.values()].map(({ sign, args, value }) => {
      const call = ModuleWriter.call(name, ...args);
      return value === undefined ? { kind: sign === '+' ? 'retract' : 'assert', call }
        : { kind: 'set', call, value: ModuleWriter.number(sign === '-' ? value : 0) };
    });
  }
  private static calls(p: Predicate): Call[] {
    return p.kind === 'call' ? [p] : p.kind === 'not' ? this.calls(p.value)
      : p.kind === 'and' || p.kind === 'or' ? [...this.calls(p.left), ...this.calls(p.right)] : [];
  }
}
