import { StructurePlan, type PlanLeaving, type Point, type Structure } from 'kyr-cartographer';
import { ArenaDraft } from '../arenas/arena-draft';
import { ArenaLinks } from '../arenas/arena-links';
import type { Laid, Spawn } from '../arenas/arena-types';
import type { Rect } from './squares';
import { Ward } from './ward';
import { WardSeen } from './ward-seen';

interface Floor { floor: number; name: string; asks: string; start: Point; own: NonNullable<Laid['own']> }

// The first ward of the city (OR-14312): a canal down the middle of it, and over that, from the south to the north,
// a street, a raised walk, a high street with houses on its bridge and the walk over the roofs, each higher than the
// last, so that from the low side all five are seen at once. What is tall is to the north, and what is open to the
// south.
export class BridgeWard {
  private static readonly size: Point = [64, 64];
  private static readonly floors: Readonly<Record<string, Floor>> = {
    'ward-street': { floor: 0, name: 'The street',
      asks: 'Two streets and a market, under three others.',
      start: [33, 43], own: { thing: 'a ladder', who: 'the poster-paster asleep under it' } },
    'ward-canal': { floor: -1, name: 'The quays',
      asks: 'A narrow quay on either hand of deep water, and arches over it.',
      start: [37, 30], own: { thing: 'three piles of coin by a stool', who: 'the beggar who counts them' } },
    'ward-walk': { floor: 1, name: 'The raised walk',
      asks: 'A walk over the street, from house to house.',
      start: [46, 35], own: { thing: 'a pawnbroker\'s sign', who: 'the pawnbroker' } },
    'ward-high': { floor: 2, name: 'The high street',
      asks: 'A street of bridges: what falls from it falls far.',
      start: [33, 15], own: { thing: 'the abacus', who: 'Master Isidore Mauger' } },
    'ward-roofs': { floor: 3, name: 'The roofs',
      asks: 'One way from roof to roof, and the city below it.',
      start: [33, 4.5], own: { thing: 'the bell-ropes', who: 'Brother Ambros' } } };
  static readonly kinds: readonly string[] = Object.keys(this.floors);
  private static readonly kindsBy: ReadonlyMap<number, string> =
    new Map(Object.entries(this.floors).map(([kind, { floor }]) => [floor, kind]));
  static record(): Structure {
    const ward = new Ward(this.size);
    this.ground(ward); this.above(ward); this.north(ward); this.south(ward); this.carried(ward);
    this.ways(ward); this.things(ward);
    return ward.record({ id: 'bridge-ward', principle: 'a stair of bridges over one canal', land: 'under',
      theme: 'dusk' });
  }
  static laid(key: string, kind: string): Laid {
    const { floor, name, asks, start, own } = this.floors[kind]!, record = this.record();
    const plan = StructurePlan.of(record, { floor });
    const spawns = plan.leaving.map(l => this.way(kind, l));
    return { key, kind, name, asks, plan, spawns, start, own, storeyed: WardSeen.of(record, this.kindsBy, floor) };
  }
  private static way(kind: string, { id, at, side, by, mouth: [line] = [] }: PlanLeaving): Spawn {
    if (by === 'stair') { return { ...ArenaDraft.end(id, at, side), to: ArenaLinks.to(kind, id)! }; }
    // Where the ward ends, the city goes on, and nobody is stopped by a gate.
    const [[x, y], , [r, b]] = line as [Point, Point, Point], [dx, dy] = ArenaDraft.toward[side];
    return { id, at: [(x + r) / 2 - dx * 1.6, (y + b) / 2 - dy * 1.6], facing: (side + 2) % 4 as Spawn['facing'] };
  }
  // The canal and its basin, and the streets beside them and over them.
  private static ground(ward: Ward): void {
    const canal: Rect = [28, 1, 10, 62], basin: Rect = [20, 48, 26, 12], under: Rect = [38, 46, 8, 2];
    const drop: Rect[] = [[28, 1, 10, 39], [28, 46, 11, 17], basin];
    ward.level(-1, ['quays', 'the quays'], [canal, basin, under]);
    for (const at of [[30, 1, 6, 62], [22, 50, 22, 8]] as const) { ward.mark(-1, at, { lies: 'water' }); }
    for (const y of [24, 46]) { ward.mark(-1, [30, y, 6, 2], { lies: 'planks' }); }
    ward.level(0, ['street', 'the street'], [[10, 1, 5, 62], [50, 1, 5, 62], [24, 1, 4, 45], [38, 1, 4, 45], [1, 40,
      62, 6],
      [15, 46, 13, 2], [39, 46, 11, 2], [15, 48, 5, 15], [46, 48, 4, 5], [1, 46, 9, 4], [20, 60, 8, 3],
      [28, 30, 2, 8]], drop);
    ward.mark(0, [1, 41, 62, 4], { lies: 'slabs' }).mark(0, [11, 1, 3, 62], { lies: 'slabs' }).mark(0, [51, 1, 3, 62],
      { lies: 'slabs' });
    ward.mark(0, [1, 47, 9, 3], { lies: 'grass' }).mark(0, [16, 49, 3, 13], { lies: 'grass' });
  }
  private static above(ward: Ward): void {
    ward.level(1, ['walk', 'the raised walk'], [[1, 28, 62, 3], [21, 18, 3, 10], [42, 18, 3, 10], [20, 31, 4, 9], [42,
      31, 8, 9],
      [13, 31, 2, 6], [50, 31, 2, 6], [47, 40, 3, 13], [50, 50, 5, 3], [55, 50, 8, 8]]);
    ward.level(2, ['high_street', 'the high street'], [[1, 12, 62, 6], [24, 10, 18, 8], [22, 6, 2, 6], [42, 6, 2, 6],
      [21, 18, 2, 6], [43, 18, 2, 6]]);
    ward.level(3, ['roofs', 'the roofs'], [[1, 4, 9, 8], [6, 1, 4, 3], [10, 3, 5, 3], [15, 1, 9, 5], [15, 6, 7, 6],
      [22, 6, 2, 5],
      [24, 3, 18, 3], [42, 1, 8, 5], [44, 6, 6, 6], [42, 6, 2, 5], [50, 3, 5, 3], [55, 1, 8, 11]]);
  }
  // The tall side: the roofs that are walked on, the high street's own houses, and the two towers.
  private static north(ward: Ward): void {
    const slate = { cover: 'slate' } as const;
    ward.mass([1, 1, 5, 3], [0, 5], { roof: 'spire', ...slate });
    for (const at of [[1, 4, 9, 8], [6, 1, 4, 3], [15, 1, 9, 5], [15, 6, 7, 6], [42, 1, 8, 5], [44, 6, 6, 6], [55, 1,
      8, 7],
      [55, 8, 8, 4]] as const) { ward.mass(at, [0, 3], { stuff: at[0] % 2 ? 'stone' : 'brick' }); }
    for (const at of [[22, 6, 2, 6], [42, 6, 2, 6], [1, 12, 9, 6], [15, 12, 9, 6], [42, 12, 8, 6], [55, 12, 8,
      6]] as const) {
      ward.mass(at, [0, 2]);
    }
    // Houses on the bridge, on the side that hides nothing of it.
    for (const [x, w, roof] of [[24, 4, 'hip'], [29, 4, 'gable'], [33, 4, 'gable'], [38, 4, 'hip']] as const) {
      ward.mass([x, 10, w, 2], [2, 3.4], { stuff: 'timber', roof, along: 1, doors: [{ at: [x + w / 2, 12],
        floor: 2 }] });
    }
    for (const [x, y, w, h, to, roof, stuff] of [[1, 18, 9, 5, 2, 'flat', 'brick'], [1, 23, 9, 5, 2, 'gable',
      'plaster'],
      [15, 18, 6, 5, 2, 'flat', 'stone'], [15, 23, 6, 5, 2, 'gable', 'timber'], [45, 18, 5, 5, 2, 'flat', 'stone'],
      [45, 23, 5, 5, 2, 'gable', 'plaster'], [55, 18, 8, 5, 2, 'flat', 'brick'], [55, 23, 4, 5, 2, 'gable', 'timber'],
      [59, 23, 4, 5, 2, 'gable', 'plaster']] as const) {
      ward.mass([x, y, w, h], [0, to], { roof, stuff, along: 1, cover: 'tile', ...y === 23
        && { doors: [{ at: [x + w / 2, 28], floor: 1 }] } });
    }
  }
  // The low side, none of it over the raised walk.
  private static south(ward: Ward): void {
    for (const at of [[1, 28, 9, 3], [15, 28, 9, 3], [42, 28, 8, 3], [55, 28, 8, 3], [21, 18, 3, 10], [42, 18, 3, 10],
      [20, 31, 4, 9],
      [42, 31, 8, 9], [55, 50, 8, 8]] as const) { ward.mass(at, [0, 1]); }
    for (const [x, y, w, h, roof, stuff] of [[1, 31, 5, 9, 'flat', 'plaster'], [6, 31, 4, 9, 'flat', 'timber'], [15,
      31, 5, 9, 'flat', 'brick'],
      [55, 31, 8, 9, 'flat', 'stone'], [1, 50, 5, 7, 'gable', 'timber'], [6, 50, 4, 7, 'gable', 'plaster'], [1, 57, 9,
        6, 'gable', 'brick'],
      [38, 60, 8, 3, 'gable', 'plaster'], [46, 53, 4, 10, 'gable', 'timber'], [55, 58, 8, 5, 'gable',
        'plaster']] as const) {
      ward.mass([x, y, w, h], [0, 1], { roof, stuff, cover: 'tile', along: w >= h ? 0 : 1,
        ...x !== 38 && { doors: [{ at: y === 31 ? [x + w / 2, 40] : [x + w, y + h / 2], floor: 0 }] } });
    }
  }
  // The stone that each of them goes on where there is nothing under it, and the piers of that.
  private static carried(ward: Ward): void {
    for (const x of [27, 38]) { ward.mass([x, 3, 1, 3], [0, 3]).mass([x, 10, 1, 8], [0, 2]).mass([x, 28, 1, 3], [0,
      1]); }
    ward.span(0, [[28, 43], [38, 43]], 6);
    for (const [floor, y, wide] of [[1, 29.5, 3], [2, 14, 8], [3, 4.5, 3]] as const) {
      for (const [a, b] of [[24, 27.5], [27.5, 38.5], [38.5, 42]] as const) { ward.span(floor, [[a, y], [b, y]],
        wide); }
      for (const x of [10, 50]) { ward.span(floor, [[x, floor === 2 ? 15 : y], [x + 5, floor === 2 ? 15 : y]],
        floor === 2 ? 6 : 3); }
    }
    ward.span(1, [[48.5, 40], [48.5, 46]], 3).span(1, [[48.5, 46], [48.5, 53]], 3).span(1, [[50, 51.5], [55, 51.5]], 3);
  }
  private static ways(ward: Ward): void {
    ward.stair('quay_stair', 0, [28, 33, 2, 5], 1).stair('basin_stair', 0, [39, 46, 5, 2], 2);
    ward.stair('west_walk_stair', 1, [13, 31, 2, 5], 1).stair('east_walk_stair', 1, [50, 31, 2, 5], 1);
    ward.stair('west_high_stair', 2, [21, 18, 2, 5], 1).stair('east_high_stair', 2, [43, 18, 2, 5], 1);
    ward.stair('west_roof_stair', 3, [22, 6, 2, 5], 1).stair('east_roof_stair', 3, [42, 6, 2, 5], 1);
    for (const at of [[28, 1, 2, 1], [36, 1, 2, 1], [28, 62, 2, 1], [36, 62, 2, 1]] as const) { ward.end(-1, at); }
    for (const at of [[10, 1, 5, 1], [50, 1, 5, 1], [10, 62, 5, 1], [50, 62, 5, 1], [1, 40, 1, 6], [62, 40, 1,
      6]] as const) { ward.end(0, at); }
    for (const [floor, y, h] of [[1, 28, 3], [2, 12, 6], [3, 4, 3]] as const) { ward.end(floor, [1, y, 1,
      h]).end(floor, [62, y, 1, h]); }
  }
  private static things(ward: Ward): void {
    for (const [x, y] of [[9, 47], [20, 47], [46, 41], [3, 41]] as const) { ward.thing('handcart', 0, [x, y]); }
    for (const x of [2, 18, 27, 38, 47, 60]) { ward.thing('brazier', 0, [x, 45]); }
    for (const x of [3, 17, 25, 40, 47, 60]) { ward.thing('brazier', 2, [x, 17]); }
  }
}
