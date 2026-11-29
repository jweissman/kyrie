import type { Call, Operator, Predicate } from './module';

// An act of the company where it stands, at one place of its module (OR-2601): `Action lift_trap "Lift the weir's trap"
// at weir { … }`. The clause is the form's commonest guard said once (1,333 acts of the corpus had written it out), and
// the parser lowers it: the act requires able(actor), company(actor), at(actor, site) and at(actor, weir) before its
// own Requires, nested as a written conjunction is (`and` binds to the right), so that the act is the act it was
// written out; its parameters, where none are written, are the form's own, (actor: group, site: place).
export class ActPlace {
  static readonly parameters: readonly { name: string; type: string }[] = [{ name: 'actor', type: 'group' },
    { name: 'site', type: 'place' }];
  // The act given its place's guard; written, its own Requires comes after it.
  static lower(action: Operator, place: string, required: boolean): void {
    const given = action.parameters ?? [];
    const missing = this.parameters.filter(p => !given.some(g => g.name === p.name && g.type === p.type));
    if (missing.length) {
      throw new Error(`Action ${action.id} at ${place}: an act at a place is the company's where it stands, and `
        + `wants the parameters ${missing.map(p => `${p.name}: ${p.type}`).join(', ')}`);
    }
    const guard: Predicate[] = [this.call('able', 'actor'), this.call('company', 'actor'),
      this.call('at', 'actor', 'site'), this.call('at', 'actor', place)];
    action.requires = guard.reduceRight<Predicate | undefined>((right, left) => right ? { kind: 'and', left, right }
      : left, required ? action.requires : undefined)!;
  }
  private static call(name: string, ...args: string[]): Call { return { kind: 'call', name, args }; }
}
