import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { PlanChecks, PlanRelief, PlanWalked, StructurePlan, StructureWalked, type Structure } from 'kyr-cartographer';
import { Structures } from '../src/topology/structures';
import { PlanWarm } from '../web/reader/plans/plan-warm';

// Buildings of every kind there is a drawing for (DR-665, OR-13976): eleven kept from the first trial of them, each
// made by a rule of its own, an abbey stood up (OR-13878), and those the world has.
class Kept {
  private static readonly at = new URL('../packages/kyr-cartographer/test/structures/', import.meta.url);
  static all(): Structure[] {
    return [...readdirSync(this.at).sort().map(f => JSON.parse(readFileSync(new URL(f, this.at), 'utf8')) as Structure),
      ...Structures.all()];
  }
}
describe('a building of any outline', () => {
  for (const record of Kept.all()) {
    it(`is drawn as it can be walked: ${record.id}`, () => {
      const plan = StructurePlan.of(record), unit = 5, { rgba, wide, box } = new PlanRelief(plan, unit).picture();
      expect([StructureWalked.wrong(record), PlanWalked.wrong(plan), PlanChecks.wrong(plan)]).toEqual([[], [], []]);
      // Every square of its rooms is on the picture.
      const bare = plan.rooms.flatMap(r => r.squares).filter(s => {
        const [x, y] = [s % plan.width + 0.5 - box[0], Math.floor(s / plan.width) + 0.5 - box[1]];
        return rgba[(Math.floor(y * unit) * wide + Math.floor(x * unit)) * 4 + 3]! < 128;
      });
      expect(bare).toEqual([]);
    });
  }
  it('is learnt by the page\'s painter on two rooms of its own, which can be painted', () => {
    for (let i = 0; i < PlanWarm.times; i++) { expect(PlanWarm.paint(i).rgba.some(v => v > 0)).toBe(true); }
    for (const house of [true, false]) {
      expect(PlanWalked.wrong(StructurePlan.of(PlanWarm.record(house)))).toEqual([]);
    }
  });
  it('is in as many stones, and on as many lands, as the trial had', () => {
    const all = Kept.all();
    expect(new Set(all.map(r => r.theme)).size).toBeGreaterThanOrEqual(11);
    expect(new Set(all.map(r => r.land)).size).toBeGreaterThanOrEqual(5);
  });
});
