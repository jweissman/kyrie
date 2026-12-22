import { RandomStreams } from '../../rules/random-streams';
import { Conditions } from './conditions';
import type { Ledger } from './ledger';
import type { SlotSpec } from './kit';
import type { Trace } from './trace';

interface Search { slots: [string, SlotSpec][]; fixed: Record<string, string>; step: string; seed: string }
interface Scored { value: string; score: number; draw: number }

// Binds a kit's slots to committed places, in order: each slot's candidates are what its `is` names, kept only if
// it and every hard requirement hold together (Conditions), ordered by preference and then by a seeded draw. If a
// later slot cannot be filled the next candidate for an earlier one is tried, within a fixed budget of checks; nothing
// is retried beyond that.
//   A name that is a slot's is the kit's: bound once, and read by every slot after it. Any other (?home) is the slot's
// own: one thing throughout what that slot asks, and nothing to the next, which may use the name again. What a later
// slot must know is bound by a slot of its own (`parish`: square(?parish, ?chapel)).
export class Binder {
  static readonly budget = 600;
  private checks = 0;
  private readonly conditions: Conditions;
  constructor(ledger: Ledger, private readonly trace: Trace) { this.conditions = new Conditions(ledger); }
  bind(slots: Record<string, SlotSpec>, at: { fixed: Record<string, string>; step: string; seed: string;
    given?: Record<string, string> }): { bindings: Record<string, string> } | { refused: string } {
    this.checks = 0;
    Binder.ordered(slots);
    const search: Search = { slots: Object.entries(slots), fixed: at.fixed, step: at.step, seed: at.seed };
    let refused = 'no candidates';
    const found = this.from(0, { ...at.given }, search, why => { refused = why; });
    if (!found) { return { refused }; }
    return { bindings: Object.fromEntries(Object.entries(found).map(([k, v]) => [k.slice(1), v])) };
  }
  // A slot that asks of one bound after it asks nothing of what that comes to be: its author's mistake, and said.
  private static ordered(slots: Record<string, SlotSpec>) {
    const later = new Set(Object.keys(slots));
    for (const [name, spec] of Object.entries(slots)) {
      later.delete(name);
      const early = [spec.is, ...spec.requires ?? [], ...(spec.prefers ?? []).map(p => p.when)]
        .flatMap(text => [...text.matchAll(/\?(\w+)/g)].map(m => m[1]!)).find(v => later.has(v));
      if (early) { throw new Error(`The slot ${name} asks of ?${early}, which is bound after it: ask it of ${early}`); }
    }
  }
  private from(index: number, bindings: Record<string, string>, search: Search,
    fail: (why: string) => void): Record<string, string> | undefined {
    if (index === search.slots.length) { return bindings; }
    const [name, spec] = search.slots[index]!;
    const candidates = this.candidates(name, spec, bindings, search);
    if (!candidates.length) { fail(`nothing can be ${name}: ${this.reason(name, spec, bindings, search)}`); return undefined; }
    for (const c of candidates) {
      if (this.checks > Binder.budget) { fail(`gave up after ${Binder.budget} checks`); return undefined; }
      this.trace.add({ step: search.step, kind: 'bound', slot: name, value: c.value, score: c.score,
        considered: candidates.length, fixed: name in search.fixed });
      const rest = this.from(index + 1, { ...bindings, [`?${name}`]: c.value }, search, fail);
      if (rest) { return rest; }
      this.trace.add({ step: search.step, kind: 'candidate', slot: name, candidate: c.value, score: c.score,
        failed: `nothing fits ${search.slots[index + 1]![0]} with it` });
    }
    return undefined;
  }
  // What can fill the slot now, best first; each candidate weighed is recorded with the requirement that failed.
  private candidates(name: string, spec: SlotSpec, bindings: Record<string, string>, search: Search): Scored[] {
    const own = `?${name}`, pool = search.fixed[name] ? [search.fixed[name]]
      : [...new Set(this.conditions.solve(spec.is, bindings).map(b => b[own]!))];
    const kept: Scored[] = [], asked = this.conditions.joined([spec.is, ...spec.requires ?? []]);
    for (const value of pool) {
      this.checks++;
      const at = { ...bindings, [own]: value };
      const met = this.conditions.met(asked, at), failed = met.length ? undefined : this.conditions.failed(asked, at);
      const score = this.score(spec, met);
      this.trace.add({ step: search.step, kind: 'candidate', slot: name, candidate: value, score,
        ...(failed ? { failed } : {}) });
      if (failed) { continue; }
      kept.push({ value, score, draw: Binder.draw(RandomStreams.key(search.seed, search.step, name, value)) });
    }
    return kept.sort((a, b) => b.score - a.score || a.draw - b.draw);
  }
  // A preference is of the same things as the requirements: a candidate scores what the best assignment that meets
  // them does (one that meets none, nothing).
  private score(spec: SlotSpec, met: Record<string, string>[]): number {
    if (!spec.prefers || !met.length) { return 0; }
    return met.map(b => spec.prefers!.reduce((sum, p) => sum + (this.conditions.holds(p.when, b) ? p.weight : 0), 0))
      .reduce((best, s) => Math.max(best, s));
  }
  private reason(name: string, spec: SlotSpec, bindings: Record<string, string>, search: Search): string {
    if (search.fixed[name]) { return `the fixed ${search.fixed[name]} does not meet the requirements`; }
    return this.conditions.solve(spec.is, bindings).length ? 'every candidate fails a requirement'
      : `no place is ${spec.is}`;
  }
  // A stable number in [0, 1) from a key: the seeded order among equally preferred candidates.
  static draw(key: string): number {
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) / 4294967296;
  }
}
