export type Ratchet = { direction: 'min' | 'max'; value: number };
export type RatchetLedger = Record<string, Ratchet>;
// What a weakening is read against beside its ancestor: main's own value, where main's ledger is given, and whether the
// key is half of an exact count on every side.
export interface Against { main?: Ratchet; given?: boolean; recount?: boolean }

// The ledger's three-way merge: git's merge driver for ratchets.json (.gitattributes; rebase-register.sh, land.sh and
// worktree.sh name it) and Ratchets.update's write-back of a measurement. Key by key:
// - a key new on either side is kept; new on both, the stricter of the two;
// - changed on one side alone, that side's value; changed on both, the stricter for its direction, the lower of a
//   `min` and the higher of a `max`. That is safe because a ratchet only tightens: each side's value held for its own
//   code, and the stricter is at or past both, so neither side's gain is lost (14 December: four branches lost their
//   lowered censuses, and two their new quantity.texts and quantity.words, by a stop resolved to main's file). Where
//   the code put together measures above it, the rebase's own measurement (scripts/ratchets.ts update) stops and says
//   so; it never passes silently;
// - removed on one side and unchanged on the other, removed: the side that removed it no longer has what it counted
//   (a file moved: knowledge-door.["src/ui/services.ts","facts"], gone from main, stopped every one of those rebases).
//   Removed on one side and tightened on the other, the tightened kept: a limit stays where one was asked;
// - weakened on either side against the ancestor (a `min` raised, a `max` lowered), or a direction changed: refused
//   by the key's name, for a person to resolve; every refused key is named at once.
// Three weakenings are none against main, and pass (OR-8706: nine of the forty-four rebases that stopped in December
// had stopped on one of the kind, each resolved by hand to what is taken here). The ancestor in a rebase is the
// branch's own parent, never main; so main's own ledger may be given beside the three, as the bar:
// - a branch's later commit takes back part of what its earlier one had tightened, and stands no weaker than main: a
//   fall against main still (corpus.read, 1,582,856 then 1,582,860, main's far above both);
// - main itself holds the weaker value, ruled and landed since the fork, and the branch left the key alone: main's;
// - an exact count, kept as an equal `.min` and `.max` (reads-census.held), moved on one side alone: a recount, held
//   by its spec's equality on either side of it. Moved to two different counts, it is refused, to be measured.
// A value weaker than main's is refused as it was, whoever wrote it.
export class RatchetMerge {
  // The censuses counted by file, edge or chapter, where a key the ledger does not hold is held at none: what stands at
  // zero is a plain rule and has no line, so no two branches meet on it. (The ledger held 204 such lines of 762 until
  // 28 December.) A key new to one of these is a loosening, unless its census as a whole has not risen (a file moved
  // or split carries its count): Ratchets.update refuses it, and `loosened` says it.
  static readonly none = ['book-links', 'book-repetition', 'canon-ports', 'canon-reads', 'cycles', 'generated-kyr',
    'knowledge-door', 'kyr-modern.files', 'kyr-writers.files', 'layers', 'memo-census', 'page-census', 'player-contract',
    'script-kyr', 'standing-words', 'thread-census'] as const;
  static family(key: string): string | undefined { return this.none.find(family => key.startsWith(`${family}.`)); }
  static ruled(key: string, ratchet: Ratchet): boolean {
    return ratchet.direction === 'min' && ratchet.value === 0 && this.family(key) !== undefined;
  }
  static sum(ledger: RatchetLedger, family: string): number {
    return Object.entries(ledger).filter(([key]) => key.startsWith(`${family}.`)).reduce((n, [, r]) => n + r.value, 0);
  }
  // The keys a measurement would bring into a census held at none, where the census as a whole has risen by it.
  static brought(kept: RatchetLedger, now: RatchetLedger): string[] {
    const fresh = Object.keys(now).filter(key => !kept[key] && now[key]!.value > 0 && this.family(key));
    return fresh.filter(key => this.sum(now, this.family(key)!) > this.sum(kept, this.family(key)!));
  }
  static merge(base: RatchetLedger, ours: RatchetLedger, theirs: RatchetLedger, bar?: RatchetLedger): RatchetLedger {
    const merged: RatchetLedger = {}, refused: string[] = [];
    for (const key of [...new Set([...Object.keys(base), ...Object.keys(ours), ...Object.keys(theirs)])].sort()) {
      const recount = this.exact(key, base) && this.exact(key, ours) && this.exact(key, theirs);
      try {
        const kept = this.key(key, base[key], [ours[key], theirs[key]], { main: bar?.[key], given: !!bar, recount });
        if (kept) { merged[key] = kept; }
      } catch (error) { refused.push((error as Error).message); }
    }
    if (refused.length) { throw new Error(refused.join('; ')); }
    return merged;
  }
  static key(key: string, ancestor: Ratchet | undefined, [left, right]: [Ratchet | undefined, Ratchet | undefined],
    against: Against = {}): Ratchet | undefined {
    const sides = [ancestor, left, right].filter((side): side is Ratchet => side !== undefined);
    for (const side of sides) { this.valid(key, side); }
    if (new Set(sides.map(side => side.direction)).size > 1) {
      throw new Error(`Incompatible ratchet: ${key} (its direction differs between the sides)`);
    }
    if (ancestor) { this.held(key, ancestor, [left, right], against); }
    if (!left || !right) {
      const one = left ?? right;
      return !one || (ancestor && one.value === ancestor.value) ? undefined : one;
    }
    // One side alone moved it: that side's value, which the bars above may have let be the weaker.
    if (ancestor && left.value === ancestor.value) { return right; }
    if (ancestor && right.value === ancestor.value) { return left; }
    const choose = left.direction === 'min' ? Math.min : Math.max;
    return { direction: left.direction, value: choose(left.value, right.value) };
  }
  static valid(key: string, ratchet: Ratchet): void {
    if (!['min', 'max'].includes(ratchet.direction) || !Number.isFinite(ratchet.value)) {
      throw new Error(`Invalid ratchet: ${key}`);
    }
  }
  static weaker(side: Ratchet, than: Ratchet): boolean {
    return side.direction === 'min' ? side.value > than.value : side.value < than.value;
  }
  // Half of an exact count: a key ending .min or .max whose other half holds the same value.
  static exact(key: string, ledger: RatchetLedger): boolean {
    const [, stem, end] = /^(.*)\.(min|max)$/.exec(key) ?? [];
    const own = ledger[key], other = stem && ledger[`${stem}.${end === 'min' ? 'max' : 'min'}`];
    return !!own && !!other && own.direction === end && own.direction !== other.direction && own.value === other.value;
  }
  private static held(key: string, ancestor: Ratchet, [left, right]: [Ratchet | undefined, Ratchet | undefined],
    { main, given, recount }: Against): void {
    const [stood, stands] = [left?.value === ancestor.value, right?.value === ancestor.value];
    if (recount && left && right && !stood && !stands && left.value !== right.value) {
      throw new Error(`Exact count moved on both sides: ${key} (${ancestor.value} -> ${left.value} and ${right.value})`
        + ['', ...this.remeasure([key])].join('; measure it again: '));
    }
    if (left && this.weaker(left, ancestor) && !(stands && (recount || main?.value === left.value))) {
      this.refuse(key, ancestor, left, 'ours');
    }
    // No weaker than main's; or a key main never had, which the branch brought (its own earlier commit is in ours).
    const within = right && (main ? !this.weaker(right, main) : given && left);
    if (right && this.weaker(right, ancestor) && !within && !(recount && stood)) {
      this.refuse(key, ancestor, right, 'theirs');
    }
  }
  private static refuse(key: string, ancestor: Ratchet, side: Ratchet, name: string): never {
    throw new Error(`Weakened ratchet: ${key} (${name} ${ancestor.value} -> ${side.value}, a ${ancestor.direction}`
      + '); a ratchet only tightens, and a loosening is resolved by a person');
  }
  // What a ledger holds weaker than another's (main's): said by the gate of a branch rebased by hand, whose loosenings
  // no merge reads (OR-8706: thirty-eight in December, each found only by whoever read the commit).
  static loosened(main: RatchetLedger, now: RatchetLedger): string[] {
    const weaker = Object.entries(now).filter(([key, side]) => main[key] && main[key].direction === side.direction
      && this.weaker(side, main[key])).map(([key, side]) => `${key} ${main[key]!.value} -> ${side.value}`);
    return [...weaker, ...this.brought(main, now).map(key => `${key} 0 -> ${now[key]!.value}`)];
  }
  // The keys both sides moved from the ancestor: their merged value is the stricter of two readings, not a reading of
  // the code put together.
  static both(base: RatchetLedger, ours: RatchetLedger, theirs: RatchetLedger): string[] {
    return Object.keys(base).filter(key => ours[key] && theirs[key]
      && ours[key].value !== base[key]!.value && theirs[key].value !== base[key]!.value).sort();
  }
  // The censuses that scripts/ratchets.ts update does not measure again (walks, mostly), each with the command that
  // writes its keys back: named by the rebase for a person or CI to run, too heavy for a landing gate.
  static readonly writers: Record<string, string> = {
    'quality.local': 'bun scripts/quality/quality.ts --update',
    'quality.ci': 'bun scripts/quality/quality.ts --update --from=<run id>',
    quantity: 'bun scripts/quantity/quantity.ts --update',
    'thread-census': 'bun scripts/thread-census.ts --write',
    'subtitle-census': 'bun scripts/subtitle-census.ts --write',
    'memo-census': 'bun scripts/memo-census.ts --write',
    'reads-census': 'bun scripts/performance/reads-census.ts --update',
    'page-template': 'bun scripts/page-template-census.ts --update',
    'scene-values': 'bun scripts/census/scene-values.ts --write',
    'place-shapes': 'bun scripts/place-shapes.ts --write',
  };
  static remeasure(keys: readonly string[]): string[] {
    return [...new Set(keys.flatMap(key => Object.entries(this.writers)
      .filter(([family]) => key === family || key.startsWith(`${family}.`)).map(([, command]) => command)))];
  }
}
