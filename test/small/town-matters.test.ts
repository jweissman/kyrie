import { describe, expect, it } from 'bun:test';
import { RowDepth } from '../../src/frame/row-depth';
import traffic from '../../data/generation/scenes/traffic.json';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { RegionNews } from '../../src/world/region-news';
import { TownMatters } from '../../src/world/town-matters';
import { ModuleSource } from '../../src/world/kyr-values';
import { SettlementWriter } from '../../src/world/settlement-writer';
import { VillageFolk } from '../../src/world/village-folk';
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
  // "Ask what the matter is" was read as the answer to something missed: no page had said that anything was (OR-12770).
  const questions = (lines: string[]) => [...ModuleSource.text(lines).join('\n').matchAll(/_matter with \w+ "([^"]*)/g)]
    .map(l => l[1]!.replace(/\{\w+\}/, 'Marian'));
  it('is asked by a question that supposes nothing, and names the town on its row', () => {
    for (const { r, s } of others.slice(0, 6)) {
      const asked = questions(SettlementWriter.lines(s, r.settlements.indexOf(s), r));
      expect(asked).toEqual(Array.from({ length: 3 }, () => `Ask Marian how things are in ${s.name}`));
      const row = RowDepth.intent(asked[0]!), named = `Ask how things are in ${s.name}`;
      expect(row).toBe(RowDepth.wide(named) ? 'Ask how things are' : named);
    }
  });
  // Little is the matter where a life begins (the owner, 26 November), and its keepers have three questions at most: in
  // that one's place is who would come along (DR-510, OR-13291).
  it('is not asked in the village a life begins in, whose four keepers are asked who would come along', () => {
    const villages = countries.filter(r => ReferenceSettlement.of(r)).map(r => ({ r, s: r.settlements[0]! }));
    expect(villages.length).toBeGreaterThan(6);
    for (const { r, s } of villages) {
      expect(questions([...SettlementWriter.lines(s, 0, r), ...VillageFolk.lines(r, s)]))
        .toEqual(Array.from({ length: 4 }, () => 'Ask Marian who would come along'));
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
