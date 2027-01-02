import type { Laid } from '../arenas/arena-types';
import { Ward } from './ward';
import { WardFloors, type WardFloor } from './ward-floors';

// One bay of the Salt Quay of Dun Rierdan (salt_quay), made of solids (web/solids): a strip of paving over the water, a
// store with its jars, a gallery before the loft over it, and one stair. Only where one may walk, and what stops a
// step, is told here. Its ways are called as the city's own passages are: the lane goes on by the west, and the Quay
// Stairs up to the gallery and by its east end to Playhouse Row; and the Salt-Wives' door is in the wall.
export class HarbourBay {
  // Where the first square of the solids is in it.
  private static readonly at = [6, 3.6] as const;
  private static readonly floors: Readonly<Record<string, WardFloor>> = {
    'harbour-bay': { floor: 0, name: 'The Salt Quay', asks: 'The Quay Stairs go up to Playhouse Row; the lane, west.',
      start: [12, 10.9], theme: 'basalt', stands: [{ id: 'store_mouth', at: [12.4, 9.4], facing: 1 },
        { id: 'under_the_lamp', at: [12.7, 11], facing: 1 }, { id: 'quay_edge', at: [9.6, 12.2], facing: 3 },
        { id: 'stair_foot', at: [21.4, 12], facing: 2 },
        { id: 'at_the_slab', at: [3.7, 8.7], facing: 1 }, { id: 'before_the_slab', at: [3.7, 11.4], facing: 3 }] },
    'harbour-bay-gallery': { floor: 1, name: 'The Quay Stairs', asks: 'Boards over the store; Playhouse Row is east.',
      start: [11, 7], theme: 'basalt', stands: [{ id: 'at_the_rail', at: [10.5, 8.4], facing: 1 }] } };
  // The water off the quay, and how far down it is (web/solids/quay-measures.ts).
  private static readonly brinks: Laid['brinks'] = [{ at: [0, 13, 24, 7], deep: 2.55 }];
  // It is a strip with three ways in, and whoever comes by them is at once in reach: as many came as in the hall, and
  // did less than a quarter of the harm in two minutes. So twice as many come of those who harm from afar.
  private static readonly throws = 2;
  static readonly kinds: readonly string[] = Object.keys(this.floors);
  private static made: WardFloors | undefined;
  private static ward(): WardFloors {
    const [x, y] = this.at, ward = new Ward([24, 20], { 0: 'setts', 1: 'boards' });
    ward.level(0, ['quay', 'the quay'], [[1, 8, 22, 5], [10, 6, 1, 2], [5, 7, 2, 1]])
      .level(1, ['gallery', 'the gallery'], [[1, 6, 22, 3], [14, 9, 6, 2]])
      .stair('stair', 1, [16, 9, 4, 2], 0);
    ward.end(0, [1, 10, 1, 3], 'quay_draper').end(1, [22, 6, 1, 3], 'row_quay')
      .end(0, [5, 6, 2, 2], 'salt_in');
    ward.thing('altar', 0, [x - 3.1, y + 5.75, 1.6, 0.8]);
    // The posts of the gallery, and the jars before the store.
    for (const [a, b] of [[-3.7, 5], [1.9, 5], [7.35, 5], [14.3, 5], [7.95, 7.15]] as const) {
      ward.thing('pillar', 0, [x + a - 0.5, y + b - 0.5]);
    }
    for (const [a, b] of [[6.5, 4.92], [2.6, 4.92]] as const) {
      ward.thing('jar', 0, [x + a - 0.5, y + b - 0.5]);
    }
    // Its rails are solids, and no low wall is built of it besides.
    return new WardFloors({ ...ward.record({ id: 'harbour-bay', principle: 'one bay, finished', land: 'under',
      theme: 'basalt' }), masses: [] }, this.floors);
  }
  static laid(key: string, kind: string): Laid {
    const laid = (this.made ??= this.ward()).laid(key, kind), { storeyed } = laid;
    // The wall and the water go on past where anybody walks, on either hand.
    return { ...laid, ...kind === 'harbour-bay' && { brinks: this.brinks, throws: this.throws }, storeyed: { ...storeyed!,
      solids: { of: 'quay-bay', at: this.at, seen: [-4.5, -1.5, 31, 21.5] } } };
  }
}
