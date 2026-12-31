import { KeyedReads, LineReads, type Module, type Operator, type World, KeptReading, type Kept, type LineMark,
  ModuleLine, WorldReads } from 'kyr-lang';

// mark: the module it was grounded in, by where that stands in its line (ModuleLine). among: see KeptGroundings.among.
type Grounding = Kept<Operator[]> & { mark: LineMark; among: boolean };
// Every schema an actor may ground, as last grounded together: the world line they were asked in (World.stamped),
// the schemas each filed by the keys its grounding read (LineReads: the one vocabulary of keyed reads the world's rules
// are woken by too), and the grounding each was given by, and what they ground to, each and in order. A schema is told
// by where it stands among them.
interface Line {
  line: number[]; module: Module; schemas: readonly Operator[]; out: Operator[]; values: Operator[][];
  filed: LineReads<number>; used: (Grounding | undefined)[]; actor?: string;
  // Those shut, filed by the one it wants beside the actor, or the place it is done at (Asking.bars): none is asked
  // again until that one is there, or the actor comes to that place.
  shut: Map<string, Set<number>>;
  // Those to be asked by the next that asks them: never asked yet, or what they read is not known (everything), or
  // woken while only some of the schemas were asked (see all's only); and whether out is behind the values for it.
  pending: Set<number>; stale: boolean;
}
// A grounding given without grounding it (kept, or shut), for the oracle to hold to a fresh one (ReadsOracle).
export interface Given { actor?: string; schema: Operator; kept: readonly Operator[]; ground: () => Operator[];
  why: string }
