import { ModuleWriter, type Call, type Module, type Predicate } from 'kyr-lang';
import { EngineWrites } from '../../src/campaign/engine-writes';
import { Agenda, type Waiting } from './agenda';
import { Clauses, type Clause, type Doer } from './clauses';
import { FactStore } from './fact-store';
import { Polarity } from './polarity';
import { Solver, type Binding } from './solver';

// What a world is read from: its module as composed, whose company it is, and who else acts.
// aside: the installations that are only heads there, whose bodies join later. shared: the facts one module has of
// another, or gives it, which a module not here may teach.
export interface Composed { module: Module; player: string; doers?: readonly Doer[]; aside?: readonly string[];
  shared?: readonly string[] }

// What may come to hold in a world, from what it declares alone: no campaign, no turn. A fixpoint over its clauses that
// never takes a fact back (a relaxation, as a planner's: what has held may be used for ever after), and that says yes
// wherever it cannot tell (Solver). So it finds too much and never too little: what it does not reach cannot be
// reached by any play but one it leaves out, and what it reaches is only not shown unreachable. Left out, and so to be
// remembered of a finding: spells that carry the company or open a way, what the engine writes of itself beyond the
// relations named here (open), a band drawn from room to room (drawn), and what a world takes up later (an adventure's
// body behind its head, the country past its march). A relation the engine writes is taken to hold whenever it is asked
// for (open), but for the few whose writing is said below: where the company and everyone is, what the company knows,
// how things stand, what lies where it can be had.
export class Reaching {
  // Written by the engine and followed all the same: by an act's or a rule's changes, a line's teaching, and `own`.
  private static readonly followed = ['at', 'knows', 'been', 'state', 'ownedItem', 'established', 'tried', 'within',
    'sees', 'distinct', 'company'];
  private static readonly drawn: ReadonlySet<string> = new Set(['drawn_with', 'sound_carries', 'rouse', 'draw_out', 'office_at']);
  static readonly item = '~item';
  readonly facts: FactStore;
  // What it begins with, each marked gone once something found so far could end it.
  readonly held: FactStore;
  readonly solver: Solver;
  readonly clauses: Clause[];
  readonly fired = new Set<Clause>();
  private readonly types: Map<string, string>;
  private readonly exclusive: ReadonlySet<string>;
  private readonly agenda: Agenda;
  readonly player: string;
  // Whoever and whatever some condition asks the whereabouts of by name.
  private readonly asked: ReadonlySet<string>;
  solved = 0;
  constructor(readonly world: Composed) {
    const { module, player } = world;
    this.player = player;
    this.types = new Map(module.entities.map(e => [e.id, e.type]));
    this.exclusive = new Set(module.relations.filter(r => r.exclusive).map(r => r.name));
    this.facts = new FactStore(this.types); this.held = new FactStore(this.types);
    const open = new Set([...EngineWrites.names].filter(n => !Reaching.followed.includes(n)));
    this.solver = new Solver(module, this.facts, this.held, open);
    const said = Clauses.of(module, player, world.doers);
    this.asked = new Set([...said.map(c => c.when), ...module.queries.map(q => q.body)].flatMap(Reaching.whereabouts));
    this.clauses = this.read([...said.map(c => this.along(this.anyone(c))), ...this.own()]);
    this.agenda = new Agenda(module, player, open);
    this.begin();
    for (const c of this.clauses) { this.agenda.file(c); }
    for (let n = this.agenda.next(); n; n = this.agenda.next()) { this.solve(n.w, n.news); }
  }
  type(id: string): string | undefined { return this.types.get(id); }
  may(p: Predicate): boolean { return this.solver.may(p); }
  // Every place the company may come to stand.
  places(): Set<string> {
    return new Set(this.facts.lists('at', [this.player, undefined]).flat()
      .filter(f => f.args[0] === this.player).map(f => f.args[1]!));
  }
  knows(fact: string): boolean { return this.may(ModuleWriter.call('knows', this.player, fact)); }
  // What the engine does of itself that is followed: a thing lying where the company may stand, or in something open
  // there, may be had.
  private own(): Clause[] {
    const { module, player } = this.world;
    const has = new Set([...module.relations, ...module.queries].map(r => r.name));
    if (!has.has('ownedItem')) { return []; }
    const at = this.call('at', player, '?here'), item = this.call(Reaching.item, '?i');
    const shut: Predicate[] = has.has('shut') ? [{ kind: 'not', value: this.call('shut', '?box') }] : [];
    const inside = [at, this.call('at', '?box', '?here'), this.call('inside', '?i', '?box'), item, ...shut];
    return [this.had('take', [at, this.call('at', '?i', '?here'), item]),
      ...has.has('inside') ? [this.had('take_out', inside)] : [],
      // Once had, it may be set down anywhere.
      ...[...this.asked].filter(i => this.types.get(i) === 'item').map(i => ({
        ...this.had(`put:${i}`, [this.call('ownedItem', i, '?m')]),
        gives: [this.call('at', i, '*place')], takes: [] }))];
  }
  private call(name: string, ...args: string[]): Call { return ModuleWriter.call(name, ...args); }
  private had(by: string, all: readonly Predicate[]): Clause {
    const id = `engine:${by}`, when = all.reduce((left, right) => ({ kind: 'and', left, right }));
    return { id, of: id, kind: 'engine', when, gives: [this.call('ownedItem', '?i', '*member')],
      takes: [this.call('at', '?i', '*place')] };
  }
  // What one of the shared rules' own acts and rules gives of somebody, given of anybody: a rule of how people deal
  // with one another (who greets, forgives, tolerates whom) had made most of the facts there were, one for each two
  // of them. What it does to a thing stays that thing's (state, tried). Somebody moved by one (come on by an hour's
  // exploring) may be anywhere from then on; but a band drawn out from room to room is not followed.
  private anyone(c: Clause): Clause {
    if (c.of.includes('__')) { return c; }
    const drawn = Reaching.drawn.has(c.of);
    return { ...c, takes: c.takes.filter(t => t.name !== 'at').map(t => this.wide(c, t)),
      gives: c.gives.filter(g => g.name !== 'at' || g.args[0] === this.player || !drawn).map(g =>
        g.name !== 'at' ? this.wide(c, g) : g.args[0] === this.player ? g : this.call('at', g.args[0]!, '*place')) };
  }
  // Whoever comes along with the company may be wherever it goes, and stay there.
  private along(c: Clause): Clause {
    const followers = c.gives.filter(g => ['following', 'travelsWith'].includes(g.name) && g.args[1] !== g.args[0]
      && (g.args[1] === this.player || g.args[1]!.startsWith('?')));
    return followers.length ? { ...c, gives: [...c.gives, ...followers.map(g => this.call('at', g.args[0]!, '*place'))] } : c;
  }
  private wide(c: Clause, call: Call): Call {
    return { ...call, args: call.args.map((a, i) => {
      const type = this.solver.type(call.name, i);
      return a.startsWith('?') && (['group', 'member', 'item'].includes(type)
        || type === 'entity' && !['state', 'tried'].includes(call.name)
        || type === 'place' && c.kind === 'rule' && call.name !== 'been') ? `*${type}` : a;
    }) };
  }
  // The clauses as they are asked: what they give and end that nothing here reads left out (how somebody came, what
  // is told of it), and the rest apart by what they are written by, so that a place is not found again for each way.
  private read(all: readonly Clause[]): Clause[] {
    const { module } = this.world, read = new Polarity(module, [...all.map(c => c.when),
      ...(module.objectives ?? []).flatMap(o => [o.when, { kind: 'not' as const, value: o.when }, o.until]),
      ...Object.values(module.seen ?? {})]);
    const told = { gives: new Set([...read.holds, 'at', 'knows', 'state']), takes: read.fails };
    return all.flatMap(c => {
      const parts = new Map<string, Clause>();
      for (const [list, calls] of [['gives', c.gives], ['takes', c.takes]] as const) {
        for (const call of calls.filter(x => told[list].has(x.name) || (list === 'gives' && this.exclusive.has(x.name) && read.fails.has(x.name)))) {
          const key = [...new Set(call.args.filter(a => a.startsWith('?')))].sort().join(' ');
          const part = parts.get(key) ?? { ...c, gives: [], takes: [] };
          part[list].push(call); parts.set(key, part);
        }
      }
      return parts.size ? [...parts.values()] : [{ ...c, gives: [], takes: [] }];
    });
  }
  private static readonly whereabouts = (p: Predicate): string[] => p.kind === 'call'
    ? p.name === 'at' && !p.args[0]!.startsWith('?') ? [p.args[0]!] : []
    : p.kind === 'not' ? Reaching.whereabouts(p.value)
      : p.kind === 'and' || p.kind === 'or' ? [...Reaching.whereabouts(p.left), ...Reaching.whereabouts(p.right)] : [];
  private begin(): void {
    const { module, doers = [] } = this.world, placed = new Set<string>();
    for (const c of module.initial) {
      if (c.kind !== 'assert') { continue; }
      if (c.call.name === 'at' || c.call.name === 'inside') { placed.add(c.call.args[0]!); }
      this.held.add(c.call); this.give(c.call);
    }
    for (const e of module.entities) {
      if (e.type !== 'item') { continue; }
      this.give(ModuleWriter.call(Reaching.item, e.id));
      // Lying nowhere, it is somebody's, sold, or made: had, for all that can be told.
      if (!placed.has(e.id)) { this.give(ModuleWriter.call('ownedItem', e.id, '*member')); }
    }
    // Whoever has the way to go about may be anywhere.
    for (const d of doers) { if (d.actions.includes('go')) { this.give(ModuleWriter.call('at', d.id, '*place')); } }
    this.give(ModuleWriter.call('company', this.player));
    for (const type of ['group', 'member']) { this.take(ModuleWriter.call('state', `*${type}`, '*condition')); }
    this.later();
    // Nobody is bound to stay where they are.
    this.take(ModuleWriter.call('at', '*group', '*place'));
  }
  // What an adventure still to join may say, once it has, of the gate it lies behind: that what was told of it is old.
  private later(): void {
    // (An adventure a country holds is installed as p<name>, behind the country's gate_<name>.)
    const gates = (this.world.aside ?? []).map(id => `__gate_${id.slice(1)}_`);
    for (const e of this.world.module.entities) {
      if (e.type === 'fact' && gates.some(g => e.id.includes(g))) { this.give(ModuleWriter.call('stale', e.id)); }
    }
  }
  private give(call: Call): void {
    const [first, last] = [call.args[0], call.args.at(-1)];
    if (this.exclusive.has(call.name)) {
      this.take({ ...call, args: [...call.args.slice(0, -1), `*${this.solver.type(call.name, call.args.length - 1)}`] }, last);
    }
    if (!this.facts.add(call)) { return; }
    this.agenda.wake(call);
    if (call.name === 'at' && first === this.player && !FactStore.wild(last)) {
      for (const p of this.solver.nesting.of(last!)) { this.give(ModuleWriter.call('been', this.player, p)); }
    }
  }
  // Something it began with may be so no longer. but: what it is displaced by.
  private take(call: Call, but?: string): void {
    for (const list of this.held.lists(call.name, call.args)) {
      for (const f of list) {
        if (f.gone || f.args.at(-1) === but || !f.args.every((a, i) => this.held.meet(a, call.args[i]!))) { continue; }
        f.gone = true;
        this.agenda.wake({ ...call, args: [...f.args] }, true);
      }
    }
  }
  private solve(w: Waiting, news: readonly Call[] | undefined): void {
    const { clause, names } = w, found: Record<string, string>[] = [];
    const wanted = { names, seen: w.seen, emit: this.gather.bind(this, found, !names.length) };
    if (!news) { this.solver.each(clause.when, {}, wanted); this.solved++; }
    for (const call of news ?? []) {
      for (const given of (w.asks.get(call.name) ?? []).map(a => this.solver.found(a, call)).filter(b => !!b)) {
        if (names.length || !found.length) { this.solver.each(clause.when, given, wanted); this.solved++; }
      }
    }
    if (found.length) { this.fired.add(clause); w.done = !names.length; }
    for (const b of found) {
      for (const c of clause.gives) { this.give(this.bound(c, b)); }
      for (const c of clause.takes) { this.take(this.bound(c, b)); }
    }
  }
  // Keeps what is found; whether one is enough.
  private gather(found: Record<string, string>[], enough: boolean, b: Binding): boolean {
    found.push({ ...b });
    return enough;
  }
  private bound(c: Call, b: Record<string, string>): Call {
    return { ...c, args: c.args.map((a, i) => a.startsWith('?') ? b[a] ?? `*${this.solver.type(c.name, i)}` : a) };
  }
}
