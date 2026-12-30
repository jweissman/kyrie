// What a world's list of one name's facts (or values) was copied from, and what was written to it since: its root, the
// list it descends from, and the entries added to it and taken from it since the root (removed: the root's own, by
// key). A world writes a name by copying the list it shares with the world before (World.named), so a list of 1,500
// facts (where everyone is) was copied whole for one person's step, and then every view of it was built again from
// all of it: its index by an argument (RelationViews), what an assert displaces (Displaced), what differs from the
// list before (World.differing, World.changes), each going through every fact for the one written (the journey leg's
// profile, 29 November: a sixth of a leg). With its line, each is read off the root's and what was written since.
// A line is kept while what was written since its root is short (most); past that the list itself becomes the root of
// the lists copied from it. A list holds what it holds in the order a Map does: the root's entries still held, in the
// root's order, then those added since, in the order they were added (an entry is always taken away before it is
// written again: World.change).
export interface Line<V> {
  root: ReadonlyMap<string, V>; added: Map<string, V>; removed: Map<string, V>; gone: Set<V>; order: Order
}
// Where a root lists each of its entries, found once for every line of it, as it is first asked (a root is never
// written again).
interface Order { keys?: string[]; at?: Map<string, number> }
type Facts = ReadonlyMap<string, unknown>;
export class FactLineage {
  static readonly most = 48;
  private static readonly lines = new WeakMap<Facts, Line<unknown>>();
  static readonly empty: ReadonlyMap<string, never> = new Map<string, never>();
  // The oracle (test/small/fact-lineage): no list given a line, every view read from the whole list as before.
  static afresh = false;
  static of<V>(facts: ReadonlyMap<string, V> | undefined): Line<V> | undefined {
    return facts && this.lines.get(facts) as Line<V> | undefined;
  }
  // A list copied from another (or begun where there was none) to be written: of the other's line, or rooted at it.
  static derived<V>(from: ReadonlyMap<string, V> | undefined, to: ReadonlyMap<string, V>): void {
    if (this.afresh) { return; }
    const was = this.of(from);
    const line: Line<V> = was && was.added.size + was.removed.size < this.most
      ? { root: was.root, added: new Map(was.added), removed: new Map(was.removed), gone: new Set(was.gone),
        order: was.order }
      : { root: from ?? this.empty, added: new Map(), removed: new Map(), gone: new Set(), order: {} };
    if (from && was && line.root !== was.root) { this.lines.delete(from); }
    this.lines.set(to, line);
  }
  // An entry about to be taken from a list being written (held: what it holds under that key).
  static deleting<V>(facts: ReadonlyMap<string, V>, key: string, held: V): void {
    const line = this.of(facts);
    if (!line) { return; }
    if (line.added.delete(key)) { return; }
    line.removed.set(key, held); line.gone.add(held);
    this.check(facts, line);
  }
  // An entry about to be written to a list being written, under a key it does not hold.
  static adding<V>(facts: ReadonlyMap<string, V>, key: string, held: V): void {
    const line = this.of(facts);
    if (!line) { return; }
    line.added.set(key, held);
    this.check(facts, line);
  }
  private static check<V>(facts: ReadonlyMap<string, V>, line: Line<V>): void {
    if (line.added.size + line.removed.size > 2 * this.most) { this.lines.delete(facts); }
  }
  // The keys whose entries two lists of one name may hold differently, where both are of one line (or one is the
  // other's root): every other key they hold alike, as the root holds it. None where they are not.
  static touched(was: Facts | undefined, is: Facts | undefined): Iterable<string> | undefined {
    const a = was ?? this.empty, b = is ?? this.empty, of = this.of(a), on = this.of(b);
    if (on?.root === a) { return this.keys(on); }
    if (of?.root === b) { return this.keys(of); }
    if (!of || !on || of.root !== on.root) { return undefined; }
    const keys = this.keys(of);
    for (const k of this.keys(on)) { keys.add(k); }
    return keys;
  }
  // The keys two lists of one line hold alike but may list in another order: those off a run that both list in the same
  // order, as KeptReading.moved finds one by going through both whole. Here the run is the root's entries neither has
  // taken away, then of those written since in the later list, whichever stood after the run's last in the earlier: a
  // fact put back last where it had been last has not moved. None said (undefined) where they are not of one line.
  static moved(was: Facts | undefined, is: Facts | undefined): string[] | undefined {
    const a = was ?? this.empty, b = is ?? this.empty, of = this.of(a), on = this.of(b);
    const root = on?.root === a ? a : of?.root === b ? b : of && on && of.root === on.root ? of.root : undefined;
    if (!root) { return undefined; }
    const early = root === a ? undefined : of!, late = root === b ? undefined : on!;
    const places = this.placed(root, (late ?? early)!.order);
    const out: string[] = [], since = new Map<string, number>();
    for (const key of early?.added.keys() ?? []) { since.set(key, places.keys.length + since.size); }
    // Put back in the earlier alone: it stands last there, and in its own place in the later.
    for (const key of since.keys()) { if (places.at.has(key) && !late?.removed.has(key)) { out.push(key); } }
    let last = places.keys.length - 1;
    while (last >= 0 && (early?.removed.has(places.keys[last]!) || late?.removed.has(places.keys[last]!))) { last--; }
    for (const key of late?.added.keys() ?? []) {
      const at = since.get(key) ?? (early?.removed.has(key) ? undefined : places.at.get(key));
      if (at === undefined) { continue; }
      if (at > last) { last = at; } else { out.push(key); }
    }
    return out;
  }
  private static placed(root: Facts, order: Order): { keys: string[]; at: Map<string, number> } {
    const keys = order.keys ??= [...root.keys()];
    return { keys, at: order.at ??= new Map(keys.map((key, i) => [key, i])) };
  }
  private static keys(line: Line<unknown>): Set<string> {
    const keys = new Set(line.added.keys());
    for (const k of line.removed.keys()) { keys.add(k); }
    return keys;
  }
}
