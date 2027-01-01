import type { Point, Side, StructureMass } from 'kyr-cartographer';
import type { Rect } from './squares';
import type { Ward } from './ward';

type Look = Partial<Omit<StructureMass, 'id' | 'outline' | 'from' | 'to'>>;
type House = readonly [at: Rect, to: number, look: Look, door?: readonly [side: Side, floor: number]];

// What is built in the town under the gate, from the gate down: how high each thing stands, in storeys, and of what.
export class GateTownBuilt {
  private static readonly blind: Look = { blind: true };
  private static readonly flat: Look = { roof: 'flat', cover: 'lead' };
  static lay(ward: Ward): void {
    this.hill(ward); this.gate(ward); this.court(ward); this.oldTown(ward); this.market(ward); this.conduit(ward);
    this.watch(ward); this.bridges(ward); this.waterside(ward); this.south(ward);
  }
  // Houses that stand from one floor up, each with its door, if it has one, in the middle of a side.
  private static houses(ward: Ward, from: number, all: readonly House[]): void {
    for (const [at, to, look, door] of all) {
      ward.mass(at, [from, to], { ...look, ...door && { doors: [{ at: this.middle(at, door[0]), floor: door[1] }] } });
    }
  }
  private static middle([x, y, w, h]: Rect, side: Side): Point {
    return side === 0 ? [x + w, y + h / 2] : side === 1 ? [x + w / 2, y + h] : side === 2 ? [x, y + h / 2]
      : [x + w / 2, y];
  }
  private static hill(ward: Ward): void {
    for (const at of [[0, 0, 72, 23], [0, 23, 54, 2], [56, 23, 16, 2], [0, 25, 10, 6], [10, 25, 4, 7], [14, 25, 12,
      3], [56, 25, 16, 6]] as const) {
      ward.mass(at, [0, 1], { ground: true });
    }
  }
  private static gate(ward: Ward): void {
    const spire: Look = { roof: 'spire', cover: 'slate' }, { flat, blind } = this;
    this.houses(ward, 1, [[[0, 2, 26, 7], 2.5, flat], [[58, 2, 14, 7], 2.5, flat], [[26, 0, 2, 5], 2.9, flat],
      [[50, 0, 8, 5], 2.6, flat], [[28, 0, 8, 5], 4.5, spire, [1, 3]], [[42, 0, 8, 5], 4.5, spire, [1, 2]]]);
    // The wall goes on over the road, and a bridge before it.
    ward.mass([36, 1, 6, 4], [1.62, 3], flat).span(2, [[36, 7], [42, 7]], 4);
    for (const at of [[26, 5, 10, 4], [42, 5, 16, 4]] as const) { ward.mass(at, [1, 2], blind); }
  }
  private static court(ward: Ward): void {
    const { flat } = this;
    this.houses(ward, 1, [[[14, 9, 12, 7], 2.9, { roof: 'hip', stuff: 'plaster', cover: 'slate' }, [0, 1]],
      [[14, 16, 12, 8], 2.5, { roof: 'gable', stuff: 'timber', along: 0 }, [0, 1]],
      [[52, 9, 12, 6], 2.3, { roof: 'hip', stuff: 'stone', cover: 'slate' }, [2, 1]],
      [[52, 15, 12, 5], 1.7, { roof: 'gable', stuff: 'timber', along: 0 }, [1, 1]],
      [[14, 24, 12, 4], 1.7, { roof: 'gable', stuff: 'plaster', along: 0 }, [1, 1]],
      // The bees are kept on a roof.
      [[64, 11, 8, 13], 2, flat], [[67, 24, 5, 7], 2, flat],
      [[56, 23, 11, 4], 1.8, { roof: 'gable', stuff: 'brick', along: 0 }], [[56, 27, 11, 4], 1.6, flat]]);
  }
  private static oldTown(ward: Ward): void {
    this.houses(ward, 1, [[[0, 9, 7, 8], 2.4, { roof: 'gable', stuff: 'timber', along: 1 }],
      [[7, 9, 7, 7], 2.2, { roof: 'gable', stuff: 'plaster', along: 0 }],
      [[0, 17, 6, 7], 2.3, { roof: 'hip', stuff: 'brick' }], [[6, 16, 8, 8], 2.6, { roof: 'gable', stuff: 'plaster',
        along: 1 }], [[0, 24, 5, 7], 2, { roof: 'gable', stuff: 'timber', along: 1 }],
      [[5, 24, 5, 7], 2.3, { roof: 'gable', stuff: 'plaster', along: 1 }, [0, 1]]]);
    // The north side of the King's Street, shoulder to shoulder; and its south side, whose roofs are at its feet.
    this.houses(ward, 0, [[[0, 31, 4, 9], 2.5, { roof: 'gable', stuff: 'timber', along: 1 }, [1, 0]],
      [[4, 31, 3, 9], 3.1, { roof: 'gable', stuff: 'plaster', along: 1 }, [1, 0]],
      [[7, 31, 3, 9], 2.4, { roof: 'gable', stuff: 'brick', along: 1 }, [1, 0]],
      [[10, 34, 2, 6], 1.9, { roof: 'flat', stuff: 'stone', cover: 'lead' }, [1, 0]]]);
    this.houses(ward, -1, [[[0, 45, 6, 11], 0, { roof: 'gable', stuff: 'brick', along: 0 }],
      [[6, 45, 8, 9], 0, this.flat], [[6, 54, 8, 7], -0.2, { roof: 'gable', stuff: 'timber', along: 0 }, [0, -1]],
      [[0, 56, 6, 13], 0, { roof: 'gable', stuff: 'timber', along: 1 }],
      [[6, 61, 8, 8], 0, { roof: 'hip', stuff: 'plaster' }, [0, -1]]]);
  }
  // Its north side is shops whose roof is the forecourt's terrace, and its west one the corn house, which the street
  // goes in under.
  private static market(ward: Ward): void {
    const { flat } = this;
    this.houses(ward, 0, [[[26, 25, 4, 6], 1, GateTownBuilt.shop('timber'), [1, 0]], [[30, 25, 4, 6], 1,
      GateTownBuilt.shop('plaster'), [1, 0]],
      [[44, 25, 5, 6], 1, GateTownBuilt.shop('brick'), [1, 0]], [[49, 25, 5, 6], 1, GateTownBuilt.shop('timber'), [1,
        0]],
      // The corn house.
      [[26, 34, 4, 6], 3, flat], [[24, 34, 2, 5], 2, flat], [[24, 39, 2, 1], 3, flat], [[24, 45, 4, 2], 3, flat],
      // The Weigh House, a storey lower where the Conduit goes by.
      [[56, 34, 11, 6], 2, flat, [2, 0]], [[56, 40, 11, 5], 3.1, { roof: 'hip', stuff: 'stone', cover: 'slate' },
        [1, 0]], [[67, 34, 5, 11], 1.8, { roof: 'gable', stuff: 'plaster', along: 1 }, [1, 0]],
      // The ferryman's, and the scales'.
      [[31, 46, 4, 2], 0.7, { roof: 'hip', stuff: 'timber' }], [[48, 46, 4, 2], 0.7, { roof: 'hip',
        stuff: 'timber' }]]);
    ward.mass([24, 40, 6, 5], [1, 3], flat).mass([28, 45, 2, 2], [1, 3], flat);
  }
  private static shop(stuff: StructureMass['stuff']): Look { return { ...this.flat, stuff }; }
  // On tall arches, each pier of which goes down past two floors.
  private static conduit(ward: Ward): void {
    const { blind } = this;
    for (const at of [[10, 31, 2, 3], [14, 31, 2, 3], [26, 31, 1, 3], [33, 31, 1, 3], [44, 31, 1, 3], [53, 31, 1, 3],
      [56, 31, 16, 3]] as const) { ward.mass(at, [0, 2], blind); }
    for (const [a, b] of [[12, 14], [16, 26], [27, 33], [34, 44], [45, 53], [54, 56]] as const) {
      ward.span(2, [[a, 32.5], [b, 32.5]], 3);
    }
  }
  private static watch(ward: Ward): void {
    for (const y of [16, 25]) { ward.mass([28, y, 2, 1], [1, 3], this.blind); }
    for (const [a, b] of [[5, 16], [17, 25], [26, 34]] as const) { ward.span(3, [[29, a], [29, b]], 2); }
    ward.span(3, [[30, 6], [35, 6]], 2);
  }
  // Both are over the canal and its towpath, and have houses on them.
  private static bridges(ward: Ward): void {
    ward.span(0, [[16, 41], [26, 41]], 8).span(1, [[16, 29.5], [26, 29.5]], 3);
    ward.mass([14, 37, 2, 3], [0, 1.4], { roof: 'gable', stuff: 'brick', along: 1 });
    this.houses(ward, 0, [[[16, 37, 3, 3], 1.7, { roof: 'gable', stuff: 'timber', along: 1 }, [1, 0]],
      [[19, 37, 2, 3], 1.3, { roof: 'gable', stuff: 'plaster', along: 1 }, [1, 0]],
      [[21, 37, 3, 3], 1.8, { roof: 'gable', stuff: 'timber', along: 1 }, [1, 0]]]);
    // What is dug out under the market, and under the lane to the sluice, is vaulted.
    ward.span(0, [[35, 35.5], [43, 35.5]], 7).span(0, [[41, 43.5], [43, 43.5]], 9);
  }
  private static waterside(ward: Ward): void {
    const arcade: Look = { ...this.flat, stuff: 'brick' };
    this.houses(ward, -1, [[[30, 47, 4, 1], 0, arcade, [1, -1]], [[34, 47, 3, 1], 0, arcade, [1, -1]],
      [[37, 47, 4, 1], 0, arcade, [1, -1]], [[43, 47, 4, 1], 0, arcade, [1, -1]], [[47, 47, 5, 1], 0, arcade, [1, -1]],
      [[52, 47, 6, 1], 0, arcade, [1, -1]], [[61, 48, 11, 9], 0, this.flat, [2, -1]],
      [[61, 57, 11, 12], -0.2, { roof: 'gable', stuff: 'timber', along: 1 }, [2, -1]]]);
  }
  // Low, and its roofs at one's feet from the lane; and then the lane goes in between tall ones.
  private static south(ward: Ward): void {
    const rows = [[0, 8, 'timber'], [8, 8, 'brick'], [24, 6, 'plaster'], [30, 7, 'timber'], [47, 8, 'brick'],
      [55, 8, 'timber'], [63, 9, 'plaster']] as const;
    for (const [i, [x, w, stuff]] of rows.entries()) {
      this.houses(ward, -1, [[[x, 69, w, 9], i % 2 ? -0.15 : 0, { roof: 'gable', stuff, along: 1 }, [3, -1]],
        [[x, 78, w, 10], 0.6 + 0.2 * (i % 3), { roof: 'gable', stuff: i % 2 ? 'plaster' : 'timber', along: i % 2
          ? 0 : 1 }]]);
    }
    this.houses(ward, -1, [[[40, 71, 7, 7], 0.3, { roof: 'gable', stuff: 'plaster', along: 1 }, [2, 0]],
      [[40, 78, 7, 10], 1, { roof: 'gable', stuff: 'timber', along: 0 }, [2, 0]]]);
  }
}
