import { describe, expect, it } from 'bun:test';
import { FloorPlanner, harbour, PlanStops, PlanTurn, Reach, Runs, StructurePlan, StructureWalked,
  type Point, type Structure } from '../src/index';
import { Barge } from '../src/relief/barge';
import { BathHouse } from './use-book';
import { Floors } from './floors';

// A cistern: one room with a pier in it, a pool with planks over it from side to side, a low bench and a pillar.
class Cistern {
  static box(x: number, y: number, w: number, h: number): Point[] {
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  }
  static readonly record: Structure = { id: 'cistern', kind: 'cistern', principle: 'one room', land: 'under', theme: 'mossed',
    made: 'built', size: [24, 14], ways: [{ id: 'out', name: 'the way out', a: 'room', kind: 'gate', mouth: [this.box(3, 11.9, 2, 1)] }],
    rooms: [{ id: 'room', name: 'the cistern', was: 'plunge', outline: this.box(2, 2, 20, 10), piers: [this.box(4, 4, 2, 2)] }],
    marks: [{ at: this.box(10, 2, 4, 10), lies: 'water' }, { at: this.box(9, 6, 6, 2), lies: 'planks' }],
    fixtures: [{ kind: 'bench', room: 'room', at: [17, 4, 2, 1], facing: 1 }, { kind: 'pillar', room: 'room', at: [17, 8, 1, 1], facing: 1 }] };
  static readonly stops = PlanStops.of(StructurePlan.of(this.record));
  // Whether a step is stopped at a place, and whether a bolt is.
  static at(x: number, y: number): [number, number] {
    const { step, bolt, wide, fine } = this.stops, s = Math.floor(y * fine) * wide + Math.floor(x * fine);
    return [step[s]!, bolt[s]!];
  }
}
describe('where one can stand', () => {
  it('is said with nothing drawn: a wall, a pier and a pillar stop both, water and a bench a step alone', () => {
    expect(StructureWalked.wrong(Cistern.record)).toEqual([]);
    expect([[1, 5], [5, 5], [17.5, 8.5]].map(([x, y]) => Cistern.at(x!, y!))).toEqual([[1, 1], [1, 1], [1, 1]]);
    expect([[12, 4], [18, 4.5]].map(([x, y]) => Cistern.at(x!, y!))).toEqual([[1, 0], [1, 0]]);
    expect([[3, 3], [12, 7], [20, 10]].map(([x, y]) => Cistern.at(x!, y!))).toEqual([[0, 0], [0, 0], [0, 0]]);
  });
  it('is what whoever asks says it is of each thing', () => {
    const { step } = PlanStops.of(StructurePlan.of(Cistern.record), { stops: { water: 'nothing' } });
    expect(step[Math.floor(4 * 8) * Cistern.stops.wide + 12 * 8]).toBe(0);
  });
  // The floor last asked of is kept (PlanStops.of): never for one that is another, nor as whoever asked has changed it.
  it('is found again for a floor that is not the same, and is nobody else\'s to change', () => {
    const plan = StructurePlan.of(Cistern.record), { step } = PlanStops.of(plan), was = step.slice();
    step.fill(1);
    expect(PlanStops.of(plan).step).toEqual(was);
    const dry = PlanStops.of({ ...plan, shapes: { ...plan.shapes!, marks: [] } }).step;
    expect([was, dry].map(at => at[4 * 8 * Cistern.stops.wide + 12 * 8])).toEqual([1, 0]);
    const bare = PlanStops.of({ ...plan, fixtures: [] }).step, bench = 4.5 * 8 * Cistern.stops.wide + 18 * 8;
    expect([was[bench], bare[bench]]).toEqual([1, 0]);
  });
  it('is come to over the planks by a body of two squares, and by none of three', () => {
    for (const [across, comes] of [[1, true], [2, true], [3, false]] as const) {
      const reach = new Reach(Cistern.stops, across), far = reach.from([3.6, 9]);
      expect([across, far[reach.point([20, 5])]! >= 0]).toEqual([across, comes]);
      expect(Reach.lost(reach.fits, far) > 0).toBe(!comes);
    }
  });
  it('is written in runs and laid out again', () => {
    const { step } = Cistern.stops, runs = Runs.of(step);
    expect(runs.length).toBeLessThan(step.length / 20);
    expect(Runs.laid(runs, step.length)).toEqual(step);
    expect(Runs.of(new Uint8Array([1, 1, 0]))).toEqual([0, 2, 1]);
    expect(() => Runs.laid(runs, 5)).toThrow('the grid has 5');
  });
  it('is said of a floor laid by chance too: from its first room one comes to every other', () => {
    const plan = FloorPlanner.plan(Floors.asked(8), BathHouse.book), stops = PlanStops.of(plan, { stops: { water: 'nothing' } });
    const { step, wide, fine } = stops, open = plan.rooms.map(r => r.squares.filter(s =>
      !step[(Math.floor(s / plan.width) * fine + 4) * wide + (s % plan.width) * fine + 4]).length);
    expect(open.every(n => n > 3)).toBe(true);
  });
});

describe('mooring and hanging on the quay', () => {
  const plan = StructurePlan.of(Cistern.record);
  it('ties the bow to a nearby post through a turn and leaves the rope off without it', () => {
    let floor: typeof plan = { ...plan, fixtures: [
      { kind: 'ladenbarge', at: [10, 3, 2, 6], facing: 0 }, { kind: 'mooringpost', at: [12, 3, 1, 1], facing: 1 },
    ] };
    for (let i = 0; i < 4; i++) {
      const [boat, post] = floor.fixtures;
      const [a, b] = Barge.line(boat!, floor.fixtures)!;
      const [x, y] = post!.at;
      expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeCloseTo(Math.hypot(1.36, 0.19));
      expect(Math.hypot(b[0] - x - 0.5, b[1] - y - 0.5)).toBeCloseTo(0.14);
      expect(Barge.line(boat!, [])).toBeUndefined();
      expect(Barge.line(boat!, [{ ...post!, at: [1, 1, 1, 1] }])).toBeUndefined();
      floor = PlanTurn.of(floor);
    }
  });
  it('admits a step below the shop signs and between the feet of a drying line', () => {
    for (const kind of ['washingline', 'netrack', 'bracketlamp', 'innsign', 'anchorsign', 'fishsign'] as const) {
      const line = harbour[kind][3] === 'posts';
      const at = [15, 6, harbour[kind][0], 1] as const;
      let floor: typeof plan = { ...plan, fixtures: [{ at, kind, facing: 1 }] };
      for (let i = 0; i < 4; i++) {
        const [x, y, w, h] = floor.fixtures[0]!.at;
        const { step, fine, wide } = PlanStops.of(floor);
        const middle = ((y + h / 2) * wide + x + w / 2) * fine;
        expect(step[middle]).toBe(0);
        if (line) {
          for (const end of [-1, 1]) {
            const u = x + w / 2 + (w > h ? end * 1.82 : 0), v = y + h / 2 + (h > w ? end * 1.82 : 0);
            expect(step[Math.floor(v * fine) * wide + Math.floor(u * fine)]).toBe(1);
          }
        }
        floor = PlanTurn.of(floor);
      }
    }
  });
});
