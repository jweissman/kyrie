import type { Laid } from '../arenas/arena-types';
import { Ward } from './ward';
import { WardFloors, type WardFloor } from './ward-floors';

// One bay of a harbour's quay, made of solids (web/solids): a strip of paving over the water, a store with its jars, a
// gallery before the loft over it, and one stair. Only where one may walk, and what stops a step, is told here.
export class HarbourBay {
  // Where the first square of the solids is in it.
  private static readonly at = [5, 3.6] as const;
  private static readonly floors: Readonly<Record<string, WardFloor>> = {
    'harbour-bay': { floor: 0, name: 'A bay of the quay', asks: 'A lamp, a store of jars, and the water under it.',
      start: [11, 10.9], theme: 'basalt' },
    'harbour-bay-gallery': { floor: 1, name: 'The gallery', asks: 'Boards over the store\'s mouth.', start: [10, 6.5],
      theme: 'basalt' } };
  static readonly kinds: readonly string[] = Object.keys(this.floors);
  private static made: WardFloors | undefined;
  private static ward(): WardFloors {
    const [x, y] = this.at, ward = new Ward([26, 20], { laid: { 0: 'setts', 1: 'boards' }, from: 2 });
    ward.level(0, ['quay', 'the quay'], [[4, 8, 17, 5], [9, 6, 1, 2]])
      .level(1, ['gallery', 'the gallery'], [[4, 6, 17, 3], [13, 9, 6, 2]])
      .stair('stair', 1, [15, 9, 4, 2], 0);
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
