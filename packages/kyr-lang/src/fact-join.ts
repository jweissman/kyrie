import type { Call, WorldDefinition } from './world-definition';
import { RelationViews } from './relation-views';
import { World } from './world';

type Binding = Record<string, string>;
// A conjunction of facts asked by FactJoin: its facts parted by the ?variables they share (see of).
export interface JoinedFacts { readonly parts: readonly (readonly Call[])[] }
interface Join { world: World<WorldDefinition>; facts: readonly Call[]; used: boolean[] }
// Whether some binding of their ?variables makes every one of these facts hold: a conjunction of a module's stored
// relations asked only for whether it holds, never for its answers, and so asked in whatever order costs least. Each
// step takes the fact the world holds fewest of under what is bound so far (by an argument bound, else the whole
// relation), a fact all of whose arguments are bound tested first; what is counted to choose is read of nothing, and
// what is then asked of the world is read as World.solve reads it (WorldReads), so that what was read is the whole of
// what the answer rests on. In the order written, a test of a company's place had gone through every way in the
// country to find those into it (connects(?way, ?whence, site), its third argument the one bound) before asking
// whether any of the dozen who could be drawn out stood beyond one (OR-9141).
// For relations alone (World.relates, none computed): a query, a negation or a comparison is World.test's.
export class FactJoin {
  // The facts parted by the ?variables they share (those bound named), those asking of none alone and first: a part
  // holds whatever the others bind, so each is asked once, by itself. Joined as one, a part that fails had been asked
  // again for every way an earlier one holds (the company's carriers and all they carry, for want of a box where it
  // stands). Made once by its asker, with the joined facts it is asked for.
  static of(facts: readonly Call[], bound: readonly string[] = []): JoinedFacts {
    const parted: { facts: Call[]; names: Set<string> }[] = [], closed: Call[][] = [];
    for (const fact of facts) {
      const names = fact.args.filter(a => a.charCodeAt(0) === 63 && !bound.includes(a));
      if (!names.length) { closed.push([fact]); continue; }
      const joins = parted.filter(p => names.some(n => p.names.has(n)));
      const into = { facts: [...joins.flatMap(p => p.facts), fact],
        names: new Set([...joins.flatMap(p => [...p.names]), ...names]) };
      for (const p of joins) { parted.splice(parted.indexOf(p), 1); }
      parted.push(into);
    }
    return { parts: [...closed, ...parted.map(p => p.facts)] };
  }
  // Whether they hold under this binding (its names those the parts were made with).
  static holds(world: World<WorldDefinition>, joined: JoinedFacts, b: Binding = {}): boolean {
    return joined.parts.every(facts => this.joined({ world, facts, used: new Array<boolean>(facts.length).fill(false) },
      facts.length, b));
  }
  // How many facts of a relation there are (with this argument at this place): read of nothing, to choose by.
  static sized(world: World<WorldDefinition>, name: string, at?: 0 | 1, value?: string): number {
    const facts = world.held(name)[0];
    if (!facts) { return 0; }
    return at === undefined ? facts.size : RelationViews.by(facts, at, value!).length;
  }
  // The facts not yet used, joined under what is bound: one every argument of which is bound tested as it comes (no
  // count asked), else the one picking out fewest.
  private static joined(join: Join, left: number, b: Binding): boolean {
    if (!left) { return true; }
    const { world, facts, used } = join, best = this.next(join, left, b), fact = facts[best]!;
    const args = fact.args.map(a => b[a] ?? a);
    used[best] = true;
    try {
      if (!args.some(a => a.charCodeAt(0) === 63)) {
        return world.holds(World.key({ ...fact, args })) && this.joined(join, left - 1, b);
      }
      for (const found of this.facts(world, fact.name, args)) {
        const next = this.match(found, args, b);
        if (next && this.joined(join, left - 1, next)) { return true; }
      }
      return false;
    } finally { used[best] = false; }
  }
  private static next({ world, facts, used }: Join, left: number, b: Binding): number {
    for (let i = 0; i < facts.length; i++) { if (!used[i] && this.closed(facts[i]!, b)) { return i; } }
    if (left === 1) { return used.indexOf(false); }
    let best = -1, cost = Infinity;
    for (let j = 0; j < facts.length; j++) {
      if (used[j]) { continue; }
      const c = this.cost(world, facts[j]!, b);
      if (best < 0 || c < cost) { cost = c; best = j; }
    }
    return best;
  }
  private static closed(fact: Call, b: Binding): boolean {
    for (const a of fact.args) { if (a.charCodeAt(0) === 63 && b[a] === undefined) { return false; } }
    return true;
  }
  // How many facts the world holds that a fact may match as bound (by an argument bound, else all of its relation).
  private static cost(world: World<WorldDefinition>, fact: Call, b: Binding): number {
    const args = fact.args, first = this.value(args[0]!, b), second = args.length > 1 ? this.value(args[1]!, b)
      : undefined;
    if (first === undefined && second === undefined) { return this.sized(world, fact.name); }
    return Math.min(first === undefined ? Infinity : this.sized(world, fact.name, 0, first),
      second === undefined ? Infinity : this.sized(world, fact.name, 1, second));
  }
  private static value(a: string, b: Binding): string | undefined {
    return a.charCodeAt(0) === 63 ? b[a] : b[a] ?? a;
  }
  // The facts asked, by the bound argument picking out fewer, as World.solve asks them (and so reads them).
  private static facts(world: World<WorldDefinition>, name: string, args: string[]): readonly Call[] {
    const first = args[0]!.startsWith('?') ? undefined : args[0], second = args.length > 1
      && !args[1]!.startsWith('?') ? args[1] : undefined;
    if (first !== undefined && (second === undefined
      || this.sized(world, name, 0, first) <= this.sized(world, name, 1, second))) {
      return world.related(name, first);
    }
    return second !== undefined ? world.relatedTo(name, second) : world.related(name);
  }
  private static match(fact: Call, args: string[], b: Binding): Binding | undefined {
    let next: Binding | undefined;
    for (let i = 0; i < fact.args.length; i++) {
      const arg = args[i]!, value = fact.args[i]!;
      if (!arg.startsWith('?')) { if (arg !== value) { return undefined; } continue; }
      const have = (next ?? b)[arg];
      if (have !== undefined) { if (have !== value) { return undefined; } continue; }
      next ??= { ...b }; next[arg] = value;
    }
    return next ?? b;
  }
}
