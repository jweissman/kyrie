import type { Call, Change, Module, Predicate, Query, Value } from 'kyr-lang';

// Who changes an entity, and by which act or rule (standing-words.ts): each write of a fact that says where it is,
// what state it is in, whether it lives and whom it is with. A blow or a hand is written by no act of the module, so
// a band that may be fought and a thing lying to be taken are changed by those (fight, taken), which nothing but a
// condition on the entity itself can witness.
// guard: what must hold for it to be made, where it is an act's or a rule's.
// to, from: where it puts them, and the one place it takes them from.
export interface Write { by: string; how: string; facts: string[]; guard?: Predicate; to?: string; from?: string }
export class Fluents {
  static readonly told = new Set(['at', 'on', 'inside', 'state', 'dead', 'slain', 'struckDead', 'routed', 'captured',
    'freedBy', 'travelsWith', 'handed', 'holds', 'recovered', 'intact']);
  private static readonly looked = new Set(['read', 'seen', 'heard', 'known', 'found']);
  static readonly fight = 'a fight';
  static readonly taken = 'a hand';
  readonly writes = new Map<string, Write[]>();
  private readonly latches = new Map<string, Predicate[]>();
  private readonly openings = new Map<string, Predicate>();
  private readonly queries: Map<string, Query>;
  // Where each is put, by anything of the module's (at, on); and what each is as the world begins.
  private readonly put = new Map<string, Set<string>>();
  private readonly first = new Set<string>();
  constructor(readonly module: Module) {
    this.queries = new Map(module.queries.map(q => [q.name, q]));
    for (const c of module.initial) { if (c.kind === 'assert') { this.first.add(`${c.call.name}(${c.call.args[0]}`); } }
    for (const c of [...module.initial, ...module.actions.flatMap(a => [...a.success, ...a.failure]),
      ...(module.rules ?? []).flatMap(r => r.effects)]) {
      const [who, place] = c.call.args;
      if (c.kind !== 'assert' || !['at', 'on'].includes(c.call.name) || !who || !place) { continue; }
      this.put.set(who, (this.put.get(who) ?? new Set()).add(place));
    }
    const known = new Set(module.entities.map(e => e.id));
    this.changed();
    for (const { id: by, requires: guard, success, failure } of module.actions) {
      this.wrote(known, { by, guard }, [...success, ...failure]);
    }
    for (const r of module.rules ?? []) {
      this.wrote(known, { by: r.id, guard: r.when }, r.effects);
      const way = r.effects.find(e => e.kind === 'retract' && ['unopened', 'withheld'].includes(e.call.name));
      if (way) { this.openings.set(Fluents.fact(way.call), r.when); }
    }
  }
  private initially(name: string): Map<string, string> {
    return new Map(this.module.initial.filter(c => c.kind === 'assert' && c.call.name === name)
      .map(c => [c.call.args[0]!, c.call.args[1]!]));
  }
  // A thing's own changes (Change open from shut to open), which the shared rules make, whoever makes them.
  private changed(): void {
    const from = this.initially('changeFrom'), to = this.initially('changeTo');
    for (const [change, thing] of this.initially('changeOf')) {
      // What is read or looked at is as it was.
      if (Fluents.looked.has(to.get(change) ?? '')) { continue; }
      const guard = { kind: 'call' as const, name: 'state', args: [thing, from.get(change) ?? ''] };
      this.add(thing, { by: change, how: 'state', facts: [Fluents.key(guard), `state(${thing},${to.get(change) ?? ''}`], guard });
    }
  }
  private wrote(known: Set<string>, op: { by: string; guard: Predicate }, changes: readonly Change[]): void {
    for (const c of changes.filter(x => x.kind === 'assert')) {
      this.latches.set(Fluents.fact(c.call), [...this.latches.get(Fluents.fact(c.call)) ?? [], op.guard]);
    }
    const facts = changes.map(c => c.call).filter(c => !Fluents.passing(c)).map(c => Fluents.key(c));
    // Brought in from nowhere (at asserted, never left), it is somewhere where it was not: no line of it goes stale.
    const left = new Set(changes.filter(c => c.kind === 'retract' && c.call.name === 'at').map(c => c.call.args[0]));
    for (const { kind, call } of changes) {
      const who = call.name === 'captured' ? call.args[1] : call.args[0];
      if (kind === 'assert' && call.name === 'at' && !left.has(who) && !this.begins('at', who!)) { continue; }
      const place = call.name === 'at' && !call.args[1]!.startsWith('?')
        ? { [kind === 'assert' ? 'to' : 'from']: call.args[1]! } : {};
      if (who && known.has(who) && Fluents.told.has(call.name)) {
        this.add(who, { ...place, ...op, how: call.name, facts: [...facts, `receipt(${op.by}`] });
      }
    }
  }
  add(who: string, w: Write): void { this.writes.set(who, [...this.writes.get(who) ?? [], w]); }
  // Where whoever acts stands for an act's condition to hold.
  standing(when: Predicate): { place?: string } {
    const at = this.reads(when).find(c => c.name === 'at' && c.args[0] === 'actor' && !/^(?:\?|site$)/.test(c.args[1]!));
    return at ? { place: at.args[1]! } : {};
  }
  // Where something begins, or is ever put.
  places(who: string): Set<string> { return this.put.get(who) ?? new Set(); }
  // Who may be fought: whoever has a temper to stand their ground, and is not at peace.
  fighting(): string[] {
    return this.module.initial.filter(c => c.kind === 'assert' && c.call.name === 'temperament'
      && !/obedient|tame/.test(c.call.args[1]!)
      && !this.begins('peaceable', c.call.args[0]!)).map(c => c.call.args[0]!);
  }
  // Whether something is so as the world begins (at(kell, _), peaceable(wenna)).
  begins(name: string, who: string): boolean { return this.first.has(`${name}(${who}`); }
  // A fact by what it is said of: state(grate, …) and at(kell, …) hold one value each, any other every argument.
  static key(c: Call): string {
    return `${c.name}(${(['state', 'at', 'holds', 'captured'].includes(c.name) ? c.args.slice(0, 1) : c.args)
      .map(a => a === 'actor' ? 'party' : a).join(',')}`;
  }
  // Every fact a condition reads, through the module's own queries, a way's opening and what a change waits on, with
  // its arguments in place.
  reads(p: Predicate): Call[] { return this.read(p, new Map(), []); }
  private read(p: Predicate, given: Map<string, string>, within: string[]): Call[] {
    switch (p.kind) {
      case 'boolean': return [];
      case 'not': return this.read(p.value, given, within);
      case 'and': case 'or': return [...this.read(p.left, given, within), ...this.read(p.right, given, within)];
      case 'compare': return [...this.value(p.left, given, within), ...this.value(p.right, given, within)];
      default: return this.called(p, given, within);
    }
  }
  private called(p: Call, given: Map<string, string>, within: string[]): Call[] {
    const args = p.args.map(a => given.get(a) ?? a), own = { ...p, args };
    const asked = this.queries.get(p.name);
    if (asked && !within.includes(p.name)) {
      const bound = new Map(asked.parameters.map((x, i) => [x.name, args[i] ?? x.name]));
      return [own, ...this.read(asked.body, bound, [...within, p.name])];
    }
    const opens = within.includes('opening') ? undefined : this.openings.get(Fluents.fact(own));
    return opens ? [own, ...this.read(opens, new Map(), [...within, 'opening'])] : [own];
  }
  private value(v: Value, given: Map<string, string>, within: string[]): Call[] {
    if (v.kind === 'call') { return this.called(v, given, within); }
    if (v.kind === 'count') { return this.read(v.of, given, within); }
    return v.kind === 'arith' ? [...this.value(v.left, given, within), ...this.value(v.right, given, within)] : [];
  }
  // The writes of an entity that words told while this holds know nothing of: none where the condition reads the
  // entity itself; else those that turn nothing it reads. A fact of one value (state, at) is turned by any write of
  // it; where the company is turns and turns back, so reading that alone knows nothing. A hand or a fight writes
  // nothing of the module's, and is unread only where the condition reads nothing but the company, the hour and
  // where they are: a line that waits on something done there is about what was done.
  unread(who: string, when: Predicate, own?: string): Write[] {
    const writes = this.writes.get(who) ?? [];
    if (!writes.length || writes.some(w => w.by === own)) { return []; }
    const reads = this.reads(when);
    if (reads.some(c => c.args.includes(who)) || reads.some(c => this.latched(c, who))) { return []; }
    const read = new Set(reads.filter(c => !Fluents.passing(c)).map(c => Fluents.key(c)));
    const so = this.holding(when);
    return writes.filter(w => w.facts.length ? !w.facts.some(f => read.has(f)) && !this.barred(w, so) : !read.size);
  }
  // Whether a fact is one only what waited on something's state writes (a garland hung, kept as left hanging).
  private latched(c: Call, who: string): boolean {
    const fact = Fluents.fact(c), by = this.latches.get(fact);
    return by?.length === 1 && this.reads(by[0]!).some(r => r.name === 'state' && r.args[0] === who);
  }
  // What a condition says is so (true) or is not (false), by each fact it joins.
  private holding(p: Predicate, so = true, out = new Map<string, boolean>()): Map<string, boolean> {
    if (p.kind === 'not') { return this.holding(p.value, !so, out); }
    if (p.kind === (so ? 'and' : 'or')) { this.holding(p.left, so, out); return this.holding(p.right, so, out); }
    if (p.kind !== 'call') { return out; }
    out.set(Fluents.fact(p), so);
    const asked = this.queries.get(p.name);
    return asked && !asked.parameters.length ? this.holding(asked.body, so, out) : out;
  }
  // Whether an act or a rule cannot be done while that holds: one needs so what the other needs not so, or a fact of
  // one value at another.
  private barred(w: Write, so: ReadonlyMap<string, boolean>): boolean {
    return !!w.guard && [...this.holding(w.guard)].some(([fact, is]) => (so.has(fact) && so.get(fact) !== is)
      || (is && /^state\(/.test(fact) && [...so].some(([f, held]) => held && f !== fact
        && f.startsWith(`${fact.split(',')[0]!},`))));
  }
  static fact(c: Call): string { return `${c.name}(${c.args.map(a => a === 'actor' ? 'party' : a).join(',')})`; }
  private static readonly unsaid = new Set(['party', 'actor', 'clock']);
  private static readonly passes = new Set(['at', 'been', 'able', 'awake', 'dark', 'unlit', 'benighted', 'hour', 'day', 'watch',
    'minute', 'untilLight', 'receipt']);
  private static passing(c: Call): boolean {
    return this.passes.has(c.name) && (c.args.length === 0 || this.unsaid.has(c.args[0]!) || c.args[0]!.startsWith('?')
      || c.name === 'unlit');
  }
}
