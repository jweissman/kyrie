import { describe, expect, it } from 'bun:test';
import { harbour, Harbour, LooseThings, PlanChecks, PlanRelief, PlanStops, PlanTurn, Reach, StoreysStand,
  StructurePlan, StructureWalked, Town, town, Traces, traces, traditions, Traditions, type Trace,
  type Quarter, type PlaceBook, type Point } from 'kyr-cartographer';
import { Inventory } from '../scripts/props/inventory';
import { Plates } from '../scripts/props/plates';
import { Studies } from '../scripts/props/studies';
import places from '../data/generation/places.json';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { BridgeWard } from '../src/topology/city/bridge-ward';
import { CanalAndCastle } from '../src/topology/city/canal-and-castle';
import { courts, TownCourts } from '../src/topology/city/town-courts';
import { CivicHalls } from '../src/topology/city/civic-halls';
import { Frontages } from '../src/topology/city/frontages';
import { CityWards } from '../src/topology/city/city-wards';

// The city built upward on the grid (OR-14312): five floors over the same squares.
describe('a ward of the city', () => {
  const record = BridgeWard.record(), floors = BridgeWard.kinds.map(kind => BridgeWard.laid('one', kind));
  it('has every floor true, and each of them carried by something', () => {
    const wrong = floors.flatMap(({ kind, plan }) => PlanChecks.wrong(plan).map(what => `${kind}: ${what}`));
    expect([...StructureWalked.wrong(record), ...StoreysStand.wrong(record), ...wrong]).toEqual([]);
  });
  it('is gone through on foot, from every floor to every other, and everywhere on it can be come to', () => {
    const met = new Map(floors.map(({ kind, plan, start, spawns }) => {
      const reach = new Reach(PlanStops.of(LooseThings.apart(plan).floor), 1), far = reach.from(start);
      expect([kind, Reach.lost(reach.fits, far), spawns.filter(s => !(far[reach.point(s.at)]! >= 0))])
        .toEqual([kind, 0, []]);
      return [kind, spawns.flatMap(s => s.to ? [s.to.arena] : [])] as const;
    }));
    const seen = new Set([floors[0]!.kind]);
    for (const kind of seen) { for (const to of met.get(kind) ?? []) { seen.add(to); } }
    expect([...seen].sort()).toEqual([...BridgeWard.kinds].sort());
  });
  it('has its walks cross at different heights in three places or more, and nothing is carried by nothing there', () => {
    const on = (kind: string, [x, y]: Point): boolean => {
      const { plan } = floors.find(f => f.kind === kind)!;
      return plan.rooms.some(r => r.squares.includes(Math.floor(y) * plan.width + Math.floor(x)));
    };
    const over = (at: Point): number => BridgeWard.kinds.filter(kind => on(kind, at)).length;
    for (const at of [[12, 15], [12, 29], [12, 4], [52, 15], [29, 29], [29, 14], [29, 4], [48, 43]] as const) {
      expect([at, over(at) >= 2]).toEqual([at, true]);
    }
    expect(ArenaSheets.sheet(floors[0]!).spawns.length).toBe(10);
  });
});

