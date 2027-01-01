import type { Colour } from './brush';
import { Solid } from './solid';
import type { Vertex } from './surface';

const stone: Colour = [213, 198, 167], lead: Colour = [45, 89, 83], box: Colour = [47, 114, 57];
const leaf: Colour = [112, 155, 55], plum: Colour = [157, 31, 57], rose: Colour = [233, 95, 105];
const bronze: Colour = [169, 96, 40], gold: Colour = [243, 191, 78], cream: Colour = [247, 219, 167];

export class Courtyards extends Solid {
  paint(kind: 'rosebower' | 'topiary' | 'birdbath'): void {
    this.align();
    this[kind]();
    this.finish();
  }
  private topiary(): void {
    this.turn(lead, 0, 0, 0, 26, 6, 27, 7, 22, 40, 35, 41, 38, 48, 38, 48, 31, 36, 28);
    this.turn(bronze, 0, 0, 40, 36, 40, 0);
    for (const z of [8, 41]) { this.turn(gold, 0, 0, z, z === 8 ? 24 : 39, z + 3, z === 8 ? 25 : 39); }
    this.rod(bronze, 5, [0, 0, 40], [0, 0, 125]);
    for (const [z, r] of [[82, 38], [137, 25]] as const) {
      this.orb(box, 0, 0, z, r, r, r * 0.8);
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI / 5;
        this.orb(i % 3 ? box : leaf, 0.7 * r * Math.cos(a), 0.7 * r * Math.sin(a), z + r * 0.2, r * 0.42);
      }
      this.orb(leaf, 0, 0, z + r * 0.56, r * 0.63, r * 0.63, r * 0.31);
    }
  }
  private birdbath(): void {
    this.turn(stone, 0, 0, 0, 32, 9, 32, 11, 23, 18, 23, 21, 13, 56, 10, 58, 18,
      63, 18, 66, 26, 78, 44, 83, 44, 84, 38, 71, 21, 71, 0);
    this.turn(lead, 0, 0, 21, 14, 25, 14);
    this.turn([93, 170, 192], 0, 0, 80, 32, 80, 0);
    this.rod(cream, 1, [-22, 8, 81], [-9, 12, 81]);
    // A little cast dove on the lip.
    this.orb(lead, 31, -22, 91, 12, 7, 7);
    this.orb(lead, 22, -22, 99, 5);
    this.rod(gold, 3, [19, -22, 99], [12, -22, 98], 0.5);
    this.rod(lead, 3, [37, -22, 93], [47, -22, 99], 4);
  }
  private rosebower(): void {
    for (const x of [-122, 122]) {
      for (const y of [-63, 18]) {
        this.block(stone, x, y, 0, 22, 22, 18, 3);
        this.block(lead, x, y, 18, 10, 10, 111);
      }
      for (const y of [-58, -33, -8]) {
        this.rod(lead, 2, [x, y, 27], [x, y + 24, 122]);
        this.rod(lead, 2, [x, y + 24, 27], [x, y, 122]);
      }
      for (let i = 0; i < 8; i++) {
        const u = x + 8 * Math.sin(i * 1.5), z = 27 + 13 * i;
        this.orb(i % 2 ? leaf : box, u, 20, z, 10, 8, 14);
        if (i % 3 === 2) { this.bloom(u, 28, z); }
      }
      this.block(lead, x, -22, 122, 15, 105, 9);
      this.block(lead, x, -22, 51, 10, 89, 7);
    }
    for (const z of [24, 71]) { this.block(lead, 0, -63, z, 248, 8, 7); }
    for (let x = -105; x < 110; x += 15) { this.block(lead, x, -63, 31, 8, 6, 40); }
    for (const y of [-48, -31, -14, 3]) { this.block(stone, 0, y, 36, 240, 15, 7); }
    for (const x of [-110, 110]) { this.block(lead, x, -24, 29, 9, 86, 7); }
    for (const y of [-63, 18]) { this.arch(y); }
  }
  private bloom(x: number, y: number, z: number): void {
    for (let i = 0; i < 5; i++) {
      const t = i * Math.PI * 0.4, d = 6 * Math.sin(t);
      this.orb(i % 2 ? rose : plum, x + 7 * Math.cos(t), y + d, z - d, 6, 5, 5);
    }
    this.orb(rose, x, y + 3, z + 3, 6);
    this.orb(cream, x, y + 7, z + 7, 2.7);
  }
  private crown(y: number, i: number): Vertex {
    return [122 * Math.cos(i * Math.PI / 16), y, 128 + 62 * Math.sin(i * Math.PI / 16)];
  }
  private arch(y: number): void {
    for (let i = 0; i <= 16; i++) {
      const [x, , z] = this.crown(y, i);
      if (i) { this.rod(lead, 4, this.crown(y, i - 1), this.crown(y, i)); }
      if (!(i % 4) && y > 0) { this.rod(lead, 3, [x, -63, z], [x, y, z]); }
      this.orb(i % 3 ? box : leaf, x, y, z, 16, 13, 12);
      this.orb(i % 3 ? leaf : box, x + 8, y + 7, z + 6, 10, 7, 6);
      if (i % 3 !== 1) { this.bloom(x - 4, y + 10, z + 9); }
    }
  }
}
