import { describe, expect, it } from 'bun:test';
import { PlanBuilt, PlanChecks, PlanRelief, PlanSolids, PlanStops, PlanTurn, StructurePlan,
  StructureStood } from 'kyr-cartographer';
import stands from '../data/generation/stands.json';
import { Inventory } from '../scripts/props/inventory';
import { StoodPlaces, type StandTable } from '../src/topology/stood-places';
import { ObservationText } from 'kyr-lang';
import { ChartModel } from '../src/presentation/chart-model';
import { FloorSheets, type FloorSheet } from '../src/presentation/floor-sheet';
import { PlanTold } from '../src/frame/plan-told';
import { ScreenViews } from '../src/presentation/screen-views';
import { ModuleGraph } from '../src/topology/module-graph';
import { RoomUses } from '../src/topology/room-uses';
import { Structures } from '../src/topology/structures';
import { RailMarks } from '../src/frame/rail-marks';
import type { Frame } from '../src/creation/protocol';
import { Tiny } from './support/tiny';

// A building that is drawn and walked from one record (DR-665, DR-668; OR-13978): the first, a stately home, played by
// its front and by its back in a tiny world, its plan asked for as the page asks for it.
class House {
  static readonly record = Structures.all().find(s => s.id === 'manor')!;
  static start(): Promise<Tiny> {
    return Tiny.start(`Place village "the village" is settlement.
  Place wood "the wood" is site within village.
  Place gates "the gates of Undley House" is room within wood outdoors.
  Place green "the green" is room within village outdoors.
  Passage lane "the lane" is path between green and gates taking 10 minutes.
  Person abel "Abel" at gates { Role "a gatekeeper". Peaceable. }
  Person nell "Nell" at green { Role "a healer". Peaceable. }
  Stage story "the room not ready" of stately-home at gates { porter bound to abel. land bound to wood. near bound to nell. }
  Initially Assert wordGoes(gates, village). Initially Assert hearsTalk(nell, village, inn_talk).
  Company party "You" of 1 at gates.`, { seed: 'undley',
      horizon: ['inhabitants', 'bonds', 'belongings', 'probing', 'services', 'needs'] });
  }
  static sheet(t: Tiny): FloorSheet | undefined {
    const { world, module } = t.campaign, model = new ChartModel(world, 'party', ObservationText.presented(world));
    return FloorSheets.of(module, ScreenViews.paged(t.campaign, t.screen).chart, id => model.floor(id));
  }
  // What the sheet has on it, by the record's own words.
  static drawn(t: Tiny): { rooms: string[]; ways: string[]; shut: string[] } {
    const { plan } = this.sheet(t)!, { rooms, ways } = Structures.at(t.campaign.module, t.where()!)!;
    const word = (all: ReadonlyMap<string, string>, id: string) => [...all].find(([, of]) => of === id)![0];
    return { rooms: plan.rooms.map(r => word(rooms, r.id)).sort(),
      ways: [...plan.ways, ...plan.leaving].map(w => word(ways, w.id)).sort(),
      shut: plan.doors.filter(d => d.shut).map(d => word(ways, d.way)) };
  }
}

describe('a building kept as a record', () => {
  it('can be walked as it is drawn, and is furnished as a house would be', () => {
    for (const record of Structures.all()) {
      const plan = StructurePlan.of(record);
      // A chest is somebody's, by the name the record has for it.
      expect([record.id, PlanChecks.wrong(plan), PlanBuilt.wrong(plan, RoomUses.book)]).toEqual([record.id, [], []]);
      const out = record.ways.filter(w => w.b === undefined).map(w => w.a), reached = new Set(out);
      for (const room of reached) {
        for (const w of record.ways) { if (w.b && (w.a === room || w.b === room)) { reached.add(w.a).add(w.b); } }
      }
      expect([record.id, record.rooms.map(r => r.id).filter(id => !reached.has(id))]).toEqual([record.id, []]);
    }
  });
  it('has in the world the rooms and the ways of its record, and no others', async () => {
    const t = await House.start(), { module } = t.campaign;
    const raised = Structures.at(module, module.entities.find(e => e.name === 'the great hall')!.id)!;
    const word = new Map([...raised.rooms, ...raised.ways].map(([of, id]) => [id, of]));
    const said = ModuleGraph.of(module, '').ways.filter(w => word.has(w.a) || word.has(w.b))
      .map(w => [word.get(w.id), ...[word.get(w.a), word.get(w.b)].map(x => x ?? 'outside').sort(), w.opens ?? 'open'].join(' '));
    expect(said.sort()).toEqual(House.record.ways.map(w => [w.id, ...[w.a, w.b ?? 'outside'].sort(),
      w.state === 'hidden' ? 'found' : 'open'].join(' ')).sort());
  });
});

