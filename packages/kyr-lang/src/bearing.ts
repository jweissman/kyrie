import type { Call, Change, Predicate, Query, Value } from './world-definition';
import { WorldMade } from './world-made';

// Which way a fact goes, or is wanted to go: up (to hold, or more of it) or down (to hold no longer, or less).
export type Way = 'up' | 'down';
// A fact as a condition asks it, by the way that would bring the condition about; and as a change moves it, maybe where
// the change is made only under a guard. No way said: either way (a measure set, one told equal).
export type Wanted = Call & { way?: Way | undefined };
export interface Moved { call: Call; way: Way | undefined; maybe: boolean }

// How an act bears on a condition (DR-416): read once, for whoever asks whether what is done brings something about or
// undoes it. An incident's acts had been those that touch its facts, whichever way (OR-11256), and an aim's too.
export class Bearing {
  // Every fact a condition reads, a query's read through it where the module's are given, its arguments the asker's.
  // way: 'up' to bring the condition about, 'down' to end it.
  static asked(p: Predicate | Value, way: Way | undefined = 'up', queries: readonly Query[] = []): Wanted[] {
    switch (p.kind) {
      case 'call': return this.through(p, way, queries);
      case 'not': return this.asked(p.value, this.turned(way), queries);
      case 'count': return this.asked(p.of, way, queries);
      case 'and': case 'or': return this.both(p, [way, way], queries);
      case 'compare': return this.both(p, this.sides(p.operator, way), queries);
      case 'arith': return this.both(p, /[*/]/.test(p.op) ? [] : [way, p.op === '-' ? this.turned(way) : way], queries);
      default: return [];
    }
  }
  private static both(p: { left: Predicate | Value; right: Predicate | Value }, [left, right]: (Way | undefined)[],
    queries: readonly Query[]): Wanted[] {
    return [...this.asking(p.left, left, queries), ...this.asking(p.right, right, queries)];
  }
  // asked, the way as it is given: none is either way, never the way up.
  private static asking(p: Predicate | Value, way: Way | undefined, queries: readonly Query[]): Wanted[] {
    return way ? this.asked(p, way, queries)
      : this.asked(p, 'up', queries).map(({ kind, name, args }) => ({ kind, name, args }));
  }
  private static through(c: Call, way: Way | undefined, queries: readonly Query[]): Wanted[] {
    const q = queries.find(x => x.name === c.name);
    if (!q) { return [{ kind: c.kind, name: c.name, args: [...c.args], ...way ? { way } : {} }]; }
    const names = q.parameters.map(x => x.name), rest = queries.filter(x => x !== q);
    return this.asking(q.body, way, rest)
      .map(a => ({ ...a, args: a.args.map(x => names.includes(x) ? c.args[names.indexOf(x)] ?? x : x) }));
  }
  // More of the left and less of the right make it more than; told equal, either way.
  private static sides(operator: string, way: Way | undefined): (Way | undefined)[] {
    return operator.startsWith('>') ? [way, this.turned(way)] : operator.startsWith('<') ? [this.turned(way), way] : [];
  }
  static turned(way: Way | undefined): Way | undefined { return way && (way === 'up' ? 'down' : 'up'); }
  // What these changes move, and which way.
  static moved(changes: readonly Change[]): Moved[] {
    return WorldMade.written(changes)
      .flatMap(c => c.call ? [{ call: c.call, maybe: !!c.when, way: this.way(c.kind) }] : []);
  }
  static way(kind: Change['kind']): Way | undefined {
    return kind === 'set' ? undefined : kind === 'assert' || kind === 'increase' ? 'up' : 'down';
  }
  // Whether what is moved goes the way it is asked to.
  static with(asked: { way?: Way | undefined }, moved: { way?: Way | undefined }): boolean {
    return !asked.way || !moved.way || asked.way === moved.way;
  }
}
