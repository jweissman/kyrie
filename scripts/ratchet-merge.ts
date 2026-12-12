export type Ratchet = { direction: 'min' | 'max'; value: number };
export type RatchetLedger = Record<string, Ratchet>;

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
//   by the key's name, for a person to resolve. In a rebase the ancestor is the branch's own parent, so a loosening
//   the owner ruled on main also stops a branch forked before it that touches the ledger: resolved once, by hand.
export class RatchetMerge {
  static merge(base: RatchetLedger, ours: RatchetLedger, theirs: RatchetLedger): RatchetLedger {
    const merged: RatchetLedger = {};
    for (const key of [...new Set([...Object.keys(base), ...Object.keys(ours), ...Object.keys(theirs)])].sort()) {
      const kept = this.key(key, base[key], [ours[key], theirs[key]]);
      if (kept) { merged[key] = kept; }
    }
    return merged;
  }
  static key(key: string, ancestor: Ratchet | undefined,
    [left, right]: [Ratchet | undefined, Ratchet | undefined]): Ratchet | undefined {
    const sides = [ancestor, left, right].filter((side): side is Ratchet => side !== undefined);
    for (const side of sides) { this.valid(key, side); }
    if (new Set(sides.map(side => side.direction)).size > 1) {
      throw new Error(`Incompatible ratchet: ${key} (its direction differs between the sides)`);
    }
    if (ancestor) { this.held(key, ancestor, left, 'ours'); this.held(key, ancestor, right, 'theirs'); }
    if (!left || !right) {
      const one = left ?? right;
      return !one || (ancestor && one.value === ancestor.value) ? undefined : one;
    }
    const choose = left.direction === 'min' ? Math.min : Math.max;
    return { direction: left.direction, value: choose(left.value, right.value) };
  }
  static valid(key: string, ratchet: Ratchet): void {
    if (!['min', 'max'].includes(ratchet.direction) || !Number.isFinite(ratchet.value)) {
      throw new Error(`Invalid ratchet: ${key}`);
    }
  }
  static held(key: string, ancestor: Ratchet, side: Ratchet | undefined, name: string): void {
    if (side && (side.direction === 'min' ? side.value > ancestor.value : side.value < ancestor.value)) {
      throw new Error(`Weakened ratchet: ${key} (${name} ${ancestor.value} -> ${side.value}, a ${ancestor.direction}`
        + '); a ratchet only tightens, and a loosening is resolved by a person');
    }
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
  };
  static remeasure(keys: readonly string[]): string[] {
    return [...new Set(keys.flatMap(key => Object.entries(this.writers)
      .filter(([family]) => key === family || key.startsWith(`${family}.`)).map(([, command]) => command)))];
  }
}
