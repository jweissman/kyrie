import type { Point, Side } from 'kyr-cartographer';
import { Squares, type Rect } from './squares';

// A house that one goes into: its squares, its walls among them; the side its door is on, and how far along that.
export interface WardHouse { id: string; name: string; at: Rect; door: Side; along: number }

// The great ward of the city below the Law Steps, at its true size (DR-753, OR-14423): the streets, each an oblong;
// the round Concourse in the middle, which all of them come to; the canal on the west with its bridges; the Great
// Market in the south-east; the towers; and the houses. All that is none of these is built over.
export class GreatWardPlan {
  static readonly size: Point = [218, 184];
  static readonly storey = 5;
  static readonly ring = { at: [108, 81], wide: 35, wall: 39.5, basin: 9 } as const;
  static readonly steps: Rect = [94, 8, 28, 12];
  static readonly landing: Rect = [94, 1, 28, 7];
  static readonly canal: Rect = [11, 1, 13, 182];
  static readonly bridges: readonly Rect[] = [[10, 30, 15, 7], [10, 77, 15, 8], [10, 140, 15, 8]];
  static readonly market: Rect = [145, 119, 51, 52];
  static readonly hall: Rect = [157, 132, 27, 25];
  static readonly streets: readonly Rect[] = [[94, 20, 28, 32], [24, 76, 56, 10], [136, 75, 81, 11], [101, 110, 14, 73],
    [24, 30, 70, 7], [122, 30, 82, 7], [24, 140, 77, 8], [115, 140, 30, 8], [52, 37, 6, 39], [52, 86, 6, 54],
    [160, 37, 7, 38], [166, 86, 8, 33], [196, 30, 9, 153], [24, 1, 7, 182], [4, 1, 7, 182], [84, 112, 3, 28],
    [58, 109, 29, 3], [121, 148, 3, 27], [121, 175, 75, 3], this.market];
  static readonly towers: Readonly<Record<string, Rect>> = { law: [145, 14, 9, 9], lamps: [176, 4, 9, 9],
    coin: [148, 102, 9, 9],
    salt: [126, 163, 9, 9], bells: [60, 114, 9, 9], dust: [35, 118, 9, 9] };
  // How high each of them is, without its head.
  static readonly highs: Readonly<Record<string, number>> = { law: 30, lamps: 34, coin: 27, salt: 24, bells: 32,
    dust: 28 };
  static readonly houses: readonly WardHouse[] = [
    { id: 'sparrow', name: 'The Brazen Sparrow', at: [37, 64, 15, 12], door: 1, along: 7 },
    { id: 'draper', name: 'Mistress Pardew\'s', at: [58, 65, 11, 11], door: 1, along: 4 },
    { id: 'printer', name: 'The printer\'s', at: [87, 118, 14, 11], door: 0, along: 5 },
    { id: 'rotunda', name: 'The Rotunda', at: [115, 118, 22, 22], door: 2, along: 9 },
    { id: 'wick', name: 'The Wick', at: [85, 150, 16, 15], door: 0, along: 7 },
    { id: 'exchange', name: 'The Exchange', at: [148, 86, 18, 15], door: 3, along: 8 },
    { id: 'bells', name: 'The nave of the Bells', at: [58, 86, 11, 22], door: 3, along: 4 },
    { id: 'law', name: 'The Tower of Law', at: [125, 12, 19, 18], door: 1, along: 8 },
    { id: 'marchants', name: 'The Marchants\' house', at: [172, 14, 18, 16], door: 1, along: 8 },
    { id: 'chandler', name: 'The chandler\'s', at: [31, 44, 11, 10], door: 2, along: 4 },
    { id: 'cooper', name: 'The cooper\'s', at: [31, 92, 13, 11], door: 2, along: 4 },
    { id: 'inn', name: 'The Carter\'s Rest', at: [126, 148, 17, 12], door: 3, along: 8 }];
  private static readonly walked = new Squares(this.size, this.streets);
  static in([x, y, w, h]: Rect, [a, b]: Point): boolean { return a >= x && a < x + w && b >= y && b < y + h; }
  static far(at: Point): number { return Math.hypot(at[0] - this.ring.at[0], at[1] - this.ring.at[1]); }
  // The floor of a house, and the squares of its door, which go through the wall to the street.
  static within({ at: [x, y, w, h] }: WardHouse): Rect { return [x + 1, y + 1, w - 2, h - 2]; }
  static doorway({ at: [x, y, w, h], door, along }: WardHouse): Rect {
    return door % 2 ? [x + along, door === 1 ? y + h - 1 : y, 3, 1] : [door === 0 ? x + w - 1 : x, y + along, 1, 3];
  }
  static open(at: Point): boolean {
    return this.walked.has(Math.floor(at[0]), Math.floor(at[1])) || this.far(at) < this.ring.wide;
  }
  static ground(): Rect[] { return this.squares(at => this.gone(at)); }
  private static gone(at: Point): boolean {
    const { hall, ring, houses, bridges, steps, stalls, wells } = this;
    if (this.in(steps, at) || bridges.some(b => this.in(b, at))) { return true; }
    if (houses.some(h => this.in(this.within(h), at) || this.in(this.doorway(h), at))) { return true; }
    if (this.in(hall, at)) {
      const [x, y, w, h] = hall, [a, b] = at;
      return this.in([x + 1, y + 1, w - 2, h - 2], at) && !this.pillar(at) || (Math.abs(a - x - w / 2) < 2.5
        || Math.abs(b - y - h / 2) < 2.5);
    }
    return this.open(at) && this.far(at) > ring.basin + 0.6 && !stalls.some(s => this.in(s, at))
      && !wells.some(([x, y]) => Math.hypot(at[0] - x, at[1] - y) < 1.6);
  }
  // The posts of the market's hall, in two rows.
  static readonly pillars: readonly Point[] = [163, 178].flatMap(x => [136, 141, 148, 153].map((y): Point => [x, y]));
  private static pillar([a, b]: Point): boolean { return this.pillars.some(([x, y]) => Math.floor(a) === x
    && Math.floor(b) === y); }
  static readonly wells: readonly Point[] = [[40, 33.5], [154, 129], [187, 160]];
  static readonly stalls: readonly Rect[] = [121, 127, 133, 139, 147, 153, 159, 165].flatMap((y): Rect[] =>
    [[149, y, 3, 3], [188, y, 3, 3]]).concat([158, 164, 173, 179].flatMap((x): Rect[] => [[x, 125, 4, 2],
      [x, 162, 4, 2]]));
  // What is built: lots, as large as there is room for between streets, of some ten squares by nine.
  static lots(): Rect[] {
    const { size: [wide, tall], ring, canal, houses, towers, steps, landing } = this, lots: Rect[] = [];
    const taken = [canal, steps, landing, ...houses.map(h => h.at), ...Object.values(towers)], [cx, cy] = [10, 9];
    for (let y = 1; y < tall - 1; y += cy) {
      for (let x = 1; x < wide - 1; x += cx) {
        const cell: Rect[] = [];
        for (let j = y; j < Math.min(tall - 1, y + cy); j++) {
          for (let i = x; i < Math.min(wide - 1, x + cx); i++) {
            const at: Point = [i + 0.5, j + 0.5];
            if (!this.open(at) && this.far(at) > ring.wall && !taken.some(t => this.in(t, at))) { cell.push([i, j, 1,
              1]); }
          }
        }
        lots.push(...new Squares(this.size, cell).rects());
      }
    }
    return lots;
  }
  private static squares(on: (at: Point) => boolean): Rect[] {
    const [wide, tall] = this.size, all: Rect[] = [];
    for (let y = 1; y < tall - 1; y++) {
      for (let x = 1; x < wide - 1; x++) { if (on([x + 0.5, y + 0.5])) { all.push([x, y, 1, 1]); } }
    }
    return new Squares(this.size, all).rects();
  }
}
