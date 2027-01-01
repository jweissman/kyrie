import type { Ward } from './ward';

// What is worked with on the quay, and where: each thing is where the work has left it.
export class HarbourGoods {
  static lay(ward: Ward): void {
    this.shipping(ward); this.stores(ward); this.cooper(ward); this.fish(ward); this.above(ward); this.lamps(ward);
  }
  private static shipping(ward: Ward): void {
    ward.form('ship', [7, 25, 27, 7], [-1, 3.4]).form('crane', [21, 19, 7, 4], [1, 2.75]);
    // The weigh floor: what has come, in ranks; the balance; and the desk where it is written down.
    ward.form('scales', [29, 18.6, 6, 2], [0, 0.9]).form('jars', [28.4, 21.4, 3.4, 1.4], [0, 0.28]);
    ward.thing('writingdesk', 0, [33.6, 21.2, 1.6, 1], 3).thing('crate', 0, [32.4, 22]).thing('stool', 0, [34, 22.3]);
    for (const at of [[10, 22], [11, 22.1], [10.6, 21], [12.2, 22]] as const) { ward.thing('sacks', 0, at); }
    for (const at of [[18.3, 21.6], [19.3, 21.9], [18.8, 20.6]] as const) { ward.thing('crate', 0, at); }
    ward.thing('handcart', 0, [7, 18.2, 2, 1]).thing('handcart', 0, [24.4, 17.5, 2, 1]);
    for (const at of [[14.4, 29.6], [14.4, 28.6], [27.6, 26.2], [28.6, 26.3]] as const) { ward.thing('barrel', 0, at); }
  }
  private static stores(ward: Ward): void {
    ward.form('jars', [18.3, 9.2, 4.4, 5.2], [0, 0.3]);
    for (const y of [10, 11.2, 12.4, 13.6]) { for (const x of [24.2, 25.3, 26.4, 27.5]) { ward.thing('sacks', 0, [x,
      y]); } }
    for (const y of [10, 11.1, 12.2, 13.3]) {
      for (const x of [30.2, 31.3]) { ward.thing('barrel', 0, [x, y]); }
      for (const x of [32.6, 33.7]) { ward.thing('crate', 0, [x, y]); }
    }
  }
  private static cooper(ward: Ward): void {
    for (const [x, y] of [[10.3, 9.4], [11.3, 9.4], [12.3, 9.4], [13.3, 9.4], [10.3, 10.4], [11.3, 10.4], [15.6,
      12.8]] as const) {
      ward.thing('barrel', 0, [x, y]);
    }
    ward.thing('logs', 0, [14.6, 9.3, 2, 1.4]).thing('sawbench', 0, [10.6, 12.6, 2, 1]).thing('brazier', 0, [13.4,
      11.8]);
    ward.thing('grindstone', 0, [15.4, 11.4]).thing('logs', 0, [10.3, 14.3, 2, 1]);
  }
  private static fish(ward: Ward): void {
    for (const x of [37, 40, 43]) { ward.thing('table', 0, [x - 0.4, 17.4, 2, 1]); }
    for (const x of [37.2, 39.4, 41.6]) { ward.thing('dryingrack', 0, [x, 12.6, 2, 1]); }
    ward.thing('barrel', 0, [44, 21]).thing('barrel', 0, [44, 22]);
  }
  private static above(ward: Ward): void {
    ward.form('sail', [26, 9.6, 7.6, 3.4], [1, 1.1]).form('line', [37.6, 17.8, 6.6, 0.3], [1, 1.5]);
    for (const at of [[18.2, 9.4], [19.3, 9.4], [18.2, 10.5]] as const) { ward.thing('sacks', 1, at); }
    ward.thing('table', 2, [40, 12, 2, 1]).thing('stool', 2, [39.4, 12]).thing('stool', 2, [42.2, 12]);
    ward.form('line', [12, 4.4, 20, 0.2], [2, 2.3]);
  }
  private static lamps(ward: Ward): void {
    const at: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
      [-1]: [[38.2, 30]], 0: [[9, 16.4], [17, 17.2], [29, 17.2], [35.2, 17.2], [45, 17], [20, 22.9], [36.6, 22.9],
        [26, 11]],
      1: [[18.2, 14.8], [35, 14.8], [21.2, 19.1], [36.3, 20], [4, 3.1]], 2: [[17, 6], [30, 6], [44, 10.2]], 3: [[44,
        4.1]] };
    for (const [floor, all] of Object.entries(at)) {
      for (const spot of all) { ward.thing('litlamp', Number(floor), spot); }
    }
  }
}
