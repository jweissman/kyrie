import { ComputedRelations, World, type Call, type Change, type Module, type Predicate } from 'kyr-lang';
import { ItemCatalog } from '../../src/item-catalog';
import type { Part } from './placement-writes';
import type { Asker } from './asker';
import type { CountryAsker } from './country-asker';
import type { Question } from './questions';

interface Written { m: Module; c: Change; made: boolean }

// What the rest of the world says and has, whether a placement is in it or not: a country of the generator's with the
// shared rules (the first asker), and every module of data/.
export class Elsewhere {
  // What is so of somebody of a placement's only once a fight has gone against them, and the company fights with no one
  // it has not met.
  private static readonly hurt: ReadonlySet<string> = new Set(['dead', 'routed', 'captured', 'yields']);
  private readonly rules: ReadonlySet<string>;
  private readonly written = new Map<string, Set<Written>>();
  private readonly named = new Map<string, Set<string>>();
  private readonly world: World;
  constructor(askers: readonly [CountryAsker, ...Asker[]]) {
    const [country] = askers, { module } = country;
    this.rules = new Set((module.rules ?? []).filter(r => !country.its(r.id))
      .flatMap(r => r.effects.filter(e => e.kind !== 'retract').map(e => e.call.name)));
    for (const { module: m, name } of askers) {
      const made = m.initial.map(c => ({ m, c, made: true })), later = [...(m.rules ?? []).flatMap(r => r.effects),
        ...m.actions.flatMap(a => [...a.success, ...a.failure])].map(c => ({ m, c, made: false }));
      for (const w of [...made, ...later]) { Elsewhere.put(this.written, w.c.call.name, w); }
      for (const e of m.entities) { Elsewhere.put(this.named, e.id, name); }
    }
    this.world = new World(module, { relations: [], measures: [] }).apply(module.initial);
  }
  private static put<K, V>(by: Map<K, Set<V>>, key: K, value: V) {
    const of = by.get(key);
    if (of) { of.add(value); } else { by.set(key, new Set([value])); }
  }
  // Whether another than a placement may say this of what is the placement's own: a shared rule writes it, or nothing
  // in Kyr does and so the host must.
  says(name: string): boolean {
    return !Elsewhere.hurt.has(name) && name !== 'company' && (this.rules.has(name) || !this.written.has(name));
  }
  // Whether what is asked names one of the asker's own, never lent, of whom nothing of the kind is ever said: a coin in
  // a cellar of a country's is on no way.
  denies(q: Question, { name, args }: Call): boolean {
    const own = args.flatMap((x, i) => x.startsWith('?') || q.had.has(x) || q.asker.lends(x) ? [] : [[x, i] as const]);
    if (!own.length || !this.written.has(name) || this.rules.has(name) || ComputedRelations.has(name)) { return false; }
    return ![...this.written.get(name)!].some(w => w.c.kind !== 'retract' && (w.m === q.asker.module || !w.made)
      && own.every(([x, i]) => w.c.call.args[i] === x || !w.made && !q.asker.type(w.c.call.args[i]!)));
  }
  // Whether nothing anywhere ever says this of one the whole world knows by name (known: who, and at which place among
  // its arguments): nobody has written of prodding that it changes a thing.
  never(name: string, known: readonly (readonly [string, number])[]): boolean {
    const by = this.written.get(name);
    if (!known.length || !by || this.rules.has(name) || ComputedRelations.has(name)) { return false; }
    return ![...by].some(({ m, c, made }) => c.kind !== 'retract' && known.every(([id, i]) => c.call.args[i] === id
      || !made && !m.entities.some(e => e.id === c.call.args[i])));
  }
  // Whether anything but these modules has something by this name: a kind of thing one placement alone makes is
  // nobody's to carry before it is made.
  has(id: string, parts: readonly Part[]): boolean {
    return ItemCatalog.canon.has(id)
      || [...this.named.get(id) ?? []].some(dir => !parts.some(p => p.path.startsWith(`${dir}/`)));
  }
  // The facts by a name that stand in any world from its start, and that nothing takes back.
  standing(name: string): readonly Call[] {
    return this.kept(name) ? this.world.related(name) : [];
  }
  private kept(name: string): boolean {
    return this.world.declares(name) && ![...this.written.get(name) ?? []].some(w => w.c.kind === 'retract');
  }
  // Whether one stands in the country from its start of what is asked for none of, and nothing takes it back: every
  // town has somebody with a bed to let, whoever else comes to have one. said: whom the write names that the whole
  // world knows. What is asked of those the asker has holds or not whoever else comes, and is left out; but where one
  // it looks for is tied to one of them (the town the asked is of), one stands for each there is.
  already(q: Question, said: ReadonlyMap<string, string>): boolean {
    const asked = [q.of, ...q.beside].map(c => ({ ...c, args: c.args.map(x => said.get(x) ?? x) }));
    const theirs = asked.filter(c => c.args.some(x => q.had.has(x))), own = asked.filter(c => !theirs.includes(c));
    if (theirs.includes(asked[0]!) || own.some(c => !ComputedRelations.has(c.name) && !this.kept(c.name))) {
      return false;
    }
    const ties = new Set(theirs.flatMap(c => c.args.filter(x => x.startsWith('?') && own.some(o => o.args.includes(x)))));
    if (ties.size > 1) { return false; }
    const [tie] = ties, alone = own.find(c => c.args[0] === tie && !ComputedRelations.has(c.name));
    if (!tie) { return this.world.test(Elsewhere.all(own)); }
    const each = alone ? this.world.related(alone.name).map(c => c.args[0]!) : [];
    return each.length > 0 && each.every(x => this.world.test(Elsewhere.all(own.map(c =>
      ({ ...c, args: c.args.map(a => a === tie ? x : a) })))));
  }
  private static all(calls: readonly Call[]): Predicate {
    return calls.map((c): Predicate => c).reduce((left, right) => ({ kind: 'and', left, right }));
  }
}
