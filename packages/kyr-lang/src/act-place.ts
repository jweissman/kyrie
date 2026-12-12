import type { Call, Operator, Predicate } from './module';
import { ActPrice } from './act-price';

// An act of the company where it stands, at one place of its module (OR-2601): `Action lift_trap "Lift the weir's trap"
// at weir { … }`. The clause is the form's commonest guard said once (1,333 acts of the corpus had written it out), and
// the parser lowers it: the act requires able(actor), company(actor), at(actor, site) and at(actor, weir) before its
// own Requires, nested as a written conjunction is (`and` binds to the right), so that the act is the act it was
// written out; its parameters, where none are written, are the form's own, (actor: group, site: place).
export class ActPlace {
  static readonly parameters: readonly { name: string; type: string }[] = [{ name: 'actor', type: 'group' },
    { name: 'site', type: 'place' }];
  // An act at a place, if it is at one, or with someone. Its price, where it has one, paid to them (ActPrice).
  static placed(action: Operator, place: string | undefined, required: boolean,
    o: { payee?: string; gold?: string } = {}): void {
    if (o.gold) { ActPrice.lower(action, Number(o.gold), o.payee, required); }
    if (place || o.payee) { this.lower(action, place, required || !!o.gold, o.payee); }
  }
  // The act given its place's guard; written, its own Requires comes after it. Done with someone (`with tess`,
  // OR-6503), they are there too, after the company (at(tess, weir), as 2,119 Requires had written by hand), and it is
  // spoken with them (its Speaker, where it names none: one naming another is refused). With someone and at no place
  // of its own, it is the company's where it stands and they are there with it (at(tess, site)): the act done with
  // them wherever they are met.
  static lower(action: Operator, place: string | undefined, required: boolean, along?: string): void {
    const given = action.parameters ?? [];
    const missing = this.parameters.filter(p => !given.some(g => g.name === p.name && g.type === p.type));
    if (missing.length) {
      throw new Error(`Action ${action.id} ${place ? `at ${place}` : `with ${along}`}: an act at a place is the `
        + `company's where it stands, and wants the parameters ${missing.map(p => `${p.name}: ${p.type}`).join(', ')}`);
    }
    const guard: Predicate[] = [this.call('able', 'actor'), this.call('company', 'actor'),
      this.call('at', 'actor', 'site'), ...place ? [this.call('at', 'actor', place)] : [],
      ...along ? [this.call('at', along, place ?? 'site')] : []];
    if (along && action.speaker && action.speaker !== along) {
      throw new Error(`Action ${action.id} is with ${along}, and spoken with ${action.speaker}: say one`);
    }
    if (along) { action.speaker = along; }
    action.requires = guard.reduceRight<Predicate | undefined>((right, left) => right ? { kind: 'and', left, right }
      : left, required ? action.requires : undefined)!;
  }
  private static call(name: string, ...args: string[]): Call { return { kind: 'call', name, args }; }
}
