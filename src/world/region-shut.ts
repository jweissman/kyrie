import text from '../../data/generation/town/settlement.kyrt' with { type: 'text' };
import { Manners } from '../manners';
import { KyrTemplates } from './kyr-template';
import { ModuleSource } from './kyr-values';
import { RegionKey } from './region-key';
import type { Region, Settlement } from './region-writer';
import { SettlementWriter } from './settlement-writer';

// What a town's innkeeper, merchant and priest keep shut, a thing each, where they stand by day (OR-12680): written in
// data/generation/town/settlement.kyrt (its shut_ groups), and drawn by the town's own key. One whose room the town has
// not got stands on its green, and has there only a thing that could be ({role}in). Each has the manner they are heard
// in (Manners), said as a fact, since whoever finds it forced answers by it (roles.kyr): with none, all three had said
// one sentence.
export class RegionShut {
  private static readonly all = KyrTemplates.parse(text);
  static readonly template = { ...this.all, sections: this.all.sections.filter(s => s.group.startsWith('shut_')) };
  static readonly keepers = ['innkeeper', 'merchant', 'priest'] as const;
  private static readonly said = { generator: 'region-shut', construct: 'Initially' };
  static lines(region: Region, s: Settlement): string[] {
    const at = this.keepers.map(k => [k, SettlementWriter.standing(region, s, k)] as const);
    const values: Record<string, string> = { t: s.id, ...Object.fromEntries(at.flatMap(([k, room]) =>
      [[`${k}at`, room], ...room === `${s.id}_green` ? [] : [[`${k}in`, 'yes']]])) };
    return [...KyrTemplates.choose(this.template, `${RegionKey.of(region)}:${s.id}:shut`, values)
      .flatMap(x => KyrTemplates.declared(x.lines, values, 'shut')),
    ...this.keepers.map(k => `${s.id}_${k}`).map(id => ModuleSource.asserted(this.said, 'manner', id,
      `manner_${Manners.drawn(id)}`))];
  }
}
