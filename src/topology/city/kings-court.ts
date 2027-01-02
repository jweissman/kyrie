import type { Laid } from '../arenas/arena-types';
import { Ward } from './ward';
import { WardFloors, type WardFloor } from './ward-floors';

// The King's Court of Dun Rierdan (king_court), before the front of his house, where the Law Steps come up: the
// fountain in the middle, his gardens on three sides over it, and three stairs to those, so that one goes about it and
// not only through. One straight line goes up the middle of it, from the Steps to the door (DR-734). Of solids
// (web/solids).
export class KingsCourt {
  private static readonly floors: Readonly<Record<string, WardFloor>> = {
    'kings-court': { floor: 0,
      own: { thing: 'the petitioners\' benches', who: 'Lord Warden Cassian Verrall' }, name: 'The King\'s Court', asks: 'North, the house of the king; south, the Law Steps.',
      start: [18, 26], theme: 'palace', stands: [{ id: 'by_the_fountain', at: [13.4, 20.5], facing: 0 },
        { id: 'stair_foot', at: [14, 14.4], facing: 1 }, { id: 'law_steps', at: [15.4, 26], facing: 0 }] },
    'kings-court-gardens': { floor: 1,
      own: { thing: 'the sunniest spot of it', who: 'the small dog that belongs to nobody' }, name: 'The king\'s gardens', asks: 'About the court, and over it.',
      start: [18, 9], theme: 'palace', stands: [{ id: 'house_door', at: [15.6, 8.4], facing: 1 },
        { id: 'west_garden', at: [7.2, 15], facing: 0 }, { id: 'east_garden', at: [28.8, 15], facing: 2 }] } };
  static readonly kinds: readonly string[] = Object.keys(this.floors);
  private static made: WardFloors | undefined;
  private static ward(): WardFloors {
    const ward = new Ward([36, 29], { 0: 'paving' }, 2.4);
    // Each stair is on the squares of both.
    const stairs = [[13, 10, 10, 3], [4, 21, 4, 4], [28, 21, 4, 4]] as const;
    ward.level(0, ['court', 'the court'], [[9, 13, 18, 12], [3, 25, 30, 3], [1, 25, 2, 2], ...stairs])
      .level(1, ['gardens', 'the gardens'], [[3, 7, 30, 3], [3, 10, 6, 11], [27, 10, 6, 11], [9, 10, 4, 3],
        [23, 10, 4, 3], [16, 6, 4, 1], ...stairs])
      .stair('grand_stair', 1, stairs[0], 1).stair('west_stair', 1, stairs[1], 1)
      .stair('east_stair', 1, stairs[2], 1);
    ward.end(0, [15, 27, 6, 1], 'to_court').end(0, [1, 25, 1, 2], 'postern').end(1, [16, 5, 4, 2], 'court_tower');
    ward.thing('basin', 0, [15, 16.1, 6, 6]);
    for (const x of [11, 25]) { ward.thing('trough', 0, [x - 1.2, 13, 2.4, 1.4]); }
    for (const x of [4.4, 31.6]) {
      // Of a knot its border is as low as the knee, and nobody steps over it to the tree within (GrandGardens).
      for (const y of [11.6, 14.9, 18.2]) {
        ward.thing('cypress', 1, [x - 0.5, y - 0.5])
          .lays(1, { kind: 'hedge', at: [x < 18 ? 3 : x - 1.62, y - 1.62, 3.02, 3.24], facing: 1, high: 0.5 });
      }
    }
    return new WardFloors({ ...ward.record({ id: 'kings-court', principle: 'one line, seen from its beginning',
      land: 'under', theme: 'palace' }), masses: [] }, this.floors);
  }
  static laid(key: string, kind: string): Laid {
    const laid = (this.made ??= this.ward()).laid(key, kind), { storeyed } = laid;
    // Whoever comes up by a side stair stands clear of the knot that is over it.
    const beside: Readonly<Partial<Record<string, number>>> = kind === 'kings-court-gardens'
      ? { west_stair: 6.6, east_stair: 29.4 } : {};
    const spawns = laid.spawns.map(s => ({ ...s, at: [beside[s.id] ?? s.at[0], s.at[1]] as const }));
    return { ...laid, spawns, stops: { basin: 'step' }, storeyed: { ...storeyed!, beside: true,
      solids: { of: 'kings-court', at: [0, 0], across: 44, seen: [-2, -13, 40, 42], ahead: 9, under: [] } } };
  }
}
