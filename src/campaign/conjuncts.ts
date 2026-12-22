import type { Call, Predicate } from 'kyr-lang';

// What a condition asks outright: each part joined by `and`, whatever order it was written in.
export class Conjuncts {
  static of(p: Predicate): Predicate[] {
    return p.kind === 'and' ? [...this.of(p.left), ...this.of(p.right)] : [p];
  }
  // Whether it asks a relation of something as its first part.
  static asks(p: Predicate, name: string, of: string): boolean {
    return this.of(p).some(c => this.is(c, name, of));
  }
  // Whether it asks that they stand nowhere, a rule that would put them at a place: not only that they are not at the
  // place already, as whoever keeps hours there asks (`not at(bethan, quay)`).
  static nowhere(p: Predicate, who: string, place: string): boolean {
    return this.of(p).some(c => c.kind === 'not' && this.is(c.value, 'at', who) && c.value.args[1] !== place);
  }
  private static is(c: Predicate, name: string, of: string): c is Call {
    return c.kind === 'call' && c.name === name && c.args[0] === of;
  }
}
