import type { Call, Change, Entity, NumberValue, Predicate, Query, Signature, Value, WorldDefinition, WorldState } from './world-definition';
import type { Module } from './module'; import { Arithmetic } from './arithmetic'; import { ComputedRelations } from './computed-relations'; import { RelationViews } from './relation-views';
import { Asking } from './asking'; import { QueryModes } from './query-modes'; import { Counts } from './counts';
import { Displaced } from './displaced'; import { FactLineage } from './fact-lineage'; import { Stamps } from './stamps'; import { WorldReads } from './world-reads'; import { DeclaredReads } from './declared-reads';
import { WorldDiff } from './world-diff'; import type { WorldDelta } from './world-delta'; import { ForkedMap } from './forked-map';
import { SharedFacts } from './shared-facts'; import { Introduced } from './introduced'; import { WorldMade } from './world-made'; import { EntityIndex } from './entity-index'; import { WorldPlacing, type Placing, type WorldNamed } from './world-placing'; import { Spreading } from './spreading';

// Name lookups for a module's signatures. Modules are assembled before execution; a changed signature list
// (by identity or length) rebuilds the index.
interface Signatures {
  // Each measure, and the most it may be where it says (Measure … at most N).
  relations: Map<string, Signature>; measures: Map<string, number | undefined>; queries: Map<string, Query>;
  source: [Signature[], Signature[], Query[]]; lengths: [number, number, number] }
type Measure = { call: Call; value: number }; type Measured = Exclude<Change, { kind: 'assert' | 'retract' }>;

