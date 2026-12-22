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
  // The same values in another order (a placement set where the world installed whole holds it: JoinOrder): the index
  // moved to it, where each key names one value (so that the first of each is the one there is), else left.
  moved(from: readonly T[], to: readonly T[]): void {
    if (from === to || from.length !== to.length || !this.kept.has(from)) { return; }
    const index = this.own(from);
    if (index.size !== from.length) { return; }
    this.kept.delete(from); this.kept.set(to, { size: to.length, index });
  }
  // The same list with more after it (who came into the world in play: ModuleInstallations.introduced): the index
  // moved to it, caught up as it is next read.
  grown(from: readonly T[], to: readonly T[]): void {
    const at = this.kept.get(from);
    if (at) { this.kept.delete(from); this.kept.set(to, at); }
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
