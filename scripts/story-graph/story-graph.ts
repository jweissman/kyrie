import type { Call, Entity, Objective, Predicate } from 'kyr-lang';
import { ModuleGraph } from '../../src/topology/module-graph';
import type { PlaceGraph } from '../../src/topology/place-graph';
import { Agenda } from './agenda';
import type { Clause } from './clauses';
import { FactStore } from './fact-store';
import { Reaching, type Composed } from './reaching';

export type NodeKind = 'place' | 'act' | 'rule' | 'line' | 'fact' | 'aim' | 'wonder';
export interface StoryNode { id: string; kind: NodeKind; reached: boolean }
// way: from place to place; asks: a fact an act, a rule or a line waits on; gives: what comes of it; at: where it is
// done or told, or a wonder stands; about: what an aim goes toward.
export interface StoryEdge { from: string; to: string; kind: 'way' | 'asks' | 'gives' | 'at' | 'about' }

// A composed world as one graph: its places and the ways between them (ModuleGraph), everything that may be done in it
// or happen, the facts these wait on and give, its aims and its wonders; each with whether play may come to it
// (Reaching). What a condition asks through a query, or under a not, is in what is reached and is no edge here.
export class StoryGraph {
  readonly reaching: Reaching;
  readonly places: PlaceGraph;
  readonly reached: ReadonlySet<string>;
  readonly entities: ReadonlyMap<string, Entity>;
  readonly nodes = new Map<string, StoryNode>();
  readonly edges: StoryEdge[] = [];
  private readonly aside: ReadonlySet<string>;
  constructor(readonly world: Composed) {
    this.reaching = new Reaching(world);
    this.aside = new Set(world.aside ?? []);
    this.entities = new Map(world.module.entities.map(e => [e.id, e]));
    this.places = ModuleGraph.of(world.module, this.start());
    this.reached = this.reaching.places();
    this.make();
  }
  start(): string {
    return this.world.module.initial.find(c => c.kind === 'assert' && c.call.name === 'at'
      && c.call.args[0] === this.world.player)?.call.args[1] ?? '';
  }
  // Whether a declaration is this world's to answer for, and not a head's.
  own(id: string): boolean { return !this.aside.has(id.replace(/__.*$/s, '')); }
  // The facts a module begins with, of one relation.
  initially(name: string): readonly (readonly string[])[] { return this.reaching.held.all(name).map(f => f.args); }
  // The marvels it declares (`Marvel.`), each where it stands.
  wonders(): { id: string; at?: string }[] {
    const at = new Map(this.initially('at').map(([who, where]) => [who!, where!]));
    return this.initially('marvel').map(([id]) => {
      const where = at.get(id!);
      return { id: id!, ...where ? { at: where } : {} };
    });
  }
  aims(): readonly Objective[] { return this.world.module.objectives ?? []; }
  static said(c: Pick<Call, 'name' | 'args'>): string { return `${c.name}(${c.args.join(', ')})`; }
  // Every way a clause may be, its parts (Reaching.read) together.
  clauses(): Map<string, { clause: Clause; fired: boolean }> {
    const out = new Map<string, { clause: Clause; fired: boolean }>();
    for (const c of this.reaching.clauses) {
      const fired = this.reaching.fired.has(c), had = out.get(c.id);
      if (had) { had.fired ||= fired; had.clause = { ...had.clause, gives: [...had.clause.gives, ...c.gives] }; }
      else { out.set(c.id, { clause: c, fired }); }
    }
    return out;
  }
  private make(): void {
    for (const p of this.places.places) { this.node(p.id, 'place', this.reached.has(p.id)); }
    for (const w of this.places.ways) {
      this.edges.push({ from: w.a, to: w.b, kind: 'way' });
      if (!w.oneWay) { this.edges.push({ from: w.b, to: w.a, kind: 'way' }); }
    }
    for (const w of this.wonders()) {
      this.node(w.id, 'wonder', !!w.at && this.reached.has(w.at));
      if (w.at) { this.edges.push({ from: w.id, to: w.at, kind: 'at' }); }
    }
    for (const { clause, fired } of this.clauses().values()) { this.clause(clause, fired); }
    for (const a of this.aims()) {
      this.node(a.id, 'aim', this.reaching.may(a.when));
      this.asked(a.id, a.when);
      for (const t of a.toward ?? []) { this.edges.push({ from: a.id, to: t, kind: 'about' }); }
    }
  }
  private node(id: string, kind: NodeKind, reached: boolean): void {
    if (!this.nodes.has(id)) { this.nodes.set(id, { id, kind, reached }); }
  }
  private clause(c: Clause, fired: boolean): void {
    const kind = { act: 'act', topic: 'act', rule: 'rule', engine: 'rule', told: 'rule', line: 'line' } as const;
    this.node(c.id, kind[c.kind], fired);
    this.asked(c.id, c.when);
    for (const g of c.gives) { this.edges.push({ from: c.id, to: this.fact(g), kind: 'gives' }); }
  }
  private asked(by: string, when: Predicate): void {
    for (const p of Agenda.conjuncts(when)) {
      if (p.kind !== 'call' || this.world.module.queries.some(q => q.name === p.name)) { continue; }
      const [who, where] = p.args;
      if (p.name === 'at' && who === this.world.player && this.entities.has(where!)) {
        this.edges.push({ from: by, to: where!, kind: 'at' });
      } else { this.edges.push({ from: this.fact(p), to: by, kind: 'asks' }); }
    }
  }
  private fact(c: Call): string {
    const id = StoryGraph.said({ ...c, args: c.args.map(a => a.startsWith('?') ? FactStore.any : a) });
    if (!this.nodes.has(id)) { this.node(id, 'fact', c.args.some(a => a.startsWith('?')) || this.reaching.may(c)); }
    return id;
  }
}
