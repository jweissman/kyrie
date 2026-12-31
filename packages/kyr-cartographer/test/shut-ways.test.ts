import { describe, expect, it } from 'bun:test';
import { PlanInk, PlanKnown, PlanRelief, PlanTurn, PlanWalked, StructurePlan, type FloorPlan, type Point,
  type Structure } from '../src/index';
import { Doors } from '../src/relief/doors';
import { Sheet } from '../src/relief/sheet';
import { DoorsAndStairs } from '../src/relief/ways';

// Two islands in the sea with a causeway between them, aslant; and a gate from the one of them to a boat-shed beside
// it.
class Islands {
  static readonly unit = 4;
  private static round(cx: number, cy: number, r: number): Point[] {
    return Array.from({ length: 24 },
      (_, i): Point => [cx + r * Math.cos(i * Math.PI / 12), cy + r * Math.sin(i * Math.PI / 12)]);
  }
  static record(state?: 'fallen' | 'locked'): Structure {
    return { id: 'islands', kind: 'temple', principle: 'islands', land: 'shore', theme: 'coral', made: 'built', size: [30, 24],
      rooms: [{ id: 'east', name: 'the east island', was: 'hall', outline: this.round(23, 17, 4) },
        { id: 'west', name: 'the west island', was: 'hall', outline: this.round(6, 6, 4) },
        { id: 'shed', name: 'the shed', was: 'store', outline: [[1, 12], [8, 12], [8, 17], [1, 17]] }],
      ways: [{ id: 'causeway', name: 'the causeway', a: 'west', b: 'east', kind: 'passage', ...state === 'fallen' && { state },
        mouth: [[[9.1, 7.1], [20.7, 14.6], [19.9, 15.9], [8.3, 8.4]]] },
      { id: 'gate', name: 'the gate', a: 'west', b: 'shed', kind: 'gate', ...state === 'locked' && { state },
        mouth: [[[5.5, 9.4], [6.5, 9.4], [6.5, 12.6], [5.5, 12.6]]] },
      { id: 'steps', name: 'the steps', a: 'east', kind: 'passage', mouth: [[[22.5, 20.4], [23.5, 20.4], [23.5, 22.5], [22.5, 22.5]]] }],
      marks: [], fixtures: [] };
  }
  static known(plan: FloorPlan, rooms: readonly string[], stopped: readonly string[]): FloorPlan {
    const all = new Set(['causeway', 'gate', 'steps']);
    return PlanKnown.of(plan, { rooms: new Set(rooms), ways: all, leaving: all, stopped: new Set(stopped) });
  }
  // How much floor there is at a point of the plan; and how high its doors, and what is across its stairs, stand there.
  static at(plan: FloorPlan, [x, y]: Point): { floor: number; high: number } {
    const [left, top, across, down] = PlanRelief.box(plan), { unit } = this;
    const sheet = new Sheet(plan, unit, { left, top, across, down }), on = sheet.brush();
    DoorsAndStairs.of(sheet, on, sheet.brush());
    const s = Math.floor((y - top) * unit) * sheet.wide + Math.floor((x - left) * unit);
    return { floor: Math.round(sheet.open.at[s]!), high: on.paint[s * 4 + 3]! > 0.5 ? on.high[s]! : 0 };
  }
  // How much of a door in a side wall is filled, of ten points from the one jamb to the other.
  static filled(shut?: 'barred'): number {
    const plan = StructurePlan.of(this.record()), sheet = new Sheet(plan, 10, { left: 0, top: 0, across: 4, down: 4 });
    const on = sheet.brush();
    Doors.hang(sheet.stone, { kind: 'door', ...shut && { shut } }, { from: [2, 1], along: [0, 1], through: [1, 0], wide: 1 }, on);
    return Array.from({ length: 10 }, (_, i) => on.paint[((10 + i) * sheet.wide + 20) * 4 + 3]!)
      .filter(a => a > 0.9).length;
  }
}
describe('a way that nobody can go along', () => {
  const middle: Point = [14.5, 11.5], beside: Point = [9.8, 8.45];
  it('is broken off at either end where it has fallen, and whole for whoever knows it is mended', () => {
    const fell = StructurePlan.of(Islands.record('fallen')), whole = StructurePlan.of(Islands.record('fallen'), { whole: true });
    expect(fell.ways.filter(w => w.stopped).map(w => w.id)).toEqual(['causeway', 'causeway']);
    expect([PlanWalked.wrong(fell), PlanWalked.wrong(whole)]).toEqual([[], []]);
    expect([Islands.at(fell, middle).floor, Islands.at(fell, beside).floor]).toEqual([0, 1]);
    expect(Islands.at(whole, middle).floor).toBe(1);
  });
  it('is the same turned on its side, and by whichever of its rooms is known', () => {
    const plan = StructurePlan.of(Islands.record());
    for (const rooms of [['west'], ['east']]) {
      expect(Islands.at(Islands.known(plan, rooms, ['causeway']), middle).floor).toBe(0);
    }
    expect(PlanWalked.wrong(PlanTurn.of(Islands.known(plan, ['west', 'east'], ['causeway'])))).toEqual([]);
  });
  it('has its door across it where it is shut, and turned back where it is not', () => {
    const at: Point = [6.2, 11];
    expect(Islands.at(StructurePlan.of(Islands.record('locked')), at).high).toBeGreaterThan(0);
    expect(Islands.at(StructurePlan.of(Islands.record()), at)).toEqual({ floor: 1, high: 0 });
  });
  it('is filled from wall to wall by a shut door in a side wall, and not by an open one', () => {
    expect([Islands.filled('barred'), Islands.filled() < 6]).toEqual([10, true]);
  });
  it('is seen to be shut where it is a way off the floor', () => {
    const plan = StructurePlan.of(Islands.record()), barred: FloorPlan = { ...plan,
      leaving: plan.leaving.map(l => ({ ...l, shut: 'barred' })) };
    // Where the two beams cross, a little way down the steps.
    const at: Point = [23, 21.9];
    expect([Islands.at(plan, at).high, Islands.at(barred, at).high > 0]).toEqual([0, true]);
  });
  it('gives away no room that is not known by how the sea is drawn about the others', () => {
    const { near } = Islands.known(StructurePlan.of(Islands.record()), ['west'], []).shapes!;
    // Half the way from the west island to the shed.
    expect(near).toBeWithin(1, 1.6);
  });
});
describe('the names on a small page', () => {
  it('are that of where one is first, then those a step away, and the rest where there is room', () => {
    const plan = StructurePlan.of(Islands.record()), names = { west: 'the west', east: 'the east', shed: 'the shed' };
    const named = PlanInk.marks(plan, { names, here: 'shed', near: true }).names;
    expect(named.map(n => n.id)).toEqual(['shed', 'west', 'east']);
    const tight = PlanInk.marks(plan, { names, here: 'shed', near: true, size: 90 }).names;
    expect(tight.map(n => n.id)).not.toContain('east');
  });
  it('lie each on the floor of its own place and clear of the others, in a building of rings', async () => {
    const plan = StructurePlan.of(await Bun.file(`${import.meta.dir}/structures/grove.json`).json() as Structure);
    const { names } = PlanInk.marks(plan, { names: { r0: 'the old tree', r1: 'the short grass', r2: 'the yews' } });
    const { unit } = PlanInk, inside = names.filter(n => n.inside);
    expect(inside.length).toBeGreaterThan(1);
    for (const { id, at, size, lines } of inside) {
      const [x, y] = [at[0] / unit, (at[1] + ((lines.length - 1) * 1.04 - 1) * size / 2) / unit].map(Math.floor);
      expect(plan.rooms.find(r => r.id === id)!.squares).toContain(y! * plan.width + x!);
    }
    const apart = inside.flatMap((a, i) => inside.slice(i + 1)
      .map(b => Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1])));
    expect(apart.every(far => far >= inside[0]!.size)).toBe(true);
  });
  it('and the mark for the north keep off the walls', () => {
    const plan = StructurePlan.of(Islands.record()), within = [-200, -200, 1000, 900] as const;
    // Asked for on the wall over the middle of the west island.
    const [x, y, across] = plan.rooms.find(r => r.id === 'west')!.at, { unit } = PlanInk;
    const { north } = PlanInk.marks(plan, { within, north: [(x + across / 2) * unit, (y - 1) * unit, 32, 16] });
    expect(north![1] + 16).toBeLessThanOrEqual((y - 1.45) * unit + 0.01);
  });
});
