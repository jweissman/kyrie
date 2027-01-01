import { town, Town, Traces, type Point, type Quarter, type Side, type Structure, type StructureFixture,
  type StructureRoom, type StructureMark, type StructureTheme, type StructureThing } from 'kyr-cartographer';
import { CourtStone } from './court-stone';
import { Squares, type Rect } from './squares';
import { Ward } from './ward';

type Pitch = readonly [StructureThing, number, number, Side?, number?, number?];
interface Court {
  name: string; use: string; theme: StructureTheme; size: Point; street: number;
  trace: StructureMark;
  room?: Pick<StructureRoom, 'finish' | 'was' | 'glazing' | 'hanging'>;
  recesses: readonly Rect[];
  beds: readonly [StructureMark['lies'], Rect][];
  pieces: readonly Pitch[];
}

// Small plans for the catalogue. Each has a two-square street from one end to the other.
// Positions are local to the court, so a designer can put the same group against another row of houses.
export const courts: Record<Quarter, Court> = {
  market: {
    trace: Traces.at('petals', 20, 4.05),
    name: 'The morning market', use: 'Eight sellers face the cross street. Carts can turn at the weighing table.',
    theme: 'manor', size: [23, 13], street: 6,
    recesses: [[0, 4, 2, 2], [21, 4, 2, 2], [10, 11, 3, 2]],
    beds: [['inlay', [0, 6, 23, 0.1]], ['inlay', [0, 7.9, 23, 0.1]],
      ['tile', [10, 1, 2, 3]], ['tile', [10, 8, 2, 3]]],
    pieces: [
      ['breadstall', 1, 1], ['cheesestall', 6, 1], ['potstall', 14, 1], ['flowerstall', 19, 1],
      ['fruitstall', 1, 9, 0, 3, 2], ['spicestall', 7, 9, 2, 3, 2],
      ['silkstall', 14, 9, 0, 3, 2], ['bookstall', 20, 9, 2],
      ['counter', 10, 2, 1, 2], ['balance', 10, 9, 1, 2], ['handcart', 4, 4], ['sacks', 18, 4],
    ],
  },
  gardens: {
    trace: Traces.at('silvertrail', 9.75, 5.35),
    name: 'The rose walk', use: 'A formal walk opens at the middle onto a private seat among the roses.',
    theme: 'palace', size: [19, 14], street: 7,
    room: { was: 'garden', finish: 'fair' },
    recesses: [[0, 0, 2, 2], [17, 0, 2, 2], [0, 12, 2, 2], [17, 12, 2, 2]],
    beds: [['grass', [4, 1, 3, 5]], ['grass', [12, 1, 3, 5]], ['grass', [1, 10, 6, 2]],
      ['grass', [12, 10, 6, 2]], ['tile', [7, 0, 5, 3]]],
    pieces: [
      ['rosebower', 8, 1], ['birdbath', 9, 11], ['topiary', 7, 4], ['topiary', 11, 4],
      ['blossom', 1, 2, 1, 3, 3], ['blossom', 15, 2, 1, 3, 3],
      ['flowers', 4, 3, 1, 3, 3], ['flowers', 12, 3, 1, 3, 3],
      ['hedge', 5, 1, 1, 2], ['hedge', 12, 1, 1, 2],
      ['flowers', 1, 10, 1, 5, 2], ['flowers', 13, 10, 1, 5, 2],
      ['topiary', 6, 11], ['topiary', 12, 11],
      ['settle', 3, 12, 3, 2], ['settle', 14, 12, 3, 2],
      ['plant', 2, 12], ['plant', 16, 12], ['plant', 7, 1], ['plant', 11, 1],
    ],
  },
  schools: {
    trace: Traces.at('moonstudy', 5.35, 6.12),
    name: 'The college quadrangle',
    use: 'The class meets by the north colonnade. Readers share the lamps on the other side.',
    room: { was: 'books', finish: 'paving', glazing: 'astrolabe',
      hanging: { cut: 'banner', colour: [47, 90, 150], devices: ['book', 'moon'] } },
    theme: 'manor', size: [20, 15], street: 7,
    recesses: [[9, 0, 2, 4], [0, 14, 3, 1], [17, 14, 3, 1]],
    beds: [['planks', [1, 0, 8, 6]], ['carpet', [3, 10, 14, 4]]],
    pieces: [
      ['slates', 4, 1], ['lectern', 7, 2], ['bench', 2, 4, 3, 2], ['bench', 6, 4, 3, 2],
      ['quadrant', 14, 2], ['sundial', 12, 5], ['plant', 18, 1], ['plant', 11, 1], ['pillar', 1, 6], ['pillar', 8, 6],
      ['pillar', 11, 6], ['pillar', 18, 6], ['carrel', 4, 10], ['carrel', 9, 10], ['carrel', 14, 10],
      ['stool', 5, 11], ['stool', 10, 11], ['stool', 15, 11], ['scrollrack', 1, 11, 0, 2],
      ['shelf', 18, 11, 2, 2], ['plant', 2, 10], ['plant', 17, 10],
      ['litlamp', 7, 10], ['litlamp', 12, 10], ['litlamp', 2, 1], ['books', 1, 2], ['litlamp', 17, 5],
    ],
  },
  poor: {
    trace: Traces.at('hopscotch', 8.35, 6.15, 1),
    name: 'The pump yard', use: 'Neighbours share a pump and a drying line. A cobbler works beside the passage.',
    room: { was: 'work', finish: 'tiles', glazing: 'shutters' },
    theme: 'manor', size: [14, 12], street: 6,
    recesses: [[6, 0, 2, 3], [0, 9, 2, 3], [12, 9, 2, 3]],
    beds: [['setts', [0, 0, 6, 6]], ['planks', [8, 0, 6, 5]], ['carpet', [9, 1, 3, 3]],
      ['planks', [2, 8, 5, 4]], ['grass', [7, 8, 5, 4]]],
    pieces: [
      ['washingline', 1, 1, 1, 4], ['handpump', 2, 4], ['washboard', 4, 4], ['drain', 2, 5],
      ['waterbutt', 1, 3], ['bracketlamp', 0, 1, 0], ['plant', 5, 1],
      ['cobbler', 9, 2], ['stool', 10, 3], ['crate', 12, 1], ['litlamp', 8, 2], ['barrel', 12, 3],
      ['bench', 5, 10, 3, 2], ['litlamp', 7, 10], ['logs', 2, 10, 1, 2], ['breadoven', 2, 8, 1, 2, 2],
      ['herbbed', 9, 9, 1, 2, 2], ['flowers', 8, 9, 1, 1, 2], ['plant', 4, 9],
    ],
  },
  forges: {
    trace: Traces.at('shavings', 7.1, 11.05),
    name: 'Bell and wheel yard',
    use: 'The bell hangs by the forge. A cart can pass between the casting frame and the wheelwright’s trestles.',
    room: { was: 'work', finish: 'rough',
      hanging: { cut: 'banner', colour: [128, 44, 25], devices: ['hammer', 'wheel'] } },
    theme: 'dusk', size: [18, 13], street: 6,
    recesses: [[8, 0, 2, 4], [10, 9, 1, 4], [16, 0, 2, 1]],
    beds: [['setts', [0, 0, 8, 6]], ['tile', [11, 1, 4, 3]],
      ['planks', [1, 8, 9, 5]], ['setts', [11, 8, 7, 5]]],
    pieces: [
      ['smithforge', 1, 1], ['bellows', 5, 2, 1, 2], ['anvil', 3, 4], ['trough', 6, 4, 1, 2],
      ['bellframe', 12, 2], ['toolrail', 2, 9], ['wheelbench', 6, 9], ['grindstone', 12, 10],
      ['logs', 14, 11, 1, 3], ['handcart', 16, 4], ['brazier', 10, 3], ['brazier', 15, 3],
      ['rack', 6, 1, 1, 2], ['barrel', 1, 4], ['sawbench', 14, 9, 1, 3], ['crate', 1, 11],
      ['litlamp', 9, 9], ['brazier', 12, 8], ['logs', 14, 10, 1, 3],
    ],
  },
};

