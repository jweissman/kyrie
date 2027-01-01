import { describe, expect, it } from 'bun:test';
import { landscapes, PlanRelief, PlanStops, Reach, type StructureLand,
  PlanChecks, PlanKnown, PlanTurn, PlanWalked, StructurePlan, StructureStood, StructureWalked,
  type AskedStandRoom, type AskedStandWay, type Box, type Point, type RoomForm, type StandAsked,
  type Structure } from '../src/index';

// A small house of brothers: a gate, four walks about a garth, a church with a crypt under it, a hall and two cells.
class House {
  private static room(id: string, size: Point, as: Partial<AskedStandRoom> = {}): AskedStandRoom {
    return { id, name: `the ${id}`, was: 'plain', size, pieces: [], ...as };
  }
  private static way(a: string, b: string, as: Partial<AskedStandWay> = {}): AskedStandWay {
    return { id: `${a}_${b}`, name: `the door of the ${b}`, a, b, ...as };
  }
  private static walk(id: string): AskedStandRoom {
    return this.room(id, [12, 3], { walk: true, per: 5, finish: 'paving' });
  }
  static readonly asked: StandAsked = { id: 'house', kind: 'abbey', principle: 'walks about a garth', land: 'forest',
    theme: 'temple', seed: 3, tries: 2, gate: 'the gate', rooms: [
      this.room('gate', [7, 4], { arched: true }), this.walk('east'), this.walk('north'), this.walk('south'),
      this.walk('west'),
      this.room('garth', [10, 8], { was: 'garden', open: true, lies: 'grass', laid: ['cross'] }),
      this.room('church', [20, 9], { was: 'chapel', finish: 'fair', apse: true, laid: ['chancel', 'carpet'],
        pieces: [{ kind: 'altar', how: 'before', across: 2 }, { kind: 'bench', how: 'pews', across: 2 }] }),
      this.room('crypt', [8, 7], { was: 'tomb', finish: 'rough', floor: -1 }),
      this.room('hall', [15, 8], { was: 'hall', finish: 'tiles', pieces: [{ kind: 'hearth', how: 'head', across: 2 }] }),
      this.room('kitchen', [8, 6]), this.room('cell', [4, 4]), this.room('cave', [4, 4])],
    ways: [this.way('gate', 'east'), this.way('east', 'north'), this.way('east', 'south'), this.way('north', 'west'),
      this.way('south', 'west'), this.way('west', 'garth'), this.way('east', 'church'), this.way('church', 'crypt'),
      this.way('south', 'hall'), this.way('hall', 'kitchen'), this.way('north', 'cell'), this.way('west', 'cave')] };
  static readonly stood = StructureStood.of(this.asked)!;
  static floors({ rooms }: Structure): number[] { return [...new Set(rooms.map(r => r.floor ?? 0))]; }
  static hall(forms: RoomForm[], size: Point = [14, 9]): Structure {
    const room: AskedStandRoom = { id: 'hall', name: 'the hall', was: 'hall', size, forms,
      pieces: [{ kind: 'throne', how: 'head' }, { kind: 'bench', how: 'walls', across: 2, n: 4 }] };
    return StructureStood.of({ ...House.asked, rooms: [room], ways: [] })!;
  }
  static wrong(structure: Structure): string[] {
    return [...StructureWalked.wrong(structure), ...this.floors(structure).flatMap(floor => {
      const plan = StructurePlan.of(structure, { floor });
      return [...PlanChecks.wrong(plan), ...PlanWalked.wrong(plan)];
    })];
  }
  static at(id: string): Box {
    const line = this.stood.rooms.find(r => r.id === id)!.outline;
    const [xs, ys] = [0, 1].map(i => line.map(p => p[i as 0 | 1]).sort((a, b) => a - b)), [x, y] = [xs![0]!, ys![0]!];
    return [x, y, xs!.at(-1)! - x, ys!.at(-1)! - y];
  }
}

