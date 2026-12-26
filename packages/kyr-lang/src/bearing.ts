import type { Call, Change, Predicate, Query, Value } from './world-definition';
import { ModuleWriter } from './module-writer';
import { WorldMade } from './world-made';

// Which way a fact goes, or is wanted to go: up (to hold, or more of it) or down (to hold no longer, or less).
export type Way = 'up' | 'down';
// A fact as a condition asks it, by the way that would bring the condition about; and as a change moves it, maybe where
// the change is made only under a guard. No way said: either way (a measure set, one told equal).
// rest: what else the condition asks of the same unknown (`sworn(?w, party) and healer(?w)`: sworn, of a healer).
export type Wanted = Call & { way?: Way | undefined; rest?: Predicate[] };
// A condition the module names, by its name.
export type Named = (name: string) => Query | undefined;
export interface Moved { call: Call; way: Way | undefined; maybe: boolean }

// How an act bears on a condition (DR-416): read once, for whoever asks whether what is done brings something about or
// undoes it. An incident's acts had been those that touch its facts, whichever way (OR-11256), and an aim's too.
export class Bearing {
  // Every fact a condition reads, a query's read through it where the module's are given, its arguments the asker's.
  // way: 'up' to bring the condition about, 'down' to end it. beside: what is asked together with it (Wanted.rest).
  static asked(p: Predicate | Value, way: Way | undefined = 'up', named: Named = Bearing.unnamed,
    beside: readonly Predicate[] = []): Wanted[] {
    switch (p.kind) {
      case 'call': return this.call(p, way, named, beside);
      case 'not': return this.asked(p.value, this.turned(way), named, beside);
      case 'count': return this.asked(p.of, way, named, beside);
      case 'and': return [...this.asking(p.left, way, named, [...beside, p.right]),
        ...this.asking(p.right, way, named, [...beside, p.left])];
      case 'or': return this.both(p, [way, way], named, beside);
      case 'compare': return this.both(p, this.sides(p.operator, way), named, beside);
      case 'arith': return this.both(p, /[*/]/.test(p.op) ? [] : [way, p.op === '-' ? this.turned(way) : way],
        named, beside);
      default: return [];
    }
  }
  // A condition's not being so, its parts said apart as an author writes them (not this and not that), so that whoever
  // reads a condition part by part reads this one too.
  static undone(p: Predicate): Predicate {
    switch (p.kind) {
      case 'not': return p.value;
      case 'or': return { kind: 'and', left: this.undone(p.left), right: this.undone(p.right) };
      case 'compare': return { ...p, operator: Bearing.against[p.operator] };
      default: return { kind: 'not', value: p };
    }
  }
  private static readonly against = { '<': '>=', '>=': '<', '>': '<=', '<=': '>', '==': '!=', '!=': '==' } as const;
  private static both(p: { left: Predicate | Value; right: Predicate | Value }, [left, right]: (Way | undefined)[],
    named: Named, beside: readonly Predicate[]): Wanted[] {
    return [...this.asking(p.left, left, named, beside), ...this.asking(p.right, right, named, beside)];
  }
  static unnamed(this: void): undefined { return undefined; }
  // asked, the way as it is given: none is either way, never the way up.
  private static asking(p: Predicate | Value, way: Way | undefined, named: Named, beside: readonly Predicate[]):
    Wanted[] {
    return way ? this.asked(p, way, named, beside)
      : this.asked(p, 'up', named, beside).map(({ way: _, ...fact }) => fact);
  }
  private static call(c: Call, way: Way | undefined, named: Named, beside: readonly Predicate[]): Wanted[] {
    const q = named(c.name);
    if (!q) {
      const rest = beside.filter(b => this.shared(c, b));
      return [{ kind: c.kind, name: c.name, args: [...c.args], ...way ? { way } : {}, ...rest.length ? { rest } : {} }];
    }
    return this.asking(this.told(q, c), way, name => name === q.name ? undefined : named(name), beside);
  }
  // A condition that is a name and no more, as what the name says, however many names deep.
  static through(p: Predicate, named: Named): Predicate {
    const q = p.kind === 'call' ? named(p.name) : undefined;
    return q ? this.through(this.told(q, p as Call), name => name === q.name ? undefined : named(name)) : p;
  }
  // A condition with every name in it said out, however many deep, its parts apart as an author writes them (undone):
  // to be read part by part, never tested. Named or written out, it reads the same.
  static opened(p: Predicate, named: Named): Predicate {
    switch (p.kind) {
      case 'and': case 'or': return { ...p, left: this.opened(p.left, named), right: this.opened(p.right, named) };
      case 'not': {
        const value = this.opened(p.value, named);
        return value.kind === 'or' || value.kind === 'not' ? this.undone(value) : { ...p, value };
      }
      case 'call': {
        const q = named(p.name);
        return q ? this.opened(this.told(q, p), name => name === q.name ? undefined : named(name)) : p;
      }
      default: return p;
    }
  }
  // What a query says, of what its asker asks it of. Whoever it looks for itself is its own, and not one its asker
  // looks for by the same letter: `healer(?w) and helped()` had become of one person.
  private static told(q: Query, asked: Call): Predicate {
    const names = q.parameters.map(x => x.name);
    return ModuleWriter.conditionCalls(q.body, c => ({ ...c, args: c.args.map(x => names.includes(x)
      ? asked.args[names.indexOf(x)] ?? x : x.startsWith('?') ? `?${q.name}.${x.slice(1)}` : x) }));
  }
  // Whether a condition asks anything of an unknown of this fact.
  private static shared(fact: Call, p: Predicate): boolean {
    let shares = false;
    if (fact.args.some(x => x.startsWith('?'))) {
      ModuleWriter.conditionCalls(p, c => {
        shares ||= c.args.some(x => x.startsWith('?') && fact.args.includes(x));
        return c;
      });
    }
    return shares;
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
