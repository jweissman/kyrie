import type { Signature } from './module';

// An action, a rule or an observation checked once, and not again where nothing it was checked by has changed
// (AX-04's validator split; the architecture's start profile, 21 November: each module installed checked the shared
// rules' acts again, the same objects every time, joined uncopied, and a compiled module's own at every load of it).
// What its check looked up is kept with it: each entity's type it named, each kind, each function by name and the
// list it came from (the module's predicates, relations, measures, the runtime's capabilities), with what each was.
// Met again in a check by the same compiler's rule (joined or not, the same capabilities), it is passed where every
// one of those answers the same, and checked whole where any does not. Only a check passed is kept: a refusal is
// always the whole check, and says what it said. The definitions are read, never written
// (test/small/frozen-modules).
// A check passed unjoined holds for the joined rule too, which is the laxer (it lets an action's parameter share a
// name with an entity of the world joined), and so does a check passed by a declaration's original for the copies
// made of it (OR-5410): lowered as it is instantiated, its dice settled (Settling: a number for a number), and named
// into an installation (Rename: every name it reads, as the installation names it). At the join, such a copy is
// passed where every lookup its original's check made, renamed, answers in the world joined as it did; a crossing's
// check is its lookups re-asked, and only a declaration whose answers changed is checked whole.
export interface Rename {
  readonly entities: Readonly<Record<string, string>>; readonly functions: Readonly<Record<string, string>>;
  readonly kinds: Readonly<Record<string, string>>;
}
export class CheckedActions {
  private static readonly kept = new WeakMap<object,
    { joined: boolean; capabilities: Signature[]; noted: string[] }>();
  // Whether the action was checked before by this rule, and every lookup it made answers as it did (answer: the
  // lookup's note as the module now answers it).
  static holds(action: object, at: { joined: boolean; capabilities: Signature[] }, answer: (note: string) => string)
    : boolean {
    if (this.oracle) { return false; }
    const was = this.kept.get(action);
    if (was) {
      return (at.joined || !was.joined) && was.capabilities === at.capabilities
        && was.noted.every(n => answer(n) === n);
    }
    return at.joined && this.copied(action, at, answer);
  }
  // A copy of a declaration checked (see derived): every lookup its original's check made, renamed as it was, answers
  // as it did.
  private static copied(action: object, at: { capabilities: Signature[] }, answer: (note: string) => string): boolean {
    const from = this.origins.get(action), was = from && this.kept.get(from.root);
    if (!was || was.capabilities !== at.capabilities) { return false; }
    const held = was.noted.every(n => {
      const renamed = this.renamed(n, from.renames);
      return answer(renamed) === renamed;
    });
    this.counts[held ? 'held' : 'checked']++;
    return held;
  }
  // Copies passed on their originals' lookups, and copies whose lookups answered otherwise, checked whole.
  static readonly counts = { held: 0, checked: 0 };
  // Every check made whole, nothing passed on one before: the full computation the kept checks are held equal to.
  static oracle = false;
  // Copies of declarations, each to the one checked it was made from and the renamings between (see derived): held
  // until the copy is checked joined (let go), so that nothing of an installation is kept for it after its join.
  private static readonly origins = new WeakMap<object, { root: object; renames: readonly Rename[] }>();
  // `to` made from `from`: lowered (no rename) or named into an installation (rename). From a copy, from its original.
  static derived<T extends object>(to: T, from: object, rename?: Rename): T {
    const was = this.origins.get(from);
    if (was) { this.origins.set(to, rename ? { root: was.root, renames: [...was.renames, rename] } : was); }
    else if (this.kept.has(from)) { this.origins.set(to, { root: from, renames: rename ? [rename] : [] }); }
    return to;
  }
  // The copies checked joined, their originals no longer needed for them.
  static settled(declarations: Iterable<object>): void { for (const d of declarations) { this.origins.delete(d); } }
  // A lookup's note as an installation names what it looks up (see ModuleCompiler.answer for the notes' forms).
  // Each note renamed once for an installation, however many of its declarations made it (see note).
  static renamed(note: string, renames: readonly Rename[]): string {
    if (renames.length !== 1) { return renames.reduce((out, r) => this.rename(out, r), note); }
    const r = renames[0]!;
    let notes = this.renames.get(r);
    if (!notes) { notes = new Map(); this.renames.set(r, notes); }
    let out = notes.get(note);
    if (out === undefined) { out = this.rename(note, r); notes.set(note, out); }
    return out;
  }
  private static readonly renames = new WeakMap<Rename, Map<string, string>>();
  private static rename(note: string, r: Rename): string {
    const [q, a = '', b = '', types = ''] = note.split(' ');
    if (q === 't') { return `t ${r.entities[a] ?? a} ${b && (r.kinds[b] ?? b)}`; }
    if (q === 'k') { return `k ${r.kinds[a] ?? a}`; }
    if (q !== 's' || a === 'c') { return note; }
    return `s ${a} ${r.functions[b] ?? b} ${types && types.split(',').map(t => r.kinds[t] ?? t).join(',')}`;
  }
  static keep(action: object, at: { joined: boolean; capabilities: Signature[] }, noted: string[]) {
    if (noted.includes(CheckedActions.unknown)) { return; }
    this.kept.set(action, { ...at, noted: noted.map(n => this.note(n)) });
  }
  // Each note kept once among every check's: a world's thousands of acts look up the same few things (an s0 start's
  // 100,699 notes are 7,751), and each had been kept as it was made, a string of its parts joined (a rope, its parts
  // kept until it is read), 8 MB of the start's heap (OR-2282). Let go when they are many, as many worlds' are.
  private static readonly notes = new Map<string, string>();
  private static note(n: string): string {
    const kept = this.notes.get(n);
    if (kept !== undefined) { return kept; }
    if (this.notes.size >= 1 << 16) { this.notes.clear(); }
    this.notes.set(n, n);
    return n;
  }
  // A lookup in a list of functions it cannot name: the check is not kept.
  static readonly unknown = '?';
}
