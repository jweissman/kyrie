import { describe, expect, it } from 'bun:test';
import { PlanGlass, PlanKnown, PlanRelief, PlanTurn, StructurePlan, StructureStood,
  type FloorPlan, type Picture } from 'kyr-cartographer';
import table from '../data/generation/prop-patterns.json';
import stands from '../data/generation/stands.json';
import { PropBook, type PropTable } from '../src/topology/prop-book';
import { StoodPlaces, type StandTable } from '../src/topology/stood-places';

// The church is dark, and its windows are what it is lit by (DR-694).
class Church {
  static readonly unit = 16;
  static plan(seed: number): FloorPlan {
    const roles = StoodPlaces.roles(stands as unknown as StandTable, 'abbey');
    const as = { id: 'church', kind: 'abbey', principle: 'one', seed, land: 'forest', theme: 'dusk' } as const;
    const asked = StoodPlaces.asked({ entry: 'one', places: [{ id: 'one', depth: 0, role: 'shrine' }], ways: [] },
      roles, as, new PropBook(table as unknown as PropTable));
    return StructurePlan.of(StructureStood.of(asked)!);
  }
  // How light a picture is over a square of the plan, of one.
  static light({ rgba, wide, box }: Picture, [x, y]: readonly [number, number]): number {
    const { unit } = this, left = (x - box[0]) * unit, top = (y - box[1]) * unit;
    let sum = 0;
    for (let j = top; j < top + unit; j++) {
      for (let i = left; i < left + unit; i++) {
        const q = (j * wide + i) * 4;
        sum += 0.3 * rgba[q]! + 0.59 * rgba[q + 1]! + 0.11 * rgba[q + 2]!;
      }
    }
    return sum / unit / unit / 255;
  }
  // The squares of its floor with nothing on them, nor behind them.
  static bare(plan: FloorPlan): (readonly [number, number])[] {
    const { squares } = plan.rooms[0]!, [, top] = plan.rooms[0]!.at;
    return squares.map(s => [s % plan.width, Math.floor(s / plan.width)] as const).filter(([x, y]) => y > top + 1
      && !plan.fixtures.some(({ at: [l, t, w, h] }) => x >= l - 1 && x < l + w + 1 && y >= t - 2 && y < t + h + 1));
  }
}

describe('a church lit by its windows', () => {
  const plan = Church.plan(1), relief = new PlanRelief(plan, Church.unit), whole = relief.picture();
  const { still, sun } = relief.sunlight();
  it('is dark where no light falls, and two to four times as light in a pool', () => {
    const floor = Church.bare(plan).map(at => ({ dark: Church.light(still, at), lit: Church.light(whole, at) }));
    const inside = new PlanRelief(plan, Church.unit).picture(plan.rooms[0]!.id);
    const dark = floor.map(f => f.dark).sort((a, b) => a - b);
    // Nor does a lantern in it make day of it.
    const carried = Church.bare(plan).map(at => Church.light(inside, at)).sort((a, b) => a - b);
    expect(carried[carried.length >> 1]!).toBeLessThan(0.3);
    // As light is, and not as a screen says it.
    const times = floor.map(f => (f.lit / f.dark) ** 2.2).sort((a, b) => b - a);
    expect(floor.length).toBeGreaterThan(12); expect(dark.at(-1)!).toBeLessThan(0.25);
    expect(times[0]!).toBeGreaterThan(2); expect(times[0]!).toBeLessThan(4.2);
    // And most of the floor is left in the dark.
    expect(times[times.length >> 1]!).toBeLessThan(1.6);
  });
  it('casts the shadows of the carved pillars across the light on the floor', () => {
    const fixtures = plan.fixtures.filter(f => f.kind !== 'pillar');
    const open = new PlanRelief({ ...plan, fixtures }, Church.unit).sunlight().sun;
    const darker = Church.bare(plan).some(p => Church.light(sun, p) < Church.light(open, p) - 0.001);
    expect(darker).toBe(true);
  });
  it('is the dark floor and the light of its windows, the one added to the other', () => {
    let wrong = 0, most = 0;
    for (let s = 0; s < whole.rgba.length; s += 4) {
      for (let k = 0; whole.rgba[s + 3] === 255 && k < 3; k++) {
        wrong += still.rgba[s + k]! + sun.rgba[s + k]! === whole.rgba[s + k] ? 0 : 1;
        most = Math.max(most, sun.rgba[s + k]!);
      }
    }
    expect(wrong).toBe(0); expect(most).toBeGreaterThan(120);
  });
  // A life waits for it as somebody comes in: what it costs is the glass that is drawn and the rays that are followed,
  // each once, and no more than these however much is made of them.
  it('is worked out from few points, at the size a plan is seen and near by', () => {
    const at = (unit: number): { cuts: number; rays: number } => new PlanRelief(plan, unit).glass!.work;
    const seen = at(24), near = at(68);
    expect(seen.cuts).toBeLessThan(110_000); expect(seen.rays).toBeLessThan(40_000);
    expect(near.cuts).toBeLessThan(700_000); expect(near.rays).toBeLessThan(90_000);
  });
  it('tells where its light comes in, and lets none in by the walls in shade', () => {
    const windows = plan.shapes!.windows!, falls = PlanGlass.of(plan);
    expect(falls.map(f => [f.at, f.side])).toEqual(windows.filter(w => w.side > 1).map(w => [w.at, w.side]));
    expect(falls.every(f => f.openings.length > 0 && f.long > 4)).toBe(true);
    const shaded = { ...plan, shapes: { ...plan.shapes!, windows: windows.filter(w => w.side < 2) } };
    expect(shaded.shapes.windows.length).toBeGreaterThan(0);
    expect(new PlanRelief(shaded, 8).sunlight().sun.rgba.every((v, s) => s % 4 === 3 || v === 0)).toBe(true);
  });
  it('tells another thing in each of its windows', () => {
    const { seen } = relief.glass!, unit = Church.unit;
    const shown = [...seen.values()].flatMap(({ bay, panel }) => bay.openings.map(({ at, sill, wide }) => {
      const colours: number[] = [];
      for (let j = 0; j < 24; j++) {
        for (let i = -2; i < 3; i++) {
          const rgb: [number, number, number] = [0, 0, 0];
          panel.read([at + i * wide / 6, sill + j / unit], -1, rgb);
          colours.push(...rgb.map(c => Math.round(c * 40)));
        }
      }
      return colours.join();
    }));
    expect(shown.length).toBeGreaterThan(6);
    expect(new Set(shown).size).toBe(shown.length);
  });
});

