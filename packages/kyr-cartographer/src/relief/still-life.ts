import type { Colour } from './brush';
import { Solid } from './solid';

const bark: Colour = [99, 57, 34], umber: Colour = [73, 44, 26], sap: Colour = [213, 161, 97];
const gold: Colour = [210, 155, 65], red: Colour = [134, 48, 33], paper: Colour = [223, 202, 159];
const stone: Colour = [162, 152, 130], pale: Colour = [202, 193, 166], dark: Colour = [103, 98, 88];
const water: Colour = [50, 123, 136], light: Colour = [148, 210, 204];

export class StillLife extends Solid {
  logs(): void {
    // Two on the ground and one in the hollow. The ends and the bark share the very same axis.
    this.angle = this.it.across ? -0.21 : Math.PI / 2 - 0.18;
    for (const [i, [y, z, x]] of ([[-17, 17, 0], [17, 17, -5], [0, 46, 6]] as const).entries()) {
      const a = x - 73, b = x + 73;
      this.rod(i === 1 ? bark : [119, 70, 39], 17, [a, y, z], [b, y, z]);
      for (const sign of [-1, 1]) {
        const end = sign < 0 ? a : b;
        for (const [r, c] of [[14, sap], [10, [175, 112, 60]], [7, sap], [3, bark]] as const) {
          this.rod(c, r, [end, y, z], [end + sign * (1.6 - r / 12), y, z]);
        }
      }
      for (let j = 0; j < 5; j++) {
        const t = j * 0.62, v = y + 16.5 * Math.cos(t), h = z + 16.5 * Math.sin(t);
        this.rod(j % 2 ? umber : [151, 93, 54], 1.7, [a + 4, v, h], [b - j * 7 - 2, v, h]);
      }
    }
  }
  fountain(): void {
    const size = Math.min(this.it.box[2], this.it.box[3]);
    this.scale = Math.min(1, size / 3);
    this.turn(dark, 0, 0, 0, 141, 8, 141, 14, 134, 14, 0);
    this.turn(stone, 0, 0, 12, 131, 33, 131, 36, 128, 36, 114, 14, 114);
    this.turn(pale, 0, 0, 31, 134, 37, 134, 40, 131, 40, 113, 37, 111, 31, 111);
    for (let i = 0; i < 24; i++) {
      const t = i * Math.PI / 12, x = Math.cos(t), y = Math.sin(t);
      this.rod(dark, 1, [112 * x, 112 * y, 40], [132 * x, 132 * y, 40]);
    }
    this.turn(water, 0, 0, 26, 115, 26, 0);
    this.turn(pale, 0, 0, 24, 38, 36, 38, 42, 28, 58, 18, 84, 17, 94, 40);
    this.turn(stone, 0, 0, 82, 19, 96, 55, 104, 60, 105, 50, 95, 50);
    this.turn(pale, 0, 0, 101, 60, 107, 60, 108, 51, 102, 50);
    this.turn([68, 146, 156], 0, 0, 102, 51, 102, 0);
    this.turn(pale, 0, 0, 100, 16, 111, 16, 118, 9, 118, 0);
    this.rod(light, 4, [0, 0, 117], [0, 0, 141]);
    for (let i = 0; i < 5; i++) {
      const t = i * Math.PI * 0.4 + 0.25, x = Math.cos(t), y = Math.sin(t);
      const arc = Array.from({ length: 8 }, (_, q) =>
        [x * (52 + 5 * q), y * (52 + 5 * q), 108 + q * (4 - 2.25 * q)] as const);
      for (let j = 0; j < 7; j++) { this.rod(light, 4, arc[j]!, arc[j + 1]!); }
      this.orb(light, x * 87, y * 87, 27, 9, 8, 4);
      this.turn([106, 181, 182], x * 87, y * 87, 27, 15, 27, 17);
      this.rod(light, 2, [0, 0, 141], [x * 10, y * 10, 145]);
      this.rod(light, 2, [x * 10, y * 10, 145], [x * 20, y * 20, 134]);
    }
  }
  books(): void {
    for (const [i, colour] of ([red, [48, 93, 83], bark] as const).entries()) {
      this.angle = [0.1, -0.12, 0.03][i]!;
      this.volume(colour, i * 9);
    }
  }
  private volume(c: Colour, z: number): void {
    this.block(c, 0, 0, z, 33, 43, 2); this.block(paper, 0, 0, z + 2, 30, 40, 5);
    this.block(c, 0, 0, z + 7, 33, 43, 2); this.block(c, -15, 0, z, 5, 43, 9);
    for (const y of [-15, 15]) { this.block(gold, -15, y, z + 9, 5, 2, 1); }
    this.block(gold, 1, -2, z + 9, 13, 17, 1); this.block(c, 1, -2, z + 10, 10, 14, 1);
  }
  bound(): void { this.angle -= 0.21; this.volume(red, 0); }
  spread(): void {
    this.block(red, 0, 0, 0, 61, 43, 2);
    for (const sign of [-1, 1]) {
      const x = sign * 15;
      this.block(paper, x, 0, 2, 27, 39, 4);
      this.orb([242, 226, 188], x, 0, 6, 14, 20, 3);
      for (const y of [-11, -5, 1, 7, 13]) {
        this.block(y === -11 ? red : bark, x, y, 8, 16, 1.5, 1.2);
      }
    }
    this.block(red, 5, 15, 9, 3, 24, 1);
  }
  paint(kind: 'books' | 'fountain' | 'logs' | 'bound' | 'spread', lift = 0, angle = 0): void {
    this.angle = angle;
    this.lift = lift;
    if (kind === 'bound' || kind === 'spread') {
      this.scale = Math.min(1, Math.min(this.it.box[2], this.it.box[3]) * 1.5);
    }
    this[kind](); this.finish();
  }
}
