import type * as ohm from 'ohm-js';
import type { Call, Module } from './module';
import { SemanticRecords as S, type Span } from './semantic-record';
import { ReferenceSpans } from './reference-spans';

type Node = ohm.Node;
// A situation of the library staged by a module, as written: the situation (data/situations/<of>), the place it is
// staged at, each of its other roles bound to one of the module's own (keeper bound to sount), and any value its
// tables would otherwise draw given instead (Given terrain "marsh"). Every value not given is drawn, keyed by the
// staging's identity (the installation and the staging's id), never by the order anything is installed in.
// written: each name it binds as written, the place (at(green)) and each role (keeper(sount)), where the symbol table
// finds it (ReferenceSpans: the reference at its own column).
export interface StagingSpec {
  id: string; title: string; of: string; at: string; bindings: Record<string, string>; given: Record<string, string>;
  span?: Span; written?: Call[];
}

// A situation of the library staged at a place, its roles bound and its tables drawn (OR-2152; the owner, 28
// November: "very easy to invoke them from Kyr"). It is the install a scenario makes (data/scenarios/*.scenario.json:
// a module request, its imports bound, its context given), said in Kyr, so that an adventure names what it stages
// beside the people and places it binds, and a saga's request (a staging whose bindings are drawn: direction
// 2026-11-28-sagas) is the same value:
//   Stage bell_night "the night the bell must ring" of silent-bell at green {
//     keeper bound to sount.
//     Given terrain "marsh".
//   }
// The binding is the one an Entity is bound to a member by (MemberBinding: `bound to`), so a staging adds one word to
// the language and no new way of naming. It lowers to nothing the runtime runs: the module keeps it, and a semantic
// record of it (its roles as participants), and the bundle that installs the module checks it against the situation's
// manifest (an unbound, unknown or ill-typed role is an error at the staging's line) and installs the situation after
// it (StagedSituations).
export class Stagings {
  static readonly actions = { Stage: Stagings.parse, StageHead: Stagings.head, StageOf: Stagings.of,
    StageAt: Stagings.at, StageBody: Stagings.body, StageBinding: Stagings.binding, StageGiven: Stagings.given };
  // Stage = "Stage" StageHead StageBody
  static parse(word: Node, head: Node, body: Node) {
    const { place, ...named } = Stagings.ast(head) as { place: Call }, { calls, ...parts } = Stagings.ast(body) as
      { calls: Call[] };
    return { field: 'stage', value: { ...named, ...parts, span: S.span(word), written: [place, ...calls] } };
  }
  // StageHead = ident string StageOf
  static head(id: Node, title: Node, of: Node) {
    return { id: id.sourceString, title: Stagings.ast(title) as string, ...Stagings.ast(of) as object };
  }
  // StageOf = "of" ident StageAt
  static of(_of: Node, situation: Node, at: Node) {
    const place = Stagings.ast(at) as Call;
    return { of: situation.sourceString, at: place.args[0]!, place };
  }
  // StageAt = "at" ident
  static at(word: Node, place: Node): Call { return Stagings.written('at', word, place); }
  // StageBody = "{" StagePart* "}"
  static body(_open: Node, parts: Node, _close: Node) {
    const bindings: Record<string, string> = {}, given: Record<string, string> = {}, calls: Call[] = [];
    for (const part of parts.children.map(p => Stagings.ast(p) as { call?: Call; key?: string; value?: string })) {
      const [into, key, value] = part.call ? [bindings, part.call.name, part.call.args[0]!]
        : [given, part.key!, part.value!];
      if (key in into) { throw new Error(`A staging says ${key} twice`); }
      into[key] = value;
      if (part.call) { calls.push(part.call); }
    }
    return { bindings, given, calls };
  }
  // StageBinding = ident MemberBinding "."
  static binding(role: Node, bound: Node, _dot: Node) {
    return { call: Stagings.written(role.sourceString, role, bound.children[2]!) };
  }
  // A name a staging binds, as a call of its role (keeper(sount)), noted where its role and its name were written.
  private static written(role: string, word: Node, name: Node): Call {
    const call: Call = { kind: 'call', name: role, args: [name.sourceString] };
    ReferenceSpans.call(call, word, [name]);
    return call;
  }
  // StageGiven = "Given" ident string "."
  static given(_given: Node, key: Node, value: Node, _dot: Node) {
    return { key: key.sourceString, value: Stagings.ast(value) as string };
  }
  private static ast(node: Node): unknown { return (node as unknown as { ast(): unknown }).ast(); }
  // Kept on the module, and recorded: the place and each role bound as its participants. A module stages a situation
  // by one id once.
  static lower(module: Module, s: StagingSpec) {
    if ((module.stagings ?? []).some(x => x.id === s.id)) { throw new Error(`Duplicate staging ${s.id}`); }
    (module.stagings ??= []).push(s);
    S.add(module, { input: { kind: 'staging', spec: s },
      kind: 'staging', name: s.id, words: s.title, ...s.span ? { span: s.span } : {},
      participants: [{ role: 'at', id: s.at }, ...Object.entries(s.bindings).map(([role, id]) => ({ role, id }))],
      phases: [], requires: [], effects: [],
      lowered: { rules: [], pursuits: [], objectives: [], entities: [] }, serves: [] });
  }
}
