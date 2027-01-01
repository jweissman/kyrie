import type { Ward } from './ward';

// The floors of the quay, each laid out for itself, and what carries them: north is up, and each floor lies further
// north than that under it, but where something is pushed out over the work.
export class HarbourLevels {
  static lay(ward: Ward): void {
    this.water(ward); this.quay(ward); this.gallery(ward); this.terraces(ward); this.lookout(ward); this.carried(ward);
  }
  private static water(ward: Ward): void {
    ward.level(-1, ['landing', 'the landing'], [[1, 24, 46, 17]]).mark(-1, [1, 24, 46, 17], { lies: 'water' });
    ward.mark(-1, [38, 24, 7, 8], { lies: 'slabs' }).mark(-1, [38, 24, 7, 8], { lies: 'planks' });
  }
  // The quay; a yard, and three stores, which go back from it; an open hall; and the ship's deck, about her hold.
  private static quay(ward: Ward): void {
    ward.level(0, ['quay', 'the quay'], [[1, 16, 46, 8], [3, 6, 6, 10], [10, 9, 7, 7], [18, 9, 5, 7], [24, 9, 5, 7],
      [30, 9, 5, 7], [36, 12, 9, 4], [39, 24, 5, 5]], [[1, 24, 46, 17]]);
    ward.level(0, ['deck', 'the deck'], [[14, 26, 4, 5], [18, 26, 7, 1], [18, 30, 7, 1], [25, 26, 5, 5], [15, 24, 2,
      2]]);
    ward.mark(0, [14, 26, 16, 5], { lies: 'planks' }).mark(0, [15, 24, 2, 2], { lies: 'planks' });
    ward.mark(0, [28, 17.6, 8, 5], { lies: 'slabs' }).mark(0, [1, 23, 46, 1], { lies: 'slabs' });
    ward.stair('fish_steps', 0, [39, 24, 5, 5], 1);
  }
  // One boarded gallery before all the lofts, with a way out to the crane; the lofts' floors behind it; the net yard
  // over the hall; and the cart road, which comes up to here.
  private static gallery(ward: Ward): void {
    ward.level(1, ['gallery', 'the gallery'], [[18, 13, 18, 4], [18, 9, 17, 4], [13, 14, 5, 2], [9, 7, 27, 2], [1, 3,
      9, 3],
      [3, 6, 6, 8], [9, 4, 1, 5], [21, 19, 7, 4], [23, 17, 2, 2], [36, 11, 9, 10]]);
    ward.stair('cart_road', 1, [3, 6, 6, 8], 1).stair('gallery_stair', 1, [13, 14, 5, 2], 2);
    ward.end(1, [1, 3, 1, 3]).end(0, [1, 17, 1, 5]).end(0, [46, 17, 1, 5]);
  }
  private static terraces(ward: Ward): void {
    ward.level(2, ['rope_walk', 'the rope-walk'], [[10, 4, 30, 3], [20, 7, 5, 2], [36, 7, 4, 3], [37, 10, 8, 6],
      [37, 16, 2, 4]]);
    ward.stair('rope_stair', 2, [20, 7, 5, 2], 0).stair('net_stair', 2, [37, 16, 2, 4], 1);
  }
  private static lookout(ward: Ward): void {
    ward.level(3, ['lookout', 'the lookout'], [[40, 4, 5, 4], [36, 5, 4, 2]]).stair('lookout_stair', 3, [36, 5, 4, 2],
      2);
  }
  private static carried(ward: Ward): void {
    const wall = { blind: true } as const, timber = { roof: 'flat', stuff: 'timber', blind: true } as const;
    // The hill that the stores go back into, and what stands between them.
    for (const at of [[1, 1, 46, 5], [9, 6, 38, 3], [1, 6, 2, 10], [9, 9, 1, 7], [36, 9, 11, 3], [45, 12, 2,
      4]] as const) {
      ward.mass(at, [0, 1], { ground: true });
    }
    for (const x of [17, 23, 29, 35]) { ward.mass([x, 9, 1, 7], [0, 1], wall); }
    for (const x of [18, 24, 30]) { ward.span(1, [[x, 12], [x + 5, 12]], 6); }
    ward.form('posts', [18, 16, 18, 1], [0, 1], 1).form('posts', [21, 19, 7, 4], [0, 1], 1);
    ward.form('posts', [36, 13, 9, 8], [0, 1], 1).form('posts', [23, 17, 2, 2], [0, 1], 1);
    // Over the lofts a low house, before which the lane goes; open over the yard, where the rope-walk is a bridge.
    ward.mass([17, 4, 19, 3], [1, 2], { roof: 'flat', stuff: 'timber', cover: 'tile', doors: [{ at: [27, 7], floor: 1 },
      { at: [32, 7], floor: 1 }] });
    ward.form('posts', [10, 4, 7, 3], [1, 2], 2).mass([37, 10, 8, 2], [1, 2], timber).form('posts', [37, 12, 8, 4],
      [1, 2], 2);
    ward.mass([36, 4, 11, 3], [1, 2], timber).mass([36, 7, 11, 3], [1, 2], timber).mass([40, 4, 5, 4], [2, 3], timber);
  }
}
