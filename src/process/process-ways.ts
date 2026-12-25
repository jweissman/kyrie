import { type Call, type Module, type Predicate, ModuleWriter } from 'kyr-lang';

// One thing a way needs: what must hold, and the fact it turns on, where it is one fact held or not held.
export interface Need { holds: Predicate; call?: Call }

// The ways a condition may come to hold, each all it needs together, a query read as what it says. However it is
// spelled the ways are the same: `(A or C) and B` and `(A and B) or (C and B)` have the two, A with B and C with B
// (OR-11192: parted only at an `or` on its outside, the first had none).
export class ProcessWays {
  // A condition of more ways than this is one need, itself: what it turns on is not worked out.
  private static readonly most = 32;
  static of(module: Module, p: Predicate): Need[][] {
    const ways = this.read(module, p, false, []).map(w => new Map(w.map(n => [JSON.stringify(n.holds), n])));
    // A way that needs all another does and more is no way of its own, nor is one told twice.
    return ways.filter((w, i) => !ways.some((o, j) => i !== j && o.size <= w.size && (o.size < w.size || j < i)
      && [...o.keys()].every(k => w.has(k)))).map(w => [...w.values()]);
  }
  // unless: read as what must not hold.
  private static read(module: Module, p: Predicate, unless: boolean, asked: readonly string[]): Need[][] {
    const whole: Need = { holds: unless ? { kind: 'not', value: p } : p };
    if (p.kind === 'boolean') { return p.value === unless ? [] : [[]]; }
    if (p.kind === 'not') { return this.read(module, p.value, !unless, asked); }
    if (p.kind === 'call') {
      const body = asked.includes(p.name) ? undefined : this.body(module, p);
      // Something unknown in a query is any that will do: that there is none is one need, never one for each part.
      return !body ? [[{ ...whole, call: p }]] : unless && this.unknown(body) ? [[whole]]
        : this.read(module, body, unless, [...asked, p.name]);
    }
    if (p.kind === 'compare') { return [[whole]]; }
    const left = this.read(module, p.left, unless, asked), right = this.read(module, p.right, unless, asked);
    if ((p.kind === 'or') !== unless) { return [...left, ...right]; }
    return left.length * right.length > this.most ? [[whole]] : left.flatMap(l => right.map(r => [...l, ...r]));
  }
  private static body(module: Module, c: Call): Predicate | undefined {
    const query = module.queries.find(q => q.name === c.name);
    if (!query) { return undefined; }
    const names = query.parameters.map(x => x.name);
    return ModuleWriter.conditionCalls(query.body, x => ({ ...x,
      args: x.args.map(a => names.includes(a) ? c.args[names.indexOf(a)] ?? a : a) }));
  }
  private static unknown(p: Predicate): boolean {
    let any = false;
    ModuleWriter.conditionCalls(p, c => { any ||= c.args.some(a => a.startsWith('?')); return c; });
    return any;
  }
}
