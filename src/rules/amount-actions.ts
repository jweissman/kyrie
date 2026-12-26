import type * as ohm from 'ohm-js';

export type Context = Record<string, number>;
export type MeanNode = ohm.Node & { mean(context: Context): number; args: { context: Context } };
export type DiceNode = ohm.Node & { dice(): Die[] };
// One kind of die an expression throws: so many of so many sides (3d8 is three of eight).
export interface Die { count: number; sides: number }

// What each form of a Deem expression means to Amounts (ohm calls each with the node as `this`): its mean, and the
// dice it throws.
export class AmountActions {
  static of(node: ohm.Node, context: Context): number { return (node as MeanNode).mean(context); }
  static plus(this: MeanNode, a: ohm.Node, _: ohm.Node, b: ohm.Node): number {
    return AmountActions.of(a, this.args.context) + AmountActions.of(b, this.args.context);
  }
  static minus(this: MeanNode, a: ohm.Node, _: ohm.Node, b: ohm.Node): number {
    return AmountActions.of(a, this.args.context) - AmountActions.of(b, this.args.context);
  }
  static times(this: MeanNode, a: ohm.Node, _: ohm.Node, b: ohm.Node): number {
    return AmountActions.of(a, this.args.context) * AmountActions.of(b, this.args.context);
  }
  static divide(this: MeanNode, a: ohm.Node, _: ohm.Node, b: ohm.Node): number {
    return AmountActions.of(a, this.args.context) / AmountActions.of(b, this.args.context);
  }
  static paren(this: MeanNode, _o: ohm.Node, e: ohm.Node, _c: ohm.Node): number {
    return AmountActions.of(e, this.args.context);
  }
  static pos(this: MeanNode, _p: ohm.Node, e: ohm.Node): number { return AmountActions.of(e, this.args.context); }
  static neg(this: MeanNode, _m: ohm.Node, e: ohm.Node): number { return -AmountActions.of(e, this.args.context); }
  static multi(this: MeanNode, count: ohm.Node, _d: ohm.Node, sides: ohm.Node): number {
    return Number(count.sourceString) * (Number(sides.sourceString) + 1) / 2;
  }
  static single(this: MeanNode, _d: ohm.Node, sides: ohm.Node): number { return (Number(sides.sourceString) + 1) / 2; }
  static number(this: MeanNode, _n: ohm.Node): number { return parseFloat(this.sourceString); }
  // A creature's own quantity (#level, #hitDice), as the context gives it.
  static ident(this: MeanNode, _i: ohm.Node, _r: ohm.Node): number {
    const value = this.args.context[this.sourceString.replace(/^#/, '')];
    if (value === undefined) { throw new Error(`No value for ${this.sourceString}`); }
    return value;
  }
  // What passes straight through (an expression in its one form) has its child's mean; a power, a function, a
  // choice, a test or a word has none.
  static through(this: MeanNode, ...children: ohm.Node[]): number {
    if (children.length === 1) { return AmountActions.of(children[0]!, this.args.context); }
    if (this.ctorName === 'FunctionCall') { return AmountActions.call(this, children); }
    throw new Error(`No mean for ${AmountActions.called[this.ctorName] ?? this.ctorName}`);
  }
  static word(this: MeanNode): number { throw new Error(`No mean for '${this.sourceString}'`); }
  // A function whose mean is exact: roll(count, sides), a die thrown so many times, its count fixed (a spell's
  // roll(min(#level, 10), 6), the SRD's 1d6 a caster level to ten); and min, max, floor, ceil and round of what throws
  // nothing (#level / 2). Any other, or one of these over dice, has none.
  static call(node: MeanNode, [name, , list]: ohm.Node[]): number {
    const args = list!.numChildren ? AmountActions.args(list!.child(0)) : [];
    const fixed = args.every(a => !(a as DiceNode).dice().length && !/\broll\(/.test(a.sourceString));
    if (!fixed) { throw new Error('No mean for a function'); }
    return AmountActions.exactly(name!.sourceString, args.map(a => AmountActions.of(a, node.args.context)));
  }
  private static args(list: ohm.Node): ohm.Node[] { return [list.child(0), ...list.child(2).children]; }
  private static exactly(name: string, v: number[]): number {
    switch (name) {
      case 'roll': return v[0]! * (v[1]! + 1) / 2;
      case 'min': return Math.min(...v);
      case 'max': return Math.max(...v);
      case 'floor': return Math.floor(v[0]!);
      case 'ceil': return Math.ceil(v[0]!);
      case 'round': return Math.round(v[0]!);
      default: throw new Error('No mean for a function');
    }
  }
  static readonly called: Record<string, string> = { ExpExp_power: 'a power', FunctionCall: 'a function',
    TernaryExp: 'a choice', LogExp_and: 'a test', LogExp_or: 'a test', LogExp_not: 'a test', CompExp_lt: 'a test',
    CompExp_gt: 'a test', CompExp_eq: 'a test', CompExp_neq: 'a test', CompExp_lte: 'a test', CompExp_gte: 'a test' };
  // Replace only the dice nodes. The arguments of roll can themselves be calls, as in roll(min(10, #level), 6).
  static maximum(node: ohm.Node): string | undefined {
    const parts = node.children;
    if (node.ctorName === 'dice_multi' || node.ctorName === 'dice_single') {
      return String((parts.length === 3 ? Number(parts[0]!.sourceString) : 1) * Number(parts.at(-1)!.sourceString));
    }
    if (node.ctorName === 'FunctionCall' && parts[0]!.sourceString === 'roll') {
      const args = this.args(parts[2]!.child(0));
      return '(' + args.map(a => '(' + (this.maximum(a) ?? a.sourceString) + ')').join(' * ') + ')';
    }
    // A fixed expression gives neither Maximize nor Empower a roll to change.
    const changed = parts.map(p => this.maximum(p));
    if (changed.some(s => s !== undefined)) { return parts.map((p, i) => changed[i] ?? p.sourceString).join(''); }
  }
  // The dice each form throws.
  static thrownMulti(this: DiceNode, count: ohm.Node, _d: ohm.Node, sides: ohm.Node): Die[] {
    return [{ count: Number(count.sourceString), sides: Number(sides.sourceString) }];
  }
  static thrownSingle(this: DiceNode, _d: ohm.Node, sides: ohm.Node): Die[] {
    return [{ count: 1, sides: Number(sides.sourceString) }];
  }
  static thrown(this: DiceNode, ...children: ohm.Node[]): Die[] {
    return children.flatMap(c => (c as DiceNode).dice());
  }
  static none(): Die[] { return []; }
}
