import { describe, expect, it } from 'bun:test';
import traffic from '../../data/generation/scenes/traffic.json';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { RegionNews } from '../../src/world/region-news';
import { TownMatters } from '../../src/world/town-matters';
import { ModuleSource } from '../../src/world/kyr-values';
import { SettlementWriter } from '../../src/world/settlement-writer';
import { WorldAssembler } from '../../src/world/world-assembler';

// What the matter is in a town, by what the town is (CO-03): every town but a country's first had said it had a lodger
// upstairs and something under it, and had neither. Properties of a pool of drawn countries, none started.
const countries = Array.from({ length: 12 }, (_, i) => WorldAssembler.region(`matter${i}`, [0, 0]));
const others = countries.flatMap(r => r.settlements.slice(1).map(s => ({ r, s, own: RegionNews.own(r, s) })));

describe('what the matter is in a town', () => {
  it('is something of a place of its kind, that its own people would say, and the roads tell too', () => {
    const told = new Set(Object.values(traffic.gossip).flat());
    for (const { own } of others) {
      expect(Object.values(own).filter(l => !told.has(l))).toEqual([]);
      expect(Object.values(own).join(' ')).not.toMatch(RegionNews.abroad);
    }
  });
  it('is not the same three things from town to town', () => {
    const count = new Map<string, number>();
    for (const { r, own } of others) {
      expect(new Set(Object.values(own)).size).toBe(3);
      for (const line of Object.values(own)) { count.set(line, (count.get(line) ?? 0) + 1); }
      // None told in two of a country's towns, unless more of them are of one kind than there is news of it.
      const lines = r.settlements.slice(1).flatMap(t => Object.values(RegionNews.own(r, t)));
      for (const line of Object.values(own)) { expect(lines.filter(l => l === line).length).toBeLessThanOrEqual(2); }
    }
    // Three are told in each town: none is more than one in nine of all that are.
    expect(Math.max(...count.values())).toBeLessThan(others.length / 3);
  });
  it('is asked of a lodger or of what is under the town only where there may be either', () => {
    for (const r of countries.slice(0, 4)) {
      r.settlements.forEach((s, i) => {
        if (ReferenceSettlement.is(r, s)) { return; }
        const kyr = ModuleSource.text(SettlementWriter.lines(s, i, r)).join('\n');
        expect([s.id, /under the town/.test(kyr)]).toEqual([s.id, !i]);
      });
    }
  });
  it('is said in a sentence, who says it, and the rest', () => {
    const [keeper, merchant, priest] = TownMatters.lines({ id: 's2', name: 'Ley' } as Parameters<typeof TownMatters.lines>[0],
      { innkeeper: 'The ferry is late. Took four of them.', merchant: 'Is it dear?', priest: 'A seam ran out.' })
      .map(l => ModuleSource.text([l]).join('\n'));
    expect(keeper).toContain('"\'The ferry is late,\' says {s2_innkeeper}. \'Took four of them.\'"');
    expect(merchant).toContain('"\'Is it dear?\' says {s2_merchant}."');
    expect(priest).toContain('"\'A seam ran out,\' says {s2_priest}."');
  });
});
