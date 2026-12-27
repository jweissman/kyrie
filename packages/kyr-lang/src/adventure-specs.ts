import type * as ohm from 'ohm-js';
import type { Module, Predicate } from './module';

type Node = ohm.Node;
// What a spec claims of the world after its plays: a choice offered or not, words told or not (or told just once), a
// measure's figure, or
// any predicate of Kyr's, as the module writes it (written: its text, read again against the world it is played in,
// where its names are the installed module's).
export type SpecClaim =
  | { kind: 'choice'; label: string; offered: boolean }
  | { kind: 'told'; words: string; told: boolean; once?: boolean; since?: boolean }
  | { kind: 'measure'; name: string; args: string[]; value: number; change?: 'more' | 'less'; bound?: Bound }
  | { kind: 'choices'; label: string; count: number }
  | { kind: 'asked'; words: string }
  | { kind: 'holds'; predicate: Predicate; written: string };
// One statement of a spec: plays (a label as the page offers it, or a walk of the adventure's fixtures by its name), a
// fight begun by its label, every check from now on coming out so, the company's coin made so, or a claim.
export type SpecStep =
  | { kind: 'play'; moves: ({ step: string } | { walk: string })[] }
  | { kind: 'fight'; step: string }
  | { kind: 'roll'; die: 'pass' | 'fail' | 'free' }
  | { kind: 'coin'; amount: number }
  | { kind: 'mark'; name: string; args: string[] }
  | { kind: 'given'; name: string; args: string[]; value?: number }
  | { kind: 'put'; who: string; place: string }
  | { kind: 'give'; item: string; to: string }
  | { kind: 'page' }
  | { kind: 'expect'; claim: SpecClaim };
// A measure's bound, where a claim says one rather than its figure (Expect measure minutes >= 180 more).
export type Bound = '>=' | '<=' | '>' | '<' | '!=';
// How a life begins, declared once in the adventure's specs and named by a spec's `from` (OR-5760): a company, if it
// says one, and the plays it is begun by.
export interface SpecOpening { id: string; party?: SpecMember[]; steps: SpecStep[] }
export interface SpecMember { raceId: string; classId: string; level?: number; backgroundId?: string }
export interface AdventureSpec {
  id: string; words: string; seed: string; from: string[]; campaign?: string; steps: SpecStep[];
  // Its line in its file, set by whoever reads the file (a parse a declaration at a time counts from the declaration).
  line?: number;
  party?: SpecMember[];
}

