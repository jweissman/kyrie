import { describe, expect, it } from 'bun:test';
import { Ground, Sockets, type Socket,
  PlanChecks, PlanKnown, PlanRelief, PlanTurn, PlanWalked, StructurePlan, type Box, type FloorPlan, type Known,
  type Picture,
  type Point, type Side, type Structure } from '../src/index';

// A hall in the woods with a pit in the middle of its floor, a store beside it, and its west wall broken through.
class Lodge {
  static readonly unit = 6;
  static box(x: number, y: number, w: number, h: number): Point[] {
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  }
  static readonly record: Structure = { id: 'lodge', kind: 'lodge', principle: 'a ring', land: 'forest', theme: 'manor',
    made: 'built', size: [20, 15], rooms: [
      { id: 'hall', name: 'the hall', was: 'hall', outline: this.box(4, 3, 8, 8), hole: this.box(7, 6, 2, 2) },
      { id: 'store', name: 'the store', was: 'store', outline: this.box(13, 3, 4, 6) }],
    ways: [{ id: 'door', name: 'the door', a: 'hall', b: 'store', kind: 'door', mouth: [this.box(11.5, 5, 2, 1)] },
      { id: 'front', name: 'the front door', a: 'hall', kind: 'door', mouth: [this.box(5, 10.5, 2, 2)] }],
    marks: [{ lies: 'carpet', at: this.box(9, 4, 2, 5) }], breaches: [this.box(3, 4, 2, 2)],
    fixtures: [{ kind: 'barrel', room: 'store', at: [15, 4, 1, 1], facing: 1 }, { kind: 'tree', at: [15, 11, 2, 2], facing: 1 }] };
  static readonly plan = StructurePlan.of(this.record);
  // A number as near as a turn keeps it.
  static near(this: void, _: string, value: unknown): unknown {
    return typeof value === 'number' ? Math.round(value * 100) / 100 : value;
  }
  static known(rooms: readonly string[]): FloorPlan {
    const known: Known = { rooms: new Set(rooms), ways: new Set(['door', 'front']), leaving: new Set(['front']) };
    return PlanKnown.of(this.plan, known);
  }
  static painted(plan: FloorPlan): Picture { return new PlanRelief(plan, this.unit).picture(); }
  static part(plan: FloorPlan, box: Box): Picture { return new PlanRelief(plan, this.unit, { part: box }).picture(); }
  // How much a part of a painting is otherwise than the whole is there, of 255.
  static off(all: Picture, { rgba, wide, box }: Picture): number {
    const u = this.unit, [left, top] = [(box[0] - all.box[0]) * u, (box[1] - all.box[1]) * u];
    return rgba.reduce((most, own, n) => {
      const [i, j] = [Math.floor(n / 4) % wide + left, Math.floor(n / 4 / wide) + top];
      return Math.max(most, Math.abs(own - all.rgba[(j * all.wide + i) * 4 + n % 4]!));
    }, 0);
  }
  // Red, green, blue and how solid, at a point of the plan.
  static at({ rgba, wide, box }: Picture, [x, y]: Point): number[] {
    const [i, j] = [Math.floor((x - box[0]) * this.unit), Math.floor((y - box[1]) * this.unit)];
    return [...rgba.subarray((j * wide + i) * 4, (j * wide + i) * 4 + 4)];
  }
}
describe('a floor of a building told as a record', () => {
  const { plan } = Lodge, whole = Lodge.painted(plan);
  it('has the record\'s rooms, and its ways where it opens them, by the names of whoever asks', () => {
    expect([PlanChecks.wrong(plan), PlanWalked.wrong(plan)]).toEqual([[], []]);
    expect([plan.ways.map(w => [w.id, w.a, w.b]), plan.leaving.map(l => [l.id, l.room, l.goes, l.side])])
      .toEqual([[['door', 'hall', 'store']], [['front', 'hall', 'out', 1]]]);
    const named = StructurePlan.of(Lodge.record, { rooms: new Map([['hall', 'e1']]), ways: new Map([['door', 'e2']]) });
    expect([named.rooms.map(r => r.id), named.ways.map(w => [w.id, w.a])]).toEqual([['e1', 'store'], [['e2', 'e1']]]);
  });
  it('is no floor where something is cut out of a room, and no wall where an event broke through it', () => {
    expect([[7, 6], [8, 7], [6, 6]].map(([x, y]) => plan.floor[y! * plan.width + x!] !== '')).toEqual([false, false, true]);
    // The broken wall is as low as the floor it is by; the same wall whole is not.
    const sound = Lodge.painted(StructurePlan.of({ ...Lodge.record, breaches: [] }));
    expect(Lodge.at(whole, [3.7, 5])).not.toEqual(Lodge.at(sound, [3.7, 5]));
  });
  it('has boards and paper where a house is lived in, and flags and limewash where the work is done', () => {
    const [hall, store] = ([[10.5, 9.7], [14.4, 7.4]] as const).map(at => Lodge.at(whole, at)),
      [paper, lime] = ([[8, 2.4], [15, 2.4]] as const).map(at => Lodge.at(whole, at));
    expect(hall![0]! / hall![2]!).toBeGreaterThan(1.3 * store![0]! / store![2]!);
    expect(paper![0]! / paper![1]!).toBeGreaterThan(1.3 * lime![0]! / lime![1]!);
  });
  it('has windows in the walls of its rooms that are on the open air, and in no other', () => {
    const { windows } = plan.shapes!;
    // The store has none, nor the hall where the store is, or its door, or the wall is gone.
    expect(windows!.map(w => `${w.room} ${w.side}`).sort()).toEqual(['hall 1', 'hall 2', 'hall 3', 'hall 3']);
    expect(windows!.filter(w => w.side === 1).every(({ at: [x] }) => x > 7.5)).toBe(true);
    // One in the front wall is lit from within, and is no part of the wall beside it.
    const [x, y] = windows!.find(w => w.side === 1)!.at, [red, , blue] = Lodge.at(whole, [x + 0.25, y + 0.7]);
    expect(red! - blue!).toBeGreaterThan(60);
  });
  it('turned a quarter is the same building', () => {
    const turned = PlanTurn.of(plan);
    expect([PlanChecks.wrong(turned), PlanWalked.wrong(turned)]).toEqual([[], []]);
    expect(turned.shapes!.windows!.map(w => w.side)).toEqual(plan.shapes!.windows!.map(w => (w.side + 1) % 4 as Side));
    expect(turned.fixtures.map(f => f.kind)).toEqual(plan.fixtures.map(f => f.kind));
  });
  it('is itself again after four quarter turns, the open ground among its rooms with the rest', () => {
    const yards = [{ outline: Lodge.box(13, 10, 4, 3), by: ['hall'] }], plan = StructurePlan.of({ ...Lodge.record, yards });
    const once = PlanTurn.of(plan);
    // Fifteen squares down, it is as far from the right after a turn as it was from the top before.
    expect(once.shapes!.yards!.map(y => y.outline)).toEqual([[[5, 13], [5, 17], [2, 17], [2, 13]]]);
    const again = JSON.stringify(PlanTurn.of(PlanTurn.of(PlanTurn.of(once))), Lodge.near);
    expect(JSON.parse(again)).toEqual(JSON.parse(JSON.stringify(plan, Lodge.near)));
  });
  it('known in part has no land drawn where its other rooms may be, but what is seen out of its door', () => {
    const part = Lodge.known(['hall']), dark = Lodge.painted(part);
    expect([part.rooms.map(r => r.id), part.fixtures, PlanWalked.wrong(part)]).toEqual([['hall'], [], []]);
    expect([Lodge.at(dark, [16, 10.5])[3], Lodge.at(whole, [16, 10.5])[3]! > 200]).toEqual([0, true]);
    const [red, green] = Lodge.at(dark, [6, 14.5]);
    expect(green!).toBeGreaterThan(red!);
    // With every room of it known, all of the land is there.
    expect(Lodge.at(Lodge.painted(Lodge.known(['hall', 'store'])), [15.5, 10.5])).toEqual(Lodge.at(whole, [15.5, 10.5]));
  });
});
describe('the painting of such a floor', () => {
  const { plan } = Lodge, whole = Lodge.painted(plan);
  it('is the same painted a part at a time, but for what is out of sight of the part', () => {
    const [x, y] = whole.box, part = Lodge.part(plan, [x + 6, y + 5, 7, 6]), u = Lodge.unit;
    expect([part.wide, part.tall, part.box]).toEqual([7 * u, 6 * u, [x + 6, y + 5, 7, 6]]);
    expect(Lodge.off(whole, part)).toBeLessThan(3);
  });
  it('is so in the middle of a long hall, with fires burning past every edge of the part', () => {
    const fires = Array.from({ length: 28 }, (_, i) => ({ kind: 'brazier' as const, room: 'hall',
      at: [4 + (i % 7) * 8, 4 + Math.floor(i / 7) * 12, 1, 1] as const, facing: 1 as const }));
    const long = StructurePlan.of({ ...Lodge.record, size: [64, 48], ways: [], marks: [], breaches: [], land: 'under', theme: 'dusk',
      rooms: [{ id: 'hall', name: 'the hall', was: 'hall', outline: Lodge.box(2, 2, 60, 44) }], fixtures: fires });
    const all = Lodge.painted(long);
    for (const x of [12, 24, 36]) { expect(Lodge.off(all, Lodge.part(long, [x, 18, 8, 6]))).toBeLessThan(3); }
  });
});