// Made by rule, each from its own cell of the grid and its four edges (DR-715).
describe('two wards side by side', () => {
  it('stand, in three cities, with every floor true and no ground forgotten', () => {
    for (const [city, at] of [['city 180', [17, 11]], ['city 89', [15, 6]], ['city 156', [18, 13]]] as const) {
      const wards = CityWards.city(places.city as unknown as PlaceBook, city), record = wards.record('two', at, [2, 1]);
      const plans = record.storeys!.flatMap(({ floor }) => PlanChecks.wrong(StructurePlan.of(record, { floor })));
      expect([city, wards.forgotten, StructureWalked.wrong(record), StoreysStand.wrong(record), plans])
        .toEqual([city, [], [], [], []]);
    }
  });
  it('keeps a clear lane between the awnings and a seat at each side of the fountain', () => {
    const city = CityWards.city(places.city as unknown as PlaceBook, 'city 180');
    const record = city.record('two', [17, 11], [2, 1]);
    const kinds = record.fixtures.map(f => f.kind);
    const sellers = record.fixtures.filter(f => f.kind.endsWith('stall') && f.kind !== 'fishstall');
    expect(sellers).toHaveLength(8);
    expect(new Set(sellers.map(f => f.kind)).size).toBe(8);
    expect(kinds).toContain('balance');
    expect(kinds).toContain('counter');
    const [fx, fy] = record.fixtures.find(f => f.kind === 'fountain')!.at;
    const seats = record.fixtures.filter(f => f.kind === 'bench').map(f => f.at);
    expect(seats).toEqual([[fx - 4, fy - 1, 2, 1], [fx + 4, fy - 1, 2, 1]]);
    const plan = StructurePlan.of(record, { floor: 0 });
    const { step, wide, fine } = PlanStops.of(plan);
    const stall = plan.fixtures.find(f => f.kind === 'fruitstall' && f.facing === 0)!;
    const [x, y] = stall.at;
    for (let row = 0; row < 13; row++) {
      const left = ((y + row + 0.5) * wide + x + 2.5) * fine;
      expect(step.slice(left, left + 2 * fine + 1).some(Boolean)).toBe(false);
    }
  });
  it('berths the barges in water and keeps the winding gear and pier on dry footing', () => {
    const city = CityWards.city(places.city as unknown as PlaceBook, 'city 180');
    const record = city.record('two', [17, 11], [2, 1]);
    const quay = StructurePlan.of(record, { floor: -1 });
    const { step, fine, wide } = PlanStops.of({ ...quay, fixtures: [] });
    expect(new Set<string>(record.fixtures.filter(f => Harbour.has(f.kind)).map(f => f.kind)))
      .toEqual(new Set(Object.keys(harbour)));
    for (const { at: [x, y, w, h], kind } of quay.fixtures) {
      if (!Harbour.has(kind)) { continue; }
      const wet = harbour[kind][3] === 'water';
      for (let j = y; j < y + h; j++) {
        for (let i = x; i < x + w; i++) {
          expect([kind, step[((j + 0.5) * wide + i + 0.5) * fine]]).toEqual([kind, wet ? 1 : 0]);
        }
      }
    }
    const path = PlanStops.of(quay);
    for (let y = 29; y <= 38; y++) { expect(path.step[((y + 0.5) * wide + 25.5) * fine]).toBe(0); }
    const auction = StructurePlan.of(record, { floor: 1 });
    expect(auction.fixtures.filter(f => f.kind === 'fishstall')).toHaveLength(2);
    expect(auction.fixtures.find(f => f.kind === 'balance')?.at).toEqual([31, 26, 2, 1]);
  });
  const made = new CanalAndCastle(places.city as unknown as PlaceBook);
  const floors = CanalAndCastle.kinds.map(kind => made.laid('one', kind));
  it('are gone between on foot on two floors, with nothing between them', () => {
    const over = floors.filter(({ plan, start }) => {
      const reach = new Reach(PlanStops.of(LooseThings.apart(plan).floor), 1), far = reach.from(start);
      const on = (x: number): boolean => Array.from({ length: plan.height }, (_, y) => far[reach.point([x, y + 0.5])]!)
        .some(steps => steps >= 0);
      return on(56) && on(72);
    });
    expect(over.map(f => f.kind)).toEqual(['canal-and-castle', 'canal-and-castle-high']);
  });
  it('have every stair come to, and the other end of each on the floor that it goes to', () => {
    const stairs = floors.flatMap(({ kind, spawns }) => spawns.flatMap(s => s.to ? [{ kind, id: s.id, to: s.to }]
      : []));
    for (const { kind, id, to } of stairs) {
      expect(stairs.find(s => s.kind === to.arena && s.id === id)?.to.arena).toBe(kind);
    }
    // The wall, the forecourt and the quays are all gone to from wherever one begins.
    const seen = new Set(['canal-and-castle']);
    for (const kind of seen) { for (const s of stairs) { if (s.kind === kind) { seen.add(s.to.arena); } } }
    expect([...seen].sort()).toEqual([...CanalAndCastle.kinds].sort());
  });
});