describe('a place stood up from its rooms and what joins them', () => {
  const { stood, asked } = House;
  it('has each of its rooms and its ways, and is true on every floor of it', () => {
    expect(stood.rooms.map(r => r.id)).toEqual(asked.rooms.map(r => r.id));
    expect(stood.ways.map(w => w.id).sort()).toEqual(['way_in', ...asked.ways.map(w => w.id)].sort());
    expect([House.floors(stood), House.wrong(stood)]).toEqual([[0, -1], []]);
  });
  it('is the same from the same seed, and another from another', () => {
    expect(StructureStood.of(asked)).toEqual(stood);
    expect(StructureStood.of({ ...asked, seed: 4 })!.rooms).not.toEqual(stood.rooms);
  });
  it('is come in by at the foot of it, with four walks about its garden', () => {
    const [x, y, w, h] = House.at('gate'), [gx, gy, gw, gh] = House.at('garth');
    const before = stood.rooms.map(r => House.at(r.id)).filter(at => at[1] + at[3] > y + h && at[0] <= x + w
      && at[0] + at[2] >= x);
    expect(before).toEqual([]);
    const about = ['east', 'north', 'south', 'west'].map(id => House.at(id)).map(([u, v, p, q]) =>
      u === gx + gw + 1 ? 'right' : u + p + 1 === gx ? 'left' : v === gy + gh + 1 ? 'foot' : v + q + 1 === gy ? 'head' : 'off');
    expect(about.sort()).toEqual(['foot', 'head', 'left', 'right']);
  });
  it('has the crypt under the stair that goes down to it, in the floor of the church', () => {
    const stair = stood.ways.find(w => w.id === 'church_crypt')!, [church, crypt] = [House.at('church'), House.at('crypt')];
    expect([stair.kind, stair.down === undefined]).toEqual(['steps', false]);
    for (const [x, y] of stair.mouth.flat()) {
      for (const [u, v, w, h] of [church, crypt]) {
        expect([x >= u && x <= u + w, y >= v && y <= v + h]).toEqual([true, true]);
      }
    }
    const [up, down] = [0, -1].map(floor => StructurePlan.of(stood, { floor }).leaving.find(l => l.id === stair.id)!);
    expect([up!.goes, up!.inside, down!.goes, down!.inside]).toEqual(['down', true, 'up', true]);
  });
  it('has coloured glass in the church, where it is on the open air, and in no other room', () => {
    const windows = StructurePlan.of(stood).shapes!.windows!;
    expect([windows.length > 0, windows.every(w => w.stained && w.room === 'church')]).toEqual([true, true]);
  });
  it('is none, where a room cannot be come to', () => {
    const ways = asked.ways.filter(w => w.b !== 'cell');
    expect(() => StructureStood.of({ ...asked, ways })).toThrow('There is no way to cell');
  });
});

describe('forms within a room', () => {
  it('sets out the same hall from its head in either direction and keeps its approach open', () => {
    for (const size of [[14, 9], [9, 14]] as const) {
      const record = House.hall(['aisle', 'dais'], size);
      expect(House.wrong(record)).toEqual([]);
      const plan = StructurePlan.of(record), [x, y, w, h] = plan.rooms[0]!.at;
      const posts = plan.fixtures.filter(f => f.kind === 'pillar');
      expect(posts.length).toBeGreaterThanOrEqual(4);
      expect(posts.length % 2).toBe(0);
      expect(record.marks.some(m => m.lies === 'steps')).toBe(true);
      expect(plan.fixtures.filter(f => f.kind === 'candlestand')).toHaveLength(2);
      for (const { kind, at: [a, b, u, v] } of plan.fixtures.filter(f => f.room === 'hall')) {
        if (kind === 'throne') { continue; }
        expect(w > h ? b + v <= y + 4 || b >= y + 5 : a + u <= x + 4 || a >= x + 5).toBe(true);
      }
      const turned = PlanTurn.of(plan), step = record.marks.find(m => m.lies === 'steps')!;
      expect(turned.shapes!.marks.find(m => m.lies === 'steps')!.tone).toBe((step.tone! + 1) % 4);
    }
  });
  it('composes the forms once, with a walk around the court and no marks in an unknown room', () => {
    const record = House.hall(['roundel', 'peristyle']), plan = StructurePlan.of(record);
    expect(House.hall(['peristyle', 'roundel', 'peristyle'])).toEqual(record);
    expect(House.wrong(record)).toEqual([]);
    const [x, y, w, h] = plan.rooms[0]!.at;
    for (const { at: [a, b, u, v] } of plan.fixtures.filter(f => f.room === 'hall')) {
      expect(a > x && b > y && a + u < x + w && b + v < y + h).toBe(true);
    }
    expect(record.marks.filter(m => m.lies === 'inlay' && m.at.length === 3)).toHaveLength(16);
    const none = new Set<string>();
    const blank = PlanKnown.of(plan, { rooms: none, ways: none, leaving: none });
    expect([blank.fixtures.filter(f => f.room), blank.shapes!.marks]).toEqual([[], []]);
    const small = House.hall([], [4, 4]);
    expect(small).toBeDefined();
    expect(House.hall(['aisle', 'dais', 'peristyle', 'roundel'], [4, 4])).toEqual(small);
  });
  it('shares the colonnade with the aisle when all four forms meet', () => {
    const hall = House.hall(['peristyle', 'roundel', 'dais', 'aisle']);
    expect(House.wrong(hall)).toEqual([]);
    const posts = hall.fixtures.filter(f => f.kind === 'pillar');
    const [x, y, w, h] = StructurePlan.of(hall).rooms[0]!.at;
    expect(posts.length).toBeGreaterThanOrEqual(4);
    for (const { at: [a, b] } of posts) {
      expect(w > h ? [y + 1, y + h - 2] : [x + 1, x + w - 2]).toContain(w > h ? b : a);
    }
  });
  it('keeps the inlay on the floor of the crypt', () => {
    const rooms = House.asked.rooms.map((r): AskedStandRoom => r.id === 'crypt' ? { ...r, forms: ['roundel'] } : r);
    const stood = StructureStood.of({ ...House.asked, rooms })!;
    expect(StructurePlan.of(stood).shapes!.marks).toEqual(StructurePlan.of(House.stood).shapes!.marks);
    const below = StructurePlan.of(stood, { floor: -1 });
    expect(below.shapes!.marks.filter(m => m.lies === 'inlay' && m.at.length === 3)).toHaveLength(16);
  });
});

