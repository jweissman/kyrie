import type { Change, Predicate, Value, WorldDefinition } from './world-definition';
import { ComputedRelations } from './computed-relations';
import { Reads } from './reads';
import { Stamps } from './stamps';
import type { Picks } from './world-reads';

type Part = Predicate | Value | Change;
// One keyed read apart: its relation or measure, and the argument it is asked of at the first place or the second.
export interface Keyed { name: string; at?: 0 | 1; arg?: string }
// A keyed read: what a reading of the world can turn on, in one of three grains, each stamped by the world's Stamps
// as it is written:
//   name           every fact or value of a relation or measure
//   name ␀ thing   those whose first argument is thing (Stamps.key(name, thing))
//   name ␁ thing   those whose second argument is thing (Stamps.key(name, thing, 1))
// The one vocabulary of what changed and of who must be asked again (OR-1436, OR-1700; the sixth review's step 4):
// a world's change set is the keys its writes stamped; the world's rules held idle (RuleWakes) and the schemas kept
// grounded (KeptGroundings) are each filed by the keys they read (ReadDependents), and only those whose keys were
// stamped since are asked again. A rule's keys are derived from its condition (of); a grounding's from what it read
// as it was grounded (read). A key is sound where every write that could change what was read stamps it: a fact
// asserted or retracted stamps its name and its first and second arguments, and so does one an exclusive fact
// displaces; a value set stamps its name and its arguments.
export class KeyedReads {
  static apart(key: string): Keyed {
    const first = key.indexOf(Stamps.mark);
    if (first >= 0) { return { name: key.slice(0, first), at: 0, arg: key.slice(first + 1) }; }
    const second = key.indexOf(Stamps.second);
    return second < 0 ? { name: key } : { name: key.slice(0, second), at: 1, arg: key.slice(second + 1) };
  }
  static named(key: string): string {
    const first = key.indexOf(Stamps.mark), at = first >= 0 ? first : key.indexOf(Stamps.second);
    return at < 0 ? key : key.slice(0, at);
  }
  // Readable: at(party, ·), at(·, green), at.
  static said(key: string): string {
    const { name, at, arg } = this.apart(key);
    return at === undefined ? name : at === 0 ? `${name}(${arg}, ·)` : `${name}(·, ${arg})`;
  }
  // What a part of a condition reads, derived from it: a stored relation or measure asked of one thing given, not a
  // ?variable, at its first place (state(bell, rung), at(party, ?p), patience(boar)) or failing that at its second
  // (at(?c, green), memberOf(?m, party)), by its name and that thing; anything else (a query, a computed relation, a
  // die, a fact asked with both places open) by its name, with all it reads in turn (Reads.names).
  static of(module: WorldDefinition, part: Part): string[] {
    const keys = new Set<string>();
    this.keys(module, part, keys);
    return [...keys].sort();
  }
  // Whether a part of a condition asks anything of one thing given, at its first place, however it is filed (exact).
  static asks(module: WorldDefinition, part: Part, who: string): boolean {
    switch (part.kind) {
      case 'call': return part.args[0] === who && this.stored(module, part.name);
      case 'not': return this.asks(module, part.value, who);
      case 'and': case 'or': case 'compare': case 'arith':
        return this.asks(module, part.left, who) || this.asks(module, part.right, who);
      default: return part.kind === 'count' && this.asks(module, part.of, who);
    }
  }
  private static readonly drawn = new Set(['dice', 'fortune', 'within', 'strongAt']);
  private static keys(module: WorldDefinition, part: Part, keys: Set<string>) {
    if (part.kind === 'call' && this.stored(module, part.name)) {
      const [first, second] = part.args;
      if (this.given(first)) {
        keys.add(this.exact(part.name, first!, this.given(second) ? second : undefined)); return;
      }
      if (this.given(second)) { keys.add(Stamps.key(part.name, second!, 1)); return; }
    }
    switch (part.kind) {
      case 'not': this.keys(module, part.value, keys); return;
      case 'and': case 'or': case 'compare': case 'arith':
        this.keys(module, part.left, keys); this.keys(module, part.right, keys); return;
      case 'count': this.keys(module, part.of, keys); return;
      default: for (const n of Reads.names(module, [part])) { keys.add(n); }
    }
  }
  // A fact asked for whole, by the one of its ends less often written. The company's is stamped by all it does (every
  // skill it gains, every place it has been, all it hears), so a fact of the company is filed by its other end
  // (capable(·, stealth), been(·, the ford)). Either is sound, a write stamping both. Over the golden walk the rules
  // asked again of a part fell 6,723 -> 4,817, and those solved 3,504 -> 3,499 (25 December).
  private static exact(name: string, first: string, second: string | undefined): string {
    return first === 'party' && second !== undefined ? Stamps.key(name, second, 1) : Stamps.key(name, first);
  }
  private static given(arg: string | undefined): boolean { return arg !== undefined && !arg.startsWith('?'); }
  private static readonly queries = new WeakMap<WorldDefinition, Set<string>>();
  // A relation or measure the world holds as written: not a query, computed or drawn.
  private static stored(module: WorldDefinition, name: string): boolean {
    let queries = this.queries.get(module);
    if (!queries) { queries = new Set(module.queries.map(q => q.name)); this.queries.set(module, queries); }
    return !queries.has(name) && !ComputedRelations.has(name) && !this.drawn.has(name);
  }
  // What a reading read, as keys (see WorldReads): a name read whole by its name; one read only in part by what it
  // picked, at the first place or the second, and a fact or value picked by its key by its first argument (or by its
  // name, where it has none). Undefined where it read everything.
  static read(read: { reads?: readonly string[]; picks?: Picks }): string[] | undefined {
    if (!read.reads) { return undefined; }
    const had = this.reading.get(read);
    if (had) { return had; }
    const keys = this.made(read.reads, read.picks);
    this.reading.set(read, keys);
    return keys;
  }
  // Each reading's keys, made once (a kept grounding is filed again after every act that wakes it).
  private static readonly reading = new WeakMap<object, string[]>();
  private static made(reads: readonly string[], picks: Picks | undefined): string[] {
    const keys = new Set<string>();
    for (const name of reads) {
      const picked = picks?.get(name);
      if (!picked) { keys.add(name); continue; }
      for (const pick of picked) { keys.add(this.picked(name, pick)); }
    }
    return [...keys];
  }
  // A pick (WorldReads.pick: its place, then what it was) as a key, made once each.
  private static readonly picks = new Map<string, Map<string, string>>();
  private static picked(name: string, pick: string): string {
    let byName = this.picks.get(name);
    if (!byName) { byName = new Map(); this.picks.set(name, byName); }
    const had = byName.get(pick);
    if (had !== undefined) { return had; }
    const at = pick.charCodeAt(0) - 48, value = pick.slice(2);
    const key = at === 0 || at === 1 ? Stamps.key(name, value, at) : this.byKey(name, value);
    byName.set(pick, key);
    return key;
  }
  // A fact's or value's key (World.key: the JSON of its name and arguments) by the end it is filed by (exact).
  private static byKey(name: string, key: string): string {
    const args = JSON.parse(key) as string[];
    return args.length > 1 ? this.exact(name, args[1]!, args[2]) : name;
  }
}
