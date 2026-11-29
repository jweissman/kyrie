import tables from '../../data/origins/tables.json';
import text from '../../data/origins/debt/chain.kyrt' with { type: 'text' };
import { KyrTemplates } from './kyr-template';
import { Draw } from './land/draw';
import { RegionKey } from './region-key';
import { RegionGeography } from './region-geography';
import { Terrain } from './land/terrain';
import { SettlementWriter } from './settlement-writer';
import type { Region, Settlement } from './region-writer';

export type DebtShape = 'salvage' | 'carry' | 'recover';
export interface Drawn { shape: DebtShape; lines: string; values: Record<string, string>;
  imports: Record<string, [string, string]> }

// The debt's chain, drawn from the country (the difference census's second proposal: the debt's warrior had held the
// same three aims in every world). By the country's key, one of three shapes, each a whole chain an hour can finish:
//   salvage  the inn's word of the old places round about, and what is in them sold (as it had been everywhere);
//   carry    the creditor's own trade sets the work: a load carried to the merchant of the nearest other town, and
//            what that merchant owes the creditor carried back, and the debt is square;
//   recover  the lost thing sets where it went: what went into the river at the ford fished out downstream and sold
//            at the nearest other town, to be claimed (a word, or a finder's fee) and carried home to the creditor.
// The lines go into the debt's module (data/origins/debt/origin.kyr's {out}); each shape's Kyr is the author's, in
// data/origins/debt/chain.kyrt (OR-2560).
export class DebtShapes {
  static readonly template = KyrTemplates.parse(text);
  static of(region: Region, s: Settlement, salvage: string): Drawn {
    const other = this.other(region, s);
    const shapes: DebtShape[] = [...salvage ? ['salvage' as const] : [], ...other ? ['carry' as const, 'recover' as const] : []];
    const fixed = shapes.find(x => x === region.chain);
    const shape = fixed ?? (shapes.length ? new Draw(`${RegionKey.of(region)}:debt-chain`).pick(shapes) : 'salvage');
    if (shape === 'salvage' || !other) { return { shape: 'salvage', lines: this.written('work') + salvage, values: {}, imports: {} }; }
    const values = { othertown: other.name, carried: (tables.lost as Record<string, string>)[s.trade]
      ?.replace(/^a (cart|cartload|raft|load|bale) of/, 'a sack of') ?? 'a sealed sack of goods' };
    const imports: Record<string, [string, string]> = { other: [`region.${other.id}_merchant`, 'group'],
      otherplace: [`region.${SettlementWriter.standing(region, other, 'merchant')}`, 'place'] };
    return { shape, lines: this.written(shape), values, imports };
  }
  // The nearest other town that has a merchant: where a load goes, or what was lost turns up.
  static other(region: Region, s: Settlement): Settlement | undefined {
    const land = RegionGeography.atlas(region).land;
    return region.settlements.filter(x => x !== s && x.cell !== undefined && s.cell !== undefined && x.merchant)
      .sort((a, b) => Terrain.distance(land, s.cell!, a.cell!) - Terrain.distance(land, s.cell!, b.cell!))[0];
  }
  // A group of the chain's template, its names the origin template's own: the salvage's first word (ask at the inn
  // what is out in the country round), its aims over the old places (see Origins.chain), the carry or the recovery.
  static written(group: string, values: Record<string, string> = {}): string {
    return KyrTemplates.written(this.template, group, values);
  }
}
