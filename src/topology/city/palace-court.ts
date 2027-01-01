import type { Laid } from '../arenas/arena-types';
import { Ward } from './ward';
import { WardFloors, type WardFloor } from './ward-floors';

// The Basin Court, inside the king's house at Dun Rierdan, between the old fortress and the front; of solids
// (web/solids): a basin, a terrace over the north door with a stair to it, and the way south between two piers. Only
// where one may walk, and what stops a step, is told here. Its ways are called as the city's own passages are.
export class PalaceCourt {
  // Where the first square of the solids is in it.
  private static readonly at = [4, 1] as const;
  private static readonly floors: Readonly<Record<string, WardFloor>> = {
    'palace-court': { floor: 0,
      own: { thing: 'the basin', who: 'a halberdier in a tabard' }, name: 'The Basin Court', asks: 'North, the old fortress; south, his front door.',
      start: [13, 8], theme: 'palace', stands: [{ id: 'north_door', at: [10.2, 7.4], facing: 1 },
        { id: 'by_the_basin', at: [16, 10.4], facing: 2 }, { id: 'south_gate', at: [10, 12.4], facing: 3 },
        { id: 'stair_foot', at: [22.8, 9], facing: 2 }] },
    'palace-court-terrace': { floor: 1,
      own: { thing: 'the parapet over the Concourse', who: 'Prince Lothar' }, name: 'The long terrace', asks: 'Over the door, and level with the eaves.',
      start: [13, 4.6], theme: 'palace', stands: [{ id: 'over_the_door', at: [13, 5.3], facing: 1 }] } };
  static readonly kinds: readonly string[] = Object.keys(this.floors);
  private static made: WardFloors | undefined;
  private static ward(): WardFloors {
    const [x, y] = this.at, ward = new Ward([28, 18], { 0: 'paving' });
    ward.level(0, ['court', 'the court'], [[3, 6, 23, 7], [11, 0, 4, 6], [11, 13, 4, 5]])
      .level(1, ['terrace', 'the terrace'], [[3, 3, 23, 3], [16, 6, 6, 2]])
      .stair('terrace_stair', 1, [18, 6, 4, 2], 0);
    ward.end(0, [11, 1, 4, 1], 'to_fortress').end(0, [11, 16, 4, 1], 'house_front');
    ward.thing('basin', 0, [x + 8, y + 8.4, 2, 2]);
    for (const a of [0.2, 3.1, 6.35, 11.65]) { ward.thing('pillar', 0, [x + a - 0.5, y + 5]); }
    for (const [a, b] of [[4.7, 5.75], [4.9, 12.1], [13.1, 12.1]] as const) {
      ward.thing('cypress', 0, [x + a - 0.5, y + b - 0.5]);
    }
    // Its rails are solids, and no low wall is built of it besides.
    return new WardFloors({ ...ward.record({ id: 'palace-court', principle: 'one court, seen at a glance',
      land: 'under', theme: 'palace' }), masses: [] }, this.floors);
  }
  static laid(key: string, kind: string): Laid {
    const laid = (this.made ??= this.ward()).laid(key, kind), { storeyed } = laid;
    return { ...laid, storeyed: { ...storeyed!, solids: { of: 'palace-court', at: this.at } } };
  }
}
