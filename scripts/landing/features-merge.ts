// A git merge driver for doc/architecture/features.json (.gitattributes: merge=features): every branch adds
// "OR-NNNN": "<feature>" lines to its keyed placements, so a line-wise merge conflicted on nearly every rebase. This
// merges the three versions key by key: a key only one side added or changed is kept, a key one side removed (the
// other leaving it as the base had it) is removed, and a key both sides set differently takes ours. Then it is
// written in FeatureCatalogFormat's order. Git runs it as `bun scripts/landing/features-merge.ts %O %A %B` and reads
// the result from %A.
// Ours and theirs during a rebase: git replays the branch's commits onto main, so the side checked out (%A, "ours")
// is main as rebased so far, and "theirs" (%B) is the branch's commit being replayed. Taking ours keeps main's value.
// In a cherry-pick (stack.sh) ours is likewise the stack being built on main.
import { readFileSync, writeFileSync } from 'node:fs';
import { FeatureCatalogFormat } from '../features-format';

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export class FeaturesMerge {
  static isObject(value: Json | undefined): value is { [key: string]: Json } {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
  static same(first: Json | undefined, second: Json | undefined): boolean {
    return JSON.stringify(first) === JSON.stringify(second);
  }
  static parse(text: string): Json { return text.trim() ? JSON.parse(text) as Json : {}; }
  static value(base: Json | undefined, ours: Json | undefined, theirs: Json | undefined): Json | undefined {
    if (this.same(ours, theirs)) { return ours; }
    if (this.isObject(ours) && this.isObject(theirs)) {
      return this.object(this.isObject(base) ? base : {}, ours, theirs);
    }
    if (this.same(base, ours)) { return theirs; }
    if (this.same(base, theirs)) { return ours; }
    return ours;
  }
  static object(base: { [key: string]: Json }, ours: { [key: string]: Json }, theirs: { [key: string]: Json }) {
    const out: { [key: string]: Json } = {};
    for (const key of new Set([...Object.keys(ours), ...Object.keys(theirs)])) {
      const merged = this.value(base[key], ours[key], theirs[key]);
      if (merged !== undefined) { out[key] = merged; }
    }
    return out;
  }
  static text(base: string, ours: string, theirs: string): string {
    const merged = this.value(this.parse(base), this.parse(ours), this.parse(theirs));
    return FeatureCatalogFormat.format(JSON.stringify(merged));
  }
}

if (import.meta.main) {
  const [base, ours, theirs] = process.argv.slice(2);
  if (!base || !ours || !theirs) { console.error('usage: features-merge.ts %O %A %B'); process.exit(2); }
  try {
    writeFileSync(ours, FeaturesMerge.text(readFileSync(base, 'utf8'), readFileSync(ours, 'utf8'),
      readFileSync(theirs, 'utf8')));
  } catch (error) { console.error(`features-merge: ${String(error)}`); process.exit(1); }
}