describe('the stately home', () => {
  it('is come to by the front, and its last door opened by the key', async () => {
    const t = await House.start();
    await t.play('Talk to Abel', 'Ask Abel about the lights', 'Take your leave', 'Into Undley House');
    // Outside it there is no plan of it.
    expect([PlanTold.inside(ScreenViews.paged(t.campaign, t.screen)), House.sheet(t)]).toEqual([false, undefined]);
    await t.play('To the porch', 'To the great hall');
    expect(PlanTold.inside(ScreenViews.paged(t.campaign, t.screen))).toBe(true);
    // Its mark on the rail is a floor's, before there is any map of the country.
    const framed = { screen: ScreenViews.paged(t.campaign, t.screen), leaf: t.leaf } as unknown as Frame;
    expect(RailMarks.listed(framed).rail?.find(m => m.part === 'map')?.label).toBe('The plan of this floor');
    expect(House.drawn(t)).toEqual({ rooms: ['hall', 'porch'], ways: ['dining_door', 'drawing_door', 'east_baize', 'front_door',
      'porch_arch', 'west_baize'], shut: [] });
    await t.play('To the drawing-room', 'To the music-room', 'Play a few notes', 'Feel along the strings', 'the key of the last door: Take',
      'To the drawing-room', 'To the great hall', 'To the dining-room', 'Lift the napkin', 'To the library');
    expect(House.drawn(t).shut).toEqual(['state_door']);
    await t.play('Unlock the last door');
    expect(House.drawn(t).shut).toEqual([]);
    await t.play('To the best bedroom', 'Read the letter', 'Open the chests');
    expect(t.journey.latest).toMatch(/It comes to \w.* coin/);
    // He is there when the candles are lit, whoever lights them.
    await t.play('To the library');
    expect(t.journey.offers('Talk to the guest')).toBe(false);
    await t.play('To the dining-room', 'To the great hall', 'Light the candles');
    expect(t.journey.latest).toContain('lets in no wind');
    await t.play('To the dining-room', 'To the library', 'Talk to the guest', 'his list has been found', 'his room is ready');
    expect(t.journey.latest).toContain('I have let the cold in');
    expect(t.journey.offers('Talk to the guest')).toBe(false);
    await t.play('To the best bedroom');
    expect(t.journey.latest).toContain('has been slept in');
    // And it is told at the gates, and in the town.
    await t.play('To the library', 'To the dining-room', 'To the great hall', 'To the porch', 'To the forecourt', 'Out to the gates',
      'Tell Abel about the marshal', 'To the green', 'the marshal\'s list');
    expect(t.journey.latest).toContain('fourteen names');
    // A day after, it has gone about as it ended.
    const heard = () => t.campaign.world.related('heardOf', 't__nell').map(r => r.args[1]);
    expect(heard()).toEqual([]);
    await t.play('=day 3 12:00');
    expect(heard()).toEqual([expect.stringMatching(/marshal_in$/)]);
  }, 60000);
  it('or by the back, by the way the warming-pans went, and the candles are lit at nine', async () => {
    const t = await House.start();
    await t.play('Into Undley House', 'To the kitchen', 'Ask Dorcas Warsh who the candles are for', 'To the west passage',
      'To the great hall', 'To the east passage', 'To the plate-room', 'Show the two men out', 'To the east passage');
    expect([t.journey.offers('To the best bedroom'), House.drawn(t).ways.includes('warming_way')]).toEqual([false, false]);
    await t.play('Search here');
    expect(House.drawn(t).ways).toContain('warming_way');
    await t.play('To the best bedroom', 'from this side', 'To the library', 'To the dining-room', 'To the great hall',
      'Wait until dark', 'Wait an hour', 'Wait an hour', 'Wait an hour', 'To the dining-room', 'To the library', 'his room is ready',
      'To the best bedroom', 'three crowns in it: Take', 'To the library', 'To the east passage', 'To the great hall',
      'To the west passage', 'To the kitchen', 'Give Dorcas Warsh');
    expect(t.journey.latest).toContain('He saw me');
    // Her guest is in, and no candle is lit again.
    await t.play('To the west passage', 'To the great hall', '==day 2 23:00');
    expect(t.journey.latest).toContain('none of them lit');
  }, 60000);
});

