import type { Colour } from './brush';
import { Solid } from './solid';

export type Harness = 'fluted' | 'scale' | 'winged' | 'mail';
const silver: Colour = [170, 187, 196], blue: Colour = [74, 115, 135], iron: Colour = [72, 77, 89];
const brass: Colour = [212, 157, 67], red: Colour = [162, 43, 39], black: Colour = [30, 28, 34];
const wood: Colour = [104, 62, 38], trim: Colour = [232, 197, 119];

// An empty harness. The crossbar and the peg under the helmet belong to the stand.
export class Armour extends Solid {
  paint(form: Harness): void {
    this.angle = (this.it.facing - 1) * Math.PI / 2;
    const metal = form === 'scale' ? brass : form === 'winged' ? blue : silver;
    this.block(wood, 0, 0, 0, 67, 47, 6);
    this.block(iron, 0, 0, 6, 60, 41, 3);
    this.block(wood, 0, -8, 9, 8, 9, 106);
    this.block(wood, 0, -6, 85, 58, 9, 7);
    for (const s of [-1, 1]) {
      this.leg(s, metal);
      this.arm(s, metal);
    }
    this.breast(form, metal);
    this.helm(form, metal);
    if (form === 'scale') { this.kite(); }
    if (form === 'mail') {
      this.rod(iron, 19, [-26, 11, 52], [-26, 16, 52]);
      this.rod([42, 105, 88], 16, [-26, 16, 52], [-26, 17, 52]);
      this.rod(trim, 6, [-26, 17, 52], [-26, 22, 52], 3);
    }
    this.finish();
  }
  private leg(s: number, metal: Colour): void {
    const x = s * 13;
    this.orb(iron, x, 5, 14, 9, 14, 6);
    this.rod(metal, 6, [x, 0, 14], [x, -1, 38], 9);
    this.rod(iron, 8, [x, -1, 37], [x * 0.85, -3, 57], 10);
    this.orb(metal, x, 5, 36, 9, 7, 8);
    this.block(brass, x, 12, 35, 5, 1.5, 3);
  }
  private arm(s: number, metal: Colour): void {
    this.rod(iron, 7, [s * 25, -3, 84], [s * 31, 2, 64]);
    this.rod(metal, 8, [s * 31, 2, 66], [s * 28, 11, 50], 5);
    this.orb(iron, s * 28, 11, 48, 6, 6, 7);
    this.orb(brass, s * 26, -3, 84, 12, 14, 7);
    this.orb(metal, s * 25, -3, 87, 12, 14, 8);
  }
  private breast(form: Harness, metal: Colour): void {
    this.turn(iron, 0, -2, 46, 22, 63, 16, 85, 21, 94, 12, 94, 0);
    if (form === 'scale' || form === 'mail') {
      for (let j = 0; j < 6; j++) {
        const z = 48 + j * 7, r = 19 + Math.abs(2 - j) * 1.4;
        this.turn(form === 'mail' ? iron : metal, 0, -2, z, r, z + 6, r - 2);
        this.turn(j % 2 ? metal : trim, 0, -2, z, r + 0.4, z + 1.6, r);
      }
    } else {
      this.orb(metal, 0, 1, 80, 22, 18, 16);
      for (const i of [-1, 0, 1]) { this.rod(trim, 1.5, [i * 5, 14, 70], [i * 13, 16, 86]); }
    }
    this.turn(wood, 0, -2, 59, 21, 64, 21, 64, 17);
    this.block(brass, 0, 19, 58, 10, 3, 7);
  }
  private kite(): void {
    const field: Colour = [42, 74, 120];
    this.carve(brass, [[7, 76, 0], [47, 76, 0], [45, 48, 0], [27, 21, 0], [9, 48, 0]], 19, true);
    this.carve(field, [[10, 73, 0], [44, 73, 0], [42, 49, 0], [27, 26, 0], [12, 49, 0]], 20, true);
    this.carve(trim, [[27, 71, 0], [31, 56, 0], [42, 52, 0], [31, 49, 0], [27, 32, 0],
      [23, 49, 0], [12, 52, 0], [23, 56, 0]], 21, true);
    this.rod(brass, 5, [27, 21, 52], [27, 25, 52], 3);
  }
  private helm(form: Harness, metal: Colour): void {
    this.turn(iron, 0, 0, 92, 10, 102, 10);
    this.turn(metal, 0, 0, 99, 13, 109, 15, 119, 14, 125, 10, 128, 0);
    this.block(black, 0, 14, 109, 24, 2.5, 5);
    this.block(trim, 0, 16, 102, 3, 2, 16);
    if (form === 'mail') { this.turn(iron, 0, 0, 116, 21, 120, 14); }
    if (form === 'scale') { this.turn(brass, 0, 0, 121, 14, 138, 0); }
    if (form === 'fluted') {
      this.rod(brass, 3, [0, 0, 124], [0, -4, 135]);
      this.rod(red, 7, [0, -4, 135], [-9, -20, 145], 5);
      this.rod(red, 5, [-9, -20, 145], [-23, -25, 127], 1);
    }
    if (form === 'winged') {
      for (const s of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          this.rod(trim, 4, [s * 12, 0, 110 + j * 5], [s * (27 - j * 3), -10, 119 + j * 10], 0);
        }
      }
    }
  }
}
