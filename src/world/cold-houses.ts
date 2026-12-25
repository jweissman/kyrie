import text from '../../data/generation/town/settlement.kyrt' with { type: 'text' };
import { KyrTemplates } from './kyr-template';
import { RegionKey } from './region-key';
import { SettlementWriter } from './settlement-writer';
import { TownNatures } from './town-natures';
import type { Region, Settlement } from './region-writer';

// Who in a town will not deal with a company for what it is (OR-11386; the owner, 25 December: that who a character is
// "make a difference in the world"): whoever keeps its inn or its shop, by the nature they are drawn (TownNatures), as
// data/generation/town/settlement.kyrt has it.
export class ColdHouses {
  private static readonly template = KyrTemplates.parse(text);
  static lines(region: Region, s: Settlement): string[] {
    return (['innkeeper', 'merchant'] as const).flatMap(role => {
      const k = `${s.id}_${role}`, { nature } = TownNatures.of(`${RegionKey.of(region)}:${k}:nature`, role);
      return this.write(role, nature, { k, room: SettlementWriter.standing(region, s, role) });
    });
  }
  // One keeper's, by their nature: nothing, where the template has no row for it.
  static write(role: string, nature: string, at: { k: string; room: string }): string[] {
    const row = this.template.sections.find(x => x.group === `cold_${role}` && x.option === nature);
    if (!row) { return []; }
    const values = { ...at, for: row.said.find(l => l.startsWith('for: '))!.slice(5) };
    return [...KyrTemplates.declared(row.lines, values, 'cold houses'),
      ...KyrTemplates.group(this.template, 'cold_sours', values, 'cold houses')];
  }
}
