import type { Module, Operator } from './module';
import type { SymbolOccurrence } from './symbol-references';

// The receipt of an act written once (`Action mend_roof "Mend the roof" once {…}`): a fact of the world, kept as any
// other is (saved, resumed and replayed with it), asserted as the act succeeds, and denied by the act's own condition,
// so that it is offered until it is done and never after. `done(mend_roof)` reads it anywhere a condition is written:
// the language's lift of the private latch an author had written by hand (a `mend_done` asserted, and `not mend_done`
// in the act's Requires). An act with parameters keeps one receipt, whoever did it and wherever.
export class WorldReceipts {
  static of(act: string): string { return `done_${act}`; }
  // What a call written done(<name>) may be: a receipt read, settled as the module is made (settle).
  static read(name: string, args: readonly string[]): { of?: string } {
    return name === 'done' && args.length === 1 && /^[a-z]\w*$/.test(args[0]!) ? { of: args[0]! } : {};
  }
  // Each receipt read of a module made, settled: the act's receipt (done_<act>()), or, where the module declares a
  // relation done of its own, that relation's call as written. True where any was its own (its references change).
  static settle(module: Module, occurrences: readonly SymbolOccurrence[]): boolean {
    const own = module.relations.some(r => r.name === 'done');
    for (const o of occurrences) {
      const c = o.call;
      if (!c?.of || c.name !== 'done') { continue; }
      if (own) { delete c.of; } else { c.name = this.of(c.of); c.args = []; }
    }
    return own && occurrences.some(o => o.call && o.call.name === 'done' && o.sought === 'act');
  }
  static lower(module: Module, action: Operator): void {
    const receipt = { kind: 'call' as const, name: this.of(action.id), args: [] };
    module.relations.push({ name: receipt.name, types: [], exclusive: false });
    action.requires = { kind: 'and', left: action.requires, right: { kind: 'not', value: receipt } };
    action.success = [...action.success, { kind: 'assert', call: receipt }];
  }
}
