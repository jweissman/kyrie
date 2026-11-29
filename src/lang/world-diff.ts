import type { Call } from './module';
import type { World } from './world';
import { FactLineage } from './fact-lineage';
import { WorldReads } from './world-reads';

type Measure = { call: Call; value: number };
type Facts = ReadonlyMap<string, Call> | undefined;
type Values = ReadonlyMap<string, Measure> | undefined;
// What differs between two worlds of one line, name by name: read off the keys written since their lists' common
// root (FactLineage) where they have one, else by going through both lists. A rule's firing, a projection and every
// event's change list each compared where everyone is, all 1,500 facts of it twice, for the one person who moved (the
// journey leg's profile, 29 November).
export class WorldDiff {
  // The facts and measures of these names held in one and not the other, or of another value (one gone to nothing
  // among them), each once: in no order a reader may count on.
  static differing(prior: World, now: World, names: readonly string[]): Call[] {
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
  // What changed from an earlier world to a later one, as "- fact" and "+ fact" lines, each sorted: of the same line,
  // only the names written since, and of those only what differs; of another, everything.
  static changes(from: World, to: World): string[] {
    if (!from.sameLine(to)) { return this.lines(from.describe(), to.describe()); }
    const names = new Set(to.stamping.written(from.stamping, true)), whole = new Set<string>();
    const gone: string[] = [], come: string[] = [];
    for (const name of names) {
      WorldReads.saw(name);
      if (!this.lined(from.held(name), to.held(name), gone, come)) { whole.add(name); }
    }
    const rest = whole.size ? this.lines(from.describe(whole), to.describe(whole)) : [];
    return [...[...gone.sort(), ...rest.filter(l => l.startsWith('- ')).map(l => l.slice(2))].sort().map(l => `- ${l}`),
      ...[...come.sort(), ...rest.filter(l => l.startsWith('+ ')).map(l => l.slice(2))].sort().map(l => `+ ${l}`)];
  }
  private static lines(previous: string[], next: string[]): string[] {
    const was = new Set(previous), is = new Set(next);
    return [...previous.filter(s => !is.has(s)).map(s => `- ${s}`), ...next.filter(s => !was.has(s)).map(s => `+ ${s}`)];
  }
  // One name's lines gone and come, read off its lists' line; false where they have none (or a fact's words could be
  // another's: an argument with a comma and space in it, or none), to be compared whole.
  private static lined([was, then]: ReturnType<World['held']>, [is, now]: ReturnType<World['held']>, gone: string[],
    come: string[]): boolean {
    const facts = was === is ? [] : FactLineage.touched(was, is);
    const values = then === now ? [] : FactLineage.touched(then, now);
    if (!facts || !values) { return false; }
    const a: string[] = [], b: string[] = [];
    for (const key of facts) {
      const x = was?.get(key), y = is?.get(key);
      if (!x === !y) { continue; }
      if (!this.plain((x ?? y)!)) { return false; }
      (x ? a : b).push(this.format((x ?? y)!));
    }
    for (const key of values) {
      const x = then?.get(key), y = now?.get(key);
      if (x?.value === y?.value) { continue; }
      if (!this.plain((x ?? y)!.call)) { return false; }
      if (x) { a.push(`${this.format(x.call)} = ${x.value}`); }
      if (y) { b.push(`${this.format(y.call)} = ${y.value}`); }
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
