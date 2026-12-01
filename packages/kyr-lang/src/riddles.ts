import type * as ohm from 'ohm-js';
import type { Call, Change, Module, Operator, Predicate } from './module';
import type { ModuleParser } from './module-parser';
import { TemplatedPredicates } from './templated-predicates';
import { PersonParser } from './person-parser';
import { Guards } from './guards';
import { SemanticRecords as S, type Span } from './semantic-record';

type Node = ohm.Node;
interface Field { field: string; value: unknown }
interface Asked { id: string; label: string; says: string; when: Predicate; success: Change[]; extra?: object }
interface Answer { id: string; label: string; right: boolean; says: string }
export interface RiddleSpec {
  id: string; speaker: string; title: string; when: Predicate; until: Predicate;
  asks: { says: string; teaches: string }; answers: Answer[];
  recall?: { id: string; label: string; by: Call; result: string; otherwise: string };
  again?: { id: string; label: string; when: Predicate; says: string };
  wrong: string; solved: Change[]; span?: Span;
}

// A riddle put by someone (BRIEF §6, the transition IR's first authoring proof: "an independent author should be
// able to read the fictional design before needing to mentally execute its private state flags"): a question asked
// once while its condition holds and until it is solved; its answers, one of them right; a way to call the answer to
// mind by a check; what is said to one who answered wrong and has since found the grounds to say it again; what a
// wrong answer teaches (where to look); and what solving it gives. Its two states are the riddle's own (put, and
// answered wrong: `<id>_put`, `<id>_doubted`), which the author no longer writes or asserts; within it, `wrong(actor)`
// reads the second. It lowers to the topics and the act a hand would write (the shrine-keeper's rite in the old
// woods was eleven of them), its record kept beside them.
//   Riddle rite with priest "Ask the priest what is under the stones" when knows(actor, stones)
//       until knows(actor, named) {
//     Asks "'Tell me what is cut on them.'" teaches rite_asks.
//     Answer rite_sun "Say a sun, rising" "'A sun? Go up and look.'".
//     Answer rite_door "Say a door, drawn shut" rightly "'Then you've seen it.'".
//     Recall rite_recall "Think back" by check(actor, lore, dc_fair) "You say so." otherwise "It won't come.".
//     Again rite_again "Tell her a shut door is cut there" when wrong(actor) and been(actor, stones) "'So it is.'".
//     Wrong teaches rite_look.
//     Solved { Assert knows(actor, door). } }
export class Riddles {
  private static M: typeof ModuleParser;
  private static ast(node: Node): unknown { return Riddles.M.ast(node); }
  private static opt(node: Node): unknown { return node.children.length ? Riddles.ast(node.children[0]!) : undefined; }
  static actions(M: typeof ModuleParser): ohm.ActionDict<unknown> {
    Riddles.M = M;
    const r = Riddles;
    return { Riddle: r.Riddle, RiddleHead: r.RiddleHead, RiddleWho: r.second, RiddleWhen: r.RiddleWhen,
      RiddleUntil: r.second, RiddleBody: r.RiddleBody, RiddleRest: r.RiddleRest, RiddleEnd: r.RiddleEnd,
      RiddleAsks: r.RiddleAsks, RiddleTeaches: r.RiddleTeaches, RiddleAnswer: r.RiddleAnswer, RiddleSays: r.RiddleSays,
      RiddleRecall: r.RiddleRecall, RiddleBy: r.RiddleBy, RiddleOtherwise: r.RiddleTeaches, RiddleAgain: r.RiddleAgain,
      RiddleGrounds: r.RiddleGrounds, RiddleWrong: r.RiddleWrong, RiddleSolved: r.RiddleSolved };
  }
  // Riddle = "Riddle" RiddleHead "{" RiddleBody
  static Riddle(this: void, word: Node, head: Node, _open: Node, body: Node) {
    const spec = { ...Riddles.ast(head) as object, ...Riddles.ast(body) as object, span: S.span(word) } as RiddleSpec;
    return { field: 'riddle', value: { spec, fields: Riddles.lower(spec, Riddles.M) } };
  }
  // RiddleHead = ident RiddleWho string RiddleWhen
  static RiddleHead(this: void, id: Node, who: Node, title: Node, when: Node) {
    return { id: id.sourceString, speaker: Riddles.ast(who), title: Riddles.ast(title),
      ...Riddles.ast(when) as object };
  }
  static second(this: void, _word: Node, value: Node): unknown {
    return value.ctorName === 'ident' ? value.sourceString : Riddles.ast(value);
  }
  static RiddleWhen(this: void, _w: Node, when: Node, until: Node) {
    return { when: Riddles.ast(when), until: Riddles.ast(until) };
  }
  static RiddleBody(this: void, asks: Node, answers: Node, rest: Node) {
    return { asks: Riddles.ast(asks), answers: answers.children.map(a => Riddles.ast(a)),
      ...Riddles.ast(rest) as object };
  }
  static RiddleRest(this: void, recall: Node, again: Node, end: Node) {
    const [c, a] = [Riddles.opt(recall), Riddles.opt(again)];
    return { ...c ? { recall: c } : {}, ...a ? { again: a } : {}, ...Riddles.ast(end) as object };
  }
  static RiddleEnd(this: void, wrong: Node, solved: Node, _close: Node) {
    return { wrong: Riddles.ast(wrong), solved: Riddles.ast(solved) };
  }
  static RiddleAsks(this: void, _a: Node, says: Node, teaches: Node) {
    return { says: Riddles.ast(says), teaches: Riddles.ast(teaches) };
  }
  // RiddleTeaches = "teaches" ident "."; RiddleOtherwise = "otherwise" string "."
  static RiddleTeaches(this: void, _w: Node, value: Node, _dot: Node): unknown {
    return value.ctorName === 'ident' ? value.sourceString : Riddles.ast(value);
  }
  static RiddleAnswer(this: void, _a: Node, id: Node, label: Node, says: Node): Answer {
    return { id: id.sourceString, label: Riddles.ast(label) as string, ...Riddles.ast(says) as Pick<Answer, 'right' | 'says'> };
  }
  static RiddleSays(this: void, right: Node, says: Node, _dot: Node) {
    return { right: right.children.length > 0, says: Riddles.ast(says) };
  }
  static RiddleRecall(this: void, _r: Node, id: Node, label: Node, by: Node) {
    return { id: id.sourceString, label: Riddles.ast(label), ...Riddles.ast(by) as object };
  }
  static RiddleBy(this: void, _by: Node, call: Node, result: Node, otherwise: Node) {
    return { by: Riddles.ast(call), result: Riddles.ast(result), otherwise: Riddles.ast(otherwise) };
  }
  static RiddleAgain(this: void, _a: Node, id: Node, label: Node, grounds: Node) {
    return { id: id.sourceString, label: Riddles.ast(label), ...Riddles.ast(grounds) as object };
  }
  static RiddleGrounds(this: void, _w: Node, when: Node, says: Node, _dot: Node) {
    return { when: Riddles.ast(when), says: Riddles.ast(says) };
  }
  static RiddleWrong(this: void, _w: Node, _t: Node, teaches: Node, _dot: Node) { return teaches.sourceString; }
  static RiddleSolved(this: void, _s: Node, _open: Node, changes: Node, _close: Node) {
    return Riddles.M.consequences(changes);
  }
  // What a hand would have written: the riddle's two states, the question, its answers, the act of recall and the
  // again, each the same Operator its Topic or Action would be (proved equal by test/small/riddle-lowered).
  static lower(r: RiddleSpec, M: typeof ModuleParser): Field[] {
    const { call, and, assert } = Riddles;
    const put = call(`${r.id}_put`, 'actor'), doubted = call(`${r.id}_doubted`, 'actor');
    const open: Predicate = { kind: 'not', value: r.until };
    const wrong = [assert(doubted), assert(call('knows', 'actor', r.wrong))];
    const asked = TemplatedPredicates.topic(r.speaker, false, M.predicate), yes = M.predicate('true');
    const topic = Riddles.topic.bind(Riddles, r.speaker, asked);
    return [
      { field: 'relation', value: { name: put.name, types: ['group'], exclusive: false } },
      { field: 'relation', value: { name: doubted.name, types: ['group'], exclusive: false } },
      topic({ id: r.id, label: r.title, says: r.asks.says, when: and(r.when, open), extra: { once: true },
        success: [assert(put), assert(call('knows', 'actor', r.asks.teaches))] }),
      ...r.answers.map(a => topic({ id: a.id, label: a.label, says: a.says, when: yes, extra: { answers: r.id },
        success: a.right ? r.solved : wrong })),
      ...r.recall ? [{ field: 'action', value: Riddles.recall(r, put, wrong) }] : [],
      ...r.again ? [topic({ id: r.again.id, label: r.again.label, says: r.again.says, extra: { once: true },
        when: and(Riddles.wronged(r.again.when, doubted), open), success: r.solved })] : []];
  }
  private static topic(speaker: string, asked: Predicate, t: Asked): Field {
    return { field: 'action', value: { id: t.id, name: t.label, description: '', speaker, topic: true,
      report: t.says, ...t.extra, parameters: Riddles.parameters(), requires: Riddles.and(asked, t.when),
      success: PersonParser.told(Guards.read(`Topic ${t.id}`, t.success, new Set(['actor', 'site'])), speaker),
      failure: [], cost: 1, time: 0 } };
  }
  private static call(this: void, name: string, ...args: string[]): Call { return { kind: 'call', name, args }; }
  private static and(this: void, left: Predicate, right: Predicate): Predicate { return { kind: 'and', left, right }; }
  private static assert(this: void, c: Call): Change { return { kind: 'assert', call: c }; }
  // Calling the answer to mind, at the speaker, once asked: a minute's thought and a check; solved, or as a wrong
  // answer.
  private static recall(r: RiddleSpec, put: Call, wrong: Change[]): Operator {
    const c = r.recall!, call = Riddles.call;
    return { id: c.id, name: c.label, description: '', requires: S.all(call('able', 'actor'), call('at', 'actor', 'site'),
      call('at', r.speaker, 'site'), call('asks', r.speaker, 'actor'), put), success: r.solved, failure: wrong,
    cost: 1, time: 1, parameters: Riddles.parameters(), speaker: r.speaker, minutes: 1, resolve: c.by, report: c.result,
    otherwise: c.otherwise } as Operator;
  }
  private static parameters() { return [{ name: 'actor', type: 'group' }, { name: 'site', type: 'place' }]; }
  // wrong(actor), within the riddle, is its own state of having been answered wrong.
  private static wronged(p: Predicate, doubted: Call): Predicate {
    switch (p.kind) {
      case 'call': return p.name === 'wrong' ? { ...doubted, args: p.args } : p;
      case 'not': return { ...p, value: Riddles.wronged(p.value, doubted) };
      case 'and': case 'or':
        return { ...p, left: Riddles.wronged(p.left, doubted), right: Riddles.wronged(p.right, doubted) };
      default: return p;
    }
  }
  // Its record (SemanticRecords): unasked, put, answered wrong and sent to look, solved; its answers its serving acts.
  static record(module: Module, r: RiddleSpec) {
    const put = S.call(`${r.id}_put`, 'party'), doubted = S.call(`${r.id}_doubted`, 'party');
    const solved = Riddles.party(r.until);
    S.add(module, { kind: 'riddle', name: r.id, words: r.title, ...r.span ? { span: r.span } : {},
      participants: [{ role: 'put by', id: r.speaker }],
      phases: [{ id: 'unasked', said: 'not yet asked', holds: S.all(S.not(put), S.not(solved)) },
        { id: 'put', said: 'asked, and not yet answered', holds: S.all(put, S.not(doubted), S.not(solved)) },
        { id: 'wrong', said: 'answered wrong, and sent to look', holds: S.all(doubted, S.not(solved)) },
        { id: 'solved', said: 'solved', holds: solved }],
      requires: [r.when, r.until, ...r.again ? [r.again.when] : []], effects: r.solved,
      lowered: { rules: [], pursuits: [], objectives: [], entities: [] },
      serves: [put, ...r.answers.map(a => S.call(a.id))] });
  }
  private static party(p: Predicate): Predicate {
    switch (p.kind) {
      case 'call': return { ...p, args: p.args.map(a => a === 'actor' ? 'party' : a) };
      case 'not': return { ...p, value: Riddles.party(p.value) };
      case 'and': case 'or': return { ...p, left: Riddles.party(p.left), right: Riddles.party(p.right) };
      default: return p;
    }
  }
}
