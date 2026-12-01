// A list's index by key, kept with the lists joined from it (OR-5320): a world's entities, relations, rules and acts
// had each been indexed afresh at every install that joined it, the world's size each time, eight times a crossing.
// Made once, caught up with what is added to a list's end, and moved to the list joined from it, which is what is read
// next; the list it was moved from is indexed afresh if it is ever read again (test/small/keyed-list.test.ts).
export class KeyedList<T> {
  private readonly kept = new WeakMap<readonly T[], { size: number; index: Map<string, T> }>();
  constructor(private readonly key: (value: T) => string) {}
  // The list's index, the first of each key: kept, caught up with what was added to its end since, or made.
  index(list: readonly T[]): ReadonlyMap<string, T> { return this.own(list); }
  private own(list: readonly T[]): Map<string, T> {
    let at = this.kept.get(list);
    if (!at || at.size > list.length) { at = { size: 0, index: new Map() }; this.kept.set(list, at); }
    for (let i = at.size; i < list.length; i++) {
      const value = list[i]!, key = this.key(value);
      if (!at.index.has(key)) { at.index.set(key, value); }
    }
    at.size = list.length;
    return at.index;
  }
  // The left with what the right names that it does not (each once), sharing both's values: the left's index moved
  // to it.
  union(left: readonly T[], right: readonly T[]): T[] {
    const index = this.own(left), out = [...left];
    this.kept.delete(left);
    for (const value of right) {
      const key = this.key(value);
      if (!index.has(key)) { index.set(key, value); out.push(value); }
    }
    this.kept.set(out, { size: out.length, index });
    return out;
  }
}