describe('sockets from the scale of a shelf to the scale of a street', () => {
  it('seats both ends of a span and lands the second opening on it from every side', () => {
    for (const side of [0, 1, 2, 3] as const) {
      const a: Socket = { at: [0, 0], side, wide: 2, seat: 0.75 };
      const b: Socket = { at: [7, 3], side: Ground.back(side), wide: 2, seat: 0.25 };
      const { by: [x, y], span } = Sockets.join(a, b, 4);
      expect([x + 7, y + 3]).toEqual([4 * Ground.dx[side], 4 * Ground.dy[side]]);
      const spans: readonly Box[] = [[-0.75, -1, 5, 2], [-1, -0.75, 2, 5], [-4.25, -1, 5, 2], [-1, -4.25, 2, 5]];
      expect(span).toEqual(spans[side]!);
      expect(Sockets.between({ ...b, at: [x + 7, y + 3] }, a)).toEqual(span);
    }
  });
  it('takes the clear width from the uprights and houses a shelf three units into each', () => {
    const a = Sockets.edge([0, 0, 6, 25], 0, 23, 3), b = Sockets.edge([70, 0, 6, 25], 2, 23, 3);
    expect(b.at[0] - a.at[0]).toBe(64);
    expect(Sockets.between(a, b)).toEqual([3, 1, 70, 23]);
    expect(() => Sockets.between(a, { ...b, at: [70, 13] })).toThrow();
    expect(() => Sockets.join(a, b, -1)).toThrow();
    expect(() => Sockets.join(a, a, 2)).toThrow();
    expect(() => Sockets.join(a, { ...b, wide: 24 }, 2)).toThrow();
  });
});