describe('planting open ground', () => {
  it('leaves a passage between the outcrops of each land and keeps the crossing open when turned', () => {
    for (const land of Object.keys(landscapes) as StructureLand[]) {
      const room: AskedStandRoom = { id: 'one', name: 'the crossing', was: 'garden', size: [13, 17],
        open: true, lies: 'ground', forms: ['pass', 'grove', 'brook'],
        pieces: [{ kind: 'bench', how: 'walls', across: 2, n: 3 }] };
      const asked = { ...House.asked, land, rooms: [room], ways: [] };
      const record = StructureStood.of(asked)!;
      expect(StructureStood.of(asked)).toEqual(record);
      expect(House.wrong(record)).toEqual([]);
      const kinds = record.fixtures.filter(f => f.room === 'one').map(f => f.kind);
      expect(kinds).toContain(landscapes[land].rock);
      expect(kinds).toContain(landscapes[land].low);
      let plan = StructurePlan.of(record);
      for (let turn = 0; turn < 4; turn++) {
        const [x, y, w, h] = plan.rooms[0]!.at;
        const near: Point = w < h ? [x + w / 2, y + 3] : [x + 3, y + h / 2];
        const far: Point = [x * 2 + w - near[0], y * 2 + h - near[1]];
        const reach = new Reach(PlanStops.of(plan), 1);
        expect(reach.from(near)[reach.point(far)]).toBeGreaterThan(0);
        const shapes = plan.shapes!, marks = shapes.marks.filter(m => m.lies !== 'planks');
        const wet = PlanStops.of({ ...plan, shapes: { ...shapes, marks } });
        expect(new Reach(wet, 1).from(near)[reach.point(far)]).toBe(-1);
        plan = PlanTurn.of(plan);
      }
    }
  });
  it('stops a shot at the high rock and leaves a way through flowering ground cover', () => {
    const plan = StructurePlan.of(House.hall([])), [x, y] = plan.rooms[0]!.at;
    for (const { rock, low } of Object.values(landscapes)) {
      const fixtures = [{ kind: rock, facing: 1 as const, at: [x + 1, y + 2, 2, 2] as const },
        { kind: low, facing: 1 as const, at: [x + 5, y + 2, 1, 1] as const }];
      const { step, bolt, fine, wide } = PlanStops.of({ ...plan, fixtures });
      const a = ((y + 3) * wide + x + 2) * fine, b = ((y + 2.5) * wide + x + 5.5) * fine;
      expect([step[a], bolt[a]]).toEqual([1, rock === 'tidepool' ? 0 : 1]);
      expect([step[b], bolt[b]]).toEqual([low === 'pricklypear' ? 1 : 0, 0]);
    }
  });
});

describe('drawing open ground', () => {
  it('gives each outcrop and plant a distinct silhouette at map scale', () => {
    const plan = StructurePlan.of(House.hall([])), [x, y] = plan.rooms[0]!.at;
    const subjects = [...Object.values(landscapes).flatMap(l => [l.rock, l.low]), 'iris', 'bamboo'] as const;
    const seen = new Set<number | bigint>();
    for (const kind of subjects) {
      const fixtures = [{ kind, facing: 1 as const, room: 'hall', at: [x + 4, y + 4, 2, 2] as const }];
      const { things } = new PlanRelief({ ...plan, fixtures }, 12);
      expect(things.surfaces!.size).toBeGreaterThan(0);
      seen.add(Bun.hash(things.high));
    }
    expect(seen.size).toBe(subjects.length);
  });
});
