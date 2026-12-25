import { ComputedRelations, EntityIndex, FactJoin, QueryIndex, QueryProposals, WorldReads, type Call, type Module,
  type Operator, type Predicate, type Query, type Value, type World, type JoinedFacts } from 'kyr-lang';

// What every act of a schema needs of the world, as it is asked: the parts of its precondition's top conjunction that
// hold of any binding it grounds to, read from the compiled precondition (never declared): each part it asks of the
// actor or of named things alone (closed: able(actor), dark()), and the facts it must find (a relation asked with its
// parameters left open: a buyer at the site, a guard on a way), split by what it asks of the place the actor stands at
// (at(actor, site), and every fact that names the site) and what it asks apart from it.
// Asked in turn: the facts of named things alone (a matter raised, a door standing: one key each, seldom written), then
// what else is closed, then the facts apart from the place, then every fact the place first.
// And what it asks a query to propose of the actor (reaches(actor, opponent): someone the company reaches), each
// proposal (QueryProposals, a superset of the query's answers) tried against every part of the precondition that asks
// only of the actor and what the query proposes (able(opponent), distinct(actor, opponent), reaches(actor, opponent),
// not peaceable(opponent)): where none holds of any, no act of the schema does (OR-1700).
interface Proposing { query: Query; args: string[]; open: { name: string; type: string }[]; tests: Predicate[] }
// And what it asks of the actor and the place it stands at alone, and is no plain fact (not indoors(site), a pile lying
// there): tried of that place once the rest is met, before the schema is grounded there.
interface Standing { site: string; tests: Predicate[] }
// Each part with its facts, where it is facts alone (asked by FactJoin, in the order that costs least), else none.
interface Asks { parts: Predicate[]; facts: (JoinedFacts | undefined)[]; proposing: Proposing[]; standing?: Standing }

