import { Communities } from './community/community';
import { Draw } from './land/draw';
import { KyrTemplates } from './kyr-template';
import { RegionPleasures } from './region-pleasures';
import { RegionKey } from './region-key';
import { RegionRiddles } from './region-riddles';
import { SettlementWriter } from './settlement-writer';
import { ReferenceSettlement } from './reference-settlement';
import { RegionGeography } from './region-geography';
import { Terrain } from './land/terrain';
import type { Region, Settlement } from './region-writer';

// What a riddle chalked on a shed door asks: its question, its answer, and the three words offered in their order.
export interface Chalked { question: string; answer: string; words: string[] }

// Small pleasant things to do at a generated settlement's waterside (Fun Fridays, the owner, 14 December: "at least a
// few activity/experience pins for fun friday from the pleasant activities list";
// doc/design/fun-fridays.md (archived: docs-prune-2026-12-28)): a boat
// lent by whoever works there, a riddle chalked on a shed door, the waterside drawn from the jetty. Written for every
// settlement that has a waterside (a town by water whose people work at it), from data/generation/town/pleasures.kyrt's
// ws_ groups, with the one who works there as its lender and the riddle drawn by the settlement's own key, so that
// each waterside asks its own.
export class RegionWaterside {
  // The riddles a child would chalk: the easy and the middling of Orsino's, whose answer has words of its kind to set
  // beside it (a letter of the alphabet is not one).
  static readonly riddles = Object.entries(RegionRiddles.riddles).filter(([level]) => ['easy', 'medium'].includes(level))
    .flatMap(([, list]) => list).filter(r => r.kind !== 'letter' && (RegionRiddles.answers[r.kind]?.length ?? 0) > 2);
  // The one of the settlement's people who works at its waterside, where it has one.
  static worker(region: Region, s: Settlement): string | undefined {
    const plan = Communities.plan(region, s), at = `${s.id}_waterside`;
    if (!plan.workplaces.some(w => w.id === at)) { return undefined; }
    return plan.residents.find(r => r.workplace === at)?.id;
  }
  // The riddle chalked at a settlement's waterside, drawn by its key: two wrong words of the answer's kind beside it.
  static chalked(region: Region, s: Settlement): Chalked {
    const draw = new Draw(`${RegionKey.of(region)}:${s.id}:chalk`), riddle = draw.pick(this.riddles);
    const answer = riddle.answer.toLowerCase();
    const wrong = draw.shuffle(RegionRiddles.answers[riddle.kind]!.map(w => w.toLowerCase()).filter(a => a !== answer))
      .slice(0, 2);
    return { question: riddle.question, answer, words: draw.shuffle([answer, ...wrong]) };
  }
  // The Kyr written for one settlement's waterside, or none where it has none.
  static lines(region: Region, s: Settlement): string[] {
    const r = this.worker(region, s);
    if (!r) { return []; }
    return this.written({ s: s.id, town: s.name, r, inn: SettlementWriter.standing(region, s, 'innkeeper') },
      this.chalked(region, s));
  }
  // Every settlement's but the reference town's, and the lead to the nearest from it.
  static all(region: Region): string[] {
    return [...ReferenceSettlement.others(region).flatMap(t => this.lines(region, t)), ...this.lead(region)];
  }
  // A lead to the waterside nearest the reference game's first town, where it has one and the country has a waterside
  // (Fun Friday, 24 December): a girl seen rowing in to its landing, and Trader 2 asked where she comes from.
  static lead(region: Region): string[] {
    const home = ReferenceSettlement.of(region), land = RegionGeography.atlas(region).land;
    if (!home || home.cell === undefined) { return []; }
    const near = ReferenceSettlement.others(region).filter(s => this.worker(region, s) && s.cell !== undefined)
      .sort((a, b) => Terrain.distance(land, home.cell!, a.cell!) - Terrain.distance(land, home.cell!, b.cell!))[0];
    const r = near && this.worker(region, near);
    if (!near || !r) { return []; }
    return this.section('lead', { s: near.id, town: near.name, r, t: home.id, home: home.name,
      dealer: `${home.id}_innkeeper` });
  }
  // The template filled for a waterside: its values and its riddle (a spec's fragment writes its own).
  static written(values: { s: string; town: string; r: string; inn: string }, riddle: Chalked): string[] {
    const all = { ...values, question: riddle.question, answer: riddle.answer };
    return [...this.section('boat', all), ...this.section('chalk', all),
      ...riddle.words.flatMap((word, n) => this.section(word === riddle.answer ? 'chalkright' : 'chalkwrong',
        { ...all, word, n: String(n) })), ...this.section('sketch', all)];
  }
  // One group of the template, filled.
  private static section(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.declared(RegionPleasures.template.sections.filter(x => x.group === `ws_${group}`).flatMap(x => x.lines), values,
      'waterside');
  }
}