export class TownCourts {
  static fixtures(id: Quarter, [left, top]: Point, room: string): StructureFixture[] {
    return courts[id].pieces.map(([kind, x, y, facing = 1, w = 1, h = 1]) => {
      const [a, b] = Town.has(kind) ? town[kind] : [w, h];
      return { kind, facing, room, at: [left + x, top + y, facing % 2 ? a : b, facing % 2 ? b : a] };
    });
  }
  static record(id: Quarter): Structure {
    const { name, size: [w, h], street, beds, theme, use, recesses } = courts[id];
    const ground = new Squares([w + 2, h + 2], [[1, 1, w, h]]);
    const { outline } = ground.less(recesses.map(([x, y, a, b]): Rect => [x + 1, y + 1, a, b])).lines();
    return { id, kind: 'ward', principle: use, theme, land: 'forest', made: 'built', size: [w + 2, h + 2],
      rooms: [{ id, name, was: 'garden', sky: true, finish: 'setts', ...courts[id].room, outline }],
      ways: [{ id: 'west', name: 'the west street', kind: 'passage', a: id, mouth: [Ward.box([0, street + 1, 2, 2])] },
        { id: 'east', name: 'the east street', kind: 'passage', a: id, mouth: [Ward.box([w, street + 1, 2, 2])] }],
      marks: [...beds.map(([lies, [x, y, wide, deep]]) =>
        ({ lies, at: Ward.box([x + 1, y + 1, wide, deep]), ...lies === 'carpet' ? { tone: 1 } : {} })),
        ...CourtStone.of(id), courts[id].trace],
      fixtures: this.fixtures(id, [1, 1], id) };
  }
}
