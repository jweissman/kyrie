import type { Colour } from './brush';
import { Solid } from './solid';

const stone: Colour = [169, 162, 146], face: Colour = [197, 189, 169], shade: Colour = [128, 124, 115];
const dark: Colour = [95, 91, 84], bronze: Colour = [157, 121, 66], gold: Colour = [204, 161, 87];
type Pose = 'guard' | 'victory' | 'enthroned' | 'bust';

// The size of the plinth follows the bay. A figure on a shelf, a guardian in the corner and a
// colossus in the court have the same proportions. Wings take up most of their bay.
export class Statues extends Solid {
  paint(pose: Pose, lift = 0, angle = 0): void {
    this.lift = lift;
    const w = Math.min(this.it.box[2], this.it.box[3]);
    this.scale = pose === 'victory' ? w * 0.54 : Math.min(w, 0.8 + 0.48 * w);
    this.angle = angle - (pose === 'victory' ? 0.12 : 0.23);
    this.block(dark, 0, 0, 0, 72, 64, 10);
    this.block(stone, 0, 0, 10, 68, 60, 6);
    this.block(shade, 0, 0, 16, 59, 52, 13);
    this.block(face, 0, 0, 29, 63, 56, 4);
    this.block(bronze, 0, 26, 18, 22, 2, 8);
    if (pose === 'bust') {
      this.scale *= 1.05;
      this.turn(stone, 0, 0, 31, 16, 43, 11, 52, 26, 57, 0);
      this.orb(stone, 0, 0, 57, 29, 15, 12); this.head(81, 1.45);
    } else {
      this.body(pose === 'enthroned' ? 77 : 92);
      this[pose]();
    }
    this.finish();
  }
  private body(z: number): void {
    this.turn(stone, 0, 0, 33, 21, 39, 20, z - 21, 12, z, 17, z + 5, 0);
    for (let i = 0; i < 7; i++) {
      const t = i * 0.49;
      this.rod(face, 2.1, [20 * Math.cos(t), 20 * Math.sin(t), 35],
        [11 * Math.cos(t), 11 * Math.sin(t), z - 19]);
    }
    this.turn(bronze, 0, 0, z - 21, 14, z - 17, 14, z - 17, 10);
    this.orb(stone, 0, 0, z, 21, 12, 9);
    this.rod(face, 4, [-14, 7, z + 4], [9, 10, z - 14]);
    this.head(z + 15, 1);
  }
  private head(z: number, s: number): void {
    this.rod(stone, 6 * s, [0, 0, z - 14 * s], [0, 0, z]);
    this.orb(face, 0, 2, z, 9 * s, 9 * s, 12 * s);
    this.orb(shade, 0, -2, z + 4 * s, 10 * s, 10 * s, 9 * s);
    for (let j = 0; j < 9; j++) {
      const t = j * 0.67;
      this.orb(stone, 8 * s * Math.cos(t), 8 * s * Math.sin(t), z + 7 * s, 3 * s);
    }
    this.orb(face, 0, 11 * s, z, 2 * s, 3 * s, 3 * s);
  }
  private guard(): void {
    this.rod(stone, 6, [-15, 0, 92], [-23, 3, 75]); this.rod(face, 5, [-23, 3, 75], [-28, 15, 85]);
    this.rod(stone, 6, [15, 0, 92], [22, 8, 73]);
    this.rod(bronze, 2, [-28, 15, 33], [-28, 15, 123]);
    this.turn(face, -28, 15, 116, 0, 120, 5, 135, 0);
    this.rod(bronze, 21, [17, 16, 69], [17, 21, 68]);
    this.rod([68, 98, 91], 18, [17, 20, 68], [17, 23, 67]);
    this.orb(gold, 17, 24, 67, 7, 5, 7);
  }
  private victory(): void {
    for (const s of [-1, 1]) {
      this.rod(stone, 6, [s * 14, 0, 91], [s * 29, 9, 77]);
      this.rod(face, 5, [s * 29, 9, 77], [s * 40, 17, 87]);
      for (let j = 0; j < 9; j++) {
        const x = s * (74 - j * 4.8), y = -29 + j * 2, z = 121 - 7 * j;
        this.rod(j % 2 ? stone : face, 5, [s * 9, -6, 92 - 3 * j], [x, y, z]);
        this.rod(j % 2 ? shade : stone, 6, [s * 8, -4, 95 - 3 * j], [x * 0.67, y * 0.6, z - 1]);
      }
    }
    this.turn(gold, 0, 0, 113, 12, 116, 12, 116, 9);
  }
  private enthroned(): void {
    this.block(shade, 0, -16, 33, 56, 13, 52);
    this.block(stone, 0, 0, 33, 49, 33, 24);
    for (const s of [-1, 1]) {
      this.block(face, 23 * s, 6, 33, 8, 33, 28);
      this.rod(stone, 7, [s * 14, 0, 77], [s * 23, 0, 63]);
      this.rod(face, 5, [s * 23, 0, 63], [s * 23, 21, 64]);
      this.rod(stone, 9, [s * 10, 0, 58], [s * 10, 20, 56]);
      this.rod(face, 7, [s * 10, 20, 56], [s * 10, 23, 35]);
    }
    this.turn(gold, 0, 0, 98, 11, 106, 13, 106, 10, 101, 9);
    this.orb(gold, 23, 19, 74, 7);
  }
}
