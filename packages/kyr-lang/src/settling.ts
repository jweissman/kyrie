import type { Change, NumberValue, Operator, Predicate, Value } from './module';
import type { Dice } from './module-compiler';

// A definition's dice settled as it is instantiated (ModuleCompiler.instantiate): each roll in parentheses, `(2d6)`, a
// Deem expression rolled once for the module; arithmetic is left to be worked out as it is read. Each part is copied
// only where it changes.
export class Settling {
  // A change with its value and its guard (Change.when) settled, as a new change; one with neither as it is.
  static change<C extends Change>(expressions: Dice | undefined, c: C): C {
    const next = { ...c, ...'value' in c ? { value: Settling.value(expressions, c.value) } : {},
      ...c.makes ? { makes: { ...c.makes, changes: c.makes.changes.map(f => Settling.change(expressions, f)) } } : {} };
    return next.when ? { ...next, when: Settling.predicate(expressions, next.when) } : next;
  }
  static value(expressions: Dice | undefined, value: Value): Value {
    if (value.kind === 'call' || value.kind === 'count') { return value; }
    if (value.kind !== 'arith') { return this.number(expressions, value); }
    const left = this.value(expressions, value.left), right = this.value(expressions, value.right);
    return left === value.left && right === value.right ? value : { ...value, left, right };
  }
  static number(expressions: Dice | undefined, value: NumberValue): NumberValue {
    if (value.kind !== 'deem') { return value; }
    if (!expressions) {
      throw new Error(`The module rolls (${value.expression}), and no dice were given to instantiate it`);
    }
    return { kind: 'number', value: expressions.number(value.expression) };
  }
  static predicate(expressions: Dice | undefined, predicate: Predicate): Predicate {
    switch (predicate.kind) {
      case 'compare': {
        const left = Settling.value(expressions, predicate.left), right = Settling.value(expressions, predicate.right);
        return left === predicate.left && right === predicate.right ? predicate : { ...predicate, left, right };
      }
      case 'and': case 'or': {
        const left = this.predicate(expressions, predicate.left), right = this.predicate(expressions, predicate.right);
        return left === predicate.left && right === predicate.right ? predicate : { ...predicate, left, right };
      }
      case 'not': {
        const value = this.predicate(expressions, predicate.value);
        return value === predicate.value ? predicate : { ...predicate, value };
      }
      default: return predicate;
    }
  }
  // An action's words and labels for a moment, their conditions settled as its Requires is (`Result … when …`,
  // `Called … when …`).
  static worded(a: Operator, when: (p: Predicate) => Predicate): Pick<Operator, 'told' | 'called'> {
    return { ...a.told ? { told: a.told.map(t => ({ ...t, when: when(t.when) })) } : {},
      ...a.called ? { called: a.called.map(t => ({ ...t, when: when(t.when) })) } : {} };
  }
}