describe('windows in working rooms', () => {
  const roles = StoodPlaces.roles(stands as unknown as StandTable, 'abbey');
  const book = new PropBook(table as unknown as PropTable);
  const room = (role: string) => {
    const as = { id: 'courts', kind: 'abbey', principle: 'one', land: 'forest', theme: 'dusk', seed: 4 } as const;
    const asked = StoodPlaces.asked({ entry: 'one', places: [{ id: 'one', depth: 0, role }], ways: [] }, roles, as, book);
    return StructurePlan.of(StructureStood.of(asked)!);
  };
  it('keeps a particular glazing with each room through a turn and out of an unknown room', () => {
    const none = new Set<string>();
    for (const [role, kind] of [['scriptorium', 'quarries'], ['infirmary', 'arbour'], ['observatory', 'astrolabe'],
      ['guesthall', 'lattice'], ['press', 'shutters']] as const) {
      const plan = room(role), windows = plan.shapes!.windows!;
      expect(windows.some(w => w.side === 3 && w.glazing === kind)).toBe(true);
      expect(PlanTurn.of(plan).shapes!.windows!.map(w => [w.glazing, w.repeat]))
        .toEqual(windows.map(w => [kind, w.repeat]));
      expect(PlanGlass.of(PlanKnown.of(plan, { rooms: none, ways: none, leaving: none }))).toEqual([]);
      expect(PlanGlass.of(plan).every(w => w.openings.length === (kind === 'quarries' ? 2 : 1))).toBe(true);
    }
  });
  it('lets light between the slats and through the stars of the pierced screen', () => {
    const plan = room('scriptorium'), shapes = plan.shapes!, bay = shapes.windows!.find(w => w.side === 3)!;
    for (const glazing of ['shutters', 'lattice'] as const) {
      const windows = [{ ...bay, glazing }], fixtures: FloorPlan['fixtures'] = [];
      const bare = { ...plan, fixtures, shapes: { ...shapes, windows } };
      const { glass, sheet: { from } } = new PlanRelief(bare, 12);
      const { openings, way, falls } = PlanGlass.of(bare)[0]!, { from: sill, wide } = openings[0]!;
      const light = (u: number, v: number) => {
        const far = (sill + v * wide) / falls, rgb: [number, number, number] = [0, 0, 0];
        glass!.fallen([bay.at[0] - from.left + far * way[0] + u * wide, bay.at[1] - from.top + far], 0, rgb);
        return rgb[0] + rgb[1] + rgb[2];
      };
      if (glazing === 'shutters') {
        expect(light(0.19, 1.75 / 8)).toBeGreaterThan(2 * light(0.19, 1.25 / 8));
      } else {
        expect(light(0, 0.525 - 1 / 3.23)).toBeGreaterThan(2 * light(0.147, 0.525 - 1 / 3.23));
      }
    }
  });
  it('casts amber, leaf and moonlight through the same opening onto the same floor', () => {
    const plan = room('scriptorium'), shapes = plan.shapes!, unit = 28;
    const bay = shapes.windows!.find(w => w.side === 3)!;
    for (const [glazing, brightest] of [['quarries', 0], ['arbour', 1], ['astrolabe', 2]] as const) {
      const windows = [{ ...bay, glazing }], fixtures: FloorPlan['fixtures'] = [];
      const of = new PlanRelief({ ...plan, fixtures, shapes: { ...shapes, windows } }, unit);
      const { sun } = of.sunlight(), sum = [0, 0, 0];
      for (const s of plan.rooms[0]!.squares) {
        const x = s % plan.width - sun.box[0], y = Math.floor(s / plan.width) - sun.box[1];
        for (let j = 0; j < unit; j++) {
          const p = ((y * unit + j) * sun.wide + x * unit) * 4;
          for (let i = 0; i < unit * 4; i += 4) {
            for (let k = 0; k < 3; k++) { sum[k]! += sun.rgba[p + i + k]!; }
          }
        }
      }
      expect(sum[brightest], glazing).toBeGreaterThan(10000);
      expect(sum.every(channel => channel <= sum[brightest]!), glazing).toBe(true);
    }
  });
});
