import type { StructureFixture, StructureThing } from 'kyr-cartographer';
import type { Rect } from '../city/squares';

type Lies = Omit<StructureFixture, 'room'>;

// What stands at Wending Cross, each thing with its kind, its squares, the side it faces and how high it stands: as the
// record of the place has it (DR-756), and as its solids are then made (SolidThings).
export class WendingLaid {
  // How high each kind is, in squares, where eyes are at 1.5 and a door is 2.25.
  private static readonly high: Partial<Record<StructureThing, number>> = { counter: 1.18, barrel: 0.95, table: 0.85,
    bench: 0.47, stool: 0.5, settle: 1.6, hearth: 1.78, bed: 0.75, pew: 0.97, altar: 1.1, candlestand: 1.5, shelf: 2,
    coffin: 2.05, sacks: 0.75, urn: 0.72, crate: 0.75, chest: 0.65, hay: 0.85, manger: 0.6, trough: 0.75, handpump: 1.7,
    wayside: 1.65, graveslab: 0.14, milestone: 0.95, millstone: 0.8, tomb: 0.9, handcart: 3.7, waterwheel: 3,
      mooringpost: 1.3 };
  private static lie(kind: StructureThing, [x, y, w = 1, h = 1]: readonly [number, number, number?, number?],
    facing: Lies['facing'] = 1, id?: string): Lies {
    return { kind, at: [x, y, w, h], facing, high: this.high[kind]!, ...id !== undefined && { id } };
  }
  private static all(kind: StructureThing, facing: Lies['facing'], ...at: readonly Rect[]): Lies[] {
    return at.map(a => this.lie(kind, a, facing));
  }
  static readonly ground: readonly Lies[] = [
    // The green.
    this.lie('wayside', [48, 41, 2, 2], 1, 'cross_stump'), this.lie('handpump', [51, 44], 1, 'pump'),
    this.lie('trough', [53, 44, 3, 1], 1, 'trough'), this.lie('graveslab', [56, 44.8, 1.2, 1.1], 1, 'slab'),
    this.lie('handcart', [62, 36.5, 3, 7.9], 1, 'wagon'), this.lie('mooringpost', [68.7, 41.9], 2, 'chain_post'),
    this.lie('milestone', [7, 47.5], 1, 'milestone'), this.lie('barrel', [71.6, 42.2]), this.lie('barrel', [71.5, 43.2]),
    this.lie('bench', [71.4, 36, 1, 2], 2), this.lie('stool', [60.2, 43.2]), this.lie('crate', [65.3, 39.4]), this.lie('crate', [65.2, 40.5]),
    // The inn: its bar, its fire, and its tables; the kitchen behind.
    this.lie('hearth', [75, 34, 3, 1], 1, 'inn_hearth'), this.lie('counter', [79, 34, 1, 5], 2, 'bar'),
    this.lie('settle', [74, 36, 1, 3], 0, 'settle'), this.lie('table', [75.4, 41, 2, 2]), this.lie('table', [78.4, 41, 2, 1]),
    ...this.all('stool', 1, [74.6, 40.1, 1, 1], [76.2, 40, 1, 1], [77.5, 41.9, 1, 1], [78.4, 40.1, 1, 1], [80.2, 40.9, 1, 1]),
    ...this.all('barrel', 1, [81, 34, 1, 1], [81, 35, 1, 1]), this.lie('table', [84, 34, 2, 1]), this.lie('sacks', [86, 42]),
    this.lie('urn', [83, 34]), this.lie('urn', [86, 34]), this.lie('crate', [83, 44.6]), this.lie('barrel', [86, 44.8]),
    // The chapel.
    ...[15, 18, 21].flatMap(y => [this.lie('pew', [58, y, 2, 1], 3), this.lie('pew', [62, y, 2, 1], 3)]),
    this.lie('altar', [60, 13, 2, 1], 1, 'altar'), this.lie('candlestand', [62, 24], 1, 'plate'),
    this.lie('candlestand', [58, 13.1]), this.lie('candlestand', [63, 13.1]),
    // The shop: a shelf of crocks, the counter, and a coffin on its end.
    this.lie('counter', [39, 53, 5, 1], 3, 'shop_counter'), this.lie('shelf', [39, 50, 1, 3], 0, 'shelf'),
    this.lie('coffin', [46, 50], 1, 'coffin'), this.lie('hearth', [44, 57, 3, 1], 3, 'shop_hearth'),
    this.lie('sacks', [39, 56, 1.4, 1.4]), ...this.all('urn', 1, [45, 53, 1, 1], [45.8, 53.5, 1, 1], [46, 52.5, 1, 1]), this.lie('chest', [39, 54.6], 0),
    this.lie('barrel', [45.9, 55.2]),
    // The mill.
    this.lie('millstone', [45, 12, 3, 3], 1, 'millstones'), ...this.all('sacks', 1, [49.9, 13, 1, 1], [49.9, 14.6, 1, 1], [49.9, 17.8, 1, 1]),
    this.lie('waterwheel', [39.6, 13.6, 2, 4.8], 2, 'mill_wheel'),
    // The stable and the yard.
    this.lie('manger', [90, 47, 1, 4], 0), this.lie('hay', [95, 47, 2, 2]), ...this.all('barrel', 1, [96.4, 33.6, 1, 1], [96.5, 34.7, 1, 1]),
    ...this.all('crate', 1, [89.4, 33.4, 1, 1], [90.5, 33.3, 1, 1]), this.lie('trough', [95.8, 40, 1, 2.4], 2),
    // The churchyard.
    ...this.all('tomb', 1, [52.5, 11.5, 1, 1], [52.7, 19.5, 1, 1], [52.3, 22.9, 1, 1], [52.9, 26.3, 1, 1], [67, 10.5, 1, 1], [66.6, 24.4, 1, 1],
      [67.6, 21.8, 1, 1], [56.1, 27.1, 1, 1], [69.2, 24.9, 1, 1]),
    // By the doors of the cottages.
    this.lie('bench', [60.4, 60.9, 2, 1]), this.lie('barrel', [57, 73.6]), this.lie('urn', [45, 71]), this.lie('crate', [34, 72]), this.lie('barrel', [13, 68.9])];
  static readonly above: readonly Lies[] = [...this.all('bed', 1, [74.2, 34.4, 1.6, 2.4], [79.2, 34.4, 1.6, 2.4], [84.2, 34.4, 1.6, 2.4]),
    ...this.all('chest', 1, [76, 34.2, 1, 1], [85.9, 38, 1, 1]), this.lie('stool', [80.9, 38.4]), ...this.all('sacks', 1, [43.2, 10.2, 1, 1], [44.3, 10.1, 1, 1], [49.8, 10.3, 1, 1])];
}
