import type * as ohm from 'ohm-js';
import type { Change, Module, Predicate } from './module';
import type { ModuleGrammar } from './module-grammar';
import { SemanticRecords as S, type Span } from './semantic-record';

type Node = ohm.Node;
export interface InferenceSpec {
  // The fact it comes to, and the facts it is drawn from.
  id: string; from: string[]; label: string; says: string;
  // Asked of the world beside knowing them, where the author says; and what drawing it does beyond the knowing.
  when?: Predicate; effects: Change[]; span?: Span;
}

// What the company can put together out of what it already knows (OR-424; the owner and a cold play, 25 November: "a
// bounded act … by which evidence the character holds joins into an insight"): the facts it is drawn from, the fact it
// comes to, the act that draws it, and the words of its being drawn. Nothing is found by it that was not had: it is
// offered once every fact it rests on is known, wherever the company is, and never again once drawn, so that it is
// never a button to press for clues. A deduction that wants no act of the player's stays a rule that `teaches`.
//   Inference meant from tea, trunk and hands "Put the tea, the trunk and the hands together"
//     says "They say the same thing. He meant the lodger.".
// It lowers to the act a hand would write (`<id>_drawn`), and its record keeps what it rests on, which the act alone
// had not: what the company would be wrong to believe were one of them untrue.
export class Inferences {
  private static M: typeof ModuleGrammar;
  private static ast(node: Node): unknown { return Inferences.M.ast(node); }
  static actions(M: typeof ModuleGrammar): ohm.ActionDict<unknown> {
    Inferences.M = M;
    const i = Inferences;
    return { Inference: i.Inference, InferenceBody: i.InferenceBody, InferenceFrom: i.InferenceFrom,
      InferenceWhen: i.InferenceWhen, InferenceSays: i.InferenceSays, InferenceThen_plain: i.plain,
      InferenceThen_does: i.does };
  }
  // Inference = "Inference" ident InferenceBody
  static Inference(this: void, word: Node, id: Node, body: Node) {
    return { field: 'inference',
      value: { id: id.sourceString, ...Inferences.ast(body) as object, span: S.span(word) } };
  }
  static InferenceBody(this: void, from: Node, label: Node, when: Node, says: Node) {
    const asked = when.children[0];
    return { from: Inferences.ast(from), label: Inferences.ast(label), ...asked ? { when: Inferences.ast(asked) } : {},
      ...Inferences.ast(says) as object };
  }
  static InferenceFrom(this: void, _from: Node, facts: Node, _and: Node, last: Node) {
    return [...facts.asIteration().children, last].map(f => f.sourceString);
  }
  static InferenceWhen(this: void, _when: Node, when: Node) { return Inferences.ast(when); }
  static InferenceSays(this: void, _says: Node, says: Node, then: Node) {
    return { says: Inferences.ast(says), effects: Inferences.ast(then) };
  }
  static plain(this: void, _dot: Node): Change[] { return []; }
  static does(this: void, _open: Node, changes: Node, _close: Node) { return Inferences.M.consequences(changes); }
  // The act, and its record beside it.
  static declare(module: Module, spec: InferenceSpec, declare: (f: { field: string; value: unknown }) => void) {
    if (spec.from.includes(spec.id)) { throw new Error(`Inference ${spec.id} is drawn from itself`); }
    if (new Set(spec.from).size < spec.from.length) {
      throw new Error(`Inference ${spec.id} names a fact it is drawn from twice`);
    }
    declare({ field: 'action', value: Inferences.act(spec) });
    Inferences.record(module, spec);
  }
  static act(i: InferenceSpec) {
    const known = i.from.map(f => S.call('knows', 'actor', f)), drawn = S.call('knows', 'actor', i.id);
    return { id: Inferences.drawing(i.id), name: i.label, description: '',
      parameters: [{ name: 'actor', type: 'group' }],
      requires: S.all(S.call('company', 'actor'), S.call('able', 'actor'), ...known, S.not(drawn),
        ...i.when ? [i.when] : []),
      success: [{ kind: 'assert', call: drawn }, ...i.effects], failure: [], cost: 1, time: 0, minutes: 10,
      report: i.says };
  }
  // The act that draws it, by name.
  static drawing(id: string): string { return `${id}_drawn`; }
  // Its record: short of a fact it rests on, there to be drawn, and drawn.
  static record(module: Module, i: InferenceSpec) {
    const known = i.from.map(f => S.call('knows', 'party', f)), drawn = S.call('knows', 'party', i.id);
    S.add(module, { input: { kind: 'inference', spec: i }, kind: 'inference', name: i.id, words: i.label,
      ...i.span ? { span: i.span } : {},
      participants: [...i.from.map(id => ({ role: 'drawn from', id })), { role: 'comes to', id: i.id }],
      phases: [
        { id: 'short', said: 'not all it rests on is known', holds: S.all(S.not(S.all(...known)), S.not(drawn)) },
        { id: 'open', said: 'there to be drawn', holds: S.all(...known, S.not(drawn)) },
        { id: 'drawn', said: 'drawn', holds: drawn }],
      requires: [...known, ...i.when ? [i.when] : []], effects: [{ kind: 'assert', call: drawn }, ...i.effects],
      lowered: { rules: [], pursuits: [], objectives: [], entities: [] },
      serves: [S.call(Inferences.drawing(i.id))] });
  }
}