describe('the five town courts', () => {
  it('keeps a two-square street through each court and all its ground in reach through every turn', () => {
    const seen = new Set<string>();
    for (const id of Object.keys(courts) as Quarter[]) {
      const record = TownCourts.record(id), court = courts[id];
      expect(StructureWalked.wrong(record)).toEqual([]);
      let plan = StructurePlan.of(record);
      expect(PlanChecks.wrong(plan)).toEqual([]);
      const { at: [x, y] } = plan.rooms[0]!;
      const street: Point[] = Array.from({ length: court.size[0] * 2 }, (_, i) =>
        [x + Math.floor(i / 2) + 0.5, y + court.street + i % 2 + 0.5]);
      for (const f of plan.fixtures) { seen.add(f.kind); }
      for (let i = 0; i < 4; i++) {
        const reach = new Reach(PlanStops.of(plan), 1), far = reach.from(street[1]!);
        expect([id, i, Reach.lost(reach.fits, far), street.filter(p => far[reach.point(p)]! < 0)])
          .toEqual([id, i, 0, []]);
        street.forEach(([u, v], j) => { street[j] = [plan.height - v, u]; });
        plan = PlanTurn.of(plan);
      }
    }
    expect(Object.keys(town).filter(kind => !seen.has(kind))).toEqual([]);
  });
  it('fits the same group to another room, keeping the pitch of every turned object', () => {
    for (const id of Object.keys(courts) as Quarter[]) {
      const plan = TownCourts.record(id);
      const moved = TownCourts.fixtures(id, [4, 6], 'lane');
      const cells = new Set<string>();
      for (const [i, { kind, facing, at: [x, y, w, h] }] of plan.fixtures.entries()) {
        expect(moved[i]).toEqual({ room: 'lane', kind, facing, at: [x + 3, y + 5, w, h] });
        if (Town.has(kind)) {
          const [a, b] = town[kind];
          expect([w, h]).toEqual(facing % 2 ? [a, b] : [b, a]);
        }
        for (let u = x; u < x + w; u++) {
          for (let v = y; v < y + h; v++) {
            const key = [u, v].join(' ');
            expect(cells.has(key)).toBe(false);
            cells.add(key);
          }
        }
      }
    }
  });
});

describe('regional traditions', () => {
  const items = Inventory.all();
  it('pairs a movable chair with a doorway that stops a shot only at its posts', () => {
    for (const id of Traditions.all) {
      const { chair, portal } = traditions[id], record = CivicHalls.of(id);
      const pair = items.filter(i => i.cycle === 'regional traditions' && i.studies.includes(id));
      expect(pair.map(i => i.id).sort()).toEqual([chair, portal].sort());
      let plan = StructurePlan.of(record);
      const { floor, loose } = LooseThings.apart(plan);
      expect(loose.some(f => f.kind === chair)).toBe(true);
      expect(floor.fixtures.some(f => f.kind === portal)).toBe(true);
      let start: Point = [7.5, 8.5];
      for (let turn = 0; turn < 4; turn++) {
        const stops = PlanStops.of(plan), { wide, fine } = stops;
        const reach = new Reach(stops, 1), far = reach.from(start);
        expect([id, turn, Reach.lost(reach.fits, far)]).toEqual([id, turn, 0]);
        for (const { at: [x, y, w] } of plan.fixtures.filter(f => f.kind === portal)) {
          for (let i = 0; i < 4; i++) {
            const u = x + 0.5 + (w === 4 ? i : 0), v = y + 0.5 + (w === 4 ? 0 : i);
            const index = (v * wide + u) * fine, solid = i === 0 || i === 3 ? 1 : 0;
            expect([stops.step[index], stops.bolt[index]]).toEqual([solid, solid]);
            if (!solid) { expect(far[reach.point([u, v])]!).toBeGreaterThanOrEqual(0); }
          }
        }
        start = [plan.height - start[1], start[0]];
        plan = PlanTurn.of(plan);
      }
    }
  });
});

