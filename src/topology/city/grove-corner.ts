import type { Point } from 'kyr-cartographer';
import type { Laid } from '../arenas/arena-types';
import { Ward } from './ward';
import { WardFloors, type WardFloor } from './ward-floors';

// A corner of the king's gardens, in three terraces (DR-736, DR-738, OR-14364): the spring of the city breaks out of
// the rock under the old fortress and falls from each to the next. One walks over it at the top, beside it in the
// middle, and behind it below, in a hollow of the rock. On the west a broad stair goes up from each, and on the east a
// back one, out of the hollow, so that whoever goes up by the one comes down by the other. Of solids (web/solids).
export class GroveCorner {
  private static readonly floors: Readonly<Record<string, WardFloor>> = {
    'grove-corner': { floor: 0, name: 'The Falls', asks: 'The path goes west to the statues and east to the court.',
      start: [4, 23.6], theme: 'palace', stands: [{ id: 'by_the_pool', at: [8.2, 19.6], facing: 0 },
        { id: 'behind_the_water', at: [11.6, 13.6], facing: 1 },
        { id: 'with_the_besom', at: [6.6, 22.3], facing: 0 }, { id: 'on_the_bench', at: [11.6, 22.5], facing: 1 }],
      own: { thing: 'the falls', who: 'the nun with the besom of grey feathers' },
      roosts: [{ at: [13.6, 25.6], reach: 1.5, many: 6 }, { at: [5.4, 25.4], reach: 1.2, many: 0 }] },
    'grove-terrace': { floor: 1, name: 'The Rose Terrace', asks: 'Level with the long terrace of the house.',
      start: [5, 11], theme: 'palace', stands: [{ id: 'over_the_pool', at: [9, 14], facing: 1 },
        { id: 'among_the_roses', at: [7.4, 10.9], facing: 1 }],
      own: { thing: 'the rose walk', who: 'Ysolt Marrick' } },
    'grove-spring': { floor: 2, name: 'The Spring', asks: 'Out of the rock that the old fortress stands on.',
      start: [6, 2.5], theme: 'palace', stands: [{ id: 'at_the_spring', at: [10.4, 5.4], facing: 3 }],
      own: { thing: 'the stone lip of the spring', who: 'the birds that sit in a row' },
      roosts: [{ at: [9.4, 5.2], reach: 1.1, many: 7 }, { at: [15.6, 4.9], reach: 1, many: 0 }] } };
  // The water of each floor, by its line, as it lies among the solids (GroveWater): nobody wades, and it is gone
  // over by its stones, or by a slab, where it is left open so far that one's middle keeps to them.
  private static readonly water: readonly (readonly (readonly Point[])[])[] = [
    [[[11.3, 15.4], [14.7, 15.4], [16.6, 16.4], [17, 17.4], [16.9, 19], [18, 20], [18.6, 22.5],
      [16.8, 22.5], [16.3, 20.5], [15.8, 20.1], [15.1, 20.2], [14.3, 20.7], [11.5, 20.7], [10.8, 20.2],
      [9.5, 19.6], [9.2, 18], [9.25, 17.3], [9.9, 16.4]], [[17.7, 24.5], [19.3, 24.5], [19.6, 28], [18, 28]]],
    [[[12.4, 7.4], [13.9, 7.4], [15, 8], [15.6, 9], [15.3, 10.2], [14.7, 10.9], [13.7, 11.1], [13.6, 11.8],
      [12.1, 11.8], [12.1, 11.1], [11.3, 10.9], [10.8, 10.2], [10.6, 9], [11.1, 8]],
      [[12.1, 14], [13.7, 14], [13.9, 15], [12.3, 15]]],
    [[[11.4, 1], [14.7, 1], [15.3, 1.5], [15.9, 2.5], [15.4, 3.6], [14.1, 4.3], [12.3, 4.3], [10.9, 3.6],
      [10.2, 2.5], [10.9, 1.5]], [[12.3, 6.5], [14, 6.5], [14, 7], [12.3, 7]]]];
  static readonly kinds: readonly string[] = Object.keys(this.floors);
  private static made: WardFloors | undefined;
  private static ward(): WardFloors {
    const ward = new Ward([22, 29], { 0: 'paving' }, 3.4);
    const [broad, narrow, higher, logs] = [[1, 14, 2, 5], [17, 9, 2, 4], [4, 3, 3, 4], [18, 4, 2, 3]] as const;
    ward.level(0, ['grove', 'the grove'], [[1, 19, 20, 9], [3, 16, 7, 3], [7, 15, 3, 1], [8, 12, 11, 3], [17, 15, 4, 4], broad, narrow])
      .level(1, ['terrace', 'the rose terrace'], [[1, 7, 20, 8], broad, higher, logs])
      .level(2, ['spring', 'the spring'], [[1, 1, 20, 6]])
      .stair('broad_stair', 1, broad, 1).stair('hollow_stair', 1, narrow, 1).stair('spring_stair', 2, higher, 1)
      .stair('log_stair', 2, logs, 1);
    ward.end(0, [1, 22, 1, 3], 'statues').end(0, [20, 22, 1, 3], 'court').end(1, [1, 9, 1, 3], 'long_terrace');
    for (const [floor, all] of GroveCorner.water.entries()) {
      for (const line of all) { ward.shape(floor, line, { lies: 'water' }); }
    }
    ward.thing('pillar', 0, [3.7, 17.4, 2.6, 2.4]).thing('bench', 0, [10.6, 21.55, 2, 0.6]);
    return new WardFloors({ ...ward.record({ id: 'grove-corner', principle: 'one water, from the top to the foot',
      land: 'under', theme: 'palace' }), masses: [] }, this.floors);
  }
  static laid(key: string, kind: string): Laid {
    const laid = (this.made ??= this.ward()).laid(key, kind), { storeyed } = laid;
    return { ...laid, storeyed: { ...storeyed!, solids: { of: 'grove-corner', at: [0, 0],
      across: 25, wet: true, seen: [-4, -6, 30, 36], ahead: 6.5, under: ['hollow_stair'], opens: 3.2,
      over: [{ id: 'crown', outline: [[-6, 13], [7.5, 13], [7.5, 22], [-6, 22]], from: 9, to: 14, roof: 'flat', stuff: 'timber' }] } } };
  }
}
