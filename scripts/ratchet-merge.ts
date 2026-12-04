export type Ratchet = { direction: 'min' | 'max'; value: number };
export type RatchetLedger = Record<string, Ratchet>;

export class RatchetMerge {
  static merge(base: RatchetLedger, ours: RatchetLedger, theirs: RatchetLedger): RatchetLedger {
    const merged: RatchetLedger = {};
    for (const key of [...new Set([...Object.keys(base), ...Object.keys(ours), ...Object.keys(theirs)])].sort()) {
      const ancestor = base[key], left = ours[key] ?? (!ancestor ? theirs[key] : undefined),
        right = theirs[key] ?? (!ancestor ? ours[key] : undefined);
      if (!left || !right || !['min', 'max'].includes(left.direction) || left.direction !== right.direction ||
        (ancestor && ancestor.direction !== left.direction)) {
        throw new Error(`Incompatible ratchet: ${key}`);
      }
      const choose = left.direction === 'min' ? Math.min : Math.max;
      if (![left.value, right.value, ...(ancestor ? [ancestor.value] : [])].every(Number.isFinite) ||
        (ancestor && (choose(ancestor.value, left.value) !== left.value ||
          choose(ancestor.value, right.value) !== right.value))) {
        throw new Error(`Invalid or weakened ratchet: ${key}`);
      }
      merged[key] = { direction: left.direction, value: choose(left.value, right.value) };
    }
    return merged;
  }
}