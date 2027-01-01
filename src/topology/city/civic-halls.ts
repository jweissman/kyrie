import { Sockets, traditions, type Box, type Glazing, type Point, type Side, type Structure,
  type StructureFinish, type StructureFixture, type StructureMark, type StructureTheme,
  type StructureThing, type StructureWay, type Tradition } from 'kyr-cartographer';
import { CourtStone } from './court-stone';
import { Ward } from './ward';

type Furnishing = [StructureThing, ...Box, Side?];
type Surface = [StructureMark['lies'], ...Box];
interface Hall {
  name: string; principle: string; finish: StructureFinish; theme: StructureTheme; glazing?: Glazing;
  line: Point[]; floor: Surface[]; goods: Furnishing[]; seats: [number, number, Side?][];
}

const halls: Record<Tradition, Hall> = {
  river: {
    name: 'The weigh house', theme: 'manor', finish: 'boards', glazing: 'shutters',
    principle: 'The customs clerk sits under a peaked oak back. Find the same peak over the quay door, between two blue pots.',
    line: [[1, 1], [4, 1], [4, 2], [10, 2], [10, 1], [13, 1], [13, 6], [1, 6]],
    floor: [['planks', 1, 7, 12, 2], ['carpet', 5, 2, 4, 3]],
    goods: [['shelf', 1, 1, 3, 1], ['counter', 5, 3, 2, 1], ['balance', 7, 3, 1, 1],
      ['jar', 11, 1, 1, 1], ['jar', 12, 1, 1, 1], ['sacks', 11, 3, 1, 1], ['barrel', 12, 3, 1, 1],
      ['bracketlamp', 4, 7, 1, 1], ['mooringpost', 1, 7, 1, 1], ['crate', 11, 7, 1, 1]],
    seats: [[5, 2], [6, 2], [8, 3, 2]],
  },
  highland: {
    name: 'The winter moot', theme: 'basalt', finish: 'rough',
    principle: 'The village meets across a long fire. Red wool hangs from pegs beneath a single low slab and covers each chair back.',
    line: [[3, 1], [11, 1], [11, 2], [12, 2], [12, 6], [2, 6], [2, 2], [3, 2]],
    floor: [['slabs', 4, 1, 6, 2], ['carpet', 5, 3, 4, 3]],
    goods: [['hearth', 5, 1, 4, 1], ['logs', 3, 1, 2, 1], ['jar', 10, 1, 1, 1],
      ['barrel', 2, 3, 1, 1], ['barrel', 11, 3, 1, 1], ['mountingblock', 3, 7, 1, 1], ['lantern', 9, 7, 1, 1]],
    seats: [[4, 3, 0], [4, 4, 0], [9, 3, 2], [9, 4, 2]],
  },
  southern: {
    name: 'The water court', theme: 'sandstone', finish: 'lime', glazing: 'lattice',
    principle: 'Three arches open off the square. Two tiled channels cool the walk between them. The blue fretwork lets air through each chair.',
    line: Ward.box([1, 1, 12, 5]),
    floor: [['tile', 3, 1, 8, 4], ['water', 4, 1, 1, 3], ['water', 9, 1, 1, 3]],
    goods: [['fountain', 6, 1, 2, 2], ['plant', 1, 1, 1, 1], ['plant', 12, 1, 1, 1]],
    seats: [[2, 2], [2, 3, 0], [11, 2], [11, 3, 2]],
  },
  woodland: {
    name: 'The foresters’ lodge', theme: 'garden', finish: 'boards', glazing: 'arbour',
    principle: 'Follow the forks of the branches up to two hanging lights. Inside, the chairs bend around a ring of inlaid leaves.',
    line: [[4, 1], [10, 1], [13, 4], [11, 6], [3, 6], [1, 4]],
    floor: [['grass', 1, 7, 4, 2], ['grass', 9, 7, 4, 2], ['planks', 5, 7, 4, 2]],
    goods: [['plant', 4, 1, 1, 1], ['plant', 9, 1, 1, 1], ['blossom', 1, 7, 2, 2],
      ['vinewall', 10, 7, 2, 1]],
    seats: [[6, 1], [7, 1], [4, 3, 0], [9, 3, 2], [5, 4, 0], [8, 4, 2]],
  },
  imperial: {
    name: 'The hall of petitions', theme: 'palace', finish: 'paving', glazing: 'quarries',
    principle: 'A straight walk between bronze feet ends at a pair of magistrates. The diamonds on their chairs repeat those cut into the gate.',
    line: [[1, 2], [5, 2], [5, 1], [9, 1], [9, 2], [13, 2], [13, 6], [1, 6]],
    floor: [['carpet', 5, 1, 4, 5], ['steps', 5, 2, 4, 1], ['slabs', 1, 7, 12, 2]],
    goods: [['statue', 1, 2, 1, 1], ['statue', 12, 2, 1, 1], ['pillar', 3, 2, 1, 1], ['pillar', 10, 2, 1, 1],
      ['pillar', 3, 5, 1, 1], ['pillar', 10, 5, 1, 1], ['brazier', 3, 7, 1, 1], ['brazier', 10, 7, 1, 1]],
    seats: [[6, 1], [7, 1], [4, 3, 0], [9, 3, 2]],
  },
  coastal: {
    name: 'The net menders’ hall', theme: 'manor', finish: 'lime', glazing: 'shutters',
    principle: 'A strip of sailcloth serves as a chair back. Outside, a wider piece shades the doorway. Both carry the same square of red mending.',
    line: [[1, 1], [8, 1], [8, 3], [12, 3], [12, 6], [1, 6]],
    floor: [['planks', 1, 1, 7, 4], ['planks', 8, 3, 4, 3], ['earth', 1, 7, 4, 2]],
    goods: [['netrack', 4, 1, 3, 1], ['waterbutt', 7, 1, 1, 1], ['table', 2, 3, 3, 1],
      ['fishbasket', 10, 3, 1, 1], ['fishbasket', 11, 3, 1, 1], ['barrel', 9, 4, 1, 1],
      ['mooringpost', 2, 7, 1, 1], ['washingline', 9, 7, 4, 1]],
    seats: [[2, 2], [3, 2], [2, 4, 3], [4, 4, 3]],
  },
};

