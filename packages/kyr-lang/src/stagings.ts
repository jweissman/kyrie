import type * as ohm from 'ohm-js';
import type { Call, Module, Predicate } from './module';
import { SemanticRecords as S, type Span } from './semantic-record';
import { ReferenceSpans } from './reference-spans';
import { ModuleWriter } from './module-writer';

type Node = ohm.Node;
// A situation of the library staged by a module, as written: the situation (data/situations/<of>), the place it is
// staged at, each of its other roles bound to one of the module's own (keeper bound to sount), and any value its
// tables would otherwise draw given instead (Given terrain "marsh"). Every value not given is drawn, keyed by the
// staging's identity (the installation and the staging's id), never by the order anything is installed in.
// when: what brings it into the world, where it is not there from the start; kept as a Query too (Stagings.begins).
// at: a place of the module's own, or a variable of its `when` (?here), found with the roles as it comes in.
// found: each role bound to a variable of its `when` (guest: ?who), a parameter of that Query's (Stagings.asked).
// conditions: each role bound to a condition as written, which the module keeps as a Query of its own (see lower).
// written: each name it binds as written, the place (at(green)) and each role (keeper(sount)), where the symbol table
// finds it (ReferenceSpans: the reference at its own column).
export interface StagingSpec {
  id: string; title: string; of: string; at: string; bindings: Record<string, string>; given: Record<string, string>;
  conditions?: Record<string, Predicate>; found?: Record<string, string>; when?: Predicate; span?: Span;
  written?: Call[];
  // any: no situation named, but a brick of the library of an order, for what is at stake and the ground: which one is
  // drawn as the module that asks is installed, by the staging's identity (Bricks), and `of` is then its.
  any?: { order: string; about?: string; on?: string };
}
interface StagePart { call?: Call; role?: string; condition?: Predicate; found?: string; key?: string; value?: string }

