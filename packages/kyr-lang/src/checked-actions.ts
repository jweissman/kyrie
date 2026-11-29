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
export class CheckedActions {
  private static readonly kept = new WeakMap<object,
    { joined: boolean; capabilities: Signature[]; noted: string[] }>();
  // Whether the action was checked before by this rule, and every lookup it made answers as it did (answer: the
  // lookup's note as the module now answers it).
  static holds(action: object, at: { joined: boolean; capabilities: Signature[] }, answer: (note: string) => string)
    : boolean {
    const was = this.kept.get(action);
    return !!was && was.joined === at.joined && was.capabilities === at.capabilities
      && was.noted.every(n => answer(n) === n);
  }
  static keep(action: object, at: { joined: boolean; capabilities: Signature[] }, noted: string[]) {
    if (noted.includes(CheckedActions.unknown)) { return; }
    this.kept.set(action, { ...at, noted: noted.map(n => this.note(n)) });
  }
  // What an element's check looked up, as it was kept (none where it was not checked, or not kept): the compiler's own
  // reading of what the element names, for what holds the symbol table's reads to it (test/small/symbol-reads).
  static noted(action: object): readonly string[] | undefined { return this.kept.get(action)?.noted; }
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