// An immutable view of world state. Facts and measures are kept by name, each name's by key, and `apply` forks a
// world by sharing every name's map with it until it first writes that name: a change costs what it changes and the
// number of names, not the number of facts (Mission 15's profile: a country of 130,000 facts copied whole for every
// change). Calls held by a world are never mutated.
// D is what it is of (`module`): a WorldDefinition is all it reads itself, and one made of plain values is a
// World<WorldDefinition>. `World` unsaid is of a Kyr Module, as the campaign's is, whose readers may ask the rest of it
// too; what takes only the world says World<WorldDefinition>, and a reading of an act or a rule there is a type error.
export class World<D extends WorldDefinition = Module> {
  private byName: ForkedMap<string, Map<string, Call>>; private measuresByName: ForkedMap<string, Map<string, Measure>>;
  private owned = new Set<string>(); private ownedMeasures = new Set<string>();
  private count = 0; private measureCount = 0;
  // A globally unique stamp per write to each relation or measure name, so views derived from some names can tell
  // whether those names changed between two worlds.
  private stamps = new Stamps();
  // The line of worlds it is of: a world built from state starts one, and those forked from it are of it; only between
  // worlds of one line do stamps say what changed.
  private static lines = 0; private lineage = ++World.lines;
  // The world's content as two order-free sums of each fact's and measure's hash, kept as they are written, so that
  // telling two worlds apart (a planner's visited states) never sorts every fact (see key).
  private sums: [number, number] = [0, 0]; private memoSnapshot?: WorldState;
  // Who and what came into this line of worlds as itself, in the order they came (introduce), apart from what an
  // installation declares (withModule).
  private came: readonly Entity[] = [];
  private static readonly signatures = new WeakMap<WorldDefinition, Signatures>();
  // own: the state's facts handed over, to be this world's as they are and not a copy of each.
  constructor(readonly module: D, state: WorldState = { relations: [], measures: [] }, own = false) {
    this.byName = new ForkedMap(); this.measuresByName = new ForkedMap();
    for (const call of state.relations) { this.add(World.key(call), World.taking(call, own)); }
    for (const m of state.measures) { this.put(World.key(m.call), { call: World.copy(m.call), value: m.value }); }
  }
  private static fork<D extends WorldDefinition>(from: World<D>, begun?: object): World<D> {
    const next = Object.create(World.prototype) as World<D>; (next as { module: D }).module = from.module;
    next.byName = from.byName.fork(); next.measuresByName = from.measuresByName.fork();
    next.owned = new Set(); next.ownedMeasures = new Set();
    next.count = from.count; next.measureCount = from.measureCount;
    next.stamps = from.stamps.fork(); next.sums = [...from.sums]; next.lineage = from.lineage; next.came = from.came;
    return Object.assign(next, begun);
  }
  // This world as one just built of its facts: a line of its own, none of them written since. What a campaign begins in
  // (CommittedWorld.begin): which of its facts its assembling wrote last says nothing of what was read longest ago.
  begun(): World<D> { return World.fork(this, { stamps: new Stamps(), lineage: ++World.lines, came: [] }); }
  private static taking(call: Call, own: boolean): Call { WorldDiff.saw(call); return own ? call : World.copy(call); }
  private static copy(call: Call): Call { WorldDiff.saw(call); return { ...call, args: [...call.args] }; }
  // Every fact and measure, as the world holds them: for reading only (`snapshot` is a copy to keep or change).
  get view(): Readonly<WorldState> {
    WorldReads.all(); this.memoSnapshot ??= { relations: this.allFacts(), measures: this.allMeasures() };
    return this.memoSnapshot;
  }
  get snapshot(): WorldState {
    WorldReads.all(); this.memoSnapshot ??= { relations: this.allFacts(), measures: this.allMeasures() };
    return { relations: this.memoSnapshot.relations.map(World.copy),
      measures: this.memoSnapshot.measures.map(m => ({ call: World.copy(m.call), value: m.value })) };
  }
  // The facts of one relation (with this first argument, if given), as the world holds them: for reading only. Far
  // cheaper than `snapshot`, which copies every fact.
  // Read by views kept with the relation's facts, which forked worlds share (see RelationViews).
  related(name: string, first?: string): readonly Call[] {
    const facts = this.facts(name, 0, first);
    if (!facts) { return RelationViews.none; }
    return first === undefined ? RelationViews.list(facts) : RelationViews.by(facts, 0, first);
  }
  // The facts of one relation whose second argument is this one (`ownedItem(?, member)`): for reading only.
  relatedTo(name: string, second: string): readonly Call[] {
    const facts = this.facts(name, 1, second); return facts ? RelationViews.by(facts, 1, second) : RelationViews.none;
  }
  // The other party of a fact that relates this one to one other (`at(party, ?)`): the first, if there are several.
  one(name: string, first: string): string | undefined { return this.related(name, first)[0]?.args[1]; }
  // Every value of one measure, as the world holds them: for reading only.
  measured(name: string): readonly Measure[] {
    const values = this.values(name);
    return values ? RelationViews.list(values) : RelationViews.none;
  }
  // Every fact whose first argument is this one, and every measure, relation by relation as the world holds them
  // (what a party's own facts are): read by each relation's index, not by going through every fact.
  // The same facts and measures under a module joined to this one's (an installation's), shared as a fork shares
  // them: installing a module costs what it brings, not every fact the world holds.
  // A relation or measure left with nothing is dropped, as from a world built from its facts, so that the order the
  // world lists its relations in (a save's, a receipt's) is the order it would have been. A change that leaves one
  // with nothing drops it too: kept, it stood in its old place when held again, where a world opened from a save put
  // it last (the architecture review's A11).
  withModule<E extends WorldDefinition>(module: E): World<E> {
    const next = World.fork<WorldDefinition>(this) as World<E>;
    (next as { module: E }).module = module;
    for (const [name, facts] of next.byName) { if (!facts.size) { next.byName.delete(name); } }
    for (const [name, values] of next.measuresByName) { if (!values.size) { next.measuresByName.delete(name); } }
    return next;
  }
  // The same facts and measures, the names `before` held where it held them, and those written since (a placement's,
  // taken up late) placed where a world that had them from the first holds them: after what it held at `slot` (where
  // the placement would have joined) and holds still (WorldPlacing; OR-7850). Without a slot, only the names.
  // A slot is a world, or its names as a game kept them and found them again (WorldSlots).
  placed(before: World<WorldDefinition>, slot?: World<WorldDefinition> | WorldNamed, placing?: Placing): World<D> {
    const next = World.fork(this), [names, measures] = slot instanceof World ? World.named(slot) : slot ?? [];
    next.byName = WorldPlacing.names(this.byName, before.byName, next.owned, names && { slot: names, placing });
    next.measuresByName = WorldPlacing.names(this.measuresByName, before.measuresByName, next.ownedMeasures,
      measures && { slot: measures, placing }); return next;
  }
  // Its facts and its measures by name, as it holds them (WorldSlots): for reading only.
  static named(w: World<WorldDefinition>): WorldNamed { return [w.byName, w.measuresByName]; }
  // The names of the relations it holds facts of, in the order it holds them.
  relationNames(): string[] { WorldReads.all(); return [...this.byName.keys()]; }
  of(first: string): Call[] { return this.relationNames().flatMap(name => this.related(name, first)); }
  measuresOf(first: string): Measure[] {
    WorldReads.all(); return [...this.measuresByName.values()].flatMap(values => RelationViews.by(values, 0, first));
  }
  // Whether the module declares this relation; or this relation or query; or this measure.
  relates(name: string): boolean { return World.index(this.module).relations.has(name); }
  declares(name: string): boolean {
    const signatures = World.index(this.module);
    return signatures.relations.has(name) || signatures.queries.has(name);
  }
  measures(name: string): boolean { return World.index(this.module).measures.has(name); }
  // Whether the fact with this key (see `key`) currently holds.
  holds(key: string): boolean { return this.facts(World.nameOf(key), 2, key)?.has(key) ?? false; }
  // A key's relation or measure name: a key is the JSON of [name, ...args], and no name holds a quote.
  private static nameOf(key: string): string { return key.slice(2, key.indexOf('"', 2)); }
  private allFacts(): Call[] { WorldReads.all(); return [...this.byName.values()].flatMap(m => [...m.values()]); }
  private allMeasures(): Measure[] { return [...this.measuresByName.values()].flatMap(m => [...m.values()]); }
  private measure(call: Call) { const key = World.key(call); return this.values(call.name, key)?.get(key); }
  // A name's facts, or its values, as read (see WorldReads): all of them, or those an argument or a key picks out.
  // (And told where it names no relation the module declares: MT-25, DeclaredReads.)
  private facts(name: string, at?: number, v?: string) {
    WorldReads.saw(name, at, v); DeclaredReads.saw(this, name); return this.byName.get(name);
  }
  private values(name: string, key?: string) { WorldReads.saw(name, 2, key); return this.measuresByName.get(name); }
  // A name's facts and values as held, to compare two worlds by (see KeptReading): read of nothing.
  held(name: string) { return [this.byName.get(name), this.measuresByName.get(name)] as const; }
  static key(call: Call): string { return JSON.stringify([call.name, ...call.args]); }
  static format(call: Call): string { return `${call.name}(${call.args.join(', ')})`; }
  private static index(module: WorldDefinition): Signatures {
    const cached = World.signatures.get(module);
    if (cached && cached.source[0] === module.relations && cached.source[1] === module.measures
      && cached.source[2] === module.queries && cached.lengths[0] === module.relations.length
      && cached.lengths[1] === module.measures.length && cached.lengths[2] === module.queries.length) { return cached; }
    const built: Signatures = { relations: new Map(module.relations.map(r => [r.name, r])),
      measures: new Map(module.measures.map(m => [m.name, m.most])),
      queries: new Map(module.queries.map(q => [q.name, q])),
      source: [module.relations, module.measures, module.queries],
      lengths: [module.relations.length, module.measures.length, module.queries.length] };
    World.signatures.set(module, built); return built;
  }
  private bind(call: Call, bindings: Record<string, string>): Call {
    const args = call.args.map(arg => World.value(arg, bindings));
    return args.every((arg, i) => arg === call.args[i]) ? call : { ...call, args };
  }
  // What a name stands for. Within a query's body a parameter stands for the body's own variable for it, which may
  // since have been bound: asking a query of it then asks of what it was bound to, not of it as if it were open (a
  // query asked within a query answered for anyone at all, and overwrote what was bound).
  private static value(a: string, b: Record<string, string>): string {
    const v = b[a];
    return v === undefined ? a : v.charCodeAt(0) === 63 ? b[v] ?? v : v;
  }
  // A value, read as the changes so far in a list of them leave it where they are given (see admits).
  number(value: Value, bindings: Record<string, string> = {}, counts?: Counts): number {
    if (value.kind === 'number') { return value.value; }
    if (value.kind === 'deem') { throw new Error('Deem module values must be instantiated before execution'); }
    if (value.kind === 'arith') {
      const left = this.number(value.left, bindings, counts), right = this.number(value.right, bindings, counts);
      return Arithmetic.of(value.op, left, right);
    }
    if (value.kind === 'count') { return Arithmetic.count(this.solve(value.of, bindings)); }
    if (value.name === Arithmetic.given) { return Arithmetic.number(World.value(value.args[0]!, bindings)); }
    if (!World.index(this.module).measures.has(value.name)) { throw new Error(`Unknown measure ${value.name}`); }
    const call = this.bind(value, bindings), changed = counts?.now(World.key(call));
    if (changed !== undefined) { return changed; }
    if (call.name === 'dice' && call.args[0] !== 'clock') { return this.die(call.args[0]!); }
    if (call.name === 'fortune') { return this.fortune(call.args); } if (call.name === Spreading.measure) { return Spreading.at(this, call.args); }
    return this.measure(call)?.value ?? this.module.reckoned?.(call) ?? 0;
  }
  // Each thing's own die for the watch, 1 to 100 (dice(?room)): drawn from the watch's die and the thing's name, so
  // that two rooms, or two people, left to chance in the same watch do not come out alike, and the same watch comes
  // out the same way again. A thing's fortune at a place (fortune(?band, ?road)) is drawn from the day's die, the day
  // and the two names: a leg walked on a given day meets the same fate however long the acts before it took (OR-1345).
  private die(of: string): number { return World.hundred(`${this.reading('dice')}:${this.reading('watch')}:${of}`); }
  private fortune(of: string[]): number { return World.hundred([this.reading('dayDice'), this.reading('day'), ...of].join(':')); }
  private static hundred(key: string): number { return (World.hash(key) % 100) + 1; }
  // A key's own number (FNV-1a): a draw keyed by identity, never a sequential stream.
  static hash(key: string): number {
    let hash = 2166136261;
    for (let i = 0; i < key.length; i++) { hash = Math.imul(hash ^ key.charCodeAt(i), 16777619); }
    return hash >>> 0;
  }
  private reading(name: string): number { return this.measure({ kind: 'call', name, args: ['clock'] })?.value ?? 0; }
  // A predicate may contain existential variables (?name). Closed predicates keep the direct evaluator.
  test(predicate: Predicate, bindings: Record<string, string> = {}): boolean {
    if (!World.variables(predicate)) { return this.closed(predicate, bindings); }
    return !this.solve(predicate, bindings).next().done;
  }
  static variables(p: Predicate): boolean { return QueryModes.variables(p); }
  // Depth-first search over bindings; negation succeeds when no binding exists (variables stay existential).
  *solve(p: Predicate, b: Record<string, string>): Generator<Record<string, string>> {
    switch (p.kind) {
      case 'not': if (this.solve(p.value, b).next().done) { yield b; } return;
      case 'and':
        // One that negates nothing is asked left then right; one that does, so that its negations wait (Asking).
        if (QueryModes.negates(this.module, p)) { yield* Asking.conjunction(this, p, b); return; }
        for (const left of this.solve(p.left, b)) { yield* this.solve(p.right, left); }
        return;
      case 'or': yield* this.solve(p.left, b); yield* this.solve(p.right, b); return;
      case 'call': break;
      default: if (this.closed(p, b)) { yield b; } return;
    }
    const args = p.args.map(a => World.value(a, b));
    const signatures = World.index(this.module), query = signatures.queries.get(p.name);
    if (query && args.some(a => a.startsWith('?'))) { yield* Asking.ask(this, query, args, b); return; }
    if (query || !args.some(a => a.startsWith('?'))) {
      if (this.closed({ ...p, args }, {})) { yield b; }
      return;
    }
    if (!signatures.relations.has(p.name)) { throw new Error(`Unknown predicate ${p.name}`); }
    if (ComputedRelations.has(p.name)) { throw new Error(`${p.name} compares what is bound`); }
    // By the first argument's index when it is known, else the second's; a binding is copied only for a fact that
    // matches.
    const facts = !args[0]!.startsWith('?') ? this.related(p.name, args[0]!)
      : args.length > 1 && !args[1]!.startsWith('?') ? this.relatedTo(p.name, args[1]!) : this.related(p.name);
    for (const fact of facts) {
      const next = World.match(fact, args, b);
      if (next) { yield next; }
    }
  }
  private static match(fact: Call, args: string[], b: Record<string, string>): Record<string, string> | undefined {
    let next: Record<string, string> | undefined;
    for (let i = 0; i < fact.args.length; i++) {
      const arg = args[i]!, value = fact.args[i]!;
      if (!arg.startsWith('?')) { if (arg !== value) { return undefined; } continue; }
      const have = (next ?? b)[arg];
      if (have !== undefined) { if (have !== value) { return undefined; } continue; }
      next ??= { ...b }; next[arg] = value;
    }
    return next ?? b;
  }
  private closed(predicate: Predicate, bindings: Record<string, string> = {}): boolean {
    switch (predicate.kind) {
      case 'boolean': return predicate.value;
      case 'not': return !this.closed(predicate.value, bindings);
      case 'and': return this.closed(predicate.left, bindings) && this.closed(predicate.right, bindings);
      case 'or': return this.closed(predicate.left, bindings) || this.closed(predicate.right, bindings);
      case 'call': {
        const call = this.bind(predicate, bindings);
        const signatures = World.index(this.module);
        const query = signatures.queries.get(call.name);
        if (query) {
          const argumentsByName: Record<string, string> = {};
          query.parameters.forEach((parameter, index) => { argumentsByName[parameter.name] = call.args[index]!; });
          return this.test(query.body, argumentsByName);
        }
        if (!signatures.relations.has(call.name)) { throw new Error(`Unknown predicate ${call.name}`); }
        // Two parties distinct, a thing within an area: computed, not stored for every pair.
        if (ComputedRelations.has(call.name)) { return ComputedRelations.test(this, call); }
        const key = World.key(call); return this.facts(call.name, 2, key)?.has(key) ?? false;
      }
      case 'compare': {
        const left = this.number(predicate.left, bindings), right = this.number(predicate.right, bindings);
        switch (predicate.operator) {
          case '>': return left > right;
          case '<': return left < right;
          case '>=': return left >= right;
          case '<=': return left <= right;
          case '==': return left === right;
          case '!=': return left !== right;
        }
      }
    }
  }
  // A world is never changed once made, so no changes at all give this world itself.
  // held: changes nobody writes to after (a module's first facts, as it is joined): their calls are the world's too.
  apply(changes: readonly Change[], held = false): World<D> {
    const due = this.due(changes); if (!due.length) { return this; }
    const next = World.fork(this), counts = new Counts(), displaced = new Displaced();
    for (const change of due) { next.change(change, counts, displaced, held); }
    return WorldMade.come(next, due);
  }
  // Who and what comes into the world as itself, and the changes that come with them (a room, the way to it and the
  // facts of both), at once or not at all (see Introduced): the world after, which declares them. This one and what it
  // is of stay as they were, so that whoever goes back to it goes back to a world without them.
  introduce(entities: readonly Entity[], changes: readonly Change[] = []): World<D> {
    if (!entities.length) { return this.apply(changes); }
    const come = structuredClone(entities), next = World.fork(this);
    (next as { module: D }).module = Introduced.into(this.module, come, changes);
    next.came = [...this.came, ...come]; return next.apply(changes);
  }
  // Who and what is there and was not in an earlier world: of its line, those introduced since (what an installation
  // brought is its own to say); of another, whatever that one does not declare.
  introduced(from: World<WorldDefinition>): readonly Entity[] {
    if (this.module === from.module) { return []; }
    if (this.sameLine(from)) { const had = new Set(from.came); return this.came.filter(e => !had.has(e)); }
    const had = EntityIndex.of(from.module.entities).byId; return this.module.entities.filter(e => !had.has(e.id));
  }
  // What of a consequence is made in this world: each guarded change only where its guard holds here, before any of
  // them is made (they are one moment: a guard is never read over what its fellows write), and then as a change with
  // no guard, so that what is due is not asked again of a later world (a journey's effects, made as it arrives).
  due(changes: readonly Change[]): Change[] {
    if (!changes.some(c => c.when)) { return changes as Change[]; }
    return changes.flatMap(({ when, ...change }) => !when || this.test(when) ? [change as Change] : []);
  }
  // Whether `apply(changes)` would succeed, without building the next world, and keep every count it changes at or
  // above nothing, in all (see Counts): an action that would take one past nothing is not offered. Its values are read
  // as apply reads them, a die as a die (one was read as a count of nothing: the architecture review's A18).
  admits(changes: readonly Change[]): boolean {
    const signatures = World.index(this.module), counts = new Counts();
    for (const change of this.due(changes)) {
      if (change.kind === 'assert' || change.kind === 'retract') {
        if (!signatures.relations.has(change.call.name)) { return false; }
        continue;
      }
      if (!signatures.measures.has(change.call.name)) { return false; }
      if (change.makes && !WorldMade.fits(this, change.makes)) { return false; }
      try {
        const key = World.key(change.call);
        // One that may stop at nothing takes no more than there is (see Counts: the list stops it there).
        const amount = change.kind === 'decrease' && change.toNothing
          ? Math.min(this.number(change.value, {}, counts), Math.max(counts.now(key) ?? this.number(change.call), 0))
          : this.number(change.value, {}, counts);
        const value = Math.min(counts.next(key, change.kind, amount, () => this.number(change.call)),
      World.index(this.module).measures.get(change.call.name) ?? Number.MAX_SAFE_INTEGER);
        if (!Number.isSafeInteger(value)) { return false; }
      } catch { return false; }
    }
    return !counts.past();
  }
  private add(key: string, call: Call) {
    let named = this.byName.get(call.name);
    if (!named) { named = new SharedFacts<Call>(); this.byName.set(call.name, named); this.owned.add(call.name); }
    if (!named.has(key)) { this.sum(key, 1); this.count++; }
    named.set(key, call);
  }
  private put(key: string, m: Measure) {
    let named = this.measuresByName.get(m.call.name);
    if (!named) {
      named = new SharedFacts<Measure>(); this.measuresByName.set(m.call.name, named);
      this.ownedMeasures.add(m.call.name);
    }
    if (!named.has(key)) { this.measureCount++; }
    named.set(key, m); this.sum(`${key}=${m.value}`, 1);
  }
  // Copy-on-write: a forked world shares per-name maps with its parent until it first writes that name, and then
  // shares what it holds still, keeping its own writes apart (SharedFacts, OR-8437: a move had copied all of `at`).
  // Each with its line (FactLineage), so that what is read of it after is read off what it was derived from.
  private named(name: string): Map<string, Call> {
    if (this.owned.has(name)) { return this.byName.get(name)!; }
    const from = this.byName.get(name), own = SharedFacts.of(from);
    FactLineage.derived(from, own); this.byName.set(name, own); this.owned.add(name);
    return own;
  }
  private namedMeasures(name: string): Map<string, Measure> {
    if (this.ownedMeasures.has(name)) { return this.measuresByName.get(name)!; }
    const from = this.measuresByName.get(name), own = SharedFacts.of(from);
    FactLineage.derived(from, own); this.measuresByName.set(name, own); this.ownedMeasures.add(name);
    return own;
  }
  // A name's stamp, or a name's for one first or second argument (Stamps.key: a KeyedRead).
  stamp(name: string): number { return this.stamps.stamp(name); }
  // Its stamps, for a reader that asks often of one thing's (RuleWakes: Stamps.of, Stamps.written).
  get stamping(): Stamps { return this.stamps; }
  // These names' stamps and the world's line, to hold a later world to (see `agrees`).
  stamped(names: readonly string[]): number[] { return [this.lineage, ...names.map(n => this.stamp(n))]; }
  // Whether this world is of the line of the one these stamps were taken of, and has the same stamps for its names:
  // if so, it holds just what that world held of every one of them.
  agrees(names: readonly string[], stamped: readonly number[] | undefined): boolean {
    return stamped?.[0] === this.lineage && this.stamps.agree(names, stamped);
  }