// A hall and its public apron. The posts flank a two-square passage through the wall.
// Keep the threshold as a separate joint so another street can borrow it without borrowing the hall.
export class CivicHalls {
  static entrance(id: Tradition, [x, y]: Point, street: string, hall: string) {
    const at: Box = [x, y, 4, 1];
    const inner = Sockets.edge(at, 3, 2, 1);
    const outer = Sockets.edge([x, y - 2, 4, 1], 1, 2, 1);
    const way: StructureWay = { id: street + '-' + x + '-' + y, a: street, b: hall, name: 'the ' + traditions[id].name + ' door',
      kind: 'passage', mouth: [Ward.box(Sockets.between(inner, outer))] };
    const fixture: StructureFixture = { kind: traditions[id].portal, room: street, at, facing: 1 };
    return { way, fixture };
  }
  static of(id: Tradition): Structure {
    const { name, principle, theme, finish, glazing, line, floor, goods, seats } = halls[id];
    const street = id + '-steps';
    const gates = (id === 'southern' ? [1, 5, 9] : [5]).map(x => this.entrance(id, [x, 7], street, id));
    const marks = floor.map(([lies, x, y, w, h]): StructureMark =>
      ({ lies, at: Ward.box([x, y, w, h]), ...lies === 'carpet' && { tone: 1 } }));
    if (id === 'woodland') {
      for (const mark of CourtStone.medallion(7, 3.5, 1.4, 7)) { marks.push(mark); }
    }
    if (id === 'imperial') {
      for (const x of [5.2, 8.8]) {
        marks.push({ lies: 'inlay', at: [[x, 1], [x, 6]], tone: 1, wide: 0.12, line: true });
      }
      for (const mark of CourtStone.medallion(7, 4.5, 1.2, 4)) { marks.push(mark); }
    }
    return {
      id, principle, theme, kind: 'hall', made: 'built', size: [14, 10], land: id === 'coastal' ? 'shore' : 'forest',
      rooms: [{ id, name, was: 'hall', finish, glazing, outline: line },
        { id: street, name: 'the square', was: 'garden', finish: 'setts', sky: true, outline: Ward.box([1, 7, 12, 2]) }],
      ways: [{ id: 'south', name: 'the street', a: street, kind: 'passage', mouth: [Ward.box([6, 8, 2, 2])] },
        ...gates.map(g => g.way)], marks,
      fixtures: [...gates.map(g => g.fixture), ...seats.map(([x, y, facing = 1]): StructureFixture =>
        ({ kind: traditions[id].chair, room: id, facing, at: [x, y, 1, 1] })),
        ...goods.map(([kind, x, y, w, h, facing = 1]): StructureFixture =>
          ({ kind, room: y >= 7 ? street : id, facing, at: [x, y, w, h], ...kind === 'shelf' && { laid: 'crocks' } }))],
    };
  }
}
