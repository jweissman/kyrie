import type { Change, Predicate } from './module';
import { ModuleWriter } from './module-writer';
import { World } from './world';

type Comparison = Extract<Predicate, { kind: 'compare' }>;
// What is known to be so by words alone, over no world: a condition that holds, then changes made; and what of another
// condition is not known by them. Each fact is so, not so, or not known; a number is known where it is said to be so
// much, or set. A query is a fact by its name, never read through. Each is kept by its Kyr (`at(actor, pit)`).
export class WordedFacts {
  private readonly facts = new Map<string, boolean>();
  private readonly numbers = new Map<string, number>();
  // Whether the condition holds at all: a row for two candles left, on a page that stands with one, is never offered,
  // and nothing is missing after it.
  private never = false;
  constructor(holds: Predicate) { this.learn(holds, true); }
  // A condition that is so (or, under a `not`, is not) says so of each part that must then be: both sides of an `and`
  // that is, and of an `or` that is not.
  private learn(p: Predicate, so: boolean): void {
    if (p.kind === 'not') { this.learn(p.value, !so); return; }
    if (p.kind === (so ? 'and' : 'or')) { this.learn(p.left, so); this.learn(p.right, so); return; }
    if (so && p.kind === 'compare' && p.operator === '==' && p.right.kind === 'number') {
      const said = ModuleWriter.value(p.left);
      this.never ||= (this.numbers.get(said) ?? p.right.value) !== p.right.value;
      this.numbers.set(said, p.right.value);
    }
    const said = ModuleWriter.predicate(p);
    this.never ||= this.facts.get(said) === !so;
    this.facts.set(said, so);
  }
  after(changes: readonly Change[]): this {
    for (const c of changes) { if (c.kind === 'assert' || c.kind === 'retract') { this.fact(c); } else { this.number(c); } }
    return this;
  }
  private fact(c: Change): void {
    const so = c.kind === 'assert', said = World.format(c.call), [who = ''] = c.call.args;
    // Somebody put at a place is at no other.
    if (so && c.call.name === 'at') { this.forget(`at(${who}, `); }
    // Of whatever a variable finds, or made only under a guard: what was known may stand no longer.
    if (c.call.args.some(a => a.startsWith('?'))) { this.forget(`${c.call.name}(`); return; }
    if (c.when) { if (this.facts.get(said) !== so) { this.facts.delete(said); } return; }
    this.facts.set(said, so);
  }
  private number(c: Exclude<Change, { kind: 'assert' | 'retract' }>): void {
    const said = World.format(c.call), was = this.numbers.get(said) ?? NaN;
    const by = c.value.kind === 'number' ? c.value.value : NaN;
    const now = c.kind === 'set' ? by : c.kind === 'increase' ? was + by : was - by;
    this.forget(said); this.numbers.delete(said);
    if (c.when) { return; }
    if (!Number.isNaN(now)) { this.numbers.set(said, now); }
    if (c.kind === 'set') { this.facts.set(`${said} == ${ModuleWriter.value(c.value)}`, true); }
  }
  // All that is known by these words (a relation's, a measure's) known no longer.
  private forget(words: string): void {
    for (const k of this.facts.keys()) { if (k.includes(words)) { this.facts.delete(k); } }
  }
  // Whether a condition is so; none where it is not known.
  holds(p: Predicate): boolean | undefined {
    const known = this.facts.get(ModuleWriter.predicate(p));
    if (known !== undefined) { return known; }
    switch (p.kind) {
      case 'boolean': return p.value;
      case 'not': { const v = this.holds(p.value); return v === undefined ? undefined : !v; }
      case 'and': case 'or': {
        const sides = [this.holds(p.left), this.holds(p.right)], ends = p.kind === 'or';
        return sides.includes(ends) ? ends : sides.includes(undefined) ? undefined : !ends;
      }
      case 'compare': return this.compared(p);
      default: return undefined;
    }
  }
  private compared(p: Comparison): boolean | undefined {
    const [a, b] = [p.left, p.right].map(v => v.kind === 'number' ? v.value : this.numbers.get(ModuleWriter.value(v)));
    if (a === undefined || b === undefined) { return undefined; }
    return { '>=': a >= b, '<=': a <= b, '>': a > b, '<': a < b, '==': a === b, '!=': a !== b }[p.operator];
  }
  // The parts of a condition not known to be so: of an `and`, each side's; an `or` with no side known, whole.
  missing(p: Predicate): Predicate[] {
    if (this.never || this.holds(p) === true) { return []; }
    if (p.kind === 'and') { return [...this.missing(p.left), ...this.missing(p.right)]; }
    return p.kind === 'not' && p.value.kind === 'not' ? this.missing(p.value.value) : [p];
  }
}
