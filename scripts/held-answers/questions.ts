import { ComputedRelations, ExpressionWalk, QueryIndex, SaidOut, type AskedOf, type Call, type Module,
  type Predicate, type Side, type Value } from 'kyr-lang';
import type { Asker } from './asker';

// A question of none, of how many or of all ("all" is said in Kyr as none that is not), or of a number: whose it is;
// the fact or measure it turns on; what is asked beside that, inside the same not or count, and must hold with it; and
// what is asked around them. had: whom the asker has already, by the names it has them by; any other unknown it looks
// for itself, and may be anybody.
export interface Question {
  who: string; asks: 'number' | 'none' | 'count'; of: Call; beside: readonly Call[]; around: readonly Call[];
  had: ReadonlySet<string>; asker: Asker;
}
type Where = Pick<AskedOf, 'within' | 'either' | 'counted'>;
interface Condition { who: string; when: Predicate; doers: readonly string[]; place?: string }

export class Questions {
  // Every question of this module's that turns on one of these relations and measures.
  static of(asker: Asker, names: ReadonlySet<string>): Question[] {
    const { module } = asker;
    return this.conditions(module).flatMap(c => this.asked(asker, c, names));
  }
  // What a condition asks, each author's name in it said out, the shared words' with them. Whoever a name looks for is
  // its own at each place it is asked. That the company reaches a thing is kept as it is asked, beside all the ways it
  // may (Questions.whole): where it is follows of it whichever of them holds.
  static facts(module: Module, p: Predicate, at: Where = { within: [], either: [] }, seen = { n: 0 }): AskedOf[] {
    return ExpressionWalk.asks(p).flatMap(a => {
      const here: AskedOf = { ...at.counted ? { counted: at.counted } : {}, ...a, within: [...at.within, ...a.within],
        either: [...at.either, ...a.either] };
      if (!QueryIndex.of(module, a.call.name)) { return [here]; }
      const n = ++seen.n;
      const said = this.facts(module, this.opened(module, a.call), here, seen).map(f => ({ ...f, call: { ...f.call,
        args: f.call.args.map(x => x.startsWith('?') && !a.call.args.includes(x) ? `${x}~${n}` : x) } }));
      return [...this.whole.has(a.call.name) ? [here] : [], ...said];
    });
  }
  private static readonly whole: ReadonlySet<string> = new Set(['reaches']);
  private static readonly but = new WeakMap<Module, Module>();
  // One name said out, all but those kept whole inside it.
  private static opened(module: Module, call: Call): Predicate {
    const but = this.but.get(module) ?? { ...module, queries: module.queries.filter(q => !this.whole.has(q.name)) };
    this.but.set(module, but);
    return SaidOut.every(this.whole.has(call.name) ? module : but, call);
  }
  private static asked(asker: Asker, c: Condition, names: ReadonlySet<string>): Question[] {
    const all = this.facts(asker.module, c.when);
    const told: Call[] = c.place ? [{ kind: 'call', name: 'at', args: ['party', c.place] }] : [];
    const turned = all.filter(a => (a.within.length || a.as === 'number') && names.has(a.call.name)
      && asker.shared(a.call.name));
    return turned.flatMap(a => {
      const asks = a.as === 'number' ? 'number' : a.counted ? 'count' : 'none', had = new Set([...c.doers, ...this.had(a, all)]);
      return this.around(a, all).map(({ beside, around }) => ({ who: `${asker.name}: ${c.who}`, asks, of: a.call, asker,
        beside, around: [...told, ...around], had }));
    });
  }
  // What is asked beside one thing and what around it, in each way that what is asked with it can hold.
  private static around(a: AskedOf, all: readonly AskedOf[]): { beside: Call[]; around: Call[] }[] {
    const beside = all.filter(b => b !== a && b.as === 'fact' && this.outer(b, a)
      && !a.either.some(x => b.either.some(y => x.of === y.of && !this.same(x, y))))
      .map(b => ({ ...b, either: b.either.filter(x => !a.either.some(y => this.same(x, y))) }));
    const sure = beside.filter(b => !b.either.length), ways = ExpressionWalk.ways(beside, 32);
    return (ways.length ? ways : [sure]).map(w => {
      const inside = new Set(w.filter(b => a.as !== 'number' && b.within.length === a.within.length));
      return { beside: [...inside].map(b => b.call), around: w.filter(b => !inside.has(b)).map(b => b.call) };
    });
  }
  private static same(x: Side, y: Side): boolean { return x.of === y.of && x.right === y.right; }
  // Whom the asker has before it asks this.
  private static had(a: AskedOf, all: readonly AskedOf[]): string[] {
    return all.filter(b => b !== a && b.as === 'fact' && !ComputedRelations.has(b.call.name) && this.outer(b, a)
      && (a.as === 'number' || b.within.length < a.within.length))
      .flatMap(b => b.call.args.filter(x => x.startsWith('?')));
  }
  private static outer(b: AskedOf, a: AskedOf): boolean { return b.within.every((w, i) => w === a.within[i]); }
  private static conditions(m: Module): Condition[] {
    const yes: Predicate = { kind: 'boolean', value: true }, none: readonly string[] = [];
    return [
      ...(m.rules ?? []).flatMap(r => this.with({ who: `rule ${r.id}`, when: r.when, doers: none,
        ...r.place && !r.heard ? { place: r.place } : {} }, r.effects)),
      ...m.actions.flatMap(a => {
        const at = { who: `act ${a.id}`, when: a.requires, doers: (a.parameters ?? []).map(p => p.name) };
        const more = [...a.interrupt ? [a.interrupt] : [], ...[...a.told ?? [], ...a.called ?? []].map(t => t.when)];
        return [...this.with(at, [...a.success, ...a.failure]), ...more.map(w => this.and(at, w))];
      }),
      ...(m.observations ?? []).map(o => ({ who: `line ${o.id}`, when: o.when, doers: none, place: o.place })),
      ...(m.objectives ?? []).flatMap(o => [o.when, o.until ?? yes]
        .map(when => ({ who: `aim ${o.id}`, when, doers: none }))),
      ...(m.pursuits ?? []).flatMap(p => [p.when, p.target]
        .map(when => ({ who: `pursuit ${p.id}`, when, doers: none }))),
      ...(m.people ?? []).flatMap(p => [...(p.roles ?? []).map(r => r.when), p.arrives?.when ?? yes, p.seen ?? yes]
        .map(when => ({ who: `person ${p.id}`, when, doers: none }))),
      { who: 'goal', when: m.goal, doers: none },
    ];
  }
  // A condition, and what each change made where it holds asks besides: its own guard, and the number it is set to.
  private static with(c: Condition, changes: Module['initial']): Condition[] {
    const zero: Value = { kind: 'number', value: 0 };
    return [c, ...changes.flatMap(e => [...e.when ? [this.and(c, e.when)] : [],
      ...'value' in e && e.value.kind !== 'number'
        ? [this.and(c, { kind: 'compare', operator: '==', left: e.value, right: zero })] : []])];
  }
  private static and(c: Condition, right: Predicate): Condition {
    return { ...c, when: { kind: 'and', left: c.when, right } };
  }
}
