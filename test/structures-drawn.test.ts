import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { PlanChecks, PlanRelief, PlanWalked, StructurePlan, StructureWalked,
  StructureStood, type Structure, type StructureThing } from 'kyr-cartographer';
import stands from '../data/generation/stands.json';
import { StoodPlaces, type StandTable } from '../src/topology/stood-places';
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

describe('the fittings of a great place', () => {
  const roles = StoodPlaces.roles(stands as unknown as StandTable, 'abbey');
  // Give each room its usual size and one way in. With several ways or a stair there can be less room to furnish.
  const room = (id: string) => {
    const record = StructureStood.of({ id, kind: 'abbey', land: 'under', theme: 'manor', principle: 'one room',
      seed: 4, rooms: [{ id, ...roles[id]! }], ways: [], gate: 'gate' })!;
    return StructurePlan.of(record);
  };
  it('tells the work of each room by the tools drawn in it', () => {
    const equipment: Record<string, StructureThing[]> = {
      mill: ['millstone', 'sacks'], stable: ['manger', 'hay', 'trough'], dovecote: ['nestboxes'], millyard: ['handcart'],
      pits: ['sawbench', 'logs'], forge: ['bellows', 'grindstone'], armoury: ['shields'], lists: ['quintain'],
      well: ['well'], kitchen: ['breadoven', 'kneadingboard'], infirmary: ['washstand'], herbs: ['skep', 'herbbed'],
      stillroom: ['dryingrack', 'alembic', 'phials'], scriptorium: ['lectern', 'writingdesk'], archive: ['scrollrack'],
      press: ['printingpress'], observatory: ['telescope'], instruments: ['orrery'], shrine: ['font'],
      vestry: ['vestments'], garden: ['sundial'],
    };
    for (const [id, wanted] of Object.entries(equipment)) {
      const plan = room(id);
      expect(PlanChecks.wrong(plan)).toEqual([]);
      const unit = 8, { things, sheet: { from, wide } } = new PlanRelief(plan, unit);
      for (const kind of wanted) {
        const piece = plan.fixtures.find(f => f.room === id && f.kind === kind);
        expect(piece, `${id} has a ${kind}`).toBeDefined();
        expect(piece!.of).toBeUndefined();
        const [x, y, w, h] = piece!.at;
        const first = ((y - from.top) * wide + x - from.left) * unit;
        const painted = Array.from({ length: h * unit }, (_, row) => first + row * wide)
          .some(at => things.high.subarray(at, at + w * unit).some(v => v > 0));
        expect(painted, kind).toBe(true);
      }
    }
  });
  it('fits the telescope and orrery around the stair between them', () => {
    const a = 'instruments', b = 'observatory';
    const record = StructureStood.of({ id: 'tower', kind: 'academy', land: 'snow', theme: 'manor', principle: 'tower',
      seed: 4, rooms: [{ id: a, ...roles[a]! }, { id: b, ...roles[b]!, floor: 1 }],
      ways: [{ id: 'stair', a, b, name: 'the stair' }], gate: 'gate' })!;
    for (const [floor, kind] of ['orrery', 'telescope'].entries()) {
      const plan = StructurePlan.of(record, { floor });
      expect(PlanChecks.wrong(plan)).toEqual([]);
      const [x, y, w, h] = plan.fixtures.find(f => f.kind === kind)!.at;
      const [l, t, across, down] = plan.leaving.find(s => s.inside)!.at;
      expect(x + w <= l || y + h <= t || x >= l + across || y >= t + down).toBe(true);
    }
  });
});
