import type { Laid } from '../arenas/arena-types';
import { Ward } from './ward';
import { WardFloors, type WardFloor } from './ward-floors';

// One bay of the Salt Quay of Dun Rierdan (salt_quay), made of solids (web/solids): a strip of paving over the water, a
// store with its jars, a gallery before the loft over it, and one stair. Only where one may walk, and what stops a
// step, is told here. Its ways are called as the city's own passages are: the lane goes on by the west, and the Quay
// Stairs up to the gallery and by its east end to Playhouse Row.
export class HarbourBay {
  // Where the first square of the solids is in it.
  private static readonly at = [1, 3.6] as const;
  private static readonly floors: Readonly<Record<string, WardFloor>> = {
    'harbour-bay': { floor: 0, name: 'The Salt Quay', asks: 'The Quay Stairs go up to Playhouse Row; the lane, west.',
      start: [7, 10.9], theme: 'basalt', stands: [{ id: 'store_mouth', at: [7.4, 9.4], facing: 1 },
        { id: 'under_the_lamp', at: [7.7, 11], facing: 1 }, { id: 'quay_edge', at: [4.6, 12.2], facing: 3 },
        { id: 'stair_foot', at: [16.4, 12], facing: 2 }] },
    'harbour-bay-gallery': { floor: 1, name: 'The Quay Stairs', asks: 'Boards over the store; Playhouse Row is east.',
      start: [6, 7], theme: 'basalt', stands: [{ id: 'at_the_rail', at: [5.5, 8.4], facing: 1 }] } };
  static readonly kinds: readonly string[] = Object.keys(this.floors);
  private static made: WardFloors | undefined;
  private static ward(): WardFloors {
    const [x, y] = this.at, ward = new Ward([19, 20], { laid: { 0: 'setts', 1: 'boards' }, from: 2 });
    ward.level(0, ['quay', 'the quay'], [[1, 8, 17, 5], [5, 6, 1, 2]])
      .level(1, ['gallery', 'the gallery'], [[1, 6, 17, 3], [9, 9, 6, 2]])
      .stair('stair', 1, [11, 9, 4, 2], 0);
    ward.end(0, [1, 10, 1, 3], 'quay_draper').end(1, [17, 6, 1, 3], 'row_quay');
    // The posts of the gallery, and the jars before the store.
    for (const [a, b] of [[1.9, 5], [7.35, 5], [14.3, 5], [7.95, 7.15]] as const) {
      ward.thing('pillar', 0, [x + a - 0.5, y + b - 0.5]);
    }
    for (const [a, b] of [[6.5, 4.92], [2.6, 4.92], [1.15, 4.9]] as const) {
      ward.thing('jar', 0, [x + a - 0.5, y + b - 0.5]);
    }
    return new WardFloors(ward.record({ id: 'harbour-bay', principle: 'one bay, finished', land: 'under',
      theme: 'basalt' }), this.floors);
  }
  static laid(key: string, kind: string): Laid {
    const laid = (this.made ??= this.ward()).laid(key, kind), { storeyed } = laid;
    return { ...laid, storeyed: { ...storeyed!, solids: { of: 'quay-bay', at: this.at } } };
  }
}
