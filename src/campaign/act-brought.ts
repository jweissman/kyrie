import { type Call, type Change, type Module, type Predicate, type WorldDelta, type WorldRule, Bearing,
  ModuleWriter, QueryIndex } from 'kyr-lang';

// Whether a change is the act's doing, or came about in the time it took (OR-13180). "Be on the boat at the hour" ends
// as the boat sails, whoever is aboard, and a wait beside the quay did nothing toward it; "Take the lamp back" ends as
// it is hung. Brought about by the act: the changes it writes itself, those the engine writes in resolving it (a foe
// down, a thing taken), and those a rule writes in answer to either. Not: a rule's writing when the hour comes.
export class ActBrought {
  private readonly rules: readonly WorldRule[];
  // own: what the act itself writes, as its author has it.
  constructor(private readonly module: Module, private readonly delta: WorldDelta,
    private readonly own: readonly Change[] = []) {
    this.rules = module.rules ?? [];
  }
  // Whether any fact a condition reads was changed by the act's doing.
  any(p: Predicate): boolean { return this.reads(p).some(c => this.did(c, new Set())); }
  // Every fact and measure of a condition that this act changed, its names said out; never the clock, which any act
  // moves.
  private reads(p: Predicate): Call[] {
    const calls: Call[] = [];
    ModuleWriter.conditionCalls(Bearing.opened(p, name => QueryIndex.of(this.module, name)),
      c => { if (!c.args.includes('clock') && this.changed(c)) { calls.push(c); } return c; });
    return calls;
  }
  private changed(c: Call): boolean {
    return this.delta.changes.some(d => d.name === c.name && ActBrought.same(d.args, c.args));
  }
  private did(c: Call, seen: ReadonlySet<string>): boolean {
    if (this.own.some(w => ActBrought.writes(w, c))) { return true; }
    const by = this.rules.filter(r => ActBrought.written(r, c)), now = new Set([...seen, ActBrought.key(c)]);
    return !by.length || by.some(r => this.reads(r.when)
      .some(x => !now.has(ActBrought.key(x)) && !ActBrought.written(r, x) && this.did(x, now)));
  }
  // Whether a rule writes it, what its words teach among it.
  private static written(r: WorldRule, c: Call): boolean {
    return r.effects.some(w => this.writes(w, c)) || (c.name === 'knows' && !!r.teaches && r.teaches === c.args.at(-1));
  }
  private static writes(w: Change, c: Call): boolean {
    return w.call.name === c.name && this.same(w.call.args, c.args);
  }
  // The same thing, an open name in either being any.
  private static same(a: readonly string[], b: readonly string[]): boolean {
    return a.length === b.length && a.every((x, i) => x === b[i] || x.startsWith('?') || b[i]!.startsWith('?'));
  }
  private static key(c: Call): string { return `${c.name}(${c.args.join()})`; }
}