  // Whether two worlds are of one line, so that what each shares with the other is shared (see `differing`).
  sameLine(other: World<WorldDefinition>): boolean { return this.lineage === other.lineage; }
  private change(change: Change, counts: Counts, displaced: Displaced, own = false) {
    const key = World.key(change.call);
    if (change.kind !== 'assert' && change.kind !== 'retract') { this.changeMeasure(change, key, counts, own); return; }
    const relation = World.index(this.module).relations.get(change.call.name);
    if (!relation) { throw new Error(`Cannot write query or unknown relation ${change.call.name}`); }
    // A fact written to what it already is (retracted where it does not hold, asserted where it does) writes nothing,
    // and the relation keeps its stamp and its order, as a measure set to what it is does (OR-1360: the clock's
    // dark(), written every watch, had woken every rule reading it each watch). An exclusive relation's assert is
    // written whole, what it displaces within its list being the list's.
    const held = this.byName.get(change.call.name)?.has(key) ?? false;
    if (change.kind === 'retract' ? !held : held && !relation.exclusive) { return; }
    this.memoSnapshot = undefined; this.stamps.write(change.call.name, change.call.args);
    const named = this.named(change.call.name);
    RelationViews.forget(named);
    if (World.taken(named, key)) { this.sum(key, -1); this.count--; displaced.removed(change.call, key); }
    if (change.kind === 'assert' && relation.exclusive) {
      // A fact displaced is written too, by its own first argument (an exclusive fact of one argument: another's).
      const gone = this.stamps.displaced(change.call.name, named, displaced.take(named, change.call, World.key));
      for (const k of gone) { if (World.taken(named, k)) { this.sum(k, -1); this.count--; } }
    }
    if (change.kind === 'assert') {
      const call = World.taking(change.call, own); World.given(named, key, call); this.sum(key, 1); this.count++;
      displaced.added(call, key);
    } else if (!named.size) { this.byName.delete(change.call.name); this.owned.delete(change.call.name); }
    RelationViews.forget(named);
  }
  // An entry taken from a map being written, or given to it, its line told (FactLineage).
  private static taken<V>(named: Map<string, V>, key: string): boolean {
    const held = named.get(key);
    if (held === undefined) { return false; }
    FactLineage.deleting(named, key, held); return named.delete(key);
  }
  private static given<V>(named: Map<string, V>, key: string, held: V) {
    FactLineage.adding(named, key, held); named.set(key, held);
  }
  // A measure set, raised or lowered; set to what it is, nothing is written and the name keeps its stamp (the clock's
  // hour, day, dark and untilLight, set every watch and mostly unchanged, had stirred every rule reading them: OR-183).
  private changeMeasure(change: Measured, key: string, counts: Counts, own = false) {
    const amount = change.value.kind === 'number' || change.value.kind === 'deem' ? World.literal(change.value)
      : this.number(change.value);
    // A count is what the list does to it in all, stopped at nothing; a quantity set outright may be less (Counts).
    const value = Math.min(counts.next(key, change.kind, amount, () => this.number(change.call)),
      World.index(this.module).measures.get(change.call.name) ?? Number.MAX_SAFE_INTEGER);
    if (!Number.isSafeInteger(value)) { throw new Error(`Invalid quantity for ${World.format(change.call)}`); }
    if ((this.measuresByName.get(change.call.name)?.get(key)?.value ?? 0) === value) { return; }
    this.memoSnapshot = undefined;
    this.stamps.write(change.call.name, change.call.args);
    const { name } = change.call, named = this.namedMeasures(name), held = named.get(key);
    RelationViews.forget(named);
    if (held) { World.taken(named, key); this.sum(`${key}=${held.value}`, -1); this.measureCount--; }
    if (value !== 0) {
      World.given(named, key, { call: World.taking(change.call, own), value }); this.sum(`${key}=${value}`, 1);
      this.measureCount++;
    } else if (!named.size) { this.measuresByName.delete(name); this.ownedMeasures.delete(name); }
    RelationViews.forget(named);
  }
  static literal(value: NumberValue): number {
    if (value.kind !== 'number') { throw new Error('Unresolved Deem expression'); }
    return value.value;
  }
  // The world's content, as a short key: the same for worlds with the same facts and measures, different (but for a
  // chance of about one in 2^64) for any others. Read at once from the sums kept as facts are written.
  key(): string {
    WorldReads.all(); return `${this.count}.${this.measureCount}.${(this.sums[0] >>> 0).toString(36)}.${(this.sums[1] >>> 0)
      .toString(36)}`;
  }
  // Whether another world holds exactly the same facts and measures: a full comparison, not a key's.
  sameAs(other: World<WorldDefinition>): boolean {
    WorldReads.all(); if (this.count !== other.count || this.measureCount !== other.measureCount) { return false; }
    for (const [name, facts] of this.byName) {
      const theirs = other.byName.get(name);
      if (theirs === facts) { continue; }
      for (const key of facts.keys()) { if (!theirs?.has(key)) { return false; } }
    }
    for (const [name, measures] of this.measuresByName) {
      const theirs = other.measuresByName.get(name);
      if (theirs === measures) { continue; }
      for (const [key, m] of measures) { if (theirs?.get(key)?.value !== m.value) { return false; } }
    }
    return true;
  }
  // A fact or measure's two hashes (FNV-1a from two offsets), added to the sums as it is written or taken away.
  private sum(text: string, sign: 1 | -1) {
    let a = 0x811c9dc5, b = 0x9747b28c;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995);
    }
    this.sums[0] = (this.sums[0] + sign * a) | 0; this.sums[1] = (this.sums[1] + sign * b) | 0;
  }
  // Every fact and measure as a line, sorted; or only those of some names.
  describe(names?: Set<string>): string[] {
    const facts = names ? [...names].flatMap(n => [...this.facts(n)?.values() ?? []]) : this.allFacts();
    const measures = names ? [...names].flatMap(n => [...this.values(n)?.values() ?? []])
      : this.allMeasures();
    return [...facts.map(World.format), ...measures.map(entry => `${World.format(entry.call)} = ${entry.value}`)].sort();
  }
  // What changed from an earlier world to this one, as the changes that make the one the other (WorldDiff).
  changesSince(prior: World<WorldDefinition>): Change[] {
    WorldReads.all(); return WorldDiff.since(World.named(prior), World.named(this)); }
  // The facts and measures of these names that differ between an earlier world of this line and this one: held in one
  // and not the other, or of another value (one gone to nothing among them), in no order to count on (WorldDiff).
  differing(prior: World<WorldDefinition>, names: readonly string[]): Call[] {
    return WorldDiff.differing(prior, this, names); }
  // What changed from an earlier world to this one, as "- fact" and "+ fact" lines: of the same line, only what was
  // written since is compared; of another, everything (WorldDiff).
  changes(from: World<WorldDefinition>): string[] { return WorldDiff.changes(from, this); }
  // The same, as values (OR-9505), with who and what was introduced: what a command carries live, its words written
  // only for the history.
  delta(from: World<WorldDefinition>): WorldDelta { return WorldDiff.delta(from, this); }
}
