import type { Tradition } from '../traditions';
import type { Colour } from './brush';
import { ash, blue, bone, brass, Craft, gold, green, hemp, honey, ink, jade, oak, pine, purple, russet,
  sail, wood, wool } from './regional-craft';

const lime: Colour = [234, 219, 186], stone: Colour = [126, 121, 116], pale: Colour = [167, 159, 145];

// Posts take the end squares. Everything between them is overhead.
export class Portals extends Craft {
  paint(id: Tradition): void {
    this.align();
    this[id]();
    this.finish();
  }
  private river(): void {
    for (const s of [-1, 1]) {
      const x = s * 145;
      this.block(oak, x, 0, 0, 72, 48, 143);
      this.block(green, x, 26, 29, 58, 7, 98);
      for (let i = 0; i < 7; i++) { this.block(jade, x, 32, 35 + i * 13, 47, 6, 5, 1); }
      for (const dx of [-31, 31]) { this.block(wood, x + dx, 28, 0, 8, 10, 137); }
      this.block(honey, x, 3, 127, 80, 67, 8);
      this.rod(wood, 8, [x, 0, 124], [s * 89, 0, 149]);
      this.rod(green, 10, [s * 70, -4, 145], [0, -4, 180]);
      this.rod(honey, 4, [s * 70, 7, 145], [0, 7, 180]);
      this.turn(blue, x, 0, 135, 14, 145, 19, 157, 10, 160, 12, 160, 0);
      this.turn(bone, x, 0, 144, 19.5, 149, 17);
    }
    this.block(oak, 0, 0, 134, 373, 34, 13);
    this.block(honey, 0, 18, 136, 370, 3, 4);
    this.diamond(gold, 0, 21, 149, 14);
  }
  private highland(): void {
    for (const s of [-1, 1]) {
      const x = 146 * s;
      for (let i = 0; i < 4; i++) {
        this.block(i % 2 ? stone : pale, x, 0, 29 * i, 79 - 6 * (i % 2), 65, 29, 3);
      }
      this.block(wood, x, 31, 98, 87, 13, 14, 2);
      for (const dx of [-31, 31]) { this.orb(oak, x + dx, 39, 105, 5); }
      this.block(wool, x, 36, 26, 45, 7, 80);
      for (const z of [33, 46, 90]) { this.block(bone, x, 40, z, 45, 2, 5); }
      this.diamond(russet, x, 41, 68, 17);
      this.diamond(bone, x, 42, 68, 8);
      for (let i = -3; i <= 3; i++) { this.block(wool, x + i * 6, 36, 17, 4, 5, 10); }
    }
    this.block(stone, 0, -4, 116, 380, 62, 31, 5);
    this.block(pale, 0, -3, 147, 373, 58, 6, 2);
    for (const x of [-146, 146]) {
      this.block(stone, x, -3, 150, 65, 53, 9, 3);
      this.block(wood, x, -4, 159, 44, 21, 5, 1);
      for (const dx of [-13, 13]) { this.turn(oak, x + dx, -4, 164, 4, 168, 4, 168, 0); }
    }
    for (const x of [-35, 0, 35]) {
      this.rod(stone, 4, [x - 14, 10, 154], [x, -14, 154]);
      this.rod(stone, 4, [x + 14, 10, 154], [x, -14, 154]);
    }
  }
  private southern(): void {
    for (const s of [-1, 1]) {
      const x = s * 148;
      this.block(blue, x, 0, 0, 82, 63, 16, 3);
      for (const dx of [-35, 35]) {
        this.turn(lime, x + dx, 0, 16, 9, 24, 10, 29, 7, 126, 7, 134, 10, 141, 10);
      }
      this.lattice(x, 0, 16, 15, 4);
      this.block(lime, x, 0, 139, 89, 50, 35, 2);
      this.block(blue, x, 0, 152, 89, 52, 5);
      this.carve(lime, [[s * 112, 108, 0], [s * 104, 136, 0], [s * 71, 156, 0],
        [s * 36, 166, 0], [0, 170, 0], [0, 182, 0], [s * 122, 182, 0], [s * 122, 108, 0]], 13, true);
      this.rod(blue, 4, [s * 110, 14, 112], [s * 104, 14, 136]);
      this.rod(blue, 4, [s * 104, 14, 136], [s * 71, 14, 156]);
      this.rod(blue, 4, [s * 71, 14, 156], [0, 14, 170]);
    }
    this.block(lime, 0, 0, 170, 380, 27, 12);
    this.block(blue, 0, 0, 182, 382, 33, 6);
    for (let i = -5; i <= 5; i++) { this.diamond(gold, i * 32, 19, 176, 6); }
  }
  private woodland(): void {
    for (const s of [-1, 1]) {
      const x = s * 146;
      this.rod(oak, 24, [x, 0, 1], [s * 135, 0, 92], 13);
      for (const a of [-1, 1]) {
        this.rod(wood, 10, [x + a * 31, 6, 2], [x, 0, 49], 7);
        this.rod(wood, 11, [s * 135, 0, 80], [x + a * 31, 0, 145], 6);
        this.leaf(x + a * 27, 4, 136, 19, a);
      }
      this.rod(honey, 9, [s * 135, 0, 92], [s * 70, 0, 152], 6);
      this.rod(wood, 8, [s * 70, 0, 152], [0, 0, 168], 5);
      this.leaf(s * 65, 3, 153, 21, s);
      this.leaf(s * 28, 3, 161, 15, -s);
      this.rod(brass, 2, [s * 85, 0, 139], [s * 85, 0, 107]);
      this.turn(brass, s * 85, 0, 74, 4, 80, 12, 103, 12, 111, 2);
      this.orb(gold, s * 85, 2, 92, 15, 15, 14);
      this.orb(bone, s * 85, 15, 95, 7);
    }
    this.by.light(this.it.cx, this.it.cy, 0.65, 4);
  }
  private imperial(): void {
    for (const s of [-1, 1]) {
      const x = 148 * s;
      this.block(brass, x, 0, 0, 84, 76, 22, 5);
      this.block(purple, x, 0, 21, 65, 59, 124, 3);
      for (const dx of [-24, 24]) { this.block(brass, x + dx, 30, 23, 5, 3, 121); }
      for (const z of [48, 84, 120]) {
        this.diamond(gold, x, 31, z, 16);
        this.diamond(purple, x, 32, z, 10);
      }
      this.block(brass, x, 0, 144, 83, 70, 12, 2);
    }
    this.block(purple, 0, 0, 156, 376, 64, 27);
    this.block(brass, 0, 0, 183, 380, 66, 6, 2);
    this.block(purple, 0, 0, 189, 360, 49, 2);
    for (let i = -4; i <= 4; i++) {
      const x = 39 * i;
      this.relief(gold, [[x, -17, 0], [x + 17, 0, 0], [x, 17, 0], [x - 17, 0, 0]], 193, 2);
      this.relief(purple, [[x, -10, 0], [x + 10, 0, 0], [x, 10, 0], [x - 10, 0, 0]], 194, 1);
    }
    for (let i = -6; i <= 6; i++) { this.diamond(brass, 27 * i, 33, 169, 10); }
  }
  private coastal(): void {
    for (const s of [-1, 1]) {
      const x = s * 145;
      this.block(lime, x, 0, 0, 75, 53, 57, 3);
      for (const a of [-1, 1]) { this.block(a < 0 ? ash : pine, x + a * 13, 0, 53, 23, 28, 113, 2); }
      this.rod(ash, 6, [x, 0, 79], [s * 69, 0, 139]);
      this.binding(x, 0, 133, 28);
      this.rod(hemp, 3, [x, 0, 164], [s * 100, 30, 124]);
    }
    this.block(ink, 0, 0, 137, 379, 21, 14);
    this.block(russet, 47, 6, 154, 32, 34, 2);
    for (const y of [-8, 20]) { this.block(hemp, 47, y, 156, 28, 2, 1); }
    for (let i = -3; i <= 3; i++) {
      const x = 35 * i, z = 110 + (i % 2) * 4;
      this.block(i === 2 ? pine : sail, x, 10, 151, 35, 55, 3);
      this.block(i === 2 ? pine : sail, x, 36, z, 35, 4, 42 - (i % 2) * 4);
      this.block(ink, x, 39, z + 6, 35, 2, 4);
    }
    this.block(russet, -49, 40, 124, 37, 3, 23);
    for (let i = -3; i <= 3; i++) { this.block(bone, -49 + i * 5, 42, 141, 2, 1, 8); }
  }
}
