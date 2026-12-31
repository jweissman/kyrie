import type { Call, Module } from 'kyr-lang';
import { Terms, type Bound, type Naming } from './terms';

// Where a condition has the company, by what it asks: whatever waits is taken up before the company is at a place of
// its own or lent to it, or with somebody who is, or one way off (PendingPlacements.nearing, `due` and its `toward`),
// so that nothing asked there is asked too soon.
export class CompanyAt {
  // What holds between the company and a place only once it has been there, or somebody only once it has been by them.
  private static readonly met: Readonly<Record<string, 'place' | 'person'>> = { at: 'place', been: 'place',
    pileGathered: 'place', playing: 'place', inquiring: 'person', addressed: 'person', acquainted: 'person',
    reaches: 'person' };
  // What the host says of the company and of nobody else (src/campaign/cast.ts, `company`).
  private static readonly hosts = ['company', 'eats', 'sleeps'];
  // The places among a relation's arguments where only the company is ever named (`sentTo(?m, ?c)`), by name and
  // number: every change anywhere that writes it says the company there.
  private readonly only = new Set<string>();
  constructor(modules: readonly Module[]) {
    const written = modules.flatMap(m => [
      ...m.initial.map(c => ({ c: c.call, asked: '' })),
      ...m.actions.flatMap(a => [...a.success, ...a.failure].map(c => ({ c: c.call, asked: 'actor' }))),
      ...(m.rules ?? []).flatMap(r => r.effects.filter(e => e.kind !== 'retract')
        .map(c => ({ c: c.call, asked: '' })))]);
    const other = new Set<string>();
    for (const { c, asked } of written) {
      for (const [i, x] of c.args.entries()) {
        (x === 'party' || x === asked ? this.only : other).add(`${c.name}.${i}`);
      }
    }
    for (const at of other) { this.only.delete(at); }
    for (const name of CompanyAt.hosts) { this.only.add(`${name}.0`); }
  }
  // Whoever is named here that is the company.
  who(asked: readonly Call[], doer: boolean): ReadonlySet<string> {
    return new Set(['party', ...doer ? ['actor'] : [], ...asked.flatMap(c => c.args.filter((x, i) =>
      (x.startsWith('?') || x === 'actor') && this.only.has(`${c.name}.${i}`)))]);
  }
  // Whether the company, where the condition has it, is where a placement is: a place of its own or lent to it, or with
  // somebody or something that is, or one way off.
  there(asked: readonly Call[], at: { company: ReadonlySet<string>; bound: Bound; names: Naming }): boolean {
    const here = new Set<string>(), by = new Set<string>();
    for (const { name, args: [a, b] } of asked) {
      const met = CompanyAt.met[name];
      if (!met || ![a, b].some(x => at.company.has(x!))) { continue; }
      (met === 'place' ? here : by).add(at.company.has(a!) ? b! : a!);
    }
    for (let n = -1; n !== here.size + by.size;) {
      n = here.size + by.size;
      for (const c of asked) { CompanyAt.follow(c, here, by); }
    }
    const near = asked.flatMap(({ name, args: [, b, c] }) => name === 'connects' && here.has(b!) ? [c!] : []);
    return [...here, ...by, ...near].some(x => ['own', 'lent'].includes(Terms.of(x, at.bound, at.names).is));
  }
  // What follows of where the company is (here) and what is there with it (by): one is in one place at a time, and
  // what is on a way out of it, or in a thing, is there too.
  private static follow({ name, args: [a, b] }: Call, here: Set<string>, by: Set<string>) {
    if (name === 'at' && here.has(b!)) { by.add(a!); }
    if (name === 'at' && by.has(a!) || name === 'within' && (here.has(a!) || by.has(a!))) { here.add(b!); }
    if (name === 'connects' && here.has(b!)) { by.add(a!); }
    if (['on', 'inside'].includes(name) && (by.has(a!) || by.has(b!))) { by.add(a!); by.add(b!); }
  }
}
