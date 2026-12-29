import type { Call, Change, Entity, WorldDefinition } from './world-definition';
import type { World } from './world';
import type { WorldNamed } from './world-placing';
import { FactLineage } from './fact-lineage';
import { WorldReads } from './world-reads';
import { Delta, type Changed, type WorldDelta } from './world-delta';

type Measure = { call: Call; value: number };
type Facts = ReadonlyMap<string, Call> | undefined;
type Values = ReadonlyMap<string, Measure> | undefined;
// A fact or a measure with its words, by which changes are sorted and two worlds of no common line compared.
type Entry = { text: string; call: Call; value?: number };
// What differs between two worlds of one line, name by name: read off the keys written since their lists' common
// root (FactLineage) where they have one, else by going through both lists. A rule's firing, a projection and every
// event's change list each compared where everyone is, all 1,500 facts of it twice, for the one person who moved (the
// journey leg's profile, 29 November).
export class WorldDiff {
  // The facts and measures of these names held in one and not the other, or of another value (one gone to nothing
  // among them), each once: in no order a reader may count on.
  static differing(prior: World<WorldDefinition>, now: World<WorldDefinition>, names: readonly string[]): Call[] {
    WorldReads.note(names); const out: Call[] = [];
    for (const name of names) {
      const [was, then] = prior.held(name), [is, values] = now.held(name);
      if (was !== is) { this.facts(was, is, out); }
      if (then !== values) { this.values(then, values, out); }
    }
    return out;
  }
  private static facts(was: Facts, is: Facts, out: Call[]) {
    const keys = FactLineage.touched(was, is);
    if (keys) {
      for (const key of keys) {
        const a = was?.get(key), b = is?.get(key);
        if (!a !== !b) { out.push((a ?? b)!); }
      }
      return;
    }
    for (const [key, call] of was ?? []) { if (!is?.has(key)) { out.push(call); } }
    for (const [key, call] of is ?? []) { if (!was?.has(key)) { out.push(call); } }
  }
  private static values(then: Values, now: Values, out: Call[]) {
    const keys = FactLineage.touched(then, now);
    if (keys) {
      for (const key of keys) {
        const a = then?.get(key), b = now?.get(key);
        if (a?.value !== b?.value) { out.push((b ?? a)!.call); }
      }
      return;
    }
    for (const [key, m] of now ?? []) { if (then?.get(key)?.value !== m.value) { out.push(m.call); } }
    for (const [key, m] of then ?? []) { if (!now?.has(key)) { out.push(m.call); } }
  }
  // What changed from an earlier world to a later one, as the changes that make the one the other (World.changesSince):
  // facts taken away, then facts written, then measures set; only the names whose maps the two do not share.
  static since([facts, measures]: WorldNamed, [nowFacts, nowMeasures]: WorldNamed): Change[] {
    const retracted: Change[] = [], asserted: Change[] = [], set: Change[] = [];
    for (const name of new Set([...facts.keys(), ...nowFacts.keys()])) {
      const was = facts.get(name), is = nowFacts.get(name);
      if (was === is) { continue; }
      for (const [, call] of this.apart(was, is, key => !is?.has(key))) { retracted.push({ kind: 'retract', call }); }
      for (const [, call] of this.apart(is, was, key => !was?.has(key))) { asserted.push({ kind: 'assert', call }); }
    }
    for (const name of new Set([...nowMeasures.keys(), ...measures.keys()])) {
      const was = measures.get(name), is = nowMeasures.get(name);
      if (was === is) { continue; }
      for (const [, m] of this.apart(is, was, (key, held) => was?.get(key)?.value !== held.value)) {
        set.push(this.set(m.call, m.value));
      }
      // One gone to nothing (held no longer), set to nothing: the last coin spent went untold (OR-10067).
      for (const [, m] of this.apart(was, is, (key, held) => !is?.has(key) && !!held.value)) {
        set.push(this.set(m.call, 0));
      }
    }
    return [...retracted, ...asserted, ...set];
  }
  // The entries of a list that another list of its name has otherwise (differs), in the order the list holds them.
  // Read off what was written to either since their root, where the two are of one line (OR-13570: the receipt of
  // every command had gone through where everyone is, twice, for the few who moved): first those that stand where the
  // root has them, then those added since, in the order they were added. Of two or more that stand in the root, only
  // the whole list tells which is first: it is then gone through, as it is where the two have no line.
  private static apart<V>(held: ReadonlyMap<string, V> | undefined, other: ReadonlyMap<string, V> | undefined,
    differs: (key: string, held: V) => boolean): Iterable<[string, V]> {
    const touched = FactLineage.touched(held, other), added = FactLineage.of(held)?.added;
    if (!held || !touched) { return [...held ?? []].filter(([key, v]) => differs(key, v)); }
    const rooted: [string, V][] = [];
    for (const key of touched) {
      const v = added?.has(key) ? undefined : held.get(key);
      if (v !== undefined && differs(key, v)) { rooted.push([key, v]); }
    }
    return rooted.length > 1 ? [...held].filter(([key, v]) => differs(key, v))
      : rooted.concat([...added ?? []].filter(([key, v]) => differs(key, v)));
  }
  private static set(call: Call, value: number): Change {
    return { kind: 'set', call, value: { kind: 'number', value } };
  }
  // What changed from an earlier world to a later one (World.delta): the facts and measures gone, then those come,
  // each sorted by its words: of the same line, only the names written since, and of those only what differs; of
  // another, everything; and who and what was introduced since. Made as values, never read back from words; its words
  // (World.changes) are its lines.
  static delta(from: World<WorldDefinition>, to: World<WorldDefinition>): WorldDelta {
    const came = to.introduced(from);
    if (!from.sameLine(to)) { return this.made(this.whole(this.entries(from), this.entries(to)), came); }
    const names = new Set(to.stamping.written(from.stamping, true)), whole = new Set<string>();
    const gone: Entry[] = [], come: Entry[] = [];
    for (const name of names) {
      WorldReads.saw(name);
      if (!this.lined(from.held(name), to.held(name), gone, come)) { whole.add(name); }
    }
    if (!whole.size) { return this.made({ gone, come }, came); }
    const rest = this.whole(this.entries(from, whole), this.entries(to, whole));
    return this.made({ gone: gone.concat(rest.gone), come: come.concat(rest.come) }, came);
  }
  static changes(from: World<WorldDefinition>, to: World<WorldDefinition>): string[] {
    return Delta.lines(this.delta(from, to));
  }
  private static made({ gone, come }: { gone: Entry[]; come: Entry[] }, came: readonly Entity[]): WorldDelta {
    return Delta.made([...this.sorted(gone).map(e => this.changed('-', e)),
      ...this.sorted(come).map(e => this.changed('+', e))], came);
  }
  private static sorted(entries: Entry[]): Entry[] {
    return entries.sort((a, b) => a.text < b.text ? -1 : a.text > b.text ? 1 : 0);
  }
  private static changed(sign: '+' | '-', e: Entry): Changed {
    return { sign, name: e.call.name, args: e.call.args, ...e.value === undefined ? {} : { value: e.value } };
  }
  // Everything one world holds (of these names), each with its words, by which two are compared whole.
  private static entries(world: World<WorldDefinition>, names?: ReadonlySet<string>): Entry[] {
    const held = names ? [...names].map(name => world.held(name)) : undefined;
    const facts = held ? held.flatMap(([f]) => [...f?.values() ?? []]) : world.view.relations;
    const measures = held ? held.flatMap(([, m]) => [...m?.values() ?? []]) : world.view.measures;
    return [...facts.map(call => ({ text: this.format(call), call })),
      ...measures.map(m => ({ text: `${this.format(m.call)} = ${m.value}`, call: m.call, value: m.value }))];
  }
  private static whole(previous: Entry[], next: Entry[]): { gone: Entry[]; come: Entry[] } {
    const was = new Set(previous.map(e => e.text)), is = new Set(next.map(e => e.text));
    return { gone: previous.filter(e => !is.has(e.text)), come: next.filter(e => !was.has(e.text)) };
  }
  // One name's facts and measures gone and come, read off its lists' line; false where they have none (or a fact's
  // words could be another's: an argument with a comma and space in it, or none), to be compared whole.
  private static lined([was, then]: ReturnType<World['held']>, [is, now]: ReturnType<World['held']>, gone: Entry[],
    come: Entry[]): boolean {
    const facts = was === is ? [] : FactLineage.touched(was, is);
    const values = then === now ? [] : FactLineage.touched(then, now);
    if (!facts || !values) { return false; }
    const a: Entry[] = [], b: Entry[] = [];
    for (const key of facts) {
      const x = was?.get(key), y = is?.get(key);
      if (!x === !y) { continue; }
      if (!this.plain((x ?? y)!)) { return false; }
      (x ? a : b).push({ text: this.format((x ?? y)!), call: (x ?? y)! });
    }
    for (const key of values) {
      const x = then?.get(key), y = now?.get(key);
      if (x?.value === y?.value) { continue; }
      if (!this.plain((x ?? y)!.call)) { return false; }
      if (x) { a.push({ text: `${this.format(x.call)} = ${x.value}`, call: x.call, value: x.value }); }
      if (y) { b.push({ text: `${this.format(y.call)} = ${y.value}`, call: y.call, value: y.value }); }
    }
    gone.push(...a); come.push(...b);
    return true;
  }
  private static plain(call: Call): boolean { return !this.odd && call.args.every(a => a !== '' && !a.includes(', ')); }
  // Whether any world has held a fact whose words could be another's (see lined): then every name is compared whole.
  private static odd = false;
  static saw(call: Call): void { if (!this.odd && !call.args.every(a => a !== '' && !a.includes(', '))) { this.odd = true; } }
  private static format(call: Call): string { return `${call.name}(${call.args.join(', ')})`; }
}
