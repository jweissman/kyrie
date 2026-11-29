import { QueryIndex, type Call, type Dependency, type Module, type Operator, type Predicate, type Value,
  type World } from 'kyr-lang';

type Binding = Record<string, string>;
// A query asked of the actor, its parameters left open, and the parts of the precondition that ask only of the actor
// and of them, tested of each proposal (attack's able(opponent), distinct(actor, opponent), not peaceable(opponent)).
interface Need { query: Call; open: string[]; tests: Predicate[] }
// How a need is asked: what a query proposes for its arguments (Operators.proposed, kept a world and carried while what
// it read holds), and whether a value fits a parameter of the schema.
export interface Proposing {
  propose(world: World, query: Call): Binding[]; fits(parameter: string, value: string): boolean;
  // Whether the query is what proposes its open parameters as the schema is grounded (Operators.bindings' order).
  proposes(query: Call): boolean;
}
// What a schema needs of a query asked of its actor, compiled once from its precondition: each query at the top of its
// conjunction asked of the actor and of a parameter left open (attack's reaches(actor, opponent); the ways with
// things' reaches(actor, target)) depends on that query's proposal space for the actor (a Dependency of kind
// candidates: Candidates, a superset of its answers). Asked before the schema is grounded: where it proposes nothing
// that fits the parameter's type (no group the company reaches, for attack), nothing holds, and the grounding is
// nothing, having read only what the proposals read (OR-1700: of the golden walk's attack groundings, most came to
// nothing through that query after every move). Never a guess: every binding that holds is among the proposals.
export class QueryNeeds {
  private static readonly compiled = new WeakMap<Module, WeakMap<Operator, Need[]>>();
  // The queries a schema asks of its actor, as dependencies (for what explains a grounding passed over).
  static dependencies(module: Module, schema: Operator, actor: string): Dependency[] {
    return this.of(module, schema).map(n => ({ kind: 'candidates', query: n.query.name,
      args: n.query.args.map(a => a === 'actor' ? actor : n.open.includes(a) ? `?${a}` : a) }));
  }
  // Whether every query the schema asks of the actor proposes a binding whose open parameters each fit and of which
  // what is asked of them alone holds: false is proof that no act of the schema holds for the actor.
  static met(world: World, schema: Operator, actor: string, how: Proposing): boolean {
    return this.of(world.module, schema).every(n => !how.proposes(n.query) || this.proposes(world, n, actor, how));
  }
  private static proposes(world: World, need: Need, actor: string, how: Proposing): boolean {
    const query = { ...need.query, args: need.query.args.map(a => a === 'actor' ? actor
      : need.open.includes(a) ? `?$${a}` : a) };
    return how.propose(world, query).some(p => {
      if (need.open.some(a => p[`?$${a}`] === undefined)) { return true; }
      if (!need.open.every(a => how.fits(a, p[`?$${a}`]!))) { return false; }
      const b: Binding = { actor, ...Object.fromEntries(need.open.map(a => [a, p[`?$${a}`]!])) };
      return need.tests.every(t => world.test(t, b));
    });
  }
  private static open(schema: Operator, name: string): boolean {
    return (schema.parameters ?? []).some(p => p.name === name);
  }
  private static of(module: Module, schema: Operator): Need[] {
    const byModule = this.compiled.get(module) ?? new WeakMap<Operator, Need[]>();
    this.compiled.set(module, byModule);
    const had = byModule.get(schema);
    if (had) { return had; }
    const parts = this.conjuncts(schema.requires), made: Need[] = [];
    for (const query of parts) {
      if (query.kind !== 'call' || !QueryIndex.of(module, query.name) || !query.args.includes('actor')) { continue; }
      const open = query.args.filter(a => a !== 'actor' && this.open(schema, a));
      if (!open.length) { continue; }
      const asks = new Set(['actor', ...open]);
      const tests = parts.filter(p => p !== query && this.names(p).every(n => asks.has(n) || !this.open(schema, n))
        && this.names(p).some(n => open.includes(n)));
      made.push({ query, open, tests });
    }
    byModule.set(schema, made);
    return made;
  }
  // Every name a part asks of.
  private static names(p: Predicate | Value): string[] {
    switch (p.kind) {
      case 'call': return p.args;
      case 'not': return this.names(p.value);
      case 'and': case 'or': case 'compare': case 'arith': return [...this.names(p.left), ...this.names(p.right)];
      case 'count': return this.names(p.of);
      default: return [];
    }
  }
  private static conjuncts(p: Predicate): Predicate[] {
    return p.kind === 'and' ? [...this.conjuncts(p.left), ...this.conjuncts(p.right)] : [p];
  }
}
