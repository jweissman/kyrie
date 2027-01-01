import { Sockets, type Box, type Side, type StructureFixture, type StructureRoom, type StructureThing,
  type StructureWay } from 'kyr-cartographer';
import { Ward } from './ward';

type Piece = [StructureThing, ...Box, Side?];
interface Bay {
  name: string; wide: number; opening: number;
  room: Pick<StructureRoom, 'was' | 'finish' | 'glazing' | 'window'>;
  pieces: Piece[];
}
const bays: Record<Recess, Bay> = {
  oriel: {
    name: 'the window seat', wide: 4, opening: 4, room: { was: 'rest', finish: 'boards', glazing: 'arbour' },
    pieces: [['windowseat', 0, 0, 4, 1], ['plant', 0, 1, 1, 1], ['stool', 3, 1, 1, 1]],
  },
  inglenook: {
    name: 'the inglenook', wide: 6, opening: 4, room: { was: 'hall', finish: 'tiles' },
    pieces: [['hearth', 2, 0, 2, 1], ['settle', 0, 1, 1, 2, 0], ['settle', 5, 1, 1, 2, 2],
      ['logs', 0, 0, 2, 1], ['jar', 5, 0, 1, 1]],
  },
  reader: {
    name: 'the reading alcove', wide: 6, opening: 4, room: { was: 'study', finish: 'fair', window: 'stag' },
    pieces: [['writingdesk', 2, 0, 2, 1], ['shelf', 0, 0, 1, 2, 0], ['shelf', 5, 0, 1, 2, 2],
      ['stool', 2, 1, 1, 1], ['litlamp', 4, 0, 1, 1]],
  },
  shop: {
    name: 'the stockroom', wide: 8, opening: 2, room: { was: 'store', finish: 'boards' },
    pieces: [['crate', 0, 0, 1, 1], ['crate', 0, 1, 1, 1], ['barrel', 7, 0, 1, 1],
      ['sacks', 6, 0, 1, 1]],
  },
};
export type Recess = 'oriel' | 'inglenook' | 'reader' | 'shop';

// Seat the opening one square into each floor. The shop uses the last two squares of its wall for
// access from the street, leaving a solid backing for the hinged board. Turn the joined plan as one.
export class Recesses {
  static join(kind: Recess, host: Box, parent: string, id = parent + '-' + kind) {
    const { wide, opening, name, room, pieces } = bays[kind];
    if (host[2] < wide || host[3] < 1) { throw new Error('The recess needs a wider or deeper floor'); }
    const left = host[0] + Math.floor((host[2] - wide) / 2);
    const offset = kind === 'shop' ? wide - opening : (wide - opening) / 2;
    const near = Sockets.edge([left + offset, host[1], opening, host[3]], 3, opening, 1);
    const far = Sockets.edge([offset, 0, opening, 3], 1, opening, 1);
    const { by: [x, y], span } = Sockets.join(near, far, 1);
    const annex: StructureRoom = { id, name, ...room, outline: Ward.box([x, y, wide, 3]) };
    const way: StructureWay = { id: id + '-entry', a: parent, b: id, name, kind: 'passage', mouth: [Ward.box(span)] };
    const fixtures = pieces.map(([piece, u, v, w, h, facing = 1]): StructureFixture =>
      ({ kind: piece, room: id, at: [x + u, y + v, w, h], facing }));
    if (kind === 'shop') {
      fixtures.push({ kind: 'table', room: id, at: [x + 1, y, 4, 2], facing: 1, laid: 'stitching' });
      fixtures.unshift({ kind: 'dropcounter', room: parent, at: [x + 1, host[1], 3, 1], facing: 1 });
    }
    return { annex, way, fixtures };
  }
}
