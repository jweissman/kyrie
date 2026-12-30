import type { Call } from 'kyr-lang';

// A fact, or a pattern of facts: an argument given as `*type` stands for anything of that type.
export interface Fact { readonly args: readonly string[]; gone?: true }
interface Named { all: Fact[]; keys: Set<string>; by: Map<string, Fact[]>[] }

// What may come to hold in a world as it is played, and which of what it begins with may cease to: facts by their
// relation, looked up by any of their first three arguments. Nothing is ever taken out of it (Reaching).
export class FactStore {
  static readonly any = '*';
  // Where a fact with a wildcard at a place is filed.
  private static readonly loose = '*';
  private readonly by = new Map<string, Named>();
  size = 0;
  constructor(private readonly types: ReadonlyMap<string, string>) {}
  static wild(arg: string | undefined): boolean { return arg !== undefined && arg.startsWith('*'); }
  // Whether something is what a wildcard stands for.
  is(id: string, wild: string): boolean {
    const type = wild.slice(1);
    return type === 'entity' || type === '' || (this.wildType(id) ?? type) === type;
  }
  private wildType(id: string): string | undefined { return FactStore.wild(id) ? id.slice(1) : this.types.get(id); }
  // Whether two arguments may be one thing.
  meet(a: string, b: string): boolean {
    if (a === b) { return true; }
    return (FactStore.wild(a) && this.is(b, a)) || (FactStore.wild(b) && this.is(a, b));
  }
  // Whether the fact was not held already.
  add(call: Pick<Call, 'name' | 'args'>): Fact | undefined {
    const named = this.named(call.name), key = call.args.join('\u0000');
    if (named.keys.has(key)) { return undefined; }
    named.keys.add(key);
    const fact: Fact = { args: call.args };
    named.all.push(fact); this.size++;
    for (const [i, by] of named.by.entries()) { FactStore.file(by, call.args[i], fact); }
    return fact;
  }
  private static file(into: Map<string, Fact[]>, arg: string | undefined, fact: Fact): void {
    if (arg === undefined) { return; }
    const key = this.wild(arg) ? this.loose : arg, list = into.get(key);
    if (list) { list.push(fact); } else { into.set(key, [fact]); }
  }
  private named(name: string): Named {
    let named = this.by.get(name);
    if (!named) {
      named = { all: [], keys: new Set(), by: [new Map(), new Map(), new Map()] };
      this.by.set(name, named);
    }
    return named;
  }
  names(): string[] { return [...this.by.keys()]; }
  all(name: string): readonly Fact[] { return this.by.get(name)?.all ?? []; }
  // The lists a fact asked for by these arguments can only be in, the shortest there are: an argument unknown yet is
  // undefined or a wildcard.
  lists(name: string, args: readonly (string | undefined)[]): (readonly Fact[])[] {
    const named = this.by.get(name);
    if (!named) { return []; }
    const lists = [[named.all], ...named.by.flatMap((by, i) => {
      const a = args[i];
      return a === undefined || FactStore.wild(a) ? [] : [this.filed(by, a)];
    })];
    return lists.reduce((x, y) => FactStore.length(y) < FactStore.length(x) ? y : x);
  }
  static length(lists: readonly (readonly Fact[])[]): number { return lists.reduce((n, l) => n + l.length, 0); }
  private filed(by: Map<string, Fact[]>, arg: string): Fact[][] {
    return [by.get(arg), by.get(FactStore.loose)].filter((l): l is Fact[] => !!l);
  }
}
