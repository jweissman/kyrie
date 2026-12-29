import text from '../../data/generation/town/settlement.kyrt' with { type: 'text' };
import { Manners } from '../manners';
import { KyrTemplates, type KyrSection } from './kyr-template';
import { Draw } from './land/draw';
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
// one sentence. The three manners are the country's draw, none alike: by their ids alone, every world's first innkeeper
// had been stoic, its merchant compassionate and its priest cheerful (OR-12683).
export class RegionShut {
  private static readonly all = KyrTemplates.parse(text);
  static readonly keepers: readonly Keeper[] = ['innkeeper', 'merchant', 'priest'];
  private static readonly said = { generator: 'region-shut', construct: 'Initially' };
  // The country's own: the shops' and the shrines', and every keeper's manner.
  static lines(region: Region, s: Settlement): string[] {
    // The village a life begins in keeps nothing shut: its pages are kept spare (DR-510).
    const manners = this.manners(region, s), kept = ReferenceSettlement.is(region, s) ? [] : this.keepers.slice(1);
    return [...kept.flatMap(k => this.kept(region, s, k)), ...this.keepers.map((k, i) =>
      ModuleSource.asserted(this.said, 'manner', `${s.id}_${k}`, `manner_${manners[i]}`))];
  }
  private static manners(region: Region, s: Settlement): string[] {
    const draw = new Draw(`${RegionKey.town(region, s)}:manners`), left = [...Manners.all];
    return this.keepers.map(() => left.splice(draw.int(left.length), 1)[0]!);
  }
  // The inn's, by the town the company begins in, if it begins in this country. That one's taproom has its fiddle, its
  // cards and its neighbours already (neighbours.kyrt), and one row more had made its menu a page longer: there the
  // shop keeps a second thing instead. The reference game's taproom has none of them, and keeps its own.
  static inn(region: Region, s: Settlement, home?: Settlement): string[] {
    if (ReferenceSettlement.is(region, s)) { return []; }
    if (s !== home) { return this.kept(region, s, 'innkeeper'); }
    const [first] = this.drawn(region, s, 'merchant');
    const second = this.all.sections.find(x => x.group === first?.group && x.option !== first.option);
    return second ? this.written(region, s, 'merchant', { x: second, as: 'second' }) : [];
  }
  private static kept(region: Region, s: Settlement, who: Keeper): string[] {
    return this.drawn(region, s, who).flatMap(x => this.written(region, s, who, { x, as: who }));
  }
  private static drawn(region: Region, s: Settlement, who: Keeper): KyrSection[] {
    const within = SettlementWriter.standing(region, s, who) !== `${s.id}_green`;
    const sections = this.all.sections.filter(x => x.group === `shut_${who}`);
    return KyrTemplates.choose({ ...this.all, sections }, `${RegionKey.of(region)}:${s.id}:shut`,
      within ? { [`${who}in`]: 'yes' } : {});
  }
  private static written(region: Region, s: Settlement, who: Keeper, { x, as }: { x: KyrSection; as: string }) {
    return KyrTemplates.declared(x.lines, { t: s.id, id: `${s.id}_shut_${as}`,
      [`${who}at`]: SettlementWriter.standing(region, s, who) }, 'shut');
  }
}
