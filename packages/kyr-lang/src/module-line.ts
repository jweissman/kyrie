import type { WorldDefinition } from './world-definition';

// Where a module stands in its line, itself held weakly, so that what is held by it (a rule held idle) keeps
// no module alive, and knows its line still once the modules between are gone.
// brought: what the join brought of its own, where it is said (Brought), for as long as few have joined since
// (ModuleLine.lately).
export interface LineMark { readonly of: WeakRef<WorldDefinition>; readonly from?: LineMark; readonly depth: number;
  brought?: Brought }
// A module as it joined: its own declarations, and the names in them that were the world's already (what it imports):
// whoever keeps a reading of the module it joined can so tell whether the join says anything of what it read.
// words: it brought a relation, a measure or a question of the shared vocabulary that the world had not.
export interface Brought { readonly own: WorldDefinition; readonly imports: ReadonlySet<string>;
  readonly words: boolean }

// Which module a module was joined from (ModuleInstallations.prepare: an installation's join, which only adds: its
// entities, relations, rules and queries appended to the lists it was joined to, what was there kept as it was, its
// facts written into the world as writes; or Introduced's, who and what came into the world as itself, appended the
// same way). What is worked out of a module (its rules held idle: CampaignTick; what a projection reads of it:
// CreatureFacts.declared) is carried to the module joined from it, extended by what was added, not worked out over it
// whole again. Held weakly, so that no module is kept alive by those joined from it.
export class ModuleLine {
  private static readonly marks = new WeakMap<WorldDefinition, LineMark>();
  static joined(from: WorldDefinition, to: WorldDefinition, brought?: Brought): void {
    if (from === to) { return; }
    const mark = this.mark(from);
    this.forget(mark);
    this.marks.set(to, { of: new WeakRef(to), from: mark, depth: mark.depth + 1, ...brought ? { brought } : {} });
  }
  // What joined so many ago is no longer held by its line: what was read before it, and not since, is read again.
  static readonly lately = 64;
  private static forget(last: LineMark) {
    let at: LineMark | undefined = last;
    for (let n = 1; at && n < this.lately; n++) { at = at.from; }
    if (at) { at.brought = undefined; }
  }
  static mark(module: WorldDefinition): LineMark {
    let mark = this.marks.get(module);
    if (!mark) { mark = { of: new WeakRef(module), depth: 0 }; this.marks.set(module, mark); }
    return mark;
  }
  // The module it was joined from, where that is still held.
  static from<D extends WorldDefinition>(module: D): D | undefined {
    return this.marks.get(module)?.from?.of.deref() as D | undefined;
  }
  // Whether a module was joined, at any remove, from the one of this mark, held still or not: read by the modules
  // themselves, a line had ended at the first of them collected, and what was held idle was worked out again or not by
  // when that was.
  static descends(module: WorldDefinition, from: LineMark | undefined): boolean {
    if (!from) { return false; }
    let at = this.mark(module).from;
    while (at && at.depth > from.depth) { at = at.from; }
    return at === from;
  }
  // The nearest module it was joined from, at any remove, of which something is kept (a batch of installs joins each
  // module after the last one read: only the last is projected), and what is kept of it.
  static nearest<T, D extends WorldDefinition>(module: D, kept: (m: D) => T | undefined):
    { from: D; was: T } | undefined {
    let from = this.from(module);
    for (let n = 0; from && n < 64; n++, from = this.from(from)) {
      const was = kept(from);
      if (was !== undefined) { return { from, was }; }
    }
    return undefined;
  }
  // What a list of a module joined from another holds after the other's: undefined where the other's are not its
  // first (an installation's join appends: KeyedList.union), so that nothing may be carried.
  static added<T>(was: readonly T[], is: readonly T[]): readonly T[] | undefined {
    if (is.length < was.length) { return undefined; }
    for (let i = 0; i < was.length; i++) { if (was[i] !== is[i]) { return undefined; } }
    return is.slice(was.length);
  }
  // What a list of a module joined from another holds that the other's does not, wherever it stands, in its order: as
  // `added` says, and of one joined in the midst of what was there too (a module set where its world would have had
  // it); undefined where something the other's held is gone. For what is carried as a set, whose order says nothing.
  static brought<T>(was: readonly T[], is: readonly T[]): readonly T[] | undefined {
    if (is.length < was.length) { return undefined; }
    let i = 0;
    while (i < was.length && was[i] === is[i]) { i++; }
    if (i === was.length) { return is.slice(i); }
    const had = new Set(was.slice(i)), brought = is.slice(i).filter(x => !had.has(x));
    return had.size === was.length - i && is.length - brought.length === was.length ? brought : undefined;
  }
}
