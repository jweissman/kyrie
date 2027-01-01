import { CivicHalls } from '../../src/topology/city/civic-halls';
import { Recesses, type Recess } from '../../src/topology/city/recesses';
import { Frontages } from '../../src/topology/city/frontages';
import type { Item } from './inventory';
import { CourtStone } from '../../src/topology/city/court-stone';
import { traditions, Traditions, Traces, type Trace, type Box, type Glazing, type Structure, type StructureFinish,
  type StructureFixture, type StructureLaid, type StructureMark, type StructureTheme, type StructureThing } from 'kyr-cartographer';

// Every study takes the same twelve by eight bay with a two-square opening at the south.
// Its first piece sets the subject. Leave space for the activity described in the principle.
type Placement = [StructureThing, ...Box, StructureLaid?];
interface Study {
  id: string; name: string; principle: string; terms: string[];
  theme: StructureTheme; finish: StructureFinish; glazing?: Glazing; sky?: true;
  trace: [Trace, number, number];
  recess?: Recess;
  bay?: ReturnType<typeof Frontages.at>;
  north?: Structure['ways'][number];
  medallion?: [number, number, number, number];
  floor?: [StructureMark['lies'], ...Box][]; pieces: Placement[];
}

const service = Frontages.at('service', [1, 1], 'lane');
const garden = Frontages.at('garden', [7, 1], 'lane');
const studies: Study[] = [
  {
    trace: ['inkpaws', 7.6, 3.92],
    id: 'proof', name: 'The first impression', theme: 'manor', finish: 'boards', glazing: 'shutters',
    terms: ['print shop', 'woodcut', 'ink', 'paper'],
    principle: 'Match the leaf on the block to its mirror on the page. Leave a turning space between press and table for carrying wet sheets.',
    pieces: [['printingpress', 3, 2, 2, 2], ['table', 7, 2, 5, 2, 'proofs'], ['scrollrack', 1, 1, 2, 1],
      ['litlamp', 6, 1, 1, 1], ['writingdesk', 1, 6, 2, 1], ['stool', 2, 7, 1, 1], ['crate', 11, 7, 1, 1], ['crate', 12, 7, 1, 1]],
  },
  {
    floor: [['carpet', 2, 2, 6, 5]],
    trace: ['unravelling', 6.6, 4.85],
    id: 'silk', name: 'The unfinished flower', theme: 'palace', finish: 'lime', glazing: 'lattice',
    terms: ['sewing', 'embroidery', 'mending', 'thread', 'silk'],
    principle: 'Carry the curve of the wheel into the embroidery hoop. The screen shelters the work without closing the way to the seat.',
    pieces: [['table', 3, 3, 5, 2, 'stitching'], ['spinningwheel', 1, 1, 2, 1], ['foldingscreen', 9, 2, 3, 1],
      ['stool', 4, 5, 1, 1], ['daybed', 10, 4, 2, 1], ['plant', 12, 4, 1, 1], ['litlamp', 2, 4, 1, 1]],
  },
  {
    floor: [['planks', 9, 5, 4, 4]],
    trace: ['clippings', 2.1, 4.89],
    id: 'balm', name: 'The apothecary', theme: 'garden', finish: 'tiles', glazing: 'arbour',
    terms: ['medicine', 'herbalist', 'mortar', 'healing', 'infirmary'],
    principle: 'Keep the cut herbs, mortar and bottles in that order along the bench. A pale cloth picks out the work against the warm tiles.',
    pieces: [['table', 2, 3, 5, 2, 'remedies'], ['dryingrack', 1, 1, 2, 1], ['phials', 5, 1, 2, 1],
      ['washstand', 11, 2, 1, 1], ['urn', 12, 2, 1, 1], ['litlamp', 10, 6, 1, 1], ['bed', 11, 6, 1, 2], ['plant', 1, 7, 1, 1]],
  },
  {
    medallion: [9, 4, 2.1, 12],
    trace: ['moonstudy', 9.2, 6.2],
    id: 'stars', name: 'The transit', theme: 'night', finish: 'paving', sky: true,
    terms: ['astronomy', 'observatory', 'stars', 'map'],
    principle: 'Leave the middle of the roof open to the sky. Keep the light down by the chart, across the terrace from the telescope.',
    pieces: [['telescope', 8, 3, 2, 2], ['table', 1, 5, 5, 2, 'chart'], ['stool', 3, 7, 1, 1],
      ['lantern', 1, 7, 1, 1], ['handrail', 1, 1, 3, 1], ['handrail', 5, 1, 3, 1], ['handrail', 9, 1, 3, 1]],
  },
  {
    medallion: [7, 4, 1.86, 8], floor: [['carpet', 6, 6, 2, 3]],
    trace: ['petals', 6, 5.47],
    id: 'water', name: 'The naming chapel', theme: 'temple', finish: 'fair',
    terms: ['baptism', 'chapel', 'ceremony', 'water'],
    principle: 'Set the font on the door axis. Stop the paired benches early so a family can gather around the water.',
    pieces: [['font', 6, 3, 2, 2], ['vestments', 1, 1, 2, 1], ['candlestand', 4, 3, 1, 1],
      ['candlestand', 9, 3, 1, 1], ['pew', 2, 6, 2, 1], ['pew', 10, 6, 2, 1],
      ['pew', 2, 8, 2, 1], ['pew', 10, 8, 2, 1]],
  },
  {
    floor: [['carpet', 1, 4, 5, 4]],
    trace: ['pinions', 6, 2.03],
    id: 'post', name: 'The pigeon post', theme: 'manor', finish: 'boards', glazing: 'shutters',
    terms: ['messenger', 'birds', 'rookery', 'mail'],
    principle: 'Repeat the nesting holes along one wall. Keep a straight path from the writing table to the boxes for the messenger.',
    pieces: [['table', 1, 5, 5, 2, 'letter'], ['nestboxes', 2, 1, 2, 1], ['nestboxes', 5, 1, 2, 1],
      ['nestboxes', 8, 1, 2, 1], ['sacks', 11, 1, 1, 1], ['hay', 12, 1, 1, 1], ['stool', 3, 7, 1, 1],
      ['scrollrack', 10, 6, 2, 1], ['litlamp', 7, 6, 1, 1]],
  },
  {
    floor: [['grass', 8, 1, 5, 8], ['grass', 1, 6, 4, 3], ['tile', 2, 1, 4, 4]],
    trace: ['silvertrail', 6.05, 5.1],
    id: 'bees', name: 'The bee court', theme: 'garden', finish: 'setts', sky: true,
    terms: ['apiary', 'honey', 'garden', 'pollination'],
    principle: 'Pair the hives in the shelter of a hedge. Keep the path to the well on the other side of the flowers.',
    pieces: [['well', 3, 2, 2, 2], ['herbbed', 8, 5, 2, 2], ['skep', 9, 2, 1, 1], ['skep', 11, 2, 1, 1],
      ['hedge', 8, 1, 1, 1], ['hedge', 9, 1, 1, 1], ['hedge', 10, 1, 1, 1], ['hedge', 11, 1, 1, 1],
      ['flowers', 11, 4, 2, 2], ['flowers', 10, 7, 3, 2], ['bench', 1, 7, 2, 1]],
  },
  {
    floor: [['slabs', 2, 1, 5, 5], ['planks', 9, 6, 4, 3]],
    trace: ['hobnails', 4.87, 4.6],
    id: 'iron', name: 'The smith’s reach', theme: 'dusk', finish: 'rough', glazing: 'shutters',
    terms: ['blacksmith', 'foundry', 'forge', 'iron'],
    principle: 'Keep the anvil a short turn from the fire. Store the wood against the far wall and leave room to swing a hammer.',
    pieces: [['smithforge', 3, 1, 3, 2], ['bellows', 1, 3, 1, 1], ['anvil', 4, 4, 1, 1],
      ['toolrail', 7, 1, 2, 1], ['grindstone', 10, 3, 1, 1], ['logs', 10, 7, 2, 1], ['waterbutt', 1, 5, 1, 1]],
  },
  {
    floor: [['grass', 1, 1, 4, 7], ['grass', 9, 1, 4, 5], ['grass', 4, 6, 1, 1],
      ['water', 4, 3, 7, 3], ['water', 5, 2, 5, 1], ['water', 5, 6, 5, 1], ['planks', 1, 4, 3, 3]],
    trace: ['petals', 2.1, 5.05],
    id: 'pool', name: 'The carp pool', theme: 'garden', finish: 'fair', sky: true,
    terms: ['koi pond', 'water garden', 'terrace'],
    principle: 'A low seat looks across the pool. Leave open water between the lilies for the turn of a fish.',
    pieces: [['koi', 7, 4, 1, 1], ['koi', 8, 5, 1, 1], ['koi', 6, 3, 1, 1],
      ['lily', 4, 4, 1, 1], ['lily', 5, 5, 1, 1], ['lily', 9, 2, 1, 1], ['lily', 9, 3, 1, 1],
      ['blossom', 1, 1, 3, 3], ['bench', 1, 4, 2, 1], ['iris', 4, 6, 1, 1], ['iris', 3, 7, 1, 1],
      ['bulrush', 10, 2, 1, 1], ['bulrush', 11, 3, 1, 1], ['bamboo', 12, 1, 1, 1], ['bamboo', 12, 2, 1, 1]],
  },
  {
    id: 'inn', name: 'The rider’s stop', theme: 'manor', finish: 'setts', sky: true,
    bay: Frontages.at('inn', [1, 1], 'inn'), trace: ['hobnails', 4.1, 2.15],
    north: { id: 'door', name: 'into the inn', a: 'inn', kind: 'passage', mouth: [[[7, 0], [9, 0], [9, 2], [7, 2]]] },
    terms: ['street', 'stable', 'horse', 'posting inn'],
    principle: 'Tie the reins to the rail. Leave the steps to one side so a rider can read the notices without crossing the cart track.',
    floor: [['grass', 1, 6, 4, 3], ['slabs', 7, 1, 6, 2]],
    pieces: [['innsign', 9, 1, 1, 1], ['handcart', 10, 2, 1, 2], ['barrel', 12, 1, 1, 1], ['sacks', 11, 1, 1, 1],
      ['tree', 1, 6, 2, 2], ['bench', 3, 6, 2, 1], ['hay', 11, 7, 1, 1]],
  },
  {
    id: 'laundry', name: 'Under the well roof', theme: 'garden', finish: 'setts', sky: true,
    bay: Frontages.at('laundry', [2, 1], 'laundry'), trace: ['hopscotch', 8.2, 3.8],
    terms: ['street', 'laundry', 'draw water', 'wash yard'],
    principle: 'Stand on stone to wind up the bucket. A short deck keeps the tub off the wet paving. The line catches the sun beyond the well.',
    floor: [['grass', 8, 1, 5, 3], ['grass', 1, 7, 4, 2]],
    pieces: [['washingline', 9, 1, 4, 1], ['flowerbox', 10, 3, 2, 1], ['stool', 7, 2, 1, 1],
      ['bench', 2, 7, 2, 1], ['jar', 1, 7, 1, 1]],
  },
  {
    id: 'votive', name: 'The sun at the turning', theme: 'garden', finish: 'fair', sky: true,
    bay: Frontages.at('votive', [4, 1], 'votive'), trace: ['petals', 5.5, 4.25],
    terms: ['street', 'corner shrine', 'offering', 'pilgrim'],
    principle: 'The kneelers face the gold sun. The flower boxes mark the ends of the little tiled court, leaving a path behind the worshippers.',
    floor: [['grass', 1, 1, 3, 5], ['grass', 10, 1, 3, 5], ['slabs', 1, 6, 12, 2]],
    pieces: [['cypress', 2, 1, 1, 1], ['cypress', 11, 1, 1, 1], ['bench', 2, 5, 2, 1],
      ['bench', 10, 5, 2, 1], ['laver', 1, 5, 1, 1], ['flowers', 11, 3, 2, 1]],
  },
  {
    id: 'lane', name: 'Between the yard and the garden', theme: 'manor', finish: 'setts', sky: true,
    bay: { fixtures: [...service.fixtures, ...garden.fixtures], marks: [...service.marks, ...garden.marks] },
    north: { id: 'garden', name: 'the garden gate', a: 'lane', kind: 'passage', mouth: [[[9, 0], [11, 0], [11, 2], [9, 2]]] },
    trace: ['silvertrail', 8.3, 3.8], terms: ['street', 'back lane', 'doorstep', 'garden gate', 'rain'],
    principle: 'Follow the overflow from the rain barrel to the grate. The wicket swings back against the fence so a cart can pass into the garden.',
    floor: [['grass', 7, 1, 2, 3], ['grass', 11, 1, 2, 3], ['grass', 10, 7, 3, 2]],
    pieces: [['handcart', 1, 6, 1, 2], ['sacks', 2, 7, 1, 1], ['bench', 10, 7, 2, 1], ['plant', 12, 7, 1, 1]],
  },
  {
    id: 'oriel', recess: 'oriel', name: 'A book left on the sill', theme: 'palace', finish: 'boards',
    trace: ['unravelling', 5.5, 5.4], terms: ['window seat', 'sewing room', 'cushions'],
    principle: 'The shelf is within reach of the cushions. Sit in the light with a book or wind up the thread that has rolled into the hall.',
    floor: [['carpet', 4, 5, 6, 3]],
    pieces: [['spinningwheel', 2, 5, 2, 1], ['stool', 2, 7, 1, 1], ['foldingscreen', 10, 5, 3, 1]],
  },
  {
    id: 'inglenook', recess: 'inglenook', name: 'Two settles by the fire', theme: 'works', finish: 'boards',
    trace: ['hobnails', 6.7, 5.8], terms: ['inglenook', 'fireplace', 'great hall'],
    principle: 'Two oak settles face one another across the hearth. The tiles end at the threshold. Boots have carried ash out onto the boards.',
    floor: [['slabs', 5, 5, 4, 1]],
    pieces: [['table', 1, 5, 4, 2, 'cups'], ['bench', 2, 7, 2, 1], ['barrel', 12, 5, 1, 1], ['shelf', 10, 5, 2, 1, 'crocks']],
  },
  {
    id: 'reader', recess: 'reader', name: 'The stag in the glass', theme: 'temple', finish: 'lime',
    trace: ['inkpaws', 7.4, 5.2], terms: ['lancet', 'reading alcove', 'library', 'study'],
    principle: 'The writing desk faces a single lancet window. The cases turn inwards so the reader can reach a volume without leaving the alcove.',
    floor: [['carpet', 5, 5, 4, 3]],
    pieces: [['scrollrack', 1, 5, 2, 1], ['lectern', 3, 6, 1, 1], ['table', 9, 5, 4, 2, 'volumes'], ['stool', 10, 7, 1, 1]],
  },
  {
    id: 'shop', recess: 'shop', name: 'Cloth by the yard', theme: 'manor', finish: 'setts', sky: true,
    trace: ['pinions', 8.1, 7.2], terms: ['shopfront', 'stockroom', 'draper', 'folding counter'],
    principle: 'The cloth hangs over a hinged board on the street side. A porter can carry a bale straight into the stockroom without crossing the display.',
    floor: [['slabs', 3, 5, 8, 2]],
    pieces: [['balance', 3, 5, 1, 1], ['handcart', 11, 6, 1, 2], ['crate', 12, 6, 1, 1], ['bench', 1, 5, 2, 1]],
  },
];

