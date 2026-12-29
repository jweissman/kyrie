import { describe, expect, it } from 'bun:test';
import { DeepPlans } from '../../src/world/deep/deep-plan';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { DeepSites } from '../../src/world/deep/deep-sites';
import { ModuleSource } from '../../src/world/kyr-values';
import type { Region, Site } from '../../src/world/region-writer';
import { TownTally } from '../../src/world/town-tally';

// A deep is a plan before it is text, and the town reads the plan (DR-403, OR-11186). The board and the priest had each
// learned who lives below by matching patterns in the lines written; the plan holds everyone those lines hold, and the
// lines are its proof here. Generator functions; no world assembled.
const site: Site = { id: 'w', kind: 'deep', name: 'the old place under the beeches', hours: 0 };
const values = { w: 'w', name: site.name, old: 'Lapisoratio', oldup: 'LAPISORATIO', land: 't', x: '1', y: '8',
  kingdom: 'Aergodrice', kingdomup: 'AERGODRICE', kingdomkind: 'none', fallen: 'none', fate: 'They went down.',
  town: 't', townname: 'Windworth', keeper: 't_innkeeper', priest: 't_priest', merchant: 't_merchant', holy: 't_shrine',
  where: 'under the old woods above Windworth', keeperat: 't_taproom' };
describe('a deep\'s plan', () => {
  it('has everyone its lines have, by name, kind, number, rank and room, and nobody else', () => {
    let bands = 0;
    for (const art of DeepPurposes.order) {
      for (let n = 0; n < 6; n++) {
        const region = { name: `plan${n}`, key: `plan${n}`, sites: [] } as unknown as Region;
        const at = { purpose: DeepPurposes.of(art)!, wooded: n % 3 > 0 }, plan = DeepSites.plan(region, site, at);
        const lines = ModuleSource.text(DeepSites.lines(region, site, { ...at, values, rivals: false, plan }));
        const written = lines.flatMap(l => {
          const m = /^\s*Person (\S+) "([^"]+)" at (\S+) \{/.exec(l);
          return m ? [[m[1], m[2], m[3], Number(/ Level (\d+)\./.exec(l)![1]),
            Number(/ Numbers (\d+)\./.exec(l)?.[1] ?? 1), / Species ([\w/]+)\./.exec(l)?.[1]]] : [];
        });
        expect(plan.bands.map(b => [b.id, b.name, b.room, b.rank, b.count, b.species] as unknown)).toEqual(written);
        // Each on the level its room is on, or whose workings it waits beyond.
        for (const b of plan.bands) {
          const level = plan.layout.levels[b.level]!;
          expect(b.beyond ? b.room === `${level.id}_beyond` : level.rooms.some(r => r.id === b.room)).toBe(true);
        }
        bands += written.length;
      }
    }
    expect(bands).toBeGreaterThan(400);
  });
  // Placement's rule (test/placed-told), of every deep and not one country's: a lurker beside bats that only slink off
  // had been told by nothing (OR-11175's worlds drew one in a1).
  it('has nobody in a room who lies in wait or falls on whoever comes in, but is told of from the next', () => {
    let second = 0;
    for (const art of DeepPurposes.order) {
      for (let n = 0; n < 12; n++) {
        const region = { name: `told${n}`, key: `told${n}`, sites: [] } as unknown as Region;
        const at = { purpose: DeepPurposes.of(art)!, wooded: true }, plan = DeepSites.plan(region, site, at);
        const text = ModuleSource.text(DeepSites.lines(region, site, { ...at, values, rivals: false, plan })).join('\n');
        const met = plan.content.flatMap(c => c.dwellers ? [c.dwellers] : []);
        for (const d of met.flatMap(x => x.beside ? [x, x.beside] : [x])) {
          if (!['ambush', 'savage'].includes(d.group.temperament)) { continue; }
          expect([d.id, new RegExp(`Observe ${d.id}_(seen|heard)_|gives\\(${d.id}, `).test(text)]).toEqual([d.id, true]);
          second += d.id.endsWith('_beside') ? 1 : 0;
        }
      }
    }
    expect(second).toBeGreaterThan(5);
  });
  // OR-11180: said where each is placed, by the depth of its level, to the town that keeps a tally of it and no other.
  it('says of each of them what it is worth to the town that keeps a tally of it', () => {
    const region = { name: 'plan1', key: 'plan1', sites: [] } as unknown as Region;
    const at = { purpose: DeepPurposes.of('bone')!, wooded: true }, plan = DeepSites.plan(region, site, at);
    const worth = (kept: { tally?: { town: string; fee: (level: number) => number } }) => ModuleSource.text(
      DeepSites.lines(region, site, { ...at, values, rivals: false, plan, ...kept })).filter(l => l.includes('_worth('));
    expect(worth({ tally: { town: 't', fee: l => TownTally.fee(l) } }).map(l => l.trim())).toEqual(plan.bands.map(b =>
      `Initially Set t_worth(${b.id}) to ${[2, 5, 10, 20][Math.min(b.level, 3)]}.`));
    expect(new Set(plan.bands.map(b => b.level)).size).toBeGreaterThan(3);
    expect(worth({})).toEqual([]);
  });
  it('is made without a line written, its levels with what they were for, their landmark and their gate', () => {
    const region = { name: 'plan0', key: 'plan0', sites: [] } as unknown as Region;
    const { layout, bands } = DeepSites.plan(region, site, { purpose: DeepPurposes.of('bone')!, wooded: true });
    expect(layout.levels.filter(l => !l.purpose || !l.landmark.seen || !l.gate)).toEqual([]);
    expect(DeepPlans.kept(layout).id).toBe('w_keeper');
    // The board ranks a band by its own level, then by how many they are.
    const keeper = bands.find(b => b.id === 'w_keeper')!;
    expect(TownTally.bands({ bands: [keeper] })[0]).toMatchObject({ id: 'w_keeper', rank: keeper.rank * 10 + 1 });
  });
});
