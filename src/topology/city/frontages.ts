import { Street, street, type Box, type Point, type Side, type StructureFixture,
  type StructureMark, type StructureThing } from 'kyr-cartographer';
import { Ward } from './ward';

type Setting = [StructureThing, number, number, Side?, number?, number?];
interface Bay { paving: [StructureMark['lies'], Box][]; pieces: Setting[] }
const bays = {
  inn: {
    paving: [['slabs', [2, 0, 4, 2]]],
    pieces: [['noticeboard', 3, 0], ['bootscraper', 5, 0], ['hitchrail', 0, 0], ['mountingblock', 0, 1]],
  },
  service: {
    paving: [['slabs', [0, 0, 6, 3]]],
    pieces: [['rainbarrel', 2, 0], ['runnel', 2, 1], ['oakdoor', 0, 0], ['bootscraper', 0, 1],
      ['shutterbox', 3, 0], ['cellarhatch', 3, 1]],
  },
  garden: {
    paving: [['slabs', [2, 0, 2, 3]]],
    pieces: [['vinewall', 0, 0], ['wicket', 4, 0], ['wicket', 4, 1, 2], ['milestone', 0, 2]],
  },
  laundry: {
    paving: [['slabs', [0, 0, 3, 3]], ['planks', [3, 0, 3, 2]]],
    pieces: [['wellhouse', 0, 0], ['washboard', 3, 0, 1, 2, 1], ['waterbutt', 5, 0], ['drain', 3, 2]],
  },
  votive: {
    paving: [['tile', [1, 0, 4, 3]]],
    pieces: [['streetshrine', 2, 0], ['flowerbox', 0, 0], ['flowerbox', 4, 0],
      ['kneeler', 2, 2, 3], ['kneeler', 3, 2, 3]],
  },
} satisfies Record<string, Bay>;
export type Frontage = keyof typeof bays;

// Six squares along the wall and four out from it. The fourth row stays free, even at the kneelers.
// Place by the upper left of the turned rectangle. The paving and its fittings travel together.
export class Frontages {
  private static turn(origin: Point, facing: Side, box: Box): Box {
    const [x, y, w, h] = box;
    const [u, v, a, b] = ([[y, 6 - x - w, h, w], box, [4 - y - h, x, h, w],
      [6 - x - w, 4 - y - h, w, h]] as const)[facing];
    return [origin[0] + u, origin[1] + v, a, b];
  }
  static at(id: Frontage, origin: Point, room: string, facing: Side = 1) {
    const { pieces, paving }: Bay = bays[id];
    const fixtures = pieces.map(([kind, x, y, side = 1, width = 1, depth = 1]): StructureFixture => {
      const [across, deep] = Street.has(kind) ? street[kind] : [width, depth];
      const [w, h] = side % 2 ? [across, deep] : [deep, across];
      return { kind, at: this.turn(origin, facing, [x, y, w, h]), room, facing: ((side + facing + 3) % 4) as Side };
    });
    const marks = paving.map(([lies, box]): StructureMark => ({ lies, at: Ward.box(this.turn(origin, facing, box)) }));
    return { fixtures, marks };
  }
}