export class Studies {
  private static readonly records = [...studies.map(Studies.build), ...Traditions.all.map(id => CivicHalls.of(id))];
  static arrangements(): Structure[] { return structuredClone(this.records); }

  private static build({ id, name, principle, theme, finish, sky, glazing, pieces, floor, medallion,
    trace, bay, north, recess }: Study): Structure {
    const top = recess ? 5 : 1;
    const wing = recess && Recesses.join(recess, [1, top, 12, 9 - top], id);
    return {
      id, kind: 'house', principle, theme, land: 'forest', made: 'built', size: [14, 10],
      rooms: [{ id, name, was: sky ? 'garden' : 'work', finish, sky, glazing, outline: [[1, top], [13, top], [13, 9], [1, 9]] },
        ...wing ? [wing.annex] : []],
      ways: [{ id: 'south', name: 'the entrance', a: id, kind: 'passage', mouth: [[[6, 8], [8, 8], [8, 10], [6, 10]]] },
        ...north ? [north] : [], ...wing ? [wing.way] : []],
      marks: (floor ?? []).map(([lies, x, y, w, h]): StructureMark => ({
        lies, at: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], ...lies === 'carpet' && { tone: 1 },
      })).concat(bay?.marks ?? [], medallion ? CourtStone.medallion(...medallion) : [], Traces.at(...trace)),
      fixtures: [...wing?.fixtures ?? [], ...bay?.fixtures ?? [],
        ...pieces.map(([kind, x, y, w, h, laid]): StructureFixture =>
          ({ room: id, kind, at: [x, y, w, h], facing: 1, ...laid && { laid } }))],
    };
  }

  static forItem({ group, id }: Item): string[] {
    if (group === 'trace') { return studies.filter(s => s.trace[0] === id).map(s => s.id); }
    return this.records.filter(s => group === 'window' ? s.rooms.some(r => r.glazing === id) :
      s.fixtures.some(f => f.laid ? group === 'setting' && id === f.laid : group === 'fixture' && id === f.kind))
      .map(s => s.id);
  }

  static terms(ids: readonly string[]): string[] {
    return [...studies.filter(s => ids.includes(s.id)).flatMap(s => [s.name, ...s.terms]),
      ...Traditions.all.filter(id => ids.includes(id)).map(id => traditions[id].name)];
  }
}
