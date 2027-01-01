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
    ward.thing('basin', 0, [9.8, 15.4, 6.6, 4.9]).thing('basin', 0, [16, 19.2, 2, 3.2]).thing('basin', 0, [17.8, 24.6, 1.6, 3.4])
      .thing('pillar', 0, [3.7, 17.4, 2.6, 2.4]).thing('bench', 0, [10.6, 21.55, 2, 0.6]);
    ward.thing('basin', 1, [10.7, 7.3, 4.6, 3.7]).thing('basin', 1, [12.2, 11, 1.4, 1.1]).thing('basin', 1, [12.3, 13.6, 1.4, 1.4]);
    ward.thing('basin', 2, [10.3, 1, 5.4, 3.1]).thing('basin', 2, [12.5, 4, 1.4, 0.7]).thing('basin', 2, [12.4, 6.1, 1.4, 0.9]);
    return new WardFloors({ ...ward.record({ id: 'grove-corner', principle: 'one water, from the top to the foot',
      land: 'under', theme: 'palace' }), masses: [] }, this.floors);
  }
  static laid(key: string, kind: string): Laid {
    const laid = (this.made ??= this.ward()).laid(key, kind), { storeyed } = laid;
    return { ...laid, storeyed: { ...storeyed!, solids: { of: 'grove-corner', at: [0, 0], across: 25,
      seen: [-4, -6, 30, 36], ahead: 6.5, under: ['hollow_stair'], opens: 3.2,
      over: [{ id: 'crown', outline: [[-6, 13], [7.5, 13], [7.5, 22], [-6, 22]], from: 9, to: 14, roof: 'flat', stuff: 'timber' }] } } };
  }
}
