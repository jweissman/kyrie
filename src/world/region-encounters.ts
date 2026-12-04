import text from '../../data/generation/town/afoot.kyrt' with { type: 'text' };
import tables from '../../data/generation/tables/encounters.json';
import { Draw } from './land/draw';
import { KyrTemplates } from './kyr-template';
import { RegionKey } from './region-key';
import { ReferenceSettlement } from './reference-settlement';
import { SettlementWriter } from './settlement-writer';
import type { Region, Settlement } from './region-writer';

export interface Encounter { situation: string; day: number; start: number; values: Record<string, string> }

// A rare happening in an inhabited place (the owner, 4 December): a watchman who says a wolf bit him, a pendant that
// swaps a body, a bounty hunter come for an elf. Each day of the first weeks a settlement draws once from the
// settled-encounter table (data/generation/tables/encounters.json) by its own key and the day's, never from one
// stream: the first day that draws a situation, not quiet, is the day it comes, and nothing else comes there after.
// The region's city draws from the city's rows, which hold the inhabited rows and its own. A situation the town
// template (data/generation/town/afoot.kyrt, beside the towns' own goings-on) has no group for yet is drawn as
// nothing: its wanted scenario says what it waits on. Whether the watchman is bitten or lying is keyed by the
// place alone.
export class RegionEncounters {
  static readonly template = KyrTemplates.parse(text);
  static readonly days = 28;
  static readonly watchesADay = 144;
  private static readonly table = tables.settledEncounter.groups;
  private static readonly written = new Set(RegionEncounters.template.sections.map(s => s.group)
    .filter(g => g !== 'afoot'));
  // Which tier of the table a settlement draws from: the city's, for the region's city (its canon's seat, or else its
  // first town but the reference game's), and the inhabited rows for every other.
  static tier(region: Region, s: Settlement): 'city' | 'inhabited' {
    const city = region.settlements.find(x => x.seat)
      ?? region.settlements.find(x => x.size === 'town' && !ReferenceSettlement.is(region, x));
    return city === s ? 'city' : 'inhabited';
  }
  // The situation a settlement draws on a day, or quiet.
  static drawOn(key: string, tier: 'city' | 'inhabited', day: number): string {
    const rows = this.table[tier];
    return new Draw(`${key}:encounter:${day}`).weighted(rows.map(r => [r._key, r.__weight] as const));
  }
  // The settlement's encounter, if one comes in the first weeks and is written.
  static of(region: Region, s: Settlement): Encounter | undefined {
    const key = `${RegionKey.of(region)}:${s.id}`, tier = this.tier(region, s);
    for (let day = 1; day <= this.days; day++) {
      const situation = this.drawOn(key, tier, day);
      if (situation === 'quiet') { continue; }
      if (!this.written.has(situation)) { return undefined; }
      const start = day * this.watchesADay;
      return { situation, day, start, values: this.values(region, s, key, start) };
    }
    return undefined;
  }
  static lines(region: Region, s: Settlement): string[] {
    const e = this.of(region, s);
    return e ? this.write(e.situation, e.values) : [];
  }
  // A situation's lines for the values given: its group's sections whose condition they meet.
  static write(situation: string, values: Record<string, string>): string[] {
    return KyrTemplates.declaredWhere(this.template, situation, values, 'encounter');
  }
  private static values(region: Region, s: Settlement, key: string, start: number): Record<string, string> {
    const bitten = new Draw(`${key}:encounter:truth`).chance(0.5);
    return { s: s.id, town: s.name, start: `${start}`, moon: `${start + 2 * this.watchesADay}`,
      keep: SettlementWriter.standing(region, s, 'innkeeper'), ...bitten ? { bitten: 'yes' } : {} };
  }
}
