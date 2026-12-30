import type { Call, Predicate } from 'kyr-lang';
import type { Clause } from './clauses';
import type { Reaching } from './reaching';
import { Unmet } from './unmet';

// What a thing waits on that never comes. outside: how the world was made (which of a tale's makings this one drew,
// what stands beside what), which nothing writes afterwards and another world may have made otherwise; or what the
// shared rules, another module or a company's last tale would bring. behind: things of which each waits on another of
// them. never: nothing anywhere gives it.
export interface Cause { is: 'outside' | 'behind' | 'never'; said: string }

// Why a clause that never fires does not, followed back through what would have given what it lacks: to a fact the
// world was made without, to one nothing gives, or round to itself.
export class Blocked {
  // Written by modules and by the shared rules alike, of things any of them may name.
  private static readonly shared: ReadonlySet<string> = new Set(['at', 'befell', 'kin', 'expects', 'promiseMade']);
  private readonly givers = new Map<string, Clause[]>();
  private readonly found = new Map<Clause, Cause[]>();
  private readonly unmet: Unmet;
  constructor(private readonly reaching: Reaching) {
    this.unmet = new Unmet(reaching);
    for (const c of reaching.clauses) {
      for (const g of c.gives) { this.givers.set(g.name, [...this.givers.get(g.name) ?? [], c]); }
    }
  }
  of(when: Predicate): Cause[] {
    return [...new Map(this.causes(when, new Set()).map(c => [c.said, c])).values()];
  }
  private causes(when: Predicate, round: ReadonlySet<Clause>): Cause[] {
    const parts = this.unmet.parts(when);
    if (!parts.length) { return this.reaching.may(when) ? [] : [{ is: 'outside', said: Unmet.together }]; }
    return parts.map(p => this.cause(p, round));
  }
  private cause(p: Predicate, round: ReadonlySet<Clause>): Cause {
    const said = Unmet.said(p);
    if (p.kind !== 'call') { return { is: p.kind === 'not' ? 'outside' : 'never', said }; }
    // Of a relation of its own that nothing here writes: so was the world made. What the shared rules may give of
    // anyone (a thing told on, by tell) is not counted for a thing of a module's own.
    const all = (this.givers.get(p.name) ?? []).filter(c => c.of.includes('__'));
    const given = p.name === 'knows' ? !!this.reaching.world.shared?.includes(p.args[1]!) : Blocked.shared.has(p.name);
    if (!all.length) { return { is: p.name !== 'knows' || given ? 'outside' : 'never', said }; }
    const by = all.filter(c => !this.reaching.fired.has(c) && c.gives.some(g => Blocked.fits(g, p)));
    const inner = by.flatMap(c => round.has(c) ? [{ is: 'behind' as const, said }] : this.clause(c, round));
    return inner.find(c => c.is === 'outside') ?? (inner.length ? { is: inner.every(c => c.is === 'behind') ? 'behind' : 'never',
      said: inner.every(c => c.is === 'behind') ? said : `${said}, for want of ${inner.find(c => c.is === 'never')!.said}` }
      : { is: given ? 'outside' : 'never', said });
  }
  // One clause's: outside only if all it lacks is, as with any part that nothing gives it never comes.
  private clause(c: Clause, round: ReadonlySet<Clause>): Cause[] {
    const had = this.found.get(c);
    if (had) { return had; }
    const all = this.causes(c.when, new Set([...round, c]));
    const out = [all.find(x => x.is === 'never') ?? all.find(x => x.is === 'behind') ?? all[0]].filter(x => !!x);
    if (!round.size) { this.found.set(c, out); }
    return out;
  }
  private static fits(g: Call, p: Call): boolean {
    return g.args.every((a, i) => /^[?*]/.test(a) || /^[?*]/.test(p.args[i] ?? '?') || a === p.args[i]);
  }
}
