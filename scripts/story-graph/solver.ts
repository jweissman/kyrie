import { ComputedRelations, QueryIndex, type Call, type Module, type Predicate } from 'kyr-lang';
import { FactStore, type Fact } from './fact-store';
import { Nesting } from './nesting';

// may: whether a condition could ever hold, by what may come to hold; must: whether it holds now and nothing found so
// far could end it, by what the world begins with less what may be ended.
type Mode = 'may' | 'must';
export type Binding = Readonly<Record<string, string>>;
interface Goal { p: Predicate; deep: number }
// What is wanted of a solution: the variables an act's effects are written by, each set of them once.
interface Wanted { names: readonly string[]; seen: Set<string>; emit: (b: Binding) => boolean }

// Conditions asked of what may come to hold. It answers yes wherever it cannot tell (a number, a count, the clock, a
// relation the engine writes, a query gone too deep into itself, a search gone on too long), so its no is to be
// trusted and its yes is only "not shown otherwise". `not p` may hold unless p must.
export class Solver {
  static readonly deepest = 10;
  // How long one yes or no is looked for, and every answer of a search for them all.
  static readonly most = 6_000;
  static readonly longest = 3_000_000;
  private readonly bodies = new Map<string, Predicate>();
  private readonly signatures: ReadonlyMap<string, readonly string[]>;
  readonly nesting: Nesting;
  private steps = 0;
  private limit = Solver.most;
  // Searches given up and taken for yes; searches for every answer given up with what they had found.
  tired = 0;
  cut = 0;
  constructor(readonly module: Module, readonly facts: FactStore, readonly held: FactStore,
    readonly open: ReadonlySet<string>) {
    this.signatures = new Map([...module.relations, ...module.measures].map(r => [r.name, r.types]));
    this.nesting = new Nesting(module);
  }
  type(name: string, at: number): string { return this.signatures.get(name)?.[at] ?? 'entity'; }
  may(p: Predicate, b: Binding = {}): boolean {
    this.steps = 0;
    return this.some('may', [{ p, deep: 0 }], b);
  }
  // Every way it may hold, as far as what is wanted can tell them apart; emit gives true to end the search.
  each(p: Predicate, b: Binding, wanted: Wanted): void {
    this.steps = 0; this.limit = Solver.longest;
    this.go('may', [{ p, deep: 0 }], b, wanted);
    this.limit = Solver.most;
  }
  private some(mode: Mode, goals: readonly Goal[], b: Binding): boolean {
    return this.go(mode, goals, b, undefined);
  }
  // True where the search is ended: one solution, where nothing is wanted of it, or as whoever asked says.
  private go(mode: Mode, given: readonly Goal[], b: Binding, wanted: Wanted | undefined): boolean {
    if (++this.steps > this.limit) {
      if (this.steps === this.limit + 1) { if (this.limit === Solver.most) { this.tired++; } else { this.cut++; } }
      return this.limit === Solver.most && mode === 'may';
    }
    if (wanted?.names.every(n => b[n] !== undefined)) { return this.came(given, b, wanted); }
    const goals = given.flatMap(g => this.flat(g));
    if (!goals.length) { return wanted ? this.came([], b, wanted) : true; }
    let at = 0, least = Infinity;
    for (let i = 0; i < goals.length && least > 0; i++) {
      const cost = this.cost(mode, goals[i]!.p, b);
      if (cost < least) { least = cost; at = i; }
    }
    const goal = goals[at]!, rest = goals.toSpliced(at, 1);
    return this.step(mode, goal, { rest, b, wanted });
  }
  private came(rest: readonly Goal[], b: Binding, wanted: Wanted): boolean {
    const key = wanted.names.map(n => b[n] ?? '').join('\u0000');
    if (wanted.seen.has(key)) { return false; }
    const { steps, limit } = this;
    this.steps = 0; this.limit = Solver.most;
    const so = this.some('may', rest, b);
    this.steps = steps + this.steps; this.limit = limit;
    if (!so) { return false; }
    wanted.seen.add(key);
    return wanted.emit(b);
  }
  private flat(g: Goal): Goal[] {
    return g.p.kind === 'and' ? [...this.flat({ ...g, p: g.p.left }), ...this.flat({ ...g, p: g.p.right })] : [g];
  }
  private static value(arg: string, b: Binding): string | undefined { return arg.startsWith('?') ? b[arg] : arg; }
  // What to ask first: what fails at once, then what has fewest answers, and last what only tests what others bind.
  private cost(mode: Mode, p: Predicate, b: Binding): number {
    switch (p.kind) {
      case 'boolean': return 0;
      case 'or': return 5_000;
      case 'call': {
        if (ComputedRelations.has(p.name)) { return p.args.every(a => Solver.value(a, b) !== undefined) ? 1 : 1e7; }
        if (QueryIndex.of(this.module, p.name)) {
          return p.args.every(a => Solver.value(a, b) !== undefined) ? 40 : 4_000;
        }
        if (this.open.has(p.name)) { return mode === 'may' ? 1e6 : 0; }
        return FactStore.length(this.lists(mode, p, b));
      }
      default: return 1e8;
    }
  }
  private lists(mode: Mode, p: Call, b: Binding): (readonly Fact[])[] {
    return (mode === 'may' ? this.facts : this.held).lists(p.name, p.args.map(a => Solver.value(a, b)));
  }
  private step(mode: Mode, goal: Goal, at: { rest: Goal[]; b: Binding; wanted: Wanted | undefined }): boolean {
    const { p, deep } = goal, { rest, b, wanted } = at;
    switch (p.kind) {
      case 'boolean': return p.value && this.go(mode, rest, b, wanted);
      case 'or': return [p.left, p.right].some(q => this.go(mode, [{ p: q, deep }, ...rest], b, wanted));
      case 'not': return !this.some(mode === 'may' ? 'must' : 'may', [{ p: p.value, deep }], b)
        && this.go(mode, rest, b, wanted);
      case 'call': break;
      default: return mode === 'may' && this.go(mode, rest, b, wanted);
    }
    if (ComputedRelations.has(p.name)) { return this.computed(mode, p, b) && this.go(mode, rest, b, wanted); }
    const body = this.body(p);
    if (body) {
      const asked = [{ p: body, deep: deep + 1 }];
      // Of what is known already it is asked once, by itself: its own variables tell the rest nothing.
      const whole = p.args.every(a => Solver.value(a, b) !== undefined);
      if (deep < Solver.deepest && !whole) { return this.go(mode, [...asked, ...rest], b, wanted); }
      return (deep < Solver.deepest ? this.some(mode, asked, b) : mode === 'may') && this.go(mode, rest, b, wanted);
    }
    if (this.open.has(p.name)) { return mode === 'may' && this.go(mode, rest, this.loose(p, b), wanted); }
    return this.matched(mode, p, b, bound => this.go(mode, rest, bound, wanted));
  }
  // What an answer nobody can give leaves unknown: anything of its kind.
  private loose(p: Call, b: Binding): Binding {
    const more = p.args.flatMap((a, i) => a.startsWith('?') && b[a] === undefined ? [[a, `*${this.type(p.name, i)}`]] : []);
    return more.length ? { ...b, ...Object.fromEntries(more) as Record<string, string> } : b;
  }
  private matched(mode: Mode, p: Call, b: Binding, on: (b: Binding) => boolean): boolean {
    const seen = new Set<string>();
    for (const list of this.lists(mode, p, b)) {
      // By index: what is found may add to the list as it is gone through, and that is asked again when it does.
      for (let i = 0, n = list.length; i < n; i++) {
        const fact = list[i]!, more = fact.gone && mode === 'must' ? undefined : this.unified(mode, p, fact.args, b);
        if (!more) { continue; }
        const key = Object.values(more).join('\u0000');
        if (seen.has(key)) { continue; }
        seen.add(key);
        if (on(key ? { ...b, ...more } : b)) { return true; }
      }
    }
    return false;
  }
  // What a fact come to hold binds of a call asked for it, or nothing.
  found(asked: Call, fact: Call): Binding | undefined { return this.unified('may', asked, fact.args, {}); }
  // What a fact binds of what is asked, or nothing where it is not one asked for.
  private unified(mode: Mode, p: Call, args: readonly string[], b: Binding): Record<string, string> | undefined {
    if (args.length !== p.args.length) { return undefined; }
    const more: Record<string, string> = {};
    for (let i = 0; i < args.length; i++) {
      const asked = p.args[i]!, is = args[i]!, had = asked.startsWith('?') ? b[asked] ?? more[asked] : asked;
      if (had === undefined) { more[asked] = is; continue; }
      if (had === is) { continue; }
      if (mode === 'must' || !this.facts.meet(had, is)) { return undefined; }
      // Anything of a kind, found to be this one of it.
      if (asked.startsWith('?') && FactStore.wild(had) && Solver.told.has(had)) { more[asked] = is; }
    }
    return more;
  }
  // The kinds a wildcard is narrowed in, once a fact says which: elsewhere (goods, people of a company, spells) one is
  // as good as another, and going through them all tells nothing.
  private static readonly told = new Set(['*place', '*passage', '*group', '*thing', '*fact', '*entity', '*source',
    '*condition', '*change', '*scenery']);
  private computed(mode: Mode, p: Call, b: Binding): boolean {
    const [a, c] = p.args.map(x => Solver.value(x, b));
    if (a === undefined || c === undefined || FactStore.wild(a) || FactStore.wild(c)) { return mode === 'may'; }
    if (p.name === 'distinct') { return a !== c; }
    if (p.name !== 'within') { return mode === 'may'; }
    if (this.nesting.of(a).length) { return this.nesting.holds(c, a); }
    return mode === 'may' && this.facts.lists('at', [a, undefined]).some(l => l.some(({ args: [, where] }) =>
      FactStore.wild(where) || this.nesting.holds(c, where!)));
  }
  // A query's body asked of what it is asked of here, each of its own variables named apart.
  private body(p: Call): Predicate | undefined {
    const query = QueryIndex.of(this.module, p.name);
    if (!query) { return undefined; }
    const key = `${p.name}\u0000${p.args.join('\u0000')}`, had = this.bodies.get(key);
    if (had) { return had; }
    const given = new Map(query.parameters.map((x, i) => [x.name, p.args[i]!])), own = `~${this.bodies.size}`;
    const made = Solver.renamed(query.body, a => given.get(a) ?? given.get(a.slice(1)) ?? (a.startsWith('?') ? a + own : a));
    this.bodies.set(key, made);
    return made;
  }
  static renamed(p: Predicate, f: (arg: string) => string): Predicate {
    switch (p.kind) {
      case 'call': return { ...p, args: p.args.map(f) };
      case 'not': return { ...p, value: this.renamed(p.value, f) };
      case 'and': case 'or': return { ...p, left: this.renamed(p.left, f), right: this.renamed(p.right, f) };
      default: return p;
    }
  }
}