// Whether a schema's every need can be met in a world, asked before it is grounded: where one is not, it grounds to
// nothing, and what was read to find so is all its grounding read (see KeptGroundings). A schema that needs the
// company to own a coin, or someone here who buys, had read where the company stands on the way to finding there was
// none, so that every move asked it again: some 140 schemas read at(party, ?p), and of a walk's 6,656 groundings asked
// again after a move, 6,034 gave what they had (OR-1600). Now one whose need apart from the place is unmet reads
// nothing of where the company is, and a move leaves it as it was; one whose need of the place is unmet is asked again
// only what it asks of the new place. Each part holds of any binding that holds, so an unmet one is proof that none
// does: never a guess.
export class SchemaAsks {
  private static readonly read = new WeakMap<Module, WeakMap<Operator, Asks>[]>();
  // Whether an act of this schema may hold for the actor (bound, where given): false only where a need is unmet, and
  // then what was read to find that one unmet is noted in the reading under way, and nothing of the needs met before
  // it: the one unmet settles it alone.
  static met(world: World, schema: Operator, actor?: string): boolean {
    const asks = this.of(world, schema, actor !== undefined);
    const bound: Record<string, string> = actor !== undefined ? { actor } : {};
    for (let i = 0; i < asks.parts.length; i++) {
      const part = asks.parts[i]!, facts = asks.facts[i];
      const met = WorldReads.required(() => facts ? FactJoin.holds(world, facts, bound) : world.test(part, bound));
      if (!met) { return false; }
    }
    const { standing } = asks;
    if (standing && !WorldReads.required(() => this.stands(world, standing, actor!))) { return false; }
    for (const need of actor !== undefined ? asks.proposing : []) {
      const met = WorldReads.required(() => this.proposes(world, need, actor!));
      if (!met) { return false; }
    }
    return true;
  }
  private static stands(world: World, { site, tests }: Standing, actor: string): boolean {
    return world.related('at', actor).some(f => tests.every(t => world.test(t, { actor, [site]: f.args[1]! })));
  }
  // Whether anything the query proposes of the actor is of the type asked, and every part asked only of it holds.
  // Where the query is not compiled (QueryProposals: off, or a way it cannot join), it is left to the grounding.
  private static proposes(world: World, need: Proposing, actor: string): boolean {
    const rows = QueryProposals.of(world, need.query, need.args.map(a => a === 'actor' ? actor : a));
    if (!rows) { return true; }
    const byId = EntityIndex.of(world.module.entities).byId;
    return rows.some(row => {
      const bound: Record<string, string> = { actor };
      for (const { name, type } of need.open) {
        const value = row[`?${name}`];
        if (value === undefined || (type !== 'entity' && byId.get(value)?.type !== type)) { return false; }
        bound[name] = value;
      }
      return need.tests.every(t => world.test(t, bound));
    });
  }
  // What a grounding gives, read apart from any reading under way (KYRIE_CHECK_GATES: a schema found unmet grounded
  // anyway, to prove none of it holds, reading nothing into what is kept of it).
  static aside<T>(read: () => T): T { return WorldReads.apart(read).value; }
  private static of(world: World, schema: Operator, bound: boolean): Asks {
    const byModule = this.read.get(world.module) ?? [new WeakMap(), new WeakMap()];
    this.read.set(world.module, byModule);
    const kept = byModule[bound ? 1 : 0]!, had = kept.get(schema);
    if (had) { return had; }
    const asks = this.made(world, schema, bound);
    kept.set(schema, asks);
    return asks;
  }
  private static made(world: World, schema: Operator, bound: boolean): Asks {
    const open = new Set((schema.parameters ?? []).map(p => p.name).filter(n => !bound || n !== 'actor'));
    const closed: Predicate[] = [], facts: Call[] = [];
    for (const part of this.conjuncts(schema.requires)) {
      if (part.kind === 'call' && world.relates(part.name) && !ComputedRelations.has(part.name)) {
        facts.push({ ...part, args: part.args.map(a => open.has(a) ? `?$${a}` : a) });
      } else if (this.names(part).every(n => !open.has(n) && !n.startsWith('?'))) { closed.push(part); }
    }
    const sites = new Set(bound ? facts.filter(f => f.name === 'at' && f.args[0] === 'actor').map(f => f.args[1]!)
      : []);
    const here = facts.filter(f => f.args.some(a => sites.has(a)));
    const named = facts.filter(f => !here.includes(f) && !f.args.some(a => a === 'actor' || a.startsWith('?')));
    const others = facts.filter(f => !here.includes(f) && !named.includes(f)), apart = this.ordered(others);
    // What stands there before where the actor does, so that a move elsewhere, which leaves the one, wakes nothing.
    const [moving, standing] = [true, false].map(m => here.filter(f => f.args.includes('actor') === m));
    const place = here.length ? this.ordered([...standing!, ...moving!, ...others]) : [];
    const asked: [Predicate | undefined, JoinedFacts | undefined][] = [[this.joined(named), FactJoin.of(named)],
      [this.joined(closed), undefined], [this.joined(apart), FactJoin.of(apart)], [this.joined(place),
        FactJoin.of(place)]];
    const kept = asked.filter((a): a is [Predicate, JoinedFacts | undefined] => !!a[0]);
    return { parts: kept.map(a => a[0]), facts: kept.map(a => a[1]),
      proposing: bound ? this.proposing(world, schema) : [],
      ...this.standing(world, schema, open, [...sites].map(a => a.replace('?$', ''))) };
  }
  // What is asked of the place alone, where the actor is asked to stand at one place and no more.
  private static standing(world: World, schema: Operator, open: Set<string>, [site, ...more]: string[]):
    Pick<Asks, 'standing'> {
    if (!site || more.length) { return {}; }
    const tests = this.conjuncts(schema.requires).filter(part => {
      const names = this.names(part);
      return names.includes(site) && !this.fact(world, part)
        && names.every(n => n === site || (!open.has(n) && !n.startsWith('?')));
    });
    return tests.length ? { standing: { site, tests } } : {};
  }
  // Each query the precondition asks of the actor and of parameters it alone would bind (reaches(actor, opponent)).
  private static proposing(world: World, schema: Operator): Proposing[] {
    const parameters = new Map((schema.parameters ?? []).map(p => [p.name, p.type]));
    const conjuncts = this.conjuncts(schema.requires), out: Proposing[] = [];
    for (const part of conjuncts) {
      const query = part.kind === 'call' && !world.relates(part.name) ? QueryIndex.of(world.module, part.name) : undefined;
      if (!query || part.kind !== 'call' || !part.args.includes('actor') || part.args.some(a => a.startsWith('?'))) {
        continue;
      }
      const open = [...new Set(part.args.filter(a => a !== 'actor' && parameters.has(a)))];
      if (!open.length) { continue; }
      out.push({ query, args: part.args.map(a => open.includes(a) ? `?${a}` : a),
        open: open.map(name => ({ name, type: parameters.get(name)! })), tests: this.tests(world, conjuncts, open,
          parameters) });
    }
    return out;
  }
  // The parts tried against each proposal: those that ask of what the query proposes, the facts first and the rest
  // after. Not those asking only of the actor and things named: the closed part, asked and found to hold before any
  // proposal is tried (see met), they had been asked again of each, the dark and what the company is equipped with
  // read again for every thing it reaches (OR-9100).
  private static tests(world: World, conjuncts: Predicate[], open: string[], parameters: Map<string, string>)
    : Predicate[] {
    const asked = new Set(['actor', ...open]);
    const tests = conjuncts.filter(c => this.names(c).every(n => asked.has(n) || !parameters.has(n))
      && this.names(c).some(n => asked.has(n) && n !== 'actor' || n.startsWith('?')));
    return [...tests.filter(c => this.fact(world, c)), ...tests.filter(c => !this.fact(world, c))];
  }
  private static fact(world: World, c: Predicate): boolean {
    return c.kind === 'call' && world.relates(c.name) && !ComputedRelations.has(c.name);
  }
  // The facts in an order that joins each through what is already bound (the actor, a thing named, or a variable an
  // earlier one bound), so that none is asked of a whole relation where a bound name would pick out a few of its facts;
  // and of them only those reached so, through the actor or a thing named: one reached by nothing bound would be asked
  // of its whole relation, for every way the facts before it hold (none at all: a part ends where it needs no more).
  private static ordered(facts: Call[]): Call[] {
    const left = [...facts], out: Call[] = [], bound = new Set<string>();
    let last: readonly string[] = [];
    while (left.length) {
      const next = left.reduce((best, f) => this.score(f, bound, last) > this.score(best, bound, last) ? f : best);
      if (!this.known(next, bound)) { break; }
      left.splice(left.indexOf(next), 1);
      out.push(next);
      for (const a of next.args) { if (a.startsWith('?')) { bound.add(a); } }
      last = next.args;
    }
    return out;
  }
  // How many of a fact's arguments are bound, twice over; and one more where it joins through the fact before it.
  private static score(f: Call, bound: Set<string>, last: readonly string[]): number {
    return 2 * this.known(f, bound) + (f.args.some(a => a.startsWith('?') && last.includes(a)) ? 1 : 0);
  }
  private static known(f: Call, bound: Set<string>): number {
    return f.args.filter(a => !a.startsWith('?') || bound.has(a)).length;
  }
  private static joined(parts: Predicate[]): Predicate | undefined {
    return parts.reduceRight<Predicate | undefined>((right, left) => right ? { kind: 'and', left, right } : left,
      undefined);
  }
  private static conjuncts(p: Predicate): Predicate[] {
    return p.kind === 'and' ? [...this.conjuncts(p.left), ...this.conjuncts(p.right)] : [p];
  }
  // Every name a part asks of: its arguments, and those of what it compares or counts.
  private static names(p: Predicate | Value): string[] {
    switch (p.kind) {
      case 'call': return p.args;
      case 'not': return this.names(p.value);
      case 'and': case 'or': case 'compare': case 'arith': return [...this.names(p.left), ...this.names(p.right)];
      case 'count': return this.names(p.of);
      default: return [];
    }
  }
}