describe('a builder choosing a group of fittings', () => {
  const items = Inventory.all();
  it('keeps the recesses open to the hall and a separate way past the cloth counter', () => {
    for (const id of ['oriel', 'reader', 'inglenook', 'shop']) {
      const record = Studies.arrangements().find(s => s.id === id)!;
      const entrance = record.ways.find(w => w.b === record.rooms[1]!.id)!;
      expect(entrance.a).toBe(id);
      let plan = StructurePlan.of(record);
      const windows = plan.shapes!.windows ?? [];
      if (id === 'reader') { expect(windows.some(w => w.tracery === 'lancets' && w.shows === 'stag')).toBe(true); }
      if (id === 'oriel') { expect(windows.some(w => w.glazing === 'arbour' && w.side === 3)).toBe(true); }
      const [left, top] = plan.rooms[0]!.at, x = left + (id === 'shop' ? 8 : 5);
      let path: Point[] = Array.from({ length: 6 }, (_, i) => [x + i % 2 + 0.5, top + 0.5 - Math.floor(i / 2)]);
      for (let i = 0; i < 4; i++) {
        const reach = new Reach(PlanStops.of(plan), 1), far = reach.from(path[0]!);
        expect([id, Reach.lost(reach.fits, far), path.filter(p => far[reach.point(p)]! < 0)]).toEqual([id, 0, []]);
        path = path.map(([u, v]) => [plan.height - v, u]);
        plan = PlanTurn.of(plan);
      }
    }
  });
  it('turns the five frontages with their paving and leaves a clear strip in front', () => {
    const room = Studies.arrangements()[0]!;
    for (const id of ['inn', 'laundry', 'votive', 'service', 'garden'] as const) {
      const bay = Frontages.at(id, [3, 2], room.id);
      let plan = StructurePlan.of({ ...room, ...bay });
      const [left, top] = plan.rooms[0]!.at;
      let x = left + 2, y = top + 1, w = 6, h = 4;
      const lane: Point[] = Array.from({ length: 6 }, (_, i) => [x + i + 0.5, y + 3.5]);
      for (const side of [1, 2, 3, 0] as const) {
        const moved = Frontages.at(id, [x, y], room.id, side);
        expect(moved.fixtures).toEqual(plan.fixtures.map(({ kind, at, facing, room }) => ({ kind, at, facing, room })));
        for (const [i, mark] of moved.marks.entries()) {
          expect(new Set(mark.at.map(String))).toEqual(new Set(plan.shapes!.marks[i]!.at.map(String)));
        }
        const reach = new Reach(PlanStops.of(plan), 1), far = reach.from(lane[0]!);
        expect(lane.filter(p => far[reach.point(p)]! < 0)).toEqual([]);
        lane.forEach(([u, v], j) => { lane[j] = [plan.height - v, u]; });
        [x, y, w, h] = [plan.height - y - h, x, h, w];
        plan = PlanTurn.of(plan);
      }
    }
  });
  it('distinguishes the job in a composition from the use and the name of a component', () => {
    const find = (group: string, id: string) => items.find(i => i.group === group && i.id === id)!;
    expect(find('fixture', 'smithforge')).toMatchObject({ role: 'focus', material: 'metal', use: 'functional' });
    expect(find('fixture', 'pew').role).toBe('rhythm');
    expect(find('fixture', 'roots').role).toBe('ground');
    expect(find('setting', 'roots').role).toBe('support');
    expect(find('motif', 'letter').studies).toEqual([]);
    expect(find('setting', 'letter').studies).toEqual(['post']);
    expect(find('setting', 'stitching').contexts).toContain('embroidery');
    expect(items.filter(i => i.role !== 'component' && !i.material)).toEqual([]);
  });
  it('frames the whole pump above its foot and leaves the next row outside the picture', () => {
    const room = Studies.arrangements()[0]!;
    const plan = StructurePlan.of({ ...room, marks: [], fixtures: [
      { kind: 'handpump', at: [6, 2, 1, 1], room: room.id, facing: 1 },
      { kind: 'obelisk', at: [6, 7, 1, 1], room: room.id, facing: 1 },
    ] });
    const on = new PlanRelief(plan, 16).things;
    const pump = plan.fixtures.find(f => f.kind === 'handpump')!;
    const [left, top, side] = Plates.frame(on, pump, 2.8, 5);
    const split = (pump.at[1] + 3 - on.from.top) * on.unit;
    let inside = 0, outside = 0;
    for (const [foot, row] of on.surfaces!) {
      for (let k = 0; k < row.length; k += 6) {
        const x = row[k]!, y = row[k + 1]!;
        if (foot < split) {
          if (x > left && x < left + side && y > top && y < top + side) { inside++; }
          else { throw new Error('Pump outside frame'); }
        } else {
          if (y <= top + side) { throw new Error('Obelisk intrudes'); }
          outside++;
        }
      }
    }
    expect(Math.min(inside, outside)).toBeGreaterThan(50);
  });
  it('keeps the carp and lilies in the water and leaves the two banks connected', () => {
    const pool = Studies.arrangements().find(r => r.id === 'pool')!;
    let plan = StructurePlan.of(pool);
    for (let i = 0; i < 4; i++) {
      const afloat = plan.fixtures.filter(f => f.kind === 'lily' || f.kind === 'koi');
      const stops = PlanStops.of({ ...plan, fixtures: [] }), { step, wide, fine } = stops;
      expect(new Set(afloat.map(f => f.kind)).size).toBe(2);
      for (const { kind, at: [x, y] } of afloat) {
        expect(step[((y + 0.5) * wide + x + 0.5) * fine]).toBe(1);
        expect(items.find(item => item.kind === kind)?.value).toEqual({ kind, at: [0, 0, 1, 1], facing: 1 });
      }
      const reach = new Reach(PlanStops.of(plan), 1);
      const [x, y] = plan.fixtures.find(f => f.kind === 'iris')!.at;
      expect(Reach.lost(reach.fits, reach.from([x + 0.5, y + 0.5]))).toBe(0);
      plan = PlanTurn.of(plan);
    }
  });
  it('turns a trace with the floor without paving over wear or making a way across water', () => {
    const room = Studies.arrangements()[0]!, ids = Object.keys(traces) as Trace[];
    const ink = Traces.at('inkpaws', 4, 4);
    const base = { ...room, fixtures: [], worn: 1, marks: [{ lies: 'water' as const, at: ink.at }] };
    const plain = StructurePlan.of(base), before = PlanStops.of(plain, { stops: { water: 'both' } });
    const marks = ids.map(id => Traces.at(id, 4, 4));
    const plan = StructurePlan.of({ ...base, marks: [...base.marks, ...marks] });
    const after = PlanStops.of(plan, { stops: { water: 'both' } });
    expect(items.filter(i => i.group === 'trace').map(i => i.id).sort()).toEqual([...ids].sort());
    expect(plan.floor).toEqual(plain.floor);
    expect([after.step, after.bolt]).toEqual([before.step, before.bolt]);
    const turn = PlanTurn.of(plan);
    expect(turn.shapes!.marks.find(m => m.lies === 'inkpaws')).toEqual(Traces.at('inkpaws', plan.height - 6, 4, 1));
  });
  it('draws every trace on a bare floor at map scale', () => {
    const room = Studies.arrangements()[0]!;
    const plan = StructurePlan.of({ ...room, fixtures: [], marks: [] });
    const plain = new PlanRelief(plan, 8).picture().rgba;
    for (const id of Object.keys(traces) as Trace[]) {
      const shapes = { ...plan.shapes!, marks: [Traces.at(id, 4, 3)] };
      const drawn = new PlanRelief({ ...plan, shapes }, 8).picture().rgba;
      expect([id, drawn.some((v, i) => Math.abs(v - plain[i]!) > 10)]).toEqual([id, true]);
    }
  });
  it('keeps each room study walkable from its entrance and every study choice in the picker', () => {
    const rooms = Studies.arrangements(), settings = new Set<string>();
    expect(new Set(rooms.map(s => s.id)).size).toBe(rooms.length);
    for (const record of rooms) {
      const plan = StructurePlan.of(record);
      expect([...StructureWalked.wrong(record), ...PlanChecks.wrong(plan)]).toEqual([]);
      const reach = new Reach(PlanStops.of(plan), 1), far = reach.from([7.5, 8.5]);
      expect([record.id, Reach.lost(reach.fits, far)]).toEqual([record.id, 0]);
      const keys = new Set(record.fixtures.map(f => f.laid ? 'setting/' + f.laid : 'fixture/' + f.kind));
      for (const f of record.fixtures) { if (f.laid) { settings.add(f.laid); } }
      for (const w of plan.shapes?.windows ?? []) { if (w.glazing) { keys.add('window/' + w.glazing); } }
      for (const m of record.marks) { if (Traces.has(m.lies)) { keys.add('trace/' + m.lies); } }
      const choices = items.filter(i => i.studies.includes(record.id)).map(i => i.group + '/' + i.id);
      expect(choices.sort()).toEqual([...keys].sort());
    }
    for (const id of ['proofs', 'stitching', 'remedies']) { expect(settings.has(id)).toBe(true); }
  });
});
