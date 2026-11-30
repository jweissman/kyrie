import type { Instrument } from './acceptance';

// The meter as three trees, as the organization is (the owner, 28 November, evening: "maybe most of what's there
// currently falls into 'game'"): Experience, the felt first minutes; Game, the play loop and its engine; World, its
// breadth. Each reads its own parts and pays its own costs, shows its own meter and its own gains; the headline is
// the sum of their thirds. What goes where:
//   Experience  cold play (judged above its baseline), aspect IV (the interface and prose), the Atlas census's
//               strict pass, the cold start's penalty
//   Game        aspect I (play), and the engine: aspects V and VI (language, platform), the layer, cycle, parity and
//               closure ratchets, shown as a line of their own; the experience gate's measures; the continuity census
//   World       aspects II and III, the world gate's verdicts and its ratchets (stranded content, the first dungeon
//               missed, moves without a lead, marks without witnesses), the compound kinds
// A P1 goes to the tree its capability's aspect is in (FeatureMap.placed), and pays there with the slice's count; one
// placed nowhere, to Game.
export type TreeId = 'experience' | 'game' | 'world';
export interface TreeDef { id: TreeId; name: string; aspects: number[]; engine?: number[]; cold?: boolean;
  instruments: string[] }

// The owner's verdict of play, dated (doc/architecture/owner-verdicts.jsonl, the last line read): fun out of ten,
// whether a fifth expedition would be made willingly (the reference game's question), and the owner's words.
export interface Verdict { date: string; fun: number; fifth: boolean; said: string }
export class HealthTrees {
  // The six aspects in their order (I Play … VI Platform), by position.
  static readonly all: readonly TreeDef[] = [
    { id: 'experience', name: 'Experience', aspects: [3], cold: true, instruments: ['atlas'] },
    { id: 'game', name: 'Game', aspects: [0, 4, 5], engine: [4, 5], instruments: ['quality', 'parity'] },
    { id: 'world', name: 'World', aspects: [1, 2], instruments: ['quantity'] },
  ];
  // Each tree's parts, a share of 100 each; the acceptance instruments a tenth of every tree (the owner: "10% for any
  // similar measurements we have already"). Experience reads only experience (the owner, 29 November: "the
  // experience is currently miserable, it's not fun to play yet really at all. And yet we're given 15 points for
  // it?"): the owner's own verdict of play half, cold play two fifths; its aspect's coverage, which says we can test
  // the experience and not that it is good, is no part of it (it stays in the Features section).
  // Coverage is no part of any tree (the owner, 30 November: "Experience and Platform are green and near 100% when both
  // of those things are miserable … why are we getting +20 from the game?"): a pinned capability says we can test a
  // thing, not that it is good, and it stays in the Features section. Game reads how play performs, each measure
  // against BRIEF.md §4's target (three fifths), and the experience gate's bands (two fifths); World, the world
  // gate's bands whole.
  static weights(tree: TreeDef): { owner: number; cold: number; feature: number; performance: number;
    acceptance: number } {
    const none = { owner: 0, cold: 0, feature: 0, performance: 0, acceptance: 0 };
    return tree.cold ? { ...none, owner: 0.5, cold: 0.4, acceptance: 0.1 }
      : tree.id === 'game' ? { ...none, performance: 0.6, acceptance: 0.4 } : { ...none, acceptance: 1 };
  }
  // And the owner's verdict caps it: Experience reads no better than the owner's last word on play, at ten points a
  // point of fun.
  static cap(verdict: Verdict | null | undefined): number { return verdict ? 10 * verdict.fun : 100; }
  static of(aspect: number | undefined): TreeId {
    return this.all.find(t => aspect !== undefined && t.aspects.includes(aspect))?.id ?? 'game';
  }
  static instrument(i: Instrument): TreeId { return this.all.find(t => t.instruments.includes(i.id))?.id ?? 'game'; }
  // Cold play judged above a baseline (the owner, 28 November, evening: "a 7.5/10 should be less than 50% of the way
  // to a perfect score"): only what a round scores past 60 counts, linearly to 100.
  static readonly floor = 60;
  static harsh(total: number): number { return Math.max(0, (total - this.floor) / (100 - this.floor)) * 100; }
}
