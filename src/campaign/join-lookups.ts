// What JoinOrder reads of the lists it places, kept from one placement to the next (OR-9363): a take-up of twenty
// modules had read every list whole at each, its keys made afresh for every entry (the entries a module declares that
// stood before it, the slot's lists made sets), some 200 ms of the golden walk's first take-up. Each answer is the
// one the whole reading gives: where a shortcut cannot say (a key that names more than one entry, an entry not where
// the slot's longest list has it), the list is read whole.
type Key = (x: unknown) => unknown;
// A list's first `size` entries by key; and a list read by where each key first stands in it, and which stand twice.
interface Indexed { list: readonly unknown[]; size: number; byKey: Map<unknown, unknown[]> }
interface Ref { list: readonly unknown[]; at: Map<unknown, number>; twice: Set<unknown> }
export class JoinLookups {
  // Each entry's key, by its list's name, made once (an entry is never changed once joined).
  private readonly memo = new Map<string, WeakMap<object, unknown>>();
  key(list: string, x: unknown, make: () => unknown): unknown {
    if (typeof x !== 'object' || x === null) { return make(); }
    let keys = this.memo.get(list);
    if (!keys) { keys = new WeakMap(); this.memo.set(list, keys); }
    let k = keys.get(x);
    if (k === undefined) { k = make(); keys.set(x, k); }
    return k;
  }
  // Each list's entries by key, as the list last read held them (the list, and how many of its first are indexed).
  private readonly lists = new Map<string, Indexed>();
  // Each slot's list made a set, where asked (see holds).
  private readonly sets = new WeakMap<readonly unknown[], Set<unknown>>();
  // The entries among the first `n` of a list with these keys, where each key names one entry at most (their order
  // is then the declaring module's: JoinOrder.declared); undefined where a key names more than one.
  among(name: string, list: readonly unknown[], n: number, at: { keys: readonly unknown[]; key: Key }):
    unknown[] | undefined {
    const byKey = this.indexed(name, list, n, at.key), out: unknown[] = [];
    for (const k of at.keys) {
      const xs = byKey.get(k);
      if (!xs) { continue; }
      if (xs.length > 1) { return undefined; }
      out.push(xs[0]);
    }
    return out;
  }
  // The list as placed (the entries of the list read, in their new order): read so next, its index whole.
  placed(name: string, from: readonly unknown[], to: readonly unknown[], key: Key) {
    const kept = this.lists.get(name);
    if (kept?.list !== from || from.length !== to.length) { this.lists.delete(name); return; }
    JoinLookups.add(kept, from.length, key);
    this.lists.set(name, { list: to, size: to.length, byKey: kept.byKey });
  }
  // The index of a list's first `n`: the last read's, where the list begins with what it indexed, caught up; else made.
  private indexed(name: string, list: readonly unknown[], n: number, key: Key) {
    let kept = this.lists.get(name);
    if (!kept || kept.size > n || !JoinLookups.begins(list, kept)) {
      kept = { list, size: 0, byKey: new Map() };
    }
    kept = { ...kept, list };
    JoinLookups.add(kept, n, key);
    this.lists.set(name, kept);
    return kept.byKey;
  }
  private static add(kept: Indexed, n: number, key: Key) {
    for (let i = kept.size; i < n; i++) {
      const x = kept.list[i], k = key(x), xs = kept.byKey.get(k);
      if (xs) { xs.push(x); } else { kept.byKey.set(k, [x]); }
    }
    kept.size = n;
  }
  private static begins(list: readonly unknown[], head: { list: readonly unknown[]; size: number }): boolean {
    if (head.size > list.length) { return false; }
    if (head.list === list) { return true; }
    for (let i = 0; i < head.size; i++) { if (list[i] !== head.list[i]) { return false; } }
    return true;
  }
  // Whether a slot's list holds this entry (keyed: any entry of its key; else the entry itself): read where the
  // longest of the slots' lists that the slot's list begins (the world's lists are joined by appending, but for a
  // part's, set among its host's) has its key first; else the slot's list read whole, once.
  holds(slot: readonly unknown[], by: { key: Key; slots: () => readonly (readonly unknown[])[]; keyed?: boolean }):
    (x: unknown) => boolean {
    const ref = this.ref(slot, by);
    return ref ? this.held.bind(this, slot, ref, by) : this.whole.bind(this, slot, by);
  }
  private held(slot: readonly unknown[], ref: Ref, by: { key: Key; keyed?: boolean }, x: unknown): boolean {
    const k = by.key(x), i = ref.at.get(k);
    if (i === undefined || i >= slot.length) { return false; }
    return !!by.keyed || slot[i] === x || (ref.twice.has(k) && this.whole(slot, by, x));
  }
  private whole(slot: readonly unknown[], by: { key: Key; keyed?: boolean }, x: unknown): boolean {
    let set = this.sets.get(slot);
    if (!set) { set = new Set(by.keyed ? slot.map(by.key) : slot); this.sets.set(slot, set); }
    return set.has(by.keyed ? by.key(x) : x);
  }
  // The longest list the slot's begins, of those read already or the slots' (each read once: where its keys first
  // stand, and which stand twice).
  private ref(slot: readonly unknown[], by: { key: Key; slots: () => readonly (readonly unknown[])[] }) {
    const read = [...this.refs].filter(r => r.list.length >= slot.length);
    const known = read.find(r => JoinLookups.begins(r.list, { list: slot, size: slot.length }));
    if (known) { return known; }
    const list = [...by.slots(), slot].filter(l => l.length >= slot.length).sort((a, b) => b.length - a.length)
      .find(l => JoinLookups.begins(l, { list: slot, size: slot.length }))!;
    const at = new Map<unknown, number>(), twice = new Set<unknown>();
    for (let i = list.length - 1; i >= 0; i--) {
      const k = by.key(list[i]);
      if (at.has(k)) { twice.add(k); }
      at.set(k, i);
    }
    const ref = { list, at, twice };
    this.refs.add(ref);
    return ref;
  }
  private readonly refs = new Set<Ref>();
}
