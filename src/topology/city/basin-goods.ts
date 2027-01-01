import { harbour, type HarbourPiece, type Point, type Side } from 'kyr-cartographer';
import type { WardSite } from './ward-site';

// Each level keeps a free way across it. Berth alongside the planks, away from the mouths of the canals.
export class BasinGoods {
  constructor(private readonly site: WardSite) {}
  lay(): void {
    this.set('emptybarge', -1, [22, 31], 0);
    this.set('ladenbarge', -1, [27, 31], 2);
    this.set('mooringpost', -1, [24, 31]);
    this.set('mooringpost', -1, [26, 36], 3);
    this.set('capstan', -1, [20, 38]);
    this.set('waterbutt', 0, [53, 35]);
    this.set('anchorsign', 0, [54, 32], 2);
    this.set('bracketlamp', 0, [54, 38], 2);
    // The auction faces the water. Carts can pass behind the buyers on the three arches.
    for (const x of [25, 36]) { this.set('fishstall', 1, [x, 25]); }
    for (const x of [24, 28, 35, 39]) { this.set('fishbasket', 1, [x, 26], x === 28 || x === 35 ? 0 : 1); }
    this.site.thing('balance', 1, [31, 26, 2, 1]);
    this.set('netrack', 2, [14, 13]);
    this.set('washingline', 2, [46, 13]);
    this.set('fishsign', 2, [21, 12]);
    this.set('innsign', 2, [41, 12]);
    for (const x of [18, 24, 38, 44]) { this.set('bracketlamp', 2, [x, 12]); }
  }
  private set(kind: HarbourPiece, level: number, [x, y]: Point, facing: Side = 1): void {
    const [w, h] = harbour[kind];
    this.site.thing(kind, level, facing % 2 ? [x, y, w, h] : [x, y, h, w], facing);
  }
}
