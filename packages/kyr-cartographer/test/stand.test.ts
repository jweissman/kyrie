import { describe, expect, it } from 'bun:test';
import { PlanChecks, PlanWalked, StructurePlan, StructureStood, StructureWalked, type AskedStandRoom,
  type AskedStandWay, type Box, type Point, type StandAsked, type Structure } from '../src/index';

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
