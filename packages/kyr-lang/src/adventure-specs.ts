import type * as ohm from 'ohm-js';
import type { Module, Predicate } from './module';

type Node = ohm.Node;
// What a spec claims of the world after its plays: a choice offered or not, words told or not (or told just once), a
// measure's figure, or
// any predicate of Kyr's, as the module writes it (written: its text, read again against the world it is played in,
// where its names are the installed module's).
export type SpecClaim =
  | { kind: 'choice'; label: string; offered: boolean }
  | { kind: 'told'; words: string; told: boolean; once?: boolean }
  | { kind: 'measure'; name: string; args: string[]; value: number }
  | { kind: 'holds'; predicate: Predicate; written: string };
// One statement of a spec: plays (a label as the page offers it, or a walk of the adventure's fixtures by its name), a
// fight begun by its label, every check from now on coming out so, the company's coin made so, or a claim.
export type SpecStep =
  | { kind: 'play'; moves: ({ step: string } | { walk: string })[] }
  | { kind: 'fight'; step: string }
  | { kind: 'roll'; die: 'pass' | 'fail' | 'free' }
  | { kind: 'coin'; amount: number }
  | { kind: 'expect'; claim: SpecClaim };
export interface AdventureSpec {
  id: string; words: string; seed: string; from: string[]; campaign?: string; steps: SpecStep[]; line: number;
}

// An adventure's own spec (doc/design/direction-2026-12-01-authoring.md, "Specs that belong to their adventure"):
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
    SpecIn: AdventureSpecs.second, SpecPlay: AdventureSpecs.play, SpecMove_step: AdventureSpecs.step,
    SpecMove_walk: AdventureSpecs.walk, SpecFight: AdventureSpecs.fight, SpecRoll: AdventureSpecs.roll,
    SpecCoin: AdventureSpecs.coin, SpecExpect: AdventureSpecs.expect, SpecClaim_nochoice: AdventureSpecs.unoffered,
    SpecClaim_choice: AdventureSpecs.offered, SpecClaim_untold: AdventureSpecs.untold,
    SpecClaim_once: AdventureSpecs.once, SpecClaim_told: AdventureSpecs.told,
    SpecClaim_measure: AdventureSpecs.measure, SpecClaim_holds: AdventureSpecs.holds,
  };
  // Spec <id> "<words>" seed <seed> [in "<campaign>"] [from <walk>, …] { … }.
  static parse(_spec: Node, head: Node, body: Node) {
    const [id, words, seed, whence] = head.children as [Node, Node, Node, Node];
    const [campaign, from] = whence.children as [Node, Node];
    const value: AdventureSpec = { id: id.sourceString, words: AdventureSpecs.ast(words) as string,
      seed: AdventureSpecs.ast(seed) as string, line: id.source.getLineAndColumn().lineNum,
      from: from.children.length ? AdventureSpecs.ast(from.children[0]!) as string[] : [],
      steps: body.children[1]!.children.map(s => AdventureSpecs.ast(s) as SpecStep),
      ...campaign.children.length ? { campaign: AdventureSpecs.ast(campaign.children[0]!) as string } : {} };
    return { field: 'spec', value };
  }
  static second(_word: Node, value: Node) {
    return value.ctorName === 'ident' ? value.sourceString : AdventureSpecs.ast(value);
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
  static measure(_measure: Node, measured: Node, _eq: Node, figure: Node): SpecClaim {
    const call = measured.children[0]!, named = call.ctorName === 'Call';
    const { name, args } = named ? AdventureSpecs.ast(call) as { name: string; args: string[] }
      : { name: call.sourceString, args: [] };
    return { kind: 'measure', name, args, value: Number(figure.sourceString.replace(/\s+/g, '')) };
  }
  static holds(predicate: Node): SpecClaim {
    return { kind: 'holds', predicate: AdventureSpecs.ast(predicate) as Predicate, written: predicate.sourceString };
  }
  static lower(module: Module, spec: AdventureSpec) { (module.specs ??= []).push(spec); }
  private static ast(node: Node): unknown { return (node as unknown as { ast(): unknown }).ast(); }
}
