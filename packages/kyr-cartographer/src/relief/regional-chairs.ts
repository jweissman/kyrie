import type { Tradition } from '../traditions';
import type { Colour } from './brush';
import { ash, blue, bone, brass, Craft, gold, green, hemp, honey, ink, jade, oak, pine, purple, russet,
  sail, wood, wool } from './regional-craft';

export class RegionalChairs extends Craft {
  paint(id: Tradition): void {
    this.align();
    this[id]();
    this.finish();
  }
  private frame(c: Colour, seat: Colour, height: number, r: number): void {
    for (const x of [-29, 29]) {
      for (const y of [-27, 27]) {
        this.block(c, x, y, 0, r, r, y < 0 ? height : 38, 2);
      }
      this.block(c, x, 0, 14, r * 0.6, 54, r * 0.65);
    }
    this.block(c, 0, 0, 31, 63, 62, 8, 1);
    this.block(seat, 0, 3, 39, 68, 56, 7, 2);
  }
  private river(): void {
    this.frame(oak, green, 89, 9);
    for (const s of [-1, 1]) {
      this.block(green, s * 13, -27, 40, 24, 6, 42);
      for (let i = 0; i < 4; i++) { this.block(jade, s * 13, -23, 48 + i * 8, 19, 3, 3); }
      this.rod(wood, 5, [s * 34, -26, 82], [0, -26, 106]);
      this.rod(honey, 2, [s * 30, -21, 82], [0, -21, 103]);
    }
    this.block(wood, 0, -25, 80, 69, 12, 6);
    this.diamond(gold, 0, -17, 78, 7);
    this.block(honey, 0, 31, 35, 63, 3, 4);
  }
  private highland(): void {
    this.frame(wood, wool, 94, 14);
    for (const x of [-29, 29]) {
      this.block(oak, x, 0, 54, 13, 67, 7, 2);
      this.block(wood, x, 26, 39, 11, 11, 16);
      for (const z of [54, 83]) { this.orb(honey, x, -19, z, 4); }
      this.orb(oak, x, 34, 32, 4);
    }
    this.block(oak, 0, -28, 78, 71, 13, 12, 2);
    this.block(russet, 0, -21, 44, 39, 7, 48);
    for (const z of [51, 77, 84]) { this.block(bone, 0, -17, z, 39, 2, 3); }
    for (const x of [-12, 12]) { this.block(russet, x, 4, 46, 5, 50, 1); }
  }
  private southern(): void {
    this.frame(blue, bone, 103, 8);
    this.lattice(0, -26, 43, 13, 2);
    this.block(blue, 0, -27, 94, 65, 9, 5);
    for (const x of [-29, 29]) {
      this.turn(gold, x, -27, 98, 5, 103, 6, 109, 0);
      this.block(gold, x, 0, 33, 9, 60, 3);
    }
    this.block(blue, 0, 3, 46, 51, 41, 3, 1);
    this.block(bone, 0, 3, 49, 39, 30, 2);
  }
  private arc(side: number, i: number): [number, number, number] {
    const t = i * Math.PI / 12;
    return [side * 34 * Math.cos(t), -24, 74 + 31 * Math.sin(t)];
  }
  private woodland(): void {
    for (const s of [-1, 1]) {
      this.rod(oak, 5, [s * 33, 30, 1], [s * 20, 16, 37]);
      this.rod(wood, 5, [s * 31, -30, 1], [s * 25, -21, 38]);
      this.rod(honey, 4, [s * 26, -21, 37], [s * 34, -24, 74]);
      for (let i = 0; i < 6; i++) {
        this.rod(honey, 4, this.arc(s, i), this.arc(s, i + 1));
      }
      this.leaf(0, -22, 57, 17, s);
    }
    this.rod(wood, 3, [0, -23, 36], [0, -23, 102]);
    this.turn(oak, 0, 2, 32, 32, 39, 36, 39, 0);
    this.turn(green, 0, 2, 39, 35, 44, 31, 45, 0);
    this.orb(jade, 0, 4, 45, 19, 14, 2);
  }
  private imperial(): void {
    this.frame(purple, purple, 109, 12);
    this.block(purple, 0, -28, 41, 56, 10, 63);
    this.block(brass, 0, -26, 101, 74, 15, 9, 2);
    for (const x of [-29, 29]) {
      for (const y of [-27, 27]) { this.block(brass, x, y, 0, 17, 17, 12, 3); }
      this.block(brass, x, 22, 43, 9, 9, 21);
      this.block(gold, x, 0, 61, 12, 62, 5, 1);
    }
    this.diamond(gold, 0, -21, 78, 18);
    this.diamond(purple, 0, -20, 78, 10);
    this.block(gold, 0, 31, 39, 69, 3, 4);
  }
  private coastal(): void {
    for (const x of [-28, 28]) {
      this.rod(pine, 5, [x, 31, 0], [x, -28, 61]);
      this.rod(ash, 5, [x, -30, 0], [x, 26, 48]);
      this.rod(ash, 4, [x, -18, 42], [x, -31, 94]);
      this.binding(x, -28, 85, 6);
      this.binding(x, 21, 44, 6);
    }
    this.block(pine, 0, -29, 82, 68, 7, 7);
    for (const y of [-18, 19]) { this.block(ash, 0, y, 37, 60, 8, 7); }
    this.block(sail, 0, 1, 42, 46, 49, 4);
    this.block(sail, 0, -26, 59, 53, 6, 28);
    this.block(russet, -9, -22, 66, 19, 3, 13);
    for (const x of [-20, 20]) { this.block(ink, x, 0, 46, 4, 47, 1); }
    this.rod(hemp, 2, [-24, -21, 61], [26, -21, 61]);
  }
}
