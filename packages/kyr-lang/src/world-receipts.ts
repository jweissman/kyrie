import type { Call, Module, Operator, Signature } from './module';
import type { SymbolOccurrence } from './symbol-references';
import { ActionIdentities, type ActionIdentity } from './action-identity';

// The receipt of an act written once (`Action mend_roof "Mend the roof" once {…}`; OR-7634): the world's record that
// the act was committed, keyed by the act's identity (`receipt(<installation>:act:<name>)`, ActionIdentities), one
// relation of the language's for every act of every installation, never a relation of the act's own. Written as the
// act succeeds, and only then (a failure, an activity broken off, writes none); denied by the act's own condition, so
// that it is offered until it is done and never after; kept as any other fact is (saved, resumed and replayed with the
// world). `done(mend_roof)` reads it anywhere a condition is written. An act with parameters keeps one receipt, whoever
// did it and wherever. Installed, its key is its installation's (ModuleNamespace), so two installations of one act keep
// two receipts. Its key is the symbol table's id of the act's declaration (SymbolTable: where it was declared, by the
// key), and the act installed is found by it (source).
// The rest of the committed act's record (when, by whom, how it came out) is its event's (CampaignEvent.act).
export class WorldReceipts {
  static readonly relation = 'receipt';
  static readonly signature: Signature = { name: WorldReceipts.relation, types: ['entity'], exclusive: false };
  static key(installation: string, act: string): string {
    return ActionIdentities.key({ installation, declaration: act });
  }
  // The receipt of an act of a module (its own id its installation until it is installed), as a condition or a change.
  static call(installation: string, act: string): Call {
    return { kind: 'call', name: this.relation, args: [this.key(installation, act)], of: act };
  }
  // An event, or the two ways a person may arrive, can fire once. Keep the identity of
  // the rule, distinct from a player act of the same name. Both arrival paths share one receipt.
  static rule(module: Module, rule: string): Call {
    this.declare(module);
    return { kind: 'call', name: this.relation, args: [`${module.id}:rule:${rule}`], ofRule: rule };
  }
  static installed(call: Call, module: string, installation: string): Call {
    const key = call.args[0]!;
    const own = call.ofRule ? key === `${module}:rule:${call.ofRule}` : this.identity(key)?.installation === module;
    return { ...call, args: [own ? installation + key.slice(module.length) : key] };
  }
  // A receipt read or written: what an installation qualifies, and a check reads by declaration.
  static is(call: Call): boolean {
    return call.name === this.relation && (call.of !== undefined || call.ofRule !== undefined);
  }
  // A receipt as a check reads it: one an act's once or done(<act>) names (true: its key is no entity), or none
  // (false); one named by hand is refused, for the act alone writes its own.
  static checked(call: Call): boolean {
    if (call.name !== this.relation) { return false; }
    if (!this.is(call)) { throw new Error(`receipt(${call.args.join(', ')}): a receipt is an act's own, kept by once`); }
    return true;
  }
  // What a call written done(<name>) may be: a receipt read, settled as the module is made (settle).
  static read(name: string, args: readonly string[]): { of?: string } {
    return name === 'done' && args.length === 1 && /^[a-z]\w*$/.test(args[0]!) ? { of: args[0]! } : {};
  }
  // Each receipt read of a module made, settled: the act's receipt, or, where the module declares a relation done of
  // its own, that relation's call as written. True where its references change: one was its own, or the receipt
  // relation was declared for one, whose type is a reference before every condition's (OR-11010: the spans of a module
  // that reads done(<act>) and keeps no receipt had each been said of the reference after its own).
  static settle(module: Module, occurrences: readonly SymbolOccurrence[]): boolean {
    const own = module.relations.some(r => r.name === 'done'), relations = module.relations.length;
    let read = false;
    for (const o of occurrences) {
      const c = o.call;
      if (!c?.of || c.name !== 'done') { continue; }
      if (own) { delete c.of; } else { Object.assign(c, this.call(module.id, c.of)); read = true; }
    }
    if (read) {
      this.declare(module);
      for (const r of module.semantic ?? []) {
        if (r.kind === 'situation' && r.reads.includes('done')) {
          r.reads = [...new Set(r.reads.map(n => n === 'done' ? this.relation : n))].sort();
        }
      }
    }
    return module.relations.length > relations
      || own && occurrences.some(o => o.call && o.call.name === 'done' && o.sought === 'act');
  }
  static lower(module: Module, action: Operator): void {
    const receipt = this.call(module.id, action.id);
    this.declare(module);
    action.requires = { kind: 'and', left: action.requires, right: { kind: 'not', value: receipt } };
    action.success = [...action.success, { kind: 'assert', call: { ...receipt, args: [...receipt.args] } }];
  }
  // The language's receipt relation, declared once in a module that keeps or reads one.
  static declare(module: Module): void {
    if (!module.relations.some(r => r.name === this.relation)) {
      module.relations.push({ ...this.signature, types: [...this.signature.types] });
    }
  }
  // The acts a world holds receipts of, by their identities.
  static held(world: { related(name: string): readonly Call[] }): ActionIdentity[] {
    return world.related(this.relation).map(c => this.identity(c.args[0]!)).filter((i): i is ActionIdentity => !!i);
  }
  static identity(key: string): ActionIdentity | undefined {
    const m = /^(.*):act:([^:]+)$/.exec(key);
    return m ? { installation: m[1]!, declaration: m[2]! } : undefined;
  }
  // The act a receipt is of, among a module's acts.
  static source(module: Pick<Module, 'actions'>, key: string): Operator | undefined {
    const id = this.identity(key);
    return id && module.actions.find(a => ActionIdentities.same(a.identity, id));
  }
}
