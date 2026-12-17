import type { Call, Module, Predicate, Query } from './module';
import { ComputedRelations } from './computed-relations';
import { QueryIndex } from './query-index';
import type { World } from './world';
import { WorldMemo } from './world-memo';

type Binding = Record<string, string>;
// A query's proposals compiled for one pattern of what is given (OR-1700): its body as ways (the disjuncts of its
// positive stored facts, each query it asks inlined, every negation, comparison and computed relation dropped), each
// way's facts in an order that reaches every one through a place already known, by the world's index of a relation by
// its first or second argument. None is asked of its whole relation.
interface Plan { ways: Call[][]; open: number[] }

// What a query asked with some of its arguments given proposes for the rest: a superset of its answers (each way is
// implied by a disjunct of the body, and drops only what narrows), as Candidates' are, found by joins from what is
// given. Candidates asks the body left to right: reaches(party, ?t) began with noticed(?t, party), every fact of
// revealedBy and of inside asked to find the few the company might reach (2.8 ms a world after every move, attack
// its first asker: 37 of its 45 groundings on the golden walk came to nothing). Undefined where a way cannot be so
// joined (a fact reached through nothing given, a body too wide): the caller asks Candidates.
export class QueryProposals {
  // Off, nothing is compiled: the full computation, Candidates' (the oracle's: test/proposals-equal-full).
  static compiled = true;
  private static readonly plans = new WeakMap<Module, Map<string, Plan | null>>();
  private static readonly depth = 3;
  private static readonly widest = 32;
  // What the query proposes for each argument asked open (a ?name), given back under that name: found once a world
  // for each pattern of what is given, and carried on to the next world while what it read holds there (WorldMemo's
  // across), whoever asks it (a schema's need of it, its grounding: SchemaAsks, Operators).
  static of(world: World, query: Query, args: readonly string[]): Binding[] | undefined {
    if (!this.compiled) { return undefined; }
    const plan = this.plan(world, query, args.map(a => a.startsWith('?')));
    if (!plan) { return undefined; }
    const found = this.found.of(world, `${query.name}(${args.map(a => a.startsWith('?') ? '?' : a).join(',')})`,
      () => this.joined(world, plan, args));
    return found.map(values => {
      const out: Binding = {};
      plan.open.forEach((i, at) => { out[args[i]!] = values[at]!; });
      return out;
    });
  }
  private static readonly found = new WorldMemo<string[][]>(true, 'queries carried');
  private static joined(world: World, plan: Plan, args: readonly string[]): string[][] {
    const given: Binding = {};
    args.forEach((a, i) => { if (!a.startsWith('?')) { given[`?@${i}`] = a; } });
    const out = new Map<string, string[]>();
    for (const way of plan.ways) {
      let rows = [given];
      for (const fact of way) {
        if (!rows.length) { break; }
        rows = rows.flatMap(row => [...world.solve(fact, row)]);
      }
      for (const row of rows) {
        const values = plan.open.map(i => row[`?@${i}`]!);
        out.set(values.join('\u0000'), values);
      }
    }
    return [...out.values()];
  }
  private static plan(world: World, query: Query, open: boolean[]): Plan | undefined {
    const byModule = this.plans.get(world.module) ?? new Map<string, Plan | null>();
    this.plans.set(world.module, byModule);
    const key = `${query.name}/${open.map(o => o ? '?' : '!').join('')}`;
    if (!byModule.has(key)) { byModule.set(key, this.made(world, query, open)); }
    return byModule.get(key) ?? undefined;
  }
  private static made(world: World, query: Query, open: boolean[]): Plan | null {
    const named = new Map(query.parameters.map((p, i) => [p.name, `?@${i}`]));
    const ways = this.ways(world, this.renamed(query.body, named, 'q'), 0);
    if (!ways) { return null; }
    const wanted = open.flatMap((o, i) => o ? [`?@${i}`] : []), ordered: Call[][] = [];
    for (const way of this.narrowest(ways)) {
      const facts = this.ordered(way, new Set(open.flatMap((o, i) => o ? [] : [`?@${i}`])));
      if (!facts) { return null; }
      if (!wanted.every(v => facts.some(f => f.args.includes(v)))) { return null; }
      ordered.push(facts);
    }
    return { ways: ordered, open: open.flatMap((o, i) => o ? [i] : []) };
  }
  // The body's disjuncts, each its positive stored facts; null where they grow too many.
  private static ways(world: World, p: Predicate, depth: number): Call[][] | null {
    switch (p.kind) {
      case 'boolean': return p.value ? [[]] : [];
      case 'or': {
        const l = this.ways(world, p.left, depth), r = this.ways(world, p.right, depth);
        return l && r && l.length + r.length <= this.widest ? [...l, ...r] : null;
      }
      case 'and': {
        const l = this.ways(world, p.left, depth), r = this.ways(world, p.right, depth);
        if (!l || !r || l.length * r.length > this.widest) { return null; }
        return l.flatMap(a => r.map(b => [...a, ...b]));
      }
      case 'call': return this.call(world, p, depth);
      default: return [[]];
    }
  }
  private static call(world: World, p: Call, depth: number): Call[][] | null {
    if (world.relates(p.name)) { return ComputedRelations.has(p.name) ? [[]] : [[p]]; }
    const query = QueryIndex.of(world.module, p.name);
    if (!query || depth >= this.depth) { return [[]]; }
    const named = new Map(query.parameters.map((q, i) => [q.name, p.args[i]!]));
    return this.ways(world, this.renamed(query.body, named, `${p.name}${depth}.${p.args.join('.')}`), depth + 1);
  }
  // A body under the asker's names: its parameters as asked, its own ?variables made its own.
  private static renamed(p: Predicate, named: Map<string, string>, own: string): Predicate {
    switch (p.kind) {
      case 'call': return { ...p, args: p.args.map(a => named.get(a) ?? (a.startsWith('?') ? `?${own}:${a.slice(1)}` : a)) };
      case 'not': return { ...p, value: this.renamed(p.value, named, own) };
      case 'and': case 'or': return { ...p, left: this.renamed(p.left, named, own), right: this.renamed(p.right, named, own) };
      default: return p;
    }
  }
  // Each way that no narrower way covers (its facts a superset of another's propose no more than it).
  private static narrowest(ways: Call[][]): Call[][] {
    const keys = ways.map(w => new Set(w.map(f => `${f.name}(${f.args.join(',')})`)));
    return ways.filter((_, i) => !keys.some((k, j) => j !== i && k.size <= keys[i]!.size
      && [...k].every(f => keys[i]!.has(f)) && (k.size < keys[i]!.size || j < i)));
  }
  // The facts each reached through a place known (a name, or a variable bound by those before), the most known first;
  // a fact never so reached is left out (it only narrows). Undefined where none is reached at all from what is given.
  private static ordered(way: Call[], bound: Set<string>): Call[] | undefined {
    const left = [...way], out: Call[] = [];
    for (;;) {
      const next = left.filter(f => this.reached(f, bound)).reduce<Call | undefined>((best, f) => !best
        || this.known(f, bound) > this.known(best, bound) ? f : best, undefined);
      if (!next) { break; }
      left.splice(left.indexOf(next), 1);
      out.push(next);
      for (const a of next.args) { if (a.startsWith('?')) { bound.add(a); } }
    }
    return out.length || !way.length ? out : undefined;
  }
  // Whether a fact's first or second place is known: the world's index of the relation by it picks out its few facts.
  private static reached(f: Call, bound: Set<string>): boolean {
    return [f.args[0], f.args[1]].some(a => a !== undefined && (!a.startsWith('?') || bound.has(a)));
  }
  private static known(f: Call, bound: Set<string>): number {
    return f.args.filter(a => !a.startsWith('?') || bound.has(a)).length;
  }
}