describe('fittings in their rooms', () => {
  const roles = StoodPlaces.roles(stands as unknown as StandTable, 'abbey');
  const stood = (role: string) => {
    const as = { id: 'courts', kind: 'abbey', principle: 'one', land: 'forest', theme: 'manor', seed: 4 } as const;
    const places = [{ id: 'one', depth: 0, role }];
    return StructureStood.of(StoodPlaces.asked({ entry: 'one', places, ways: [] }, roles, as, Inventory.book))!;
  };
  it('keeps the wares, guest beds, sacrament and audience in their own rooms', () => {
    for (const [role, wanted] of [
      ['ward', ['balance', 'counter', 'bench', 'handcart', 'sacks']],
      ['kitchen', ['breadoven', 'kneadingboard', 'crocks']], ['stillroom', ['alembic', 'dryingrack', 'phials']],
      ['guesthall', ['pilgrimcot', 'washstand']], ['chapel', ['reliquary', 'font']], ['oratory', ['kneeler']],
      ['solar', ['washstand', 'game']], ['dais', ['audiencechair']], ['moot', ['foldingscreen']],
    ] as const) {
      const plan = StructurePlan.of(stood(role));
      const here = plan.fixtures.filter(f => f.room === 'one').map(f => f.laid ?? f.kind);
      expect([role, wanted.filter(kind => !here.includes(kind)), PlanChecks.wrong(plan)]).toEqual([role, [], []]);
    }
  });
  it('keeps the pilgrim and the washstand out of the rising tide', () => {
    const plan = StructurePlan.of(Structures.all().find(s => s.id === 'tide')!);
    const { wide, fine, step } = PlanStops.of({ ...plan, fixtures: [] });
    for (const kind of ['washstand', 'pilgrimcot', 'laver']) {
      const [x, y, w, h] = plan.fixtures.find(f => f.kind === kind)!.at;
      for (let j = y; j < y + h; j++) {
        for (let i = x; i < x + w; i++) { expect(step[((j + 0.5) * wide + i + 0.5) * fine]).toBe(0); }
      }
    }
  });
  it('keeps the plinth under both sizes of font and the water inside the rim', () => {
    const room = StructurePlan.of(stood('chapel')), [x, y] = room.rooms[0]!.at;
    for (const size of [1, 2]) {
      const font = { kind: 'font', at: [x + 2, y + 2, size, size], room: 'one', facing: 1 } as const;
      const [left, , wide] = PlanSolids.foot(font);
      const plan = { ...room, fixtures: [font] };
      const { things } = new PlanRelief(plan, 32);
      const mid = (left + wide / 2 - things.from.left) * 32;
      let rim = 0, water = 0;
      for (const row of things.surfaces!.values()) {
        for (let i = 0; i < row.length; i += 6) {
          const r = Math.abs(row[i]! + 0.5 - mid) / 32;
          rim = Math.max(rim, r);
          if (row[i + 3]! > row[i + 2]! * 1.8) { water = Math.max(water, r); }
        }
      }
      expect(Math.abs(2 * rim - wide)).toBeLessThan(0.08);
      expect(water).toBeGreaterThan(wide * 0.22);
      expect(water).toBeLessThan(wide * 0.4);
    }
  });
  it('shows the cut ends of a woodpile and the flight hole of a hive at room scale', () => {
    const room = StructurePlan.of(stood('yard')), [x, y] = room.rooms[0]!.at;
    for (const kind of ['logs', 'skep'] as const) {
      const w = kind === 'logs' ? 2 : 1, at = [x + 2, y + 2, w, 1] as const;
      const { things } = new PlanRelief({ ...room, fixtures: [{ at, room: 'one', kind, facing: 1 }] }, 32);
      const front = (at[1] + 0.75 - things.from.top) * 32;
      const ends = new Set<number>();
      let dark = 0;
      for (const [foot, row] of things.surfaces!) {
        if (foot < front) { continue; }
        for (let i = 0; i < row.length; i += 6) {
          if (row[i + 2]! < 44) { dark++; }
          if (row[i + 2]! > 116 && row[i + 3]! > 80) { ends.add(row[i]!); }
        }
      }
      if (kind === 'logs') { expect(ends.size).toBeGreaterThan(32); }
      else { expect(dark).toBeGreaterThan(12); }
    }
    expect(Inventory.all().find(i => i.id === 'skep')?.tags).toContain('beehive');
  });
  it('keeps the store jar of the Salt Quay distinct from the small drawing of a jar', () => {
    const items = Inventory.all().filter(i => i.id === 'jar');
    expect(items.find(i => i.group === 'motif')?.value).toEqual(['jar']);
    const jar = items.find(i => i.group === 'fixture');
    expect(jar).toMatchObject({ material: 'pottery', subject: 'storage', rooms: ['Salt Quay'] });
    const room = StructurePlan.of(stood('yard')), [x, y] = room.rooms[0]!.at;
    const at = [x + 2, y + 2, 1, 1] as const;
    const { things } = new PlanRelief({ ...room, fixtures: [{ at, room: 'one', kind: 'jar', facing: 1 }] }, 32);
    expect(things.surfaces!.size).toBeGreaterThan(0);
  });
  it('matches the trade to the frame below the tools, keeping the same two squares', () => {
    const room = StructurePlan.of(stood('ward')), [x, y] = room.rooms[0]!.at;
    const items = Inventory.all(), edges = new Set<number | bigint>();
    const trades = { smith: 'ironbound bench', scribe: 'writing desk', apothecary: 'tiled dresser',
      weaver: 'draped trestle', art_dealer: 'leather bench' };
    for (const [name, frame] of Object.entries(trades)) {
      const id = 'profession/' + name, prop = Inventory.book.patterns.of(id);
      const item = items.find(i => i.id === id)!;
      expect(item.tags).toContain(frame);
      expect(item.size).toEqual([2, 1]);
      const at = [x + 2, y + 2, 2, 1] as const;
      const table = { kind: 'worktable', at, room: 'one', facing: 1, prop } as const;
      const { things } = new PlanRelief({ ...room, fixtures: [table] }, 32);
      const front = (at[1] + 0.87 - things.from.top) * 32;
      const rim = [...things.surfaces!].filter(([foot]) => foot >= front).flatMap(([, row]) => [...row]);
      expect(rim.length).toBeGreaterThan(0);
      edges.add(Bun.hash(JSON.stringify(rim)));
    }
    expect(edges.size).toBe(Object.keys(trades).length);
  });
  it('turns the counter, cot, shrine and audience furniture with their feet and cover', () => {
    const room = StructurePlan.of(stood('ward')), [x, y] = room.rooms[0]!.at;
    const items = Inventory.all(), seen = new Set<number | bigint>();
    for (const kind of ['counter', 'pilgrimcot', 'reliquary', 'audiencechair', 'foldingscreen'] as const) {
      const [w, h] = items.find(i => i.id === kind)!.size;
      const at = [x + 3, y + 3, w, h] as const;
      let plan: typeof room = { ...room, fixtures: [{ at, room: 'one', kind, facing: 1 as const }] };
      for (let i = 0; i < 4; i++) {
        const [a, b, u, v] = plan.fixtures[0]!.at;
        const { step, bolt, wide, fine } = PlanStops.of(plan);
        const middle = ((b + v / 2) * wide + a + u / 2) * fine;
        expect([step[middle], bolt[middle]]).toEqual([1, kind === 'foldingscreen' || kind === 'reliquary' ? 1 : 0]);
        const { things } = new PlanRelief(plan, 10);
        expect(things.surfaces!.size).toBeGreaterThan(0);
        if (i === 0) { seen.add(Bun.hash(things.high)); }
        plan = PlanTurn.of(plan);
      }
    }
    expect(seen.size).toBe(5);
  });
});