// A situation of the library staged at a place, its roles bound and its tables drawn (OR-2152; the owner, 28
// November: "very easy to invoke them from Kyr"). It is the install a scenario makes (data/scenarios/*.scenario.json:
// a module request, its imports bound, its context given), said in Kyr, so that an adventure names what it stages
// beside the people and places it binds, and a saga's request (a staging whose bindings are drawn: direction
// 2026-11-28-sagas) is the same value:
//   Stage bell_night "the night the bell must ring" of silent-bell at green {
//     keeper bound to sount.
//     due bound to secondDay() and hour(clock) >= 17.
//     Given terrain "marsh".
//   }
// Or it asks for any that fits (Stage trouble "a trouble at the hut" of any situation about livelihood on lake at hut).
// One that says when (at green when told(sount, party)) is not there from the start: it comes into the world after the
// command that makes that so, and that command's result says it was brought in (AwaitedStagings; OR-10481).
// A role bound to a variable (at hall when at(?who, hall) and owes(?who, party) { guest bound to ?who. }) is whoever or
// whatever that condition finds as the story comes in, chosen among all it finds by the staging's identity; and so is
// the place, where that is a variable (at ?here when at(party, ?here) and inn(?here)).
// The binding is the one an Entity is bound to a member by (MemberBinding: `bound to`), so a staging adds one word to
// the language and no new way of naming. A role bound to a condition is bound to a Query of the module's, written for
// it (bell_night_due), as if its author had. A staging lowers to nothing else the runtime runs: the module keeps it,
// and a semantic record of it (its roles as participants), and the bundle that installs the module checks it against
// the situation's manifest (an unbound, unknown or ill-typed role is an error at the staging's line) and installs the
// situation after it (StagedSituations).
export class Stagings {
  static readonly actions = { Stage: Stagings.parse, StageHead: Stagings.head, StageOf: Stagings.of,
    StageWhich_any: Stagings.any, StageWhich_named: Stagings.named, StageAbout: Stagings.word, StageOn: Stagings.word,
    StageAt: Stagings.at, StageWhen: Stagings.awaited, StageBody: Stagings.body,
    StageBinding_name: Stagings.binding, StageBinding_found: Stagings.foundBy, FoundBinding: Stagings.variable,
    StageBinding_condition: Stagings.condition, ConditionBinding: Stagings.holds, StageGiven: Stagings.given };
  // Stage = "Stage" StageHead StageBody
  static parse(word: Node, head: Node, body: Node) {
    const { place, ...named } = Stagings.ast(head) as { place: Call; when?: Predicate },
      { calls, ...parts } = Stagings.ast(body) as { calls: Call[] };
    return { field: 'stage', value: { ...named, ...parts, span: S.span(word), written: [place, ...calls] } };
  }
  // StageHead = ident string StageOf
  static head(id: Node, title: Node, of: Node) {
    return { id: id.sourceString, title: Stagings.ast(title) as string, ...Stagings.ast(of) as object };
  }
  // StageOf = "of" StageWhich StageAt
  static of(_of: Node, which: Node, at: Node) {
    const { place, ...begun } = Stagings.ast(at) as { place: Call; when?: Predicate };
    return { ...Stagings.ast(which) as Pick<StagingSpec, 'of' | 'any'>, at: place.args[0]!, place, ...begun };
  }
  // StageWhich_any = "any" ident StageAbout? StageOn?
  static any(_any: Node, order: Node, about: Node, on: Node): Pick<StagingSpec, 'of' | 'any'> {
    const [stake] = about.children, [ground] = on.children;
    return { of: 'any', any: { order: order.sourceString, ...stake ? { about: Stagings.ast(stake) as string } : {},
      ...ground ? { on: Stagings.ast(ground) as string } : {} } };
  }
  // StageWhich_named = ident
  static named(situation: Node): Pick<StagingSpec, 'of' | 'any'> { return { of: situation.sourceString }; }
  // StageAbout = "about" ident, StageOn = "on" ident
  static word(_said: Node, word: Node): string { return word.sourceString; }
  // StageAt = "at" (variable | ident) StageWhen?
  static at(word: Node, place: Node, when: Node): { place: Call; when?: Predicate } {
    const [begun] = when.children;
    return { place: Stagings.written('at', word, place), ...begun ? { when: Stagings.ast(begun) as Predicate } : {} };
  }
  // StageWhen = "when" Predicate
  static awaited(_when: Node, condition: Node) { return Stagings.ast(condition) as Predicate; }
  // The Query a staging's condition is kept as.
  static begins(s: { id: string }): string { return `${s.id}_begins`; }
  // Asked of whoever or whatever fills each role it leaves to be found, in the order written: call_begins(?guest).
  private static asked(s: StagingSpec, when: Predicate) {
    const found = Object.entries({ ...this.placed(s, 'at'), ...s.found }), named = new Map(found.map(([role, v]) => [v, this.sought(role)]));
    const body = !found.length ? when : ModuleWriter.conditionCalls(when, c => c.args.some(a => named.has(a))
      ? { ...c, args: c.args.map(a => named.get(a) ?? a) } : c);
    return { name: this.begins(s), parameters: found.map(([role]) => ({ name: this.sought(role), type: 'entity' })), body };
  }
  private static sought(role: string): string { return `found_${role}`; }
  // The place it is at, where that is to be found, as the role its situation has for it.
  static placed(s: Pick<StagingSpec, 'at'>, role: string): Record<string, string> {
    return s.at.startsWith('?') ? { [role]: s.at } : {};
  }
  // StageBody = "{" StagePart* "}"
  static body(_open: Node, parts: Node, _close: Node) {
    const bindings: Record<string, string> = {}, given: Record<string, string> = {}, calls: Call[] = [];
    const conditions: Record<string, Predicate> = {}, found: Record<string, string> = {};
    for (const part of parts.children.map(p => Stagings.ast(p) as StagePart)) {
      const key = part.call?.name ?? part.role ?? part.key!, bound = !part.key;
      const said = bound ? { ...bindings, ...conditions, ...found } : given;
      if (key in said) { throw new Error(`A staging says ${key} twice`); }
      if (part.call) { bindings[key] = part.call.args[0]!; calls.push(part.call); }
      else if (part.found) { found[key] = part.found; }
      else if (part.condition) { conditions[key] = part.condition; }
      else { given[key] = part.value!; }
    }
    return { bindings, given, ...Object.keys(conditions).length ? { conditions } : {},
      ...Object.keys(found).length ? { found } : {}, calls };
  }
  // StageBinding_name = ident MemberBinding "."
  static binding(role: Node, bound: Node, _dot: Node) {
    return { call: Stagings.written(role.sourceString, role, bound.children[2]!) };
  }
  // StageBinding_found = ident FoundBinding "."
  static foundBy(role: Node, bound: Node, _dot: Node) {
    return { role: role.sourceString, found: Stagings.ast(bound) as string };
  }
  // FoundBinding = "bound" "to" variable
  static variable(_bound: Node, _to: Node, name: Node) { return name.sourceString; }
  // StageBinding_condition = ident ConditionBinding "."
  static condition(role: Node, holds: Node, _dot: Node) {
    return { role: role.sourceString, condition: Stagings.ast(holds) as Predicate };
  }
  // ConditionBinding = "bound" "to" Predicate
  static holds(_bound: Node, _to: Node, condition: Node) { return Stagings.ast(condition) as Predicate; }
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
  // Kept on the module, and recorded: the place and each role bound to a name as its participants, and each condition
  // as what it asks. A module stages a situation by one id once.
  static lower(module: Module, s: StagingSpec) {
    if ((module.stagings ?? []).some(x => x.id === s.id)) { throw new Error(`Duplicate staging ${s.id}`); }
    const conditions = Object.entries(s.conditions ?? {}), bindings = { ...s.bindings };
    for (const [role, body] of conditions) {
      bindings[role] = `${s.id}_${role}`;
      module.queries.push({ name: bindings[role], parameters: [], body });
    }
    if (s.when) { module.queries.push(this.asked(s, s.when)); }
    (module.stagings ??= []).push(conditions.length ? { ...s, bindings } : s);
    S.add(module, { input: { kind: 'staging', spec: s },
      kind: 'staging', name: s.id, words: s.title, ...s.span ? { span: s.span } : {},
      participants: [...s.at.startsWith('?') ? [] : [{ role: 'at', id: s.at }], ...Object.entries(s.bindings).map(([role, id]) => ({ role, id }))],
      phases: [], requires: [...s.when ? [s.when] : [], ...conditions.map(([, holds]) => holds)], effects: [],
      lowered: { rules: [], pursuits: [], objectives: [], entities: [] }, serves: [] });
  }
}
