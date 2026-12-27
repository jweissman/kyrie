import text from '../../data/generation/town/settlement.kyrt' with { type: 'text' };
import { Manners } from '../manners';
import { KyrTemplates } from './kyr-template';
import { ModuleSource } from './kyr-values';
import { ReferenceSettlement } from './reference-settlement';
import { RegionKey } from './region-key';
import type { Region, Settlement } from './region-writer';
import { SettlementWriter } from './settlement-writer';

type Keeper = 'innkeeper' | 'merchant' | 'priest';
// What a town's innkeeper, merchant and priest keep shut, a thing each, where they stand by day (OR-12680): written in
// data/generation/town/settlement.kyrt (its shut_ groups), and drawn by the town's own key. One whose room the town has
// not got stands on its green, and has there only a thing that could be ({role}in). Each has the manner they are heard
// in (Manners), said as a fact, since whoever finds it forced answers by it (roles.kyr): with none, all three had said
// one sentence.
export class RegionShut {
  private static readonly all = KyrTemplates.parse(text);
  static readonly keepers: readonly Keeper[] = ['innkeeper', 'merchant', 'priest'];
  private static readonly said = { generator: 'region-shut', construct: 'Initially' };
  // The country's own: the shops' and the shrines', and every keeper's manner.
  static lines(region: Region, s: Settlement): string[] {
    return [...this.keepers.slice(1).flatMap(k => this.kept(region, s, k)), ...this.keepers.map(k => `${s.id}_${k}`)
      .map(id => ModuleSource.asserted(this.said, 'manner', id, `manner_${Manners.drawn(id)}`))];
  }
  // The inns', but for the one of the town the company begins in: that taproom has its fiddle, its cards and its
  // neighbours already (neighbours.kyrt), and one row more had made its menu a page longer. The reference game's has
  // room.
  static inns(region: Region, home?: Settlement): string[] {
    return region.settlements.filter(s => s !== home || ReferenceSettlement.is(region, s))
      .flatMap(s => this.kept(region, s, 'innkeeper'));
  }
  private static kept(region: Region, s: Settlement, who: Keeper): string[] {
    const room = SettlementWriter.standing(region, s, who), values: Record<string, string> = { t: s.id, [`${who}at`]: room,
      ...room === `${s.id}_green` ? {} : { [`${who}in`]: 'yes' } };
    const template = { ...this.all, sections: this.all.sections.filter(x => x.group === `shut_${who}`) };
    return KyrTemplates.choose(template, `${RegionKey.of(region)}:${s.id}:shut`, values)
      .flatMap(x => KyrTemplates.declared(x.lines, values, 'shut'));
  }
}
