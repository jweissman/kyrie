import { WorldReceipts } from './world-receipts';
import type { Call } from './module';
import type * as ohm from 'ohm-js';
import { ModuleGrammar } from './module-grammar';
import { KyrText } from './kyr-text';
import { Arithmetic } from './arithmetic';
import { Bringing } from './bringing';
import { Makings } from './makings';
import { ReferenceSpans } from './reference-spans';

type Node = ohm.Node;
type Field = { field: string; value: unknown };
// Grammar actions for what any declaration is made of: changes, predicates, values, and the small one-line
// declarations (kinds, entities, initial facts, goals). Ohm calls them through ModuleParser's action table.
export class StatementParser {
  static ActionParameters(_open: Node, parameters: Node, _close: Node) { return ModuleGrammar.list(parameters); }
  static Requires(_requires: Node, predicate: Node, _dot: Node): Field {
    return { field: 'requires', value: ModuleGrammar.ast(predicate) };
  }
  static Cost(_cost: Node, value: Node, _dot: Node): Field {
    return { field: 'cost', value: Number(value.sourceString) };
  }
  static Time(_time: Node, value: Node, _dot: Node): Field {
    return { field: 'time', value: Number(value.sourceString) };
  }
  // "Time 2 minutes.": less than a watch; minutes add up, and every ten of them is a watch passed.
  static Minutes(_time: Node, value: Node, _unit: Node, _dot: Node): Field {
    return { field: 'minutes', value: Number(value.sourceString) };
  }
  // "Time crossing(way) + 2.": as many watches as a value comes to, read as any value is when the action is begun.
  static Duration(_time: Node, value: Node, _dot: Node): Field {
    return { field: 'duration', value: ModuleGrammar.ast(value) };
  }
  // A resolve tried once (`… once.`) is said so on its action, which WorldConstructs.tried latches (CB-05).
  static Resolve(_resolve: Node, call: Node, once: Node, _dot: Node): Field {
    return { field: 'resolve', value: ModuleGrammar.ast(call), ...once.children.length ? { once: true } : {} };
  }
  static Interruption(_interrupted: Node, _when: Node, predicate: Node, _dot: Node): Field {
    return { field: 'interrupt', value: ModuleGrammar.ast(predicate) };
  }
  static Watchful(_watchful: Node, _dot: Node): Field { return { field: 'watchful', value: true }; }
  static Meanwhile(_meanwhile: Node, calls: Node, _dot: Node): Field {
    return { field: 'meanwhile', value: calls.asIteration().children.map(c => ModuleGrammar.ast(c)) };
  }
  static ChangeStatement(change: Node, _dot: Node) { return ModuleGrammar.ast(change); }
  // "If lit(lamp), Assert seen(actor, door).": the change with its guard (see Change.when).
  static Guarded(_if: Node, when: Node, _comma: Node, change: Node) {
    return { ...ModuleGrammar.ast(change) as object, when: ModuleGrammar.ast(when) };
  }
  static Assert(_assert: Node, call: Node) { return { kind: 'assert', call: ModuleGrammar.ast(call) }; }
  static Retract(_retract: Node, call: Node) { return { kind: 'retract', call: ModuleGrammar.ast(call) }; }
  // "Give coat to party.": a thing put in the company's hands, by whoever has it, and "Spend weight_stone from actor.":
  // one of a kind it carries, given up. The engine does both (Consequences.hand), and forgets that it was asked to.
  // "Give 2 lamp_oil to actor.": as many of a kind, counted in gifts, since a fact asserted twice is one (a priest's
  // two draughts had been one).
  // "Give 8 gold to actor.", "Give rations to actor.": a good (coin, food) is no thing to hand but so much more of it
  // (Increase quantity(actor, gold) by 8): given as a thing, it gave nothing, and the Hall's cook counted out eight
  // silver and a pie into no one's purse (CL-32).
  static Give(_give: Node, what: Node, _to: Node, group: Node) {
    const { count, item } = ModuleGrammar.ast(what) as { count: number; item: string };
    return StatementParser.given(count, item, group.sourceString);
  }
  // What a Give makes of so many of a thing to a company: what it is and how many decide (a phrase's Give, filled,
  // is made so again: MercyPhrases, OR-8406).
  static given(count: number, item: string, group: string) {
    if (item === 'gold' || item === 'rations') {
      return { kind: 'increase', call: { kind: 'call', name: 'quantity', args: [group, item] },
        value: { kind: 'number', value: count } };
    }
    return count > 1 ? { kind: 'increase', call: { kind: 'call', name: 'gifts', args: [item, group] },
      value: { kind: 'number', value: count } }
      : { kind: 'assert', call: { kind: 'call', name: 'handed', args: [item, group] } };
  }
  static GiveWhat(count: Node, item: Node) {
    return { count: count.children.length ? Number(count.sourceString) : 1, item: item.sourceString };
  }
  static Spend(_spend: Node, kind: Node, _from: Node, group: Node) {
    return { kind: 'assert', call: { kind: 'call', name: 'usesUp', args: [group.sourceString, kind.sourceString] } };
  }
  // "Make { Place shelter … }": what an act makes, in the declarations it is written in (lowered with it: Makings).
  static Make(_make: Node, _open: Node, parts: Node, _close: Node) {
    return Makings.written(parts.children.map(p => ModuleGrammar.ast(p) as Field));
  }
  static MakeFact(change: Node, _dot: Node): Field { return { field: 'fact', value: ModuleGrammar.ast(change) }; }
  // "Restore ?g.": whoever it names whole again, risen if they had died (see Consequences.restore).
  static Restore(_restore: Node, group: Node) {
    return { kind: 'assert', call: { kind: 'call', name: 'madeWhole', args: [group.sourceString] } };
  }
  // "Slay ?g.": whoever it names dead, slain for good (see Consequences.slay).
  static Slay(_slay: Node, group: Node) {
    return { kind: 'assert', call: { kind: 'call', name: 'struckDead', args: [group.sourceString] } };
  }
  // "Bring wolves.": whoever it names comes to where the one who acts stands, or another it names ("Bring wolves to
  // party."), from wherever they were or from nowhere (see Bringing).
  static Bring(_bring: Node, who: Node, to: Node) {
    return Bringing.change(who.sourceString, to.children.length ? to.children[0]!.children[1]!.sourceString : 'actor');
  }
  static Set(_set: Node, call: Node, _to: Node, value: Node) {
    return { kind: 'set', call: ModuleGrammar.ast(call), value: ModuleGrammar.ast(value) };
  }
  static Increase(_increase: Node, call: Node, _by: Node, value: Node) {
    return { kind: 'increase', call: ModuleGrammar.ast(call), value: ModuleGrammar.ast(value) };
  }
  static Decrease(_decrease: Node, call: Node, _by: Node, value: Node) {
    return { kind: 'decrease', call: ModuleGrammar.ast(call), value: ModuleGrammar.ast(value) };
  }
  static Lessen(_decrease: Node, call: Node, _by: Node, value: Node) {
    return { kind: 'decrease', call: ModuleGrammar.ast(call), value: ModuleGrammar.ast(value), toNothing: true };
  }
  static ToNothing(value: Node, _tail: Node) { return ModuleGrammar.ast(value); }
  static Or(left: Node, _or: Node, right: Node) { return { kind: 'or', left: ModuleGrammar.ast(left), right: ModuleGrammar.ast(right) }; }
  static And(left: Node, _and: Node, right: Node) { return { kind: 'and', left: ModuleGrammar.ast(left), right: ModuleGrammar.ast(right) }; }
  static Not(_not: Node, value: Node) { return { kind: 'not', value: ModuleGrammar.ast(value) }; }
  static Group(_open: Node, value: Node, _close: Node) { return ModuleGrammar.ast(value); }
  static True(_true: Node) { return { kind: 'boolean', value: true }; }
  static False(_false: Node) { return { kind: 'boolean', value: false }; }
  // Left to right: "a - b - c" is (a - b) - c; so too a product's factors (Product), each taken before the sum.
  static Value(first: Node, tails: Node) {
    return tails.children.reduce((left, tail) => ({ kind: 'arith', op: tail.children[0]!.sourceString,
      left, right: ModuleGrammar.ast(tail.children[1]!) }), ModuleGrammar.ast(first) as object);
  }
  // The less or the greater of two (min(fondness(fabian), 10)).
  static Extreme(word: Node, _open: Node, args: Node, _close: Node) {
    const [left, right] = ModuleGrammar.ast(args) as [unknown, unknown];
    return { kind: 'arith', op: word.sourceString, left, right };
  }
  // count(…): how many ways a condition holds (see World.number).
  static Count(_count: Node, _open: Node, of: Node, _close: Node) { return { kind: 'count', of: ModuleGrammar.ast(of) }; }
  // A name standing alone as a value: the number its query is given (see Arithmetic.given).
  static Given(name: Node) { return { kind: 'call', name: Arithmetic.given, args: [name.sourceString] }; }
  static ExtremeArgs(left: Node, _comma: Node, right: Node) {
    return [ModuleGrammar.ast(left), ModuleGrammar.ast(right)];
  }
  static Comparison(left: Node, operator: Node, right: Node) {
    return { kind: 'compare', left: ModuleGrammar.ast(left), right: ModuleGrammar.ast(right), operator: operator.sourceString };
  }
  static Call(name: Node, _open: Node, args: Node, _close: Node) {
    const children = args.asIteration().children;
    const written = children.map(ModuleGrammar.text);
    // done(<act>): the receipt an act written once keeps of its success (WorldReceipts), settled as the module is
    // made: a module that declares a relation done of its own reads that instead.
    const call: Call = { kind: 'call' as const, name: name.sourceString, args: written,
      ...WorldReceipts.read(name.sourceString, written) };
    ReferenceSpans.call(call, name, children);
    return call;
  }
  static Expression(_open: Node, parts: Node, _close: Node) {
    return { kind: 'deem', expression: parts.sourceString.trim() };
  }
  static Integer(this: Node, _digits: Node) { return { kind: 'number', value: Number(this.sourceString) }; }
  static String(this: Node, _open: Node, _chars: Node, _close: Node) {
    return StatementParser.unquote(this.sourceString);
  }
  // A Kyr string: JSON's escapes, any other character escaped as itself (it\'s), and a brace escaped as a brace that
  // names nothing (\{closed\}), kept apart until it is told (see ObservationText.render). The grammar allowed any
  // escape, and the reading refused all but JSON's (the architecture review's A25).
  static unquote(source: string): string {
    const text = source.slice(1, -1);
    return !text.includes('\\') ? text : text.replace(/\\(u[0-9a-fA-F]{4}|[\s\S])/g, (_, c: string) => c.length > 1
      ? String.fromCharCode(parseInt(c.slice(1), 16)) : StatementParser.escapes[c] ?? c);
  }
  static readonly escapes: Record<string, string> = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f',
    '{': KyrText.brace[0], '}': KyrText.brace[1] };
  static Kind(_kind: Node, name: Node, _dot: Node): Field { return { field: 'kind', value: name.sourceString }; }
  static Parameter(name: Node, _colon: Node, type: Node) {
    return { name: name.sourceString, type: type.sourceString };
  }
  static MemberBinding(_bound: Node, _to: Node, id: Node): string { return id.sourceString; }
  static Initial(_initial: Node, change: Node, _dot: Node): Field { return { field: 'initial', value: ModuleGrammar.ast(change) }; }
  static Goal(_goal: Node, predicate: Node, _dot: Node): Field { return { field: 'goal', value: ModuleGrammar.ast(predicate) }; }
  // Rules settle: the module's rules come to a fixed point within a watch (OR-7793; see WorldRule.settles).
  static Settle(_rules: Node, _settle: Node, _dot: Node): Field { return { field: 'settle', value: true }; }
  static Budget(_budget: Node, value: Node, _dot: Node): Field { return { field: 'budget', value: ModuleGrammar.ast(value) }; }
  static Description(_description: Node, value: Node, _dot: Node): Field {
    return { field: 'description', value: ModuleGrammar.ast(value) };
  }
}