// An adventure's own spec (doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28), "Specs that
// belong to their adventure"):
//   Spec unvouched "Ysmay will not carry anyone the baker has not vouched for" seed journey from arrive {
//     Play "To the deck of the Mild Intention".
//     Expect no choice "Sail on".
//     Expect not berthed(party).
//   }
// Kept on its module as written (module.specs), lowered into nothing: no world installs it, and a runner plays it
// (test/adventures.test.ts). Its claims are Kyr's own predicates, so the reference interpreter could check them too.
export class AdventureSpecs {
  static readonly actions = {
    Spec: AdventureSpecs.parse, SpecSeed: AdventureSpecs.second, SpecFrom: AdventureSpecs.from,
    SpecIn: AdventureSpecs.second, SpecWith: AdventureSpecs.company, SpecPlay: AdventureSpecs.play,
    SpecMove_step: AdventureSpecs.step,
    SpecMove_walk: AdventureSpecs.walk, SpecFight: AdventureSpecs.fight, SpecRoll: AdventureSpecs.roll,
    SpecCoin: AdventureSpecs.coin, SpecMark_measure: AdventureSpecs.mark, SpecMark_page: AdventureSpecs.page,
    SpecGiven_fact: AdventureSpecs.given, SpecGiven_measure: AdventureSpecs.set,
    SpecPut: AdventureSpecs.put, SpecGive: AdventureSpecs.give,
    SpecExpect: AdventureSpecs.expect, Opening: AdventureSpecs.opening,
    SpecClaim_toldsince: AdventureSpecs.toldSince, SpecClaim_untoldsince: AdventureSpecs.untoldSince,
    SpecClaim_count: AdventureSpecs.count, SpecClaim_asked: AdventureSpecs.asked,
    SpecClaim_nochoice: AdventureSpecs.unoffered, SpecFigured: AdventureSpecs.figured,
    SpecClaim_choice: AdventureSpecs.offered, SpecClaim_untold: AdventureSpecs.untold,
    SpecClaim_once: AdventureSpecs.once, SpecClaim_told: AdventureSpecs.told,
    SpecClaim_measure: AdventureSpecs.measure, SpecClaim_holds: AdventureSpecs.holds,
  };
  // Spec <id> "<words>" seed <seed> [in "<campaign>"] [with <company>] [from <walk>, …] { … }.
  static parse(_spec: Node, head: Node, body: Node) {
    const [id, words, seed, whence] = head.children as [Node, Node, Node, Node];
    const [campaign, company, from] = whence.children as [Node, Node, Node];
    const value: AdventureSpec = { id: id.sourceString, words: AdventureSpecs.ast(words) as string,
      seed: AdventureSpecs.ast(seed) as string,
      from: from.children.length ? AdventureSpecs.ast(from.children[0]!) as string[] : [],
      steps: body.children[1]!.children.map(s => AdventureSpecs.ast(s) as SpecStep),
      ...campaign.children.length ? { campaign: AdventureSpecs.ast(campaign.children[0]!) as string } : {},
      ...company.children.length ? { party: AdventureSpecs.ast(company.children[0]!) as SpecMember[] } : {} };
    return { field: 'spec', value };
  }
  static second(_word: Node, value: Node) {
    return value.ctorName === 'ident' ? value.sourceString : AdventureSpecs.ast(value);
  }
  // The company's members, each a calling or an ancestry and a calling, at a level if one is said.
  static company(_with: Node, members: Node, level: Node): SpecMember[] {
    const at = level.children.length ? Number(level.children[0]!.children[2]!.sourceString) : undefined;
    return members.asIteration().children.map(m => {
      const [first, second] = [m.children[0]!.sourceString, m.children[1]!.children[0]?.sourceString];
      const background = m.children[2]!.children[0]?.children[1]?.sourceString;
      return { raceId: second ? first : 'human', classId: second ?? first, ...at !== undefined ? { level: at } : {},
        ...background ? { backgroundId: background } : {} };
    });
  }
  static from(_from: Node, walks: Node) { return walks.asIteration().children.map(w => w.sourceString); }
  static play(_play: Node, moves: Node, _dot: Node): SpecStep {
    return { kind: 'play', moves: moves.asIteration().children.map(m => AdventureSpecs.ast(m) as { step: string }) };
  }
  static step(text: Node) { return { step: AdventureSpecs.ast(text) as string }; }
  static walk(name: Node) { return { walk: name.sourceString }; }
  static fight(_fight: Node, step: Node, _dot: Node): SpecStep { return { kind: 'fight', step: AdventureSpecs.ast(step) as string }; }
  static roll(_roll: Node, die: Node, _dot: Node): SpecStep {
    return { kind: 'roll', die: die.sourceString as 'pass' | 'fail' | 'free' };
  }
  static coin(_coin: Node, amount: Node, _dot: Node): SpecStep { return { kind: 'coin', amount: Number(amount.sourceString) }; }
  static expect(_expect: Node, claim: Node, _dot: Node): SpecStep { return { kind: 'expect', claim: AdventureSpecs.ast(claim) as SpecClaim }; }
  static unoffered(_no: Node, _choice: Node, label: Node): SpecClaim {
    return { kind: 'choice', label: AdventureSpecs.ast(label) as string, offered: false };
  }
  static offered(_choice: Node, label: Node): SpecClaim { return { kind: 'choice', label: AdventureSpecs.ast(label) as string, offered: true }; }
  static untold(_not: Node, _told: Node, words: Node): SpecClaim { return { kind: 'told', words: AdventureSpecs.ast(words) as string, told: false }; }
  static once(_told: Node, _once: Node, words: Node): SpecClaim {
    return { kind: 'told', words: AdventureSpecs.ast(words) as string, told: true, once: true };
  }
  static told(_told: Node, words: Node): SpecClaim { return { kind: 'told', words: AdventureSpecs.ast(words) as string, told: true }; }
  static measure(_measure: Node, figured: Node): SpecClaim { return AdventureSpecs.ast(figured) as SpecClaim; }
  static figured(measured: Node, eq: Node, figure: Node, change: Node): SpecClaim {
    const by = change.children[0]?.sourceString as 'more' | 'less' | undefined, bound = eq.sourceString;
    return { kind: 'measure', ...AdventureSpecs.measured(measured), value: Number(figure.sourceString.replace(/\s+/g, '')),
      ...by ? { change: by } : {}, ...bound !== '=' && bound !== '==' ? { bound: bound as Bound } : {} };
  }
  // Opening <id> [with <company>] { … }: kept on its module beside the specs, for the specs that name it.
  static opening(_opening: Node, id: Node, company: Node, body: Node) {
    const steps = body.children[1]!.children.map(s => AdventureSpecs.ast(s) as SpecStep);
    const value: SpecOpening = { id: id.sourceString, steps,
      ...company.children.length ? { party: AdventureSpecs.ast(company.children[0]!) as SpecMember[] } : {} };
    return { field: 'opening', value };
  }
  static page(_mark: Node, _page: Node, _dot: Node): SpecStep { return { kind: 'page' }; }
  static toldSince(_told: Node, _since: Node, words: Node): SpecClaim {
    return { kind: 'told', words: AdventureSpecs.ast(words) as string, told: true, since: true };
  }
  static untoldSince(_not: Node, _told: Node, _since: Node, words: Node): SpecClaim {
    return { kind: 'told', words: AdventureSpecs.ast(words) as string, told: false, since: true };
  }
  static count(n: Node, _choices: Node, label: Node): SpecClaim {
    return { kind: 'choices', label: AdventureSpecs.ast(label) as string, count: Number(n.sourceString) };
  }
  static asked(_asked: Node, words: Node): SpecClaim { return { kind: 'asked', words: AdventureSpecs.ast(words) as string }; }
  static given(_given: Node, call: Node, _dot: Node): SpecStep {
    const { name, args } = AdventureSpecs.ast(call) as { name: string; args: string[] };
    return { kind: 'given', name, args };
  }
  static set(_given: Node, made: Node, _dot: Node): SpecStep {
    const figure = made.children[3]!.sourceString.replace(/\s+/g, '');
    return { kind: 'given', ...AdventureSpecs.measured(made.children[1]!), value: Number(figure) };
  }
  static put(_put: Node, who: Node, where: Node, _dot: Node): SpecStep {
    return { kind: 'put', who: who.sourceString, place: where.children[1]!.sourceString };
  }
  static give(_give: Node, item: Node, whom: Node, _dot: Node): SpecStep {
    return { kind: 'give', item: item.sourceString, to: whom.children[1]!.sourceString };
  }
  static mark(_mark: Node, measured: Node, _dot: Node): SpecStep { return { kind: 'mark', ...AdventureSpecs.measured(measured) }; }
  private static measured(measured: Node): { name: string; args: string[] } {
    const call = measured.children[0]!;
    if (call.ctorName !== 'Call') { return { name: call.sourceString, args: [] }; }
    const { name, args } = AdventureSpecs.ast(call) as { name: string; args: string[] };
    return { name, args };
  }
  static holds(predicate: Node): SpecClaim {
    return { kind: 'holds', predicate: AdventureSpecs.ast(predicate) as Predicate, written: predicate.sourceString };
  }
  static lower(module: Module, spec: AdventureSpec) { (module.specs ??= []).push(spec); }
  static open(module: Module, opening: SpecOpening) { (module.openings ??= []).push(opening); }
  private static ast(node: Node): unknown { return (node as unknown as { ast(): unknown }).ast(); }
}