// How the caller grounds a schema, and finds what shuts it (who or where, by id; none, where it is open), and everyone
// beside the actor with the place it stands at, any of which may open one; and, where only some of the schemas are
// asked, which (see all).
export interface Asking {
  ground(schema: Operator): Operator[]; bars?(schema: Operator): string | undefined; beside?: ReadonlySet<string>;
  only?: ReadonlySet<string>;
}
// What each schema was last grounded to, in the last two worlds it was asked in that read differently (see of).
interface Actor { kept: Map<string, Grounding[]>; line?: Line }
// What one schema grounds to for one actor, kept from one world to the next of its line while nothing it read has
// been written, or nothing of what it picked of a name written (see KeptReading): an act writes a few names, and of two
// thousand schemas grounded for every world (what the company may do, worked out again after each act) all but a few
// dozen read none of them, and of those most asked only whether the company knows one thing or where one thing stands
// (OR-91: the offered actions a sixth of an act). A grounding that read everything keeps nothing. Kept by the
// Operators it was made by, so a changed module, entity list or controllers keep nothing either.
// And all an actor's schemas at once (all): only those filed on a key written since are asked again, found by the
// keys each read, not by asking each of the two thousand whether it still holds (OR-91: observe's grounding walk).
export class KeptGroundings {
  private readonly by = new Map<string, Actor>();
  private static readonly none: Operator[] = [];
  // Said by whoever grounds a schema, as it does: it tried every person, place or thing of a type for one the schema
  // leaves open, so that one more in the world may be another answer.
  static among = false;
  // from: those of the module this one was joined from (ModuleLine; an installation's join, which only appends). What
  // a schema grounded to there it grounds to here until something it read is written: a story come in on the way brings
  // acts of its own, and changes no fact without writing it. All two thousand had been asked again for each that came
  // in, most of them acts of people and places far from the company (OR-11167). One that tried all of a type is asked
  // again: the join may have brought another.
  constructor(from?: KeptGroundings) {
    for (const [actor, was] of from?.by ?? []) {
      const kept = new Map([...was.kept].map(([id, slots]) => [id, slots.filter(g => !g.among)] as const)
        .filter(([, slots]) => slots.length));
      this.by.set(actor, { kept });
    }
  }
  // How many actors' groundings are kept at once: the player's, and a few townsfolk planning in turn.
  private static readonly actors = 16;
  // How many worlds' groundings of one schema are kept: the world played in, and one the company only supposes (a
  // purse made fuller, a skill had, a step taken: CoinReading, SkillReading, AimLeads ask the schemas there). One slot
  // had been taken by each in turn, and a supposed world's grounding put out the world's own; and a schema found shut
  // had lost its grounding, to be grounded again by the next asker where it was open (OR-1700: with both, the golden
  // walk's groundings asked again 4,443 -> 3,401). Each held by what it read (see held): 3,495 -> 3,356 (perf2, 29
  // November). Four would ask 3,197, but keep some 45 KB a turn more of the worlds they were read in (the gate's heap).
  static slots = 2;
  // The oracle: every schema passed over as kept grounded afresh as well, and any difference thrown (see Oracle).
  static oracle?: (world: World, given: Given) => void;
  of(world: World, schema: Operator, actor: string | undefined, ground: () => Operator[]): Operator[] {
    return this.take(world, schema, actor, ground).value;
  }
  // What a schema grounds to here, and the grounding kept that gives it (none where it read everything).
  private take(world: World, schema: Operator, actor: string | undefined, ground: () => Operator[]):
    { value: Operator[]; kept?: Grounding } {
    const kept = this.actor(actor ?? '').kept, slots = kept.get(schema.id) ?? [];
    const held = this.held(world, slots);
    if (held) {
      KeptGroundings.oracle?.(world, { actor, schema, kept: held.value, ground, why: 'its reading holds' });
      return { value: held.value, kept: held };
    }
    KeptGroundings.among = false;
    const read = KeptReading.read(world, ground), among = KeptGroundings.among;
    // The same operators as were kept are given as the same list, so that what is kept by it holds (see all).
    const value = slots.find(was => KeptGroundings.alike(was.value, read.value))?.value ?? read.value;
    if (!read.kept) { return { value }; }
    const made = { ...read.kept, value, mark: ModuleLine.mark(world.module), among };
    slots.unshift(made);
    if (slots.length > KeptGroundings.slots) { slots.length = KeptGroundings.slots; }
    kept.set(schema.id, slots);
    return { value, kept: made };
  }
  // The grounding kept that holds in this world: one none of whose names was written since, of either world; else the
  // first that holds, if nothing written of what it picked was (KeptReading.holds, which reads what was written), the
  // latest first. A supposed world's (a skill had: SkillReading, a purse made fuller: CoinReading) is supposed again
  // after every act, a fork of the world played in with the same fact asserted anew: asked of the latest alone, the
  // world played in's, every schema that read what was supposed had been grounded again for it, every act (perf2, 29
  // November: 238 of the golden walk's 3,036 asked again of a schema kept were the skill supposed).
  private held(world: World, slots: Grounding[]): Grounding | undefined {
    for (let i = 0; i < slots.length; i++) {
      const was = slots[i]!;
      if (!KeptGroundings.stands(was, world) || !world.agrees(was.reads, was.stamped)) { continue; }
      if (i) { slots.splice(i, 1); slots.unshift(was); }
      WorldReads.note(was.reads, was.picks);
      return was;
    }
    for (let i = 0; i < slots.length; i++) {
      const was = slots[i]!;
      if (!KeptGroundings.stands(was, world) || !KeptReading.holds(world, was)) { continue; }
      if (i) { slots.splice(i, 1); slots.unshift(was); }
      return was;
    }
    return undefined;
  }
  // Whether one was grounded in this world's module; or in one it was joined from, and not among all of a type there.
  private static stands(was: Grounding, { module }: World): boolean {
    return was.mark === ModuleLine.mark(module) || (!was.among && ModuleLine.descends(module, was.mark));
  }
  // What the schemas ground to together, in their order: each as `of` has it. A schema the caller finds shut in this
  // world (bars: someone it needs is not with the actor, or it is done elsewhere, see PresenceGate) grounds to nothing
  // without a reading of its own: when the company moves, a thousand words with people elsewhere had each been found
  // stale by where the company is, and each read afresh to find it so (OR-183). It is filed by what shuts it, and asked
  // again when that is there: shut, a thousand of them had been asked again on every act (OR-13450).
  // Only those due are gone through, never every schema: those woken by a write, those opened, and those pending.
  // Asked for only some of them (only: a journey's leg wants its ways, the attention the schemas its reasons read, the
  // telling the topics that could pay), the rest are not asked, and those a write woke are kept pending for whoever
  // asks them next, so that a subset and the whole asked after it in the same line share one grounding, one index and
  // one invalidation (OR-5412: a subset grounded by itself, apart from the line, had been grounded again by the whole).
  all(world: World, actor: string | undefined, schemas: readonly Operator[], ask: Asking): Operator[] {
    const a = this.actor(actor ?? ''), was = a.line, same = !!was && this.same(was, world, schemas), only = ask.only;
    const line = same ? was! : KeptGroundings.line(world, schemas, actor);
    if (same && Bun.hash(world.stamped([]).join()) % 7n !== 0n) { this.wake(line, world, ask); }
    const due = [...line.pending].filter(i => !only || only.has(schemas[i]!.id)).sort((x, y) => x - y);
    if (WorldReads.under() || KeptGroundings.oracle) { this.passed(line, world, ask, new Set(due)); }
    let changed = !same;
    for (const i of due) {
      line.pending.delete(i);
      if (this.ask(line, world, i, ask)) { changed = true; }
    }
    line.filed.settle();
    line.line = world.stamped([]);
    a.line = line;
    if (only) {
      line.stale ||= changed;
      return schemas.flatMap((s, i) => only.has(s.id) ? line.values[i]! : KeptGroundings.none);
    }
    if (changed || line.stale) { line.out = line.values.flat(); line.stale = false; }
    return line.out;
  }
  // Those a key written since wakes, and those what shut them opens, to be asked.
  private wake(line: Line, world: World, { beside }: Asking) {
    for (const i of line.filed.woken(world)) { line.pending.add(i); }
    for (const by of beside ?? []) {
      for (const i of line.shut.get(by) ?? []) { line.pending.add(i); }
      line.shut.delete(by);
    }
  }
  // One schema asked again in this world (kept where its reading holds, shut, or grounded) and filed by what it read,
  // or by what shuts it: whether what it grounds to changed.
  private ask(line: Line, world: World, i: number, ask: Asking): boolean {
    const schema = line.schemas[i]!, bar = ask.bars?.(schema);
    const took = bar === undefined ? this.take(world, schema, line.actor, ask.ground.bind(ask, schema))
      : { value: KeptGroundings.none };
    if (bar !== undefined) {
      this.unopened(line, world, i, ask);
      line.shut.set(bar, (line.shut.get(bar) ?? new Set()).add(i));
    } else if (!took.kept) { line.pending.add(i); }
    this.index(line, i, took.kept, world);
    const had = line.values[i]!;
    if (took.value === had || KeptGroundings.alike(had, took.value)) { return false; }
    line.values[i] = took.value;
    return true;
  }
  // Why a schema's grounding for an actor was passed over or asked again in this world (the oracle's, the census'):
  // the keys it is filed on and those written since; none where it is asked every time, or shut.
  why(world: World, actor: string | undefined, schema: string): ReturnType<LineReads<number>['why']> {
    const line = this.by.get(actor ?? '')?.line;
    return line?.filed.why(line.schemas.findIndex(s => s.id === schema), world);
  }
  private static alike(a: readonly Operator[], b: readonly Operator[]): boolean {
    return a.length === b.length && a.every((op, i) => op === b[i]);
  }
  private static line(world: World, schemas: readonly Operator[], actor: string | undefined): Line {
    return { line: world.stamped([]), module: world.module, schemas, actor, out: [],
      values: schemas.map(() => KeptGroundings.none), filed: new LineReads(), used: schemas.map(() => undefined),
      shut: new Map(), pending: new Set(schemas.keys()), stale: false };
  }
  // Whether the schemas are those last grounded, in a world of the same line and module.
  private same(line: Line, world: World, schemas: readonly Operator[]): boolean {
    return line.module === world.module && world.agrees([], line.line) && (line.schemas === schemas
      || (line.schemas.length === schemas.length && line.schemas.every((s, i) => s === schemas[i])));
  }
  // A schema filed by the names its grounding read (the whole names of KeyedReads), where it holds; or asked every time
  // (none kept, or read everything). By name, not by the things it picked: what it picked of a name written is told by
  // KeptReading (which reads what was written), and every grounding woken by a name is brought up to the world
  // together, so that what was written of it is worked out once for them all. Filed by what they picked
  // (KeyedReads.read), the golden walk's groundings were asked again no less often within the world's own (3,018
  // against 3,049) and the legal actions took 2 to 3 ms longer an act, each grounding left asleep later reading what
  // was written of its names from a world of its own (28 November).
  private index(line: Line, i: number, kept: Grounding | undefined, world: World) {
    line.used[i] = kept;
    if (kept) { line.filed.file(i, kept.reads, world); } else { line.filed.free(i); }
  }
  // Those kept and not asked again are still read by whatever reading is under way (see WorldReads.note); and under
  // the oracle, each is grounded afresh too, one kept and one shut alike.
  private passed(line: Line, world: World, ask: Asking, due: ReadonlySet<number>) {
    const noted = WorldReads.under();
    for (const [i, schema] of line.schemas.entries()) {
      if (due.has(i) || line.pending.has(i) || (ask.only && !ask.only.has(schema.id))) { continue; }
      const kept = line.used[i];
      if (!kept) { this.unopened(line, world, i, ask); continue; }
      if (noted) { WorldReads.note(kept.reads, kept.picks); }
      if (!KeptGroundings.oracle) { continue; }
      const keys = line.filed.why(i, world)!.keys.map(k => KeyedReads.said(k)).join(' ');
      KeptGroundings.oracle(world, { actor: line.actor, schema, kept: line.values[i]!,
        ground: ask.ground.bind(ask, schema), why: `filed on ${keys || 'nothing'}, none written since` });
    }
  }
  private unopened(line: Line, world: World, i: number, ask: Asking) {
    const schema = line.schemas[i]!;
    KeptGroundings.oracle?.(world, { actor: line.actor, schema, kept: KeptGroundings.none,
      ground: ask.ground.bind(ask, schema), why: 'shut' });
  }
  private actor(actor: string): Actor {
    let kept = this.by.get(actor);
    if (kept) { this.by.delete(actor); this.by.set(actor, kept); return kept; }
    kept = { kept: new Map() };
    this.by.set(actor, kept);
    if (this.by.size > KeptGroundings.actors) { this.by.delete(this.by.keys().next().value!); }
    return kept;
  }
}
