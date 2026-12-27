import type { Signature } from './module';
import { TextHash } from './text-hash';
import { Caches } from './caches';
import { ChecksKept } from './checks-kept';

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
// What a check is asked under: the compiler's rule (joined or not, its capabilities), and the pass it is asked in (its
// pack: see packed), where it is asked in one.
export interface At { joined: boolean; capabilities: Signature[]; pass?: Pack }
// The checks one pass kept, and the lookups they made, each once; and what they answered as a whole, by pass and
// renaming.
export interface Pack {
  notes: Set<string>; sealed: boolean;
  verdicts: WeakMap<Pack, { renamed: WeakMap<Rename, { asked: number; held?: boolean }> }>;
}
// A check kept: the rule it was made by and what it looked up.
interface Kept { joined: boolean; capabilities: Signature[]; noted: string[] }
export class CheckedActions {
  private static readonly kept = new WeakMap<object,
    { joined: boolean; capabilities: Signature[]; noted: string[] }>();
  // Whether the action was checked before by this rule, and every lookup it made answers as it did (answer: the
  // lookup's note as the module now answers it).
  static holds(action: object, at: At, answer: (note: string) => string): boolean {
    if (this.oracle) { return false; }
    const was = this.kept.get(action);
    if (was) {
      const held = (at.joined || !was.joined) && was.capabilities === at.capabilities
        && (this.packed(action, at, answer) || was.noted.every(n => this.asked(answer, n) === n));
      this.counts[held ? 'kept' : 'unkept']++;
      return held;
    }
    if (this.copied(action, at, answer)) { return true; }
    // One whose original was checked is checked whole; one whose original is not checked yet, as any other.
    const from = this.origins.get(action);
    if (from && this.kept.has(from.root)) { return false; }
    return this.alike(action, at, answer);
  }
  // A declaration met with no check of its own nor its original's, but the same as one checked before (OR-8386): read
  // from a store that copies, or lowered afresh at every start from what was (a country's own module, its 1,253 acts
  // made anew from the kept parse each start, 4,598 declarations checked whole), it is passed on that one's check where
  // every lookup it made answers as it did, as its own would be: the same declaration checked by the same rule.
  private static alike(action: object, at: At, answer: (note: string) => string): boolean {
    if (!this.alikeKept) { this.counts.fresh++; return false; }
    const content = this.contentOf(action), was = this.byContent.get(content), stored = was ? undefined
      : ChecksKept.get(content);
    // Or read back from disk (ChecksKept), its capabilities by their content.
    const same = was ? was.capabilities === at.capabilities
      : !!stored && stored.cap === ChecksKept.cap(at.capabilities);
    const noted = was?.noted ?? stored?.noted, joined = was?.joined ?? stored?.joined;
    const held = !!noted && same && (at.joined || !joined) && noted.every(n => this.asked(answer, n) === n);
    // Kept as checked in this pass, as its own check would be (its copies passed with the pass as a whole: packed).
    if (held) { this.keep(action, at, noted); this.counts.alike++; } else { this.counts.fresh++; }
    return held;
  }
  // Off, a declaration is passed only on its own check or its original's, as before (the measure's baseline).
  static alikeKept = true;
  // A declaration's content, as its check is kept by it: the last worked out kept for the check that follows it.
  private static last?: { action: object; content: string };
  private static contentOf(action: object): string {
    if (this.last?.action === action) { return this.last.content; }
    const content = TextHash.of(JSON.stringify(action));
    this.last = { action, content };
    return content;
  }
  // The checks kept by content, under the caches' one budget (a world's declarations, a few thousand of them).
  private static readonly byContent = Caches.make<string, Kept>({ name: 'checks by content', layer: 'kyr',
    scope: 'process', weigh: CheckedActions.weight, most: 1 << 15 });
  private static weight(this: void, key: string, kept: Kept): number {
    return Caches.text(key) + 16 + kept.noted.length * 8;
  }
  // The checks kept in one pass, as a whole (OR-5411): every lookup any of them made, each once. Where each answers as
  // it did (renamed, for copies named into an installation alike), every check of the pass holds, and none is asked
  // note by note: a crossing's composing had re-answered the shared rules' 115,000 notes, about 7,700 of them
  // different, one declaration at a time. Where one answers otherwise, each is asked on its own notes, as before.
  // Its verdict asked once in a pass, for each renaming (a pass: the compiler's validation under way, see At).
  private static packed(root: object, at: At, answer: (note: string) => string, rename?: Rename): boolean {
    const pack = this.packs.get(root), own = this.kept.get(root)?.noted.length ?? 0;
    if (!pack?.sealed || !at.pass || !this.packing) { return false; }
    let verdicts = pack.verdicts.get(at.pass);
    if (!verdicts) { verdicts = { renamed: new WeakMap() }; pack.verdicts.set(at.pass, verdicts); }
    const key = rename ?? this.plain, had = verdicts.renamed.get(key) ?? { asked: 0 };
    verdicts.renamed.set(key, had);
    if (had.held !== undefined) { return had.held; }
    // Asked as a whole only once its members' own notes asked in the pass would come to as many as the whole's: a
    // small pass, or a few of a large one, asks each on its own as before (never more than twice the fewer).
    if (had.asked + own < pack.notes.size) { had.asked += own; return false; }
    let held = true;
    for (const n of pack.notes) {
      const asked = rename ? this.renamed(n, [rename]) : n;
      if (this.asked(answer, asked) !== asked) { held = false; break; }
    }
    had.held = held;
    return held;
  }
  // The verdict of a pack asked without renaming (see packed).
  private static readonly plain: Rename = { entities: {}, functions: {}, kinds: {} };
  // A pass's pack: the checks it keeps, and their lookups; sealed as the pass ends, asked as a whole only after.
  static pack(): Pack { return { notes: new Set(), sealed: false, verdicts: new WeakMap() }; }
  static seal(pack: Pack): void { pack.sealed = true; }
  private static readonly packs = new WeakMap<object, Pack>();
  // A copy of a declaration checked (see derived): every lookup its original's check made, renamed as it was, answers
  // as it did.
  private static copied(action: object, at: At, answer: (note: string) => string): boolean {
    const from = this.origins.get(action), was = from && this.kept.get(from.root);
    // Passed by the rule its original passed, or a laxer: an original checked unjoined looked up each of its
    // parameters as an entity (none may shadow one), which its notes keep, so its copy is passed unjoined on them too.
    if (!was || was.capabilities !== at.capabilities || (!at.joined && was.joined)) { return false; }
    const whole = from.renames.length === 1 && this.packed(from.root, at, answer, from.renames[0]);
    const held = whole || was.noted.every(n => {
      const renamed = this.renamed(n, from.renames);
      return this.asked(answer, renamed) === renamed;
    });
    this.counts[held ? 'held' : 'checked']++;
    return held;
  }
  // Copies passed on their originals' lookups, and copies whose lookups answered otherwise, checked whole.
  // And how many lookups were asked again of the module to pass a kept check (OR-5411's measure).
  // And of the rest: those passed on their own check kept (kept), those whose kept check no longer held (unkept),
  // and those met with no check of their own or their original's (fresh), each checked whole.
  static readonly counts = { held: 0, checked: 0, answered: 0, kept: 0, unkept: 0, fresh: 0, alike: 0 };
  private static asked(answer: (note: string) => string, note: string): string {
    this.counts.answered++;
    return answer(note);
  }
  // Kept checks asked as a whole (packed); off, each on its own notes alone, as before (the measure's baseline).
  static packing = true;
  // Every check made whole, nothing passed on one before: the full computation the kept checks are held equal to.
  static oracle = false;
  // Copies of declarations, each to the one checked it was made from and the renamings between (see derived): held
  // until the copy is checked joined (let go), so that nothing of an installation is kept for it after its join.
  private static readonly origins = new WeakMap<object, { root: object; renames: readonly Rename[] }>();
  // `to` made from `from`: lowered (no rename) or named into an installation (rename). From a copy, from its original.
  // Whether or not `from` is checked yet: a module's check may come after it is joined (OwedChecks).
  static derived<T extends object>(to: T, from: object, rename?: Rename): T {
    const was = this.origins.get(from) ?? { root: from, renames: [] };
    this.origins.set(to, rename ? { root: was.root, renames: [...was.renames, rename] } : was);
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
  static keep(action: object, at: At, noted: string[]) {
    if (noted.includes(CheckedActions.unknown)) { return; }
    const kept = noted.map(n => this.note(n)), entry: Kept = { joined: at.joined, capabilities: at.capabilities,
      noted: kept };
    this.kept.set(action, entry);
    if (this.alikeKept) {
      const content = this.contentOf(action);
      this.byContent.set(content, entry);
      ChecksKept.add(content, { joined: at.joined, cap: ChecksKept.cap(at.capabilities), noted: kept });
    }
    if (at.pass && !at.pass.sealed) {
      for (const n of kept) { at.pass.notes.add(n); }
      this.packs.set(action, at.pass);
    }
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
