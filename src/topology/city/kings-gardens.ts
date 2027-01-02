import type { Laid } from '../arenas/arena-types';
import { GardenPlan } from './garden-plan';
import type { Rect } from './squares';
import { Ward } from './ward';
import { WardFloors, type WardFloor } from './ward-floors';

// The king's gardens whole (GardenPlan): the ground; over it the Rose Terrace, and the first gallery of the aviary and
// the middle terrace of the grove, which are all of one height; the spring and the second gallery; and the aviary's
// top, from which the whole walk is seen. Of solids (web/solids).
export class KingsGardens {
  private static readonly floors: Readonly<Record<string, WardFloor>> = {
    'kings-gardens': { floor: 0, name: 'The King\'s Gardens',
      asks: 'West by the yews to the kings; south over the lawn to the aviary.',
      start: [92, 23.6], theme: 'palace', stands: [{ id: 'by_the_pool', at: [96.2, 19.6], facing: 0 },
        { id: 'before_the_kings', at: [47, 24], facing: 0 }, { id: 'at_the_heart', at: [34, 89], facing: 1 },
        { id: 'by_the_shore', at: [95, 104], facing: 2 }],
      own: { thing: 'the falls', who: 'the nun with the besom of grey feathers' } },
    'kings-gardens-terrace': { floor: 1, name: 'The Rose Terrace', asks: 'The labyrinth is seen whole from here.',
      start: [40, 50], theme: 'palace', stands: [{ id: 'at_the_rail', at: [33, 53], facing: 1 }],
      own: { thing: 'the rose walk', who: 'Ysolt Marrick' } },
    'kings-gardens-spring': { floor: 2, name: 'The Second Gallery', asks: 'Level with the spring.',
      start: [95, 91.5], theme: 'palace', own: { thing: 'the perches', who: 'the birds of the second gallery' } },
    'kings-gardens-crown': { floor: 3, name: 'The Top of the Aviary',
      asks: 'The whole walk from above, and the city past it.',
      start: [95, 69], theme: 'palace', own: { thing: 'the highest perch', who: 'the oldest bird' } } };
  // How many squares are seen across from each, and how far to the north of whoever stands there the view is.
  private static readonly seen: Readonly<Record<string, readonly [across: number, ahead: number]>> = {
    'kings-gardens': [26, 5], 'kings-gardens-terrace': [80, -22], 'kings-gardens-spring': [34, 4],
    'kings-gardens-crown': [64, 6] };
  // What opens about whoever is under it: the yews, the hedges of the labyrinth, and the trees.
  private static readonly over = [[61, 22, 28, 7], [5, 65, 56, 46], ...GardenPlan.trees.map(([x, y]) => [x - 3, y - 7,
    6, 10])]
    .map(([x, y, w, h], i) => ({ id: `over_${i + 1}`, from: 1, to: 6, roof: 'flat' as const, stuff: 'timber' as const,
      outline: Ward.box([x!, y!, w!, h!]) }));
  static readonly kinds: readonly string[] = Object.keys(this.floors);
  // A place of the grove, which has measures of its own, by those of the whole.
  private static grove(this: void, [x, y, w, h]: Rect): Rect {
    const [dx, dy] = GardenPlan.grove;
    return [x + dx, y + dy, w, h];
  }
  private static made: WardFloors | undefined;
  private static ward(): WardFloors {
    const { grove } = this, { size, storey, stairs } = GardenPlan, ward = new Ward(size, { 0: 'paving' }, storey);
    const [broad, narrow, higher, logs] = ([[1, 14, 2, 5], [17, 9, 2, 4], [4, 3, 3, 4],
      [18, 4, 2, 3]] as const).map(grove);
    // The great stone by the pool stops one, and the way goes on both sides of it.
    const plots = [[[1, 21, 20, 9], [1, 19, 2, 2], [7, 19, 14, 2], [3, 16, 7, 1], [7, 17, 3, 2],
      [7, 15, 3, 1], [8, 12, 11, 3], [17, 15, 4, 4]], [[1, 7, 20, 8]],
      [[1, 1, 20, 6]], []] as const satisfies readonly (readonly Rect[])[];
    const own = [[broad!, narrow!], [broad!, narrow!, higher!, logs!], [higher!, logs!], []];
    for (const [i, [id, name]] of ([['gardens', 'the gardens'], ['terrace', 'the terrace'], ['spring', 'the spring'],
      ['crown', 'the crown']] as const).entries()) {
      ward.level(i, [id, name], [...GardenPlan.floor(i), ...plots[i]!.map(grove), ...own[i]!]);
    }
    ward.stair('broad_stair', 1, broad!, 1).stair('hollow_stair', 1, narrow!, 1).stair('spring_stair', 2, higher!, 1)
      .stair('log_stair', 2, logs!, 1).stair('long_stair', 1, stairs.long_stair, 0)
      .stair('rose_stair', 1, stairs.rose_stair, 1).stair('first_turn', 1, stairs.first_turn, 0)
      .stair('second_turn', 2, stairs.second_turn, 2).stair('third_turn', 3, stairs.third_turn, 0);
    ward.end(0, [120, 61, 1, 4], 'court');
    for (const [floor, at] of [[0, [9.8, 15.4, 6.6, 4.9]], [0, [16, 19.2, 2, 3.2]], [0, [17.8, 24.6, 1.6, 5.4]],
      [1, [10.7, 7.3, 4.6, 3.7]], [1, [12.2, 11, 1.4, 1.1]], [1, [12.3, 13.6, 1.4, 1.4]], [2, [10.3, 1, 5.4, 3.1]],
      [2, [12.5, 4, 1.4, 0.7]], [2, [12.4, 6.1, 1.4, 0.9]]] as const) { ward.thing('basin', floor, grove(at)); }
    return new WardFloors({ ...ward.record({ id: 'kings-gardens', principle: 'each place shows the next',
      land: 'under', theme: 'palace' }), masses: [] }, this.floors);
  }
  static laid(key: string, kind: string): Laid {
    const laid = (this.made ??= this.ward()).laid(key, kind), { storeyed } = laid, [across, ahead] = this.seen[kind]!;
    return { ...laid, storeyed: { ...storeyed!, solids: { of: 'kings-gardens', at: [0, 0], across, ahead,
      seen: [-6, -8, 146, 134], under: ['hollow_stair'], opens: 3.2,
      over: this.over } } };
  }
}
