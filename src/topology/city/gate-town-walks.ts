import { ArenaDraft } from '../arenas/arena-draft';
import type { Point } from 'kyr-cartographer';
import type { Ward } from './ward';

// Where the town under the gate is gone on, floor by floor, and the stairs between: north is up, and so is the hill.
export class GateTownWalks {
  private static readonly star: Point = [39, 17.5];
  static lay(ward: Ward): void {
    this.quay(ward); this.street(ward); this.court(ward); this.conduit(ward); this.leads(ward); this.stairs(ward);
    this.ends(ward); this.lamps(ward);
  }
  // The water, and what lies beside it: and under the town, a towpath beside the canal, and a spring.
  private static quay(ward: Ward): void {
    ward.level(-1, ['quay', 'the quay'], [[16, 12, 8, 75], [24, 53, 33, 13], [14, 45, 2, 24], [24, 12, 6, 15],
      [24, 27, 2, 26], [26, 48, 35, 5], [28, 45, 2, 3], [57, 48, 4, 21], [14, 66, 47, 3], [40, 69, 7, 2],
      [41, 39, 2, 9], [35, 32, 8, 7]]);
    for (const at of [[16, 12, 8, 54], [16, 69, 8, 18], [24, 53, 33, 13], [16, 66, 8, 3]] as const) {
      ward.mark(-1, at, { lies: 'water' });
    }
    ward.mark(-1, [37.4, 34, 3.2, 2.4], { lies: 'water' });
    ward.mark(-1, [16, 66, 8, 3], { lies: 'planks' }).mark(-1, [40, 53, 2, 6], { lies: 'planks' });
  }
  private static street(ward: Ward): void {
    ward.level(0, ['market', 'the market'], [[1, 40, 29, 5], [28, 45, 2, 5], [14, 45, 2, 5], [12, 32, 2, 8],
      [26, 31, 30, 3], [30, 34, 26, 14], [34, 25, 10, 6], [54, 23, 2, 8], [56, 45, 15, 3], [59, 48, 2, 5],
      [37, 69, 3, 18], [40, 69, 5, 2]], [[16, 45, 8, 42], [24, 50, 33, 16]]);
    for (const at of [[30, 34.4, 26, 11]] as const) { ward.mark(0, at, { lies: 'slabs' }); }
  }
  private static court(ward: Ward): void {
    ward.level(1, ['court', 'the forecourt'], [[36, 1, 6, 9], [26, 10, 26, 15], [50, 9, 2, 5], [26, 25, 28, 6],
      [34, 31, 10, 2], [14, 28, 12, 3], [10, 24, 4, 8], [12, 32, 2, 8], [52, 20, 12, 3], [52, 23, 2, 2], [54, 23, 2,
        8]]);
    const { star } = this;
    ward.mark(1, [37, 1, 4, 11], { lies: 'slabs' });
    ward.shape(1, ArenaDraft.round(star, [5.9, 5.9], 64), { lies: 'inlay', tone: 2, through: 0.72 });
    for (const at of ArenaDraft.points(star, 5)) { ward.shape(1, at, { lies: 'inlay', tone: 1, through: 0.55 }); }
  }
  // The town's wall, the aqueduct with water still in it, and the garden that it leads to.
  private static conduit(ward: Ward): void {
    ward.level(2, ['conduit', 'the Conduit'], [[10, 31, 60, 3], [10, 26, 2, 5], [49, 26, 2, 5], [24, 34, 2, 5],
      [67, 24, 3, 7], [64, 11, 7, 13], [60, 20, 4, 3]]);
    ward.level(2, ['wall', 'the town wall'], [[26, 5, 32, 4], [50, 9, 2, 5]]);
    ward.mark(2, [14, 33.2, 56, 0.7], { lies: 'water' }).mark(2, [24, 33, 2, 1], { lies: 'planks' });
    for (const y of [12, 16, 20]) { ward.mark(2, [65, y, 5, 2.4], { lies: 'grass' }); }
  }
  // The leads of the corn house, and the watch's own bridge to them.
  private static leads(ward: Ward): void {
    ward.level(3, ['leads', 'the leads'], [[24, 34, 6, 13], [28, 5, 2, 29], [30, 5, 5, 2]]);
  }
  private static stairs(ward: Ward): void {
    ward.stair('broad_stair', 1, [34, 25, 10, 8], 1).stair('penny_steps', 1, [12, 32, 2, 8], 1)
      .stair('alley', 1, [54, 23, 2, 8], 1);
    ward.stair('ferry_stair', 0, [28, 45, 2, 5], 1).stair('wash_stair', 0, [14, 45, 2, 5], 1)
      .stair('glovers_stair', 0, [59, 48, 2, 5], 1).stair('needle_stair', 0, [40, 69, 5, 2], 0);
    ward.stair('west_conduit_stair', 2, [10, 26, 2, 5], 3).stair('east_conduit_stair', 2, [49, 26, 2, 5], 3)
      .stair('guard_stair', 2, [50, 9, 2, 5], 1).stair('bee_stair', 2, [60, 20, 4, 3], 2);
    ward.stair('leads_stair', 3, [24, 34, 2, 5], 3).stair('watch_stair', 3, [30, 5, 5, 2], 0);
  }
  private static ends(ward: Ward): void {
    ward.end(0, [1, 40, 1, 5]).end(0, [70, 45, 1, 3]).end(0, [37, 86, 3, 1]).end(1, [36, 1, 6, 1]);
  }
  // Lamps stand where somebody turns, goes up, or buys; and fires where there is a watch.
  private static lamps(ward: Ward): void {
    const at: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
      [-1]: [[32, 48.2], [39.8, 48.1], [49, 48.2], [57.6, 54], [24.4, 50], [14.1, 56], [30, 67.5], [44, 67.5], [56,
        67.5],
        [26, 21], [35.6, 33]],
      0: [[3, 40.2], [9, 40.2], [20, 40.3], [16.4, 44], [31, 34.6], [32.4, 42], [33, 34.3], [44.2, 34.3], [54.8, 36],
        [54.8, 43], [38.6, 46.4], [46, 46.4], [64, 45.3], [37.2, 72], [37.2, 80]],
      1: [[35.2, 10.4], [42, 10.4], [27, 20], [48.4, 14.4], [33, 23.6], [44.2, 23.6], [27, 29.6], [47, 29.6], [13,
        25], [57, 20.3]],
      2: [[17, 31.3], [30.4, 31.3], [42, 31.3], [56, 31.3], [65, 31.3], [35, 7.9], [48, 7.9], [68, 22.6]],
      3: [[28.2, 12], [28.2, 22], [24.4, 41], [29, 46]] };
    for (const [floor, all] of Object.entries(at)) {
      for (const spot of all) { ward.thing('litlamp', Number(floor), spot); }
    }
    for (const spot of [[36.2, 31.6], [41, 31.6]] as const) { ward.thing('brazier', 0, spot); }
  }
}
