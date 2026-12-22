import type { Call, Change, Predicate, Value } from './world-definition';
import { WorldMade } from './world-made';

// What a declaration's names come to under a binding (an act's parameters, a rule's ?variables): every argument the
// binding gives written in its place, the rest as they are. The reference interpreter's own (KyrInterpreter), which
// asks the World of a module only closed questions and gives it only closed changes.
export class KyrBound {
  static call(call: Call, b: Readonly<Record<string, string>>): Call {
    return { ...call, args: call.args.map(a => b[a] ?? a) };
  }
  static value(v: Value, b: Readonly<Record<string, string>>): Value {
    switch (v.kind) {
      case 'call': return this.call(v, b);
      case 'arith': return { ...v, left: this.value(v.left, b), right: this.value(v.right, b) };
      case 'count': return { ...v, of: this.predicate(v.of, b) };
      default: return v;
    }
  }
  static predicate(p: Predicate, b: Readonly<Record<string, string>>): Predicate {
    switch (p.kind) {
      case 'call': return this.call(p, b);
      case 'not': return { ...p, value: this.predicate(p.value, b) };
      case 'and': case 'or': return { ...p, left: this.predicate(p.left, b), right: this.predicate(p.right, b) };
      case 'compare': return { ...p, left: this.value(p.left, b), right: this.value(p.right, b) };
      default: return p;
    }
  }
  static change(c: Change, b: Readonly<Record<string, string>>): Change {
    const bound = { ...c, call: this.call(c.call, b) } as Change;
    if ('value' in c) { (bound as { value: Value }).value = this.value(c.value, b); }
    if (c.when) { bound.when = this.predicate(c.when, b); }
    if (c.makes) { bound.makes = WorldMade.bound(c.makes, b); }
    return bound;
  }
}
