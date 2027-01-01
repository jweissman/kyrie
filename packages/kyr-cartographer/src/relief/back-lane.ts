import type { Colour } from './brush';
import { Solid } from './solid';

const chalk: Colour = [214, 196, 159], stone: Colour = [142, 133, 119], shade: Colour = [71, 65, 60];
const oak: Colour = [155, 92, 49], bark: Colour = [82, 45, 28], iron: Colour = [47, 51, 55];
const green: Colour = [41, 102, 84], light: Colour = [85, 144, 110], bronze: Colour = [175, 109, 41];
const gold: Colour = [239, 188, 85], glint: Colour = [153, 202, 198];

// Local +y goes into the lane. Keep the leaf of an open gate out of the walk between the posts.
export class BackLane extends Solid {
  protected wicket(): void {
    for (const x of [-90, 90]) {
      this.block(bark, x, 0, 0, 14, 15, 94, 1);
      this.block(oak, x, 0, 93, 18, 19, 10, 5);
    }
    for (const z of [17, 55]) { this.block(bark, 0, -4, z, 180, 9, 9); }
    this.rod(oak, 5, [-81, -4, 20], [81, -4, 59]);
    for (let i = -4; i <= 4; i++) {
      const x = i * 18, h = 75 + Math.abs(i) * 3;
      this.block(i % 2 ? green : [48, 110, 88], x, 5, 6, 13, 7, h - 6, 3);
      this.carve(light, [[x - 6, h - 3, 0], [x, h + 6, 0], [x + 6, h - 3, 0]], 6, true);
    }
    for (const z of [17, 55]) {
      this.block(iron, 71, 10, z, 49, 4, 7, 1);
      this.orb(bronze, 53, 13, z + 3, 2.4);
    }
    this.block(iron, -77, 10, 59, 37, 5, 6);
    this.orb(gold, -64, 14, 63, 4);
  }
  protected vinewall(): void {
    this.block(shade, 0, 0, 0, 194, 34, 62);
    for (let row = 0; row < 4; row++) {
      const widths = row % 2 ? [29, 48, 39, 45, 35] : [47, 42, 51, 56];
      let x = -98;
      for (const [i, w] of widths.entries()) {
        this.block((i + row) % 3 ? stone : [168, 153, 126], x + w / 2, 0, row * 16, w - 1, 36, 16, 2);
        x += w;
      }
    }
    for (const x of [-75, -25, 25, 75]) { this.block(chalk, x, 0, 63, 49, 44, 9, 2); }
    for (const x of [-66, -41, 8, 29, 45]) {
      const end = this.it.dice.between(2, 6);
      this.rod(bark, 2, [x, -17, 73], [x + 9, 21, 74]);
      for (let i = 0; i <= end; i++) {
        const y = Math.min(23, i * 15 - 5), z = 74 - Math.max(0, i - 2) * 12;
        this.orb(i % 2 ? [70, 117, 46] : [106, 144, 49], x + 9 * (i % 2), y, z, 12, 9, 10);
        this.orb([44, 97, 54], x - 6, y - 4, z + 2, 9);
      }
    }
  }
  protected milestone(): void {
    this.block(stone, 0, 0, 0, 64, 48, 12, 5);
    this.block(chalk, 0, 0, 10, 50, 32, 70, 8);
    this.orb(chalk, 0, 0, 73, 24, 14, 17);
    this.block(stone, 0, 0, 10, 54, 35, 9, 2);
    for (const x of [-10, 0, 10]) { this.block(shade, x, 16, 31, 4, 2, 19); }
    this.block(bark, 0, 16, 61, 32, 2, 4);
    for (const z of [54, 71]) { this.rod(bark, 2, [5, 17, z], [16, 17, 63]); }
    for (const x of [-21, -11, 24]) { this.orb([112, 129, 64], x, 18, 8, 10, 7, 7); }
  }
  protected runnel(): void {
    this.block(shade, 0, 0, 0, 46, 198, 3);
    this.block([54, 112, 131], 0, 0, 3, 27, 196, 1);
    for (let i = 0; i < 6; i++) {
      const y = i * 33 - 82;
      for (const x of [-20, 20]) { this.block(i % 2 ? stone : [163, 149, 128], x, y, 2, 14, 32, 7, 2); }
      this.rod(glint, 1, [i % 2 ? 5 : -7, y, 4], [i % 2 ? 5 : -7, y + 12, 4]);
    }
    this.block(iron, 0, 75, 2, 56, 45, 5);
    for (const x of [-21, 21]) { this.block(shade, x, 75, 7, 7, 45, 3); }
    for (let i = -2; i <= 2; i++) { this.block(stone, 0, 75 + 9 * i, 7, 50, 4, 4); }
  }
  protected cellarhatch(): void {
    this.block(stone, 0, 0, 0, 184, 89, 35, 2);
    this.block(iron, 0, 44, 7, 96, 2, 22);
    for (let x = -44; x <= 44; x += 11) { this.block(shade, x, 46, 7, 4, 4, 22); }
    for (let i = 0; i < 10; i++) {
      this.block(i % 2 ? oak : [136, 74, 41], (i - 4.5) * 18, 0, 35, 17, 86, 7, 1);
    }
    this.block(bark, 0, 0, 42, 4, 86, 2);
    for (const s of [-1, 1]) {
      for (const y of [-28, 28]) {
        this.block(iron, s * 65, y, 42, 54, 8, 4, 1);
        this.orb(bronze, s * 46, y, 46, 2.6);
      }
      this.block(iron, s * 14, 4, 42, 16, 21, 3);
      this.turn(bronze, s * 14, 4, 45, 7, 48, 8, 48, 5, 45, 5);
    }
  }
  protected shutterbox(): void {
    this.block(bark, 0, -30, 54, 110, 17, 97, 3);
    this.block([116, 172, 183], 0, -19, 60, 94, 6, 85);
    for (const x of [-23, 23]) { this.block(glint, x, -15, 65, 16, 2, 80); }
    for (const x of [-27, 0, 27]) { this.block(bark, x, -14, 57, 4, 6, 91); }
    for (const z of [84, 115]) { this.block(bark, 0, -14, z, 98, 6, 4); }
    for (const s of [-1, 1]) {
      const x = s * 74;
      this.block(green, x, -28, 55, 36, 12, 94);
      for (let i = 0; i < 9; i++) { this.block(light, x, -20, 60 + i * 10, 30, 5, 4, 1); }
      this.block(iron, s * 88, -16, 78, 20, 6, 7);
      this.orb(bronze, s * 87, -12, 81, 4);
      this.rod(bark, 4, [s * 42, -29, 22], [s * 42, 5, 48]);
    }
    this.block(oak, 0, -9, 46, 123, 48, 10, 2);
    this.block(bark, 0, -22, 148, 192, 44, 11, 3);
    this.block([71, 83, 95], 0, -22, 158, 195, 50, 7, 2);
    this.turn([174, 124, 61], 56, 0, 160, 10, 167, 21, 174, 22, 174, 17, 168, 12, 168, 0);
    for (const x of [50, 61]) { this.orb([181, 215, 200], x, 0, 174, 5, 5, 7); }
    for (let i = -3; i <= 3; i++) {
      this.orb([61, 115, 55], i * 14, 5, 60, 12, 9, 10);
      this.orb(i % 2 ? [220, 72, 64] : gold, i * 14, 8, i % 2 ? 70 : 65, 7);
    }
  }
  protected oakdoor(): void {
    this.block(stone, 0, -7, 0, 176, 78, 9, 3);
    this.block(chalk, 0, -18, 9, 153, 53, 11, 2);
    this.block(bark, 0, -32, 20, 141, 16, 151);
    for (const x of [-64, 64]) { this.block(stone, x, -25, 19, 17, 26, 151, 2); }
    for (let i = -3; i <= 3; i++) { this.block(oak, i * 15, -21, 20, 14, 6, 114, 1); }
    this.block([255, 185, 79], 0, -20, 140, 103, 5, 23);
    for (const x of [-36, -18, 0, 18, 36]) { this.block(bark, x, -17, 140, 4, 4, 23); }
    this.block(chalk, 0, -23, 168, 156, 32, 13, 2);
    for (const z of [32, 119]) { this.block(iron, -32, -16, z, 49, 5, 7); }
    this.orb(bronze, 0, -14, 99, 10, 7, 10);
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, b = a + Math.PI / 8;
      this.rod(gold, 2.5, [13 * Math.cos(a), -7, 86 + 13 * Math.sin(a)],
        [13 * Math.cos(b), -7, 86 + 13 * Math.sin(b)]);
    }
    this.block(iron, 39, -16, 51, 10, 6, 21, 2);
    this.orb(gold, 39, -9, 66, 5);
    // The keys hang from a hook on the stone jamb.
    this.rod(iron, 3, [64, -13, 102], [64, -3, 100]);
    for (const x of [59, 69]) {
      const z = x === 59 ? 71 : 78;
      this.rod(bronze, 2, [64, -4, 100], [x, -5, z]);
      this.block(gold, x + 2, -5, z, 8, 4, 6);
    }
  }
}
