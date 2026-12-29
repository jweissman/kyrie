import type { Module, Objective, Operator } from 'kyr-lang';

// What is looked up of a list of acts, read once for the list and not once for every row of a page (OR-7614): each
// act by its id, and the names of what some act of it, or some rule of its world, asserts or retracts. Read again
// where the list has grown, or where the rules asked with it are others.
export class ActIndex {
  private static readonly kept = new WeakMap<readonly Operator[], ActIndex>();
  static of(acts: readonly Operator[]): ActIndex {
    const kept = this.kept.get(acts);
    if (kept?.length === acts.length) { return kept; }
    const made = new ActIndex(acts);
    this.kept.set(acts, made);
    return made;
  }
  private readonly length: number;
  // The first of each id, as a search through the list finds it.
  private readonly byId = new Map<string, Operator>();
  private topics?: ReadonlySet<string>;
  private aims?: { of: readonly Objective[]; length: number; facts: ReadonlySet<string> };
  private names?: { rules: Module['rules']; length: number; assert: Set<string>; retract: Set<string> };
  private constructor(private readonly acts: readonly Operator[]) {
    this.length = acts.length;
    for (const a of acts) { if (!this.byId.has(a.id)) { this.byId.set(a.id, a); } }
  }
  get(id: string | undefined): Operator | undefined { return id === undefined ? undefined : this.byId.get(id); }
  // What the questions people can be asked rest on (a topic's `when knows(actor, boots)`), as `rests` reads each.
  asked(rests: (topic: Operator) => string[]): ReadonlySet<string> {
    return this.topics ??= new Set(this.acts.filter(a => a.topic).flatMap(rests));
  }
  // What the aims of its world come of being known, as `rests` reads each.
  aimed(of: readonly Objective[], rests: (aim: Objective) => string[]): ReadonlySet<string> {
    if (this.aims?.of !== of || this.aims.length !== of.length) {
      this.aims = { of, length: of.length, facts: new Set(of.flatMap(rests)) };
    }
    return this.aims.facts;
  }
  // The names some rule, or some act that comes off, asserts, and those one retracts.
  written(rules: Module['rules']): Readonly<Record<'assert' | 'retract', ReadonlySet<string>>> {
    const length = rules?.length ?? 0;
    if (this.names && this.names.rules === rules && this.names.length === length) { return this.names; }
    const names = { rules, length, assert: new Set<string>(), retract: new Set<string>() };
    for (const changes of [...(rules ?? []).map(r => r.effects), ...this.acts.map(a => a.success)]) {
      for (const c of changes) { if (c.kind === 'assert' || c.kind === 'retract') { names[c.kind].add(c.call.name); } }
    }
    this.names = names;
    return names;
  }
}
