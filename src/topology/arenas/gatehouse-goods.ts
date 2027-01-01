import type { Point, Side, StructureFixture, StructureThing } from 'kyr-cartographer';

type Box = readonly [x: number, y: number, w: number, h: number];
// What of a gatehouse its furniture is set by: the middle of its road; the wall about its court, and how broad the walk
// on that is; its towers, how far each reaches and how far off they are; and each of the two rooms of a range.
export interface GatehouseLaid { middle: number; walk: number; court: Box;
  tower: { r: number; y: number; aside: number };
  side(hand: -1 | 1, part: 0 | 1): Box }

// What stands in the gatehouse: whoever keeps the gate sleeps, eats and has their arms here.
export class GatehouseGoods {
  private readonly all: StructureFixture[] = [];
  private constructor(private readonly laid: GatehouseLaid) {
    this.court(); this.towers(); this.cellar();
    this.stable(laid.side(-1, 0)); this.chapel(laid.side(1, 0));
    this.hearth(['kitchen', 'lodging'], laid.side(-1, 1)); this.hearth(['guards_hall', 'armoury'], laid.side(1, 1));
  }
  static of(laid: GatehouseLaid): StructureFixture[] { return new GatehouseGoods(laid).all; }
  // size: how many squares across and down it takes.
  private put(room: string, kind: StructureThing, [x, y]: Point,
    { size: [w, h] = [1, 1], facing = 1 }: { size?: Point; facing?: Side } = {}): void {
    this.all.push({ kind, room, at: [Math.round(x), Math.round(y), w, h], facing });
  }
  private court(): void {
    const { middle: m, walk, court: [x, y, w, h], tower: { r, y: at } } = this.laid;
    const [left, top, right, foot] = [x + walk, y + walk, x + w - walk, y + h - walk];
    for (const i of [-1, 1]) {
      this.put('court', 'brazier', [m + i * 6 - 0.5, foot - 2]);
      this.put('gateway', 'brazier', [m + i * 3.4 - 0.5, at - r + 1]);
      for (const row of [y + 1, y + h - 2]) { this.put('wall_walk', 'brazier', [i < 0 ? x + 1 : x + w - 2, row]); }
    }
    this.put('court', 'crate', [left + 0.5, top + 0.5]); this.put('court', 'barrel', [left + 1.5, top + 0.5]);
    this.put('court', 'crate', [left + 0.5, top + 1.5]); this.put('court', 'urn', [right - 5, foot - 1.5]);
    this.put('court', 'bench', [left + 5, foot - 1.5], { size: [4, 1], facing: 3 });
    // What is done there by day: water drawn on the one side of the road, and carts unladen on the other.
    const row = y + h / 2;
    this.put('court', 'well', [m - 9, row - 2], { size: [2, 2] }); this.put('court', 'trough', [m - 6, row + 1], { size: [1, 2] });
    this.put('court', 'brazier', [m - 6, top + 1]); this.put('court', 'logs', [left + 0.5, row + 2], { size: [1, 2] });
    this.put('court', 'handcart', [m + 6, row - 1], { size: [1, 2] }); this.put('court', 'hay', [m + 8, row - 1], { size: [2, 1] });
    this.put('court', 'sacks', [m + 8, row + 1]); this.put('court', 'crate', [right - 2, row - 2]);
  }
  private towers(): void {
    const { middle: m, tower: { r, y: at, aside } } = this.laid, [west, east] = [m - aside, m + aside];
    this.put('guard_room', 'table', [west - 1, at - 2], { size: [3, 1] });
    this.put('guard_room', 'stool', [west, at - 1]);
    this.put('guard_room', 'rack', [west - 2, at - r + 1], { size: [2, 1] });
    this.put('guard_room', 'brazier', [west + 1, at - r + 1]);
    this.put('porters_lodge', 'bed', [east + 2, at - 2], { size: [1, 2] });
    this.put('porters_lodge', 'hearth', [east - 1, at - r + 1], { size: [2, 1] });
    this.put('porters_lodge', 'stool', [east - 1, at - 2]);
    this.put('captains_room', 'hearth', [west - 4, at - 3], { size: [1, 2], facing: 0 });
    this.put('captains_room', 'table', [west - 1, at - 1], { size: [2, 1] });
    for (const i of [0, 2]) {
      for (const j of [-2, 2]) { this.put('barracks', 'bed', [east + i, at + j], { size: [1, 2] }); }
    }
    this.put('barracks', 'brazier', [east - 2, at - 1]);
    // The two winches, either side of the slot, and what those at them sit on and have to hand.
    for (const i of [-1, 1]) {
      this.put('winch_room', 'machine', [m + i * 3.5 - 0.5, Math.floor(at + r - 1.1) - 3], { size: [1, 2], facing: i < 0 ? 0 : 2 });
    }
    this.put('winch_room', 'brazier', [m - 4, at - r + 1]); this.put('winch_room', 'rack', [m + 1, at - r], { size: [2, 1] });
    this.put('winch_room', 'table', [m + 1, at - 3], { size: [2, 1] }); this.put('winch_room', 'stool', [m + 2, at - 2]);
    this.put('lock_up', 'bones', [east - 1, at - 3]); this.put('lock_up', 'brazier', [east - 3, at - 2]);
  }
  private cellar(): void {
    const [x, y, , h] = this.laid.side(1, 0), left = Math.ceil(x - 4), top = Math.ceil(y);
    this.all.push({ kind: 'basin', id: 'rain_pool', room: 'cistern', facing: 1,
      at: [this.laid.middle - 3, Math.round(y + h / 2) - 3, 6, 6] });
    for (const i of [0, 1, 2, 3]) { this.put('undercroft', 'barrel', [left + i, top]); }
    this.put('undercroft', 'crate', [left, top + 1]);
    this.put('undercroft', 'brazier', [left + 5, Math.floor(y + h) - 1]);
  }
  // The first whole square of a room, the last, and the one at its middle.
  private static within([x, y, w, h]: Box): { left: number; top: number; right: number; foot: number; middle: number } {
    return { left: Math.ceil(x), top: Math.ceil(y), right: Math.floor(x + w) - 1, foot: Math.floor(y + h) - 1,
      middle: Math.floor(x + w / 2) };
  }
  private stable(at: Box): void {
    const { left, top, foot } = GatehouseGoods.within(at);
    for (const i of [0, 1]) {
      this.put('stable', 'crate', [left + i, top]); this.put('stable', 'barrel', [left + i, foot]);
      this.put('hay_loft', 'crate', [left + 2 * i, top]);
    }
    this.put('stable', 'hay', [left + 3, top], { size: [2, 1] }); this.put('stable', 'trough', [left + 3, foot], { size: [2, 1] });
    this.put('hay_loft', 'barrel', [left, foot]); this.put('hay_loft', 'crate', [left + 1, foot]);
  }
  private chapel(at: Box): void {
    const { left, top, foot, middle } = GatehouseGoods.within(at);
    this.put('store', 'shelf', [left + 1, top], { size: [4, 1] });
    this.put('store', 'crate', [left + 1, foot]); this.put('store', 'barrel', [left + 2, foot]);
    this.put('chapel', 'altar', [middle - 1, top], { size: [3, 1] });
    for (const i of [-2, 3]) { this.put('chapel', 'candles', [middle + i, top]); }
    this.put('chapel', 'bench', [middle - 1, top + 2], { size: [3, 1], facing: 3 });
  }
  // A room with a fire and a long table, and the one over it, which that warms.
  private hearth([below, above]: readonly ['kitchen', 'lodging'] | readonly ['guards_hall', 'armoury'], at: Box): void {
    const { left, top, right, foot, middle } = GatehouseGoods.within(at), far = above === 'lodging' ? left : right;
    this.put(below, 'hearth', [middle - 1, top], { size: [3, 1] });
    this.put(below, 'table', [middle - 1, foot - 1], { size: [4, 1] });
    this.put(below, 'stool', [middle, foot]); this.put(below, 'barrel', [far, foot]);
    if (above === 'armoury') {
      this.put(above, 'rack', [left + 1, top], { size: [3, 1] }); this.put(above, 'crate', [far, foot]);
      return;
    }
    for (const row of [top, foot - 1]) { this.put(above, 'bed', [far, row], { size: [1, 2] }); }
    this.put(above, 'crate', [middle, top]);
  }
}
