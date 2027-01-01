import type { Colour } from './brush';
import { Solid } from './solid';
import type { Vertex } from './surface';
import type { Placed } from './thing-brush';

const brass: Colour = [180, 127, 59], gold: Colour = [232, 184, 91], pale: Colour = [238, 221, 173];
const blue: Colour = [47, 115, 160], deep: Colour = [35, 55, 72], red: Colour = [187, 67, 42];
const bronze: Colour = [109, 74, 43], iron: Colour = [56, 56, 65], green: Colour = [46, 134, 117];
const step: Colour = [129, 127, 122], ivory: Colour = [197, 185, 154];
const tau = Math.PI * 2;
export type Mechanism = 'foundation' | 'lunar' | 'sunEngine' | 'eclipse' | 'tide' | 'reckoner' | 'meridian' | 'pipes';

// All the metalwork in a pattern shares one depth buffer. A satellite can pass behind a ring of its
// parent. Width and depth are five squares at full scale, including the lower steps.
export class Instrument extends Solid {
  part(kind: Mechanism, placed: Placed, lift: number, angle: number): void {
    this.centre = [placed.cx, placed.cy];
    this.scale = placed.box[2] / 5;
    this.angle = angle;
    this.lift = lift;
    this[kind]();
  }
  private foundation(): void {
    this.turn(step, 0, 0, 0, 235, 11, 235, 16, 231, 16, 0);
    this.turn(ivory, 0, 0, 16, 218, 22, 218, 26, 215, 26, 0);
    this.turn(bronze, 0, 0, 26, 198, 43, 198, 45, 0);
    this.turn(gold, 0, 0, 37, 201, 45, 201, 48, 196, 48, 0);
    this.turn(deep, 0, 0, 49, 188, 49, 0);
    this.turn(brass, 0, 0, 50, 155, 50, 152);
    this.turn(brass, 0, 0, 50, 96, 50, 93);
    for (let i = 0; i < 48; i++) {
      const a = i * tau / 48, x = Math.cos(a), y = Math.sin(a), r = i % 4 ? 176 : 157;
      this.rod(i % 4 ? brass : pale, i % 4 ? 1.6 : 3, [x * r, y * r, 50], [x * 187, y * 187, 50]);
      if (!(i % 6)) { this.rod(brass, 1.8, [x * 24, y * 24, 50], [x * 143, y * 143, 50]); }
    }
  }
  private spindle(h: number): void {
    this.turn(bronze, 0, 0, 49, 53, 60, 53, 76, 29, h - 14, 18, h, 31, h, 0);
    for (const z of [57, 73, h - 11]) {
      const r = z === 57 ? 55 : 32;
      this.turn(gold, 0, 0, z, r, z + 6, r, z + 6, 0);
    }
  }
  private ring(c: Colour, r: number, z: number, ...[pitch, yaw, thick]: [number, number, number]): void {
    const n = this.count * 2, points = Array.from({ length: n }, (_, j): Vertex => {
      const t = j * tau / n, x = r * Math.cos(t), y = r * Math.sin(t) * Math.cos(pitch);
      return [x * Math.cos(yaw) - y * Math.sin(yaw), x * Math.sin(yaw) + y * Math.cos(yaw),
        z + r * Math.sin(t) * Math.sin(pitch)];
    });
    for (let j = 0; j < n; j++) { this.rod(c, thick, points[j]!, points[(j + 1) % n]!); }
  }
  // The map projects height as well as depth onto the vertical. Shorten the polar axis in
  // this oblique view so a ball reads as round when it is seen against the meridian ring.
  private globe(c: Colour, ...[x, y, z, r]: [number, number, number, number]): void {
    this.orb(c, x, y, z, r, 0.86 * r, 0.58 * r);
  }
  private planet(c: Colour, r: number, ...[x, y, z]: Vertex): void {
    this.rod(brass, 5, [0, 0, z - 30], [x, y, z - 30]); this.rod(gold, 4, [x, y, z - 30], [x, y, z]);
    this.globe(c, x, y, z, r);
    this.turn(gold, x, y, z - 1, r + 1, z + 2, r + 1, z + 2, r - 1);
    this.globe(pale, x - r * 0.33, y + r * 0.48, z + r * 0.46, r * 0.13);
  }
  private lunar(): void {
    this.spindle(99);
    this.ring(gold, 148, 124, 0.23, 0.4, 7);
    this.planet(blue, 66, 0, 0, 149); this.planet(pale, 31, -121, 83, 165);
    this.rod(brass, 8, [0, 0, 114], [123, -80, 115]); this.globe(bronze, 123, -80, 115, 21);
  }
  private sunEngine(): void {
    this.spindle(158);
    this.ring(brass, 175, 94, 0.17, -0.35, 4);
    this.ring(gold, 134, 130, -0.26, 0.65, 4);
    this.ring(brass, 88, 155, 0.4, -0.51, 4);
    this.planet(red, 25, -152, -84, 133); this.planet(green, 18, -86, 15, 171);
    this.planet(ivory, 24, 102, -84, 134); this.planet(blue, 27, -60, 154, 142);
    this.rod(brass, 6, [0, 0, 93], [121, 99, 93]);
    this.rod(bronze, 9, [121, 99, 91], [121, 99, 112]);
    this.rod(brass, 9, [0, 0, 141], [0, 0, 189]);
    this.globe(gold, 0, 0, 191, 49);
    this.ring(pale, 53, 191, 0.47, 0, 2);
    this.globe([255, 235, 158], -17, 24, 212, 8);
    this.by.light(this.it.cx, this.it.cy, 0.42, 3);
  }
  private eclipse(): void {
    this.rod(brass, 10, [-90, -85, 46], [98, 81, 46]);
    this.rod(iron, 6, [-90, -85, 91], [98, 81, 91]);
    this.globe(gold, -30, 18, 131, 47); this.globe(iron, -12, 52, 153, 40);
    this.ring(gold, 66, 123, -0.5, -0.3, 5);
  }
  private tide(): void {
    this.turn(brass, 0, 0, 50, 115, 78, 132, 82, 132, 82, 119, 59, 119);
    this.turn([31, 106, 132], 0, 0, 75, 121, 75, 0);
    this.turn([53, 151, 157], 0, 0, 76, 92, 76, 0);
    for (let i = 0; i < 24; i++) {
      const a = i * tau / 24, x = Math.cos(a), y = Math.sin(a), r = i % 3 ? 105 : 92;
      this.rod(pale, i % 3 ? 1.6 : 3, [x * r, y * r, 77], [x * 117, y * 117, 77]);
    }
    // A pair of crests, opposite one another along the moon's arm.
    for (const r of [62, 76]) {
      let last: Vertex = [r, 0, 77];
      for (let i = 1; i <= 48; i++) {
        const a = i * tau / 48, d = r + 11 * Math.sin(2 * a);
        const next: Vertex = [d * Math.cos(a), d * Math.sin(a), 77];
        this.rod([157, 218, 203], 2, last, next);
        last = next;
      }
    }
    this.spindle(126); this.planet(blue, 33, 0, 0, 145);
    for (const x of [-115, 115]) {
      for (const y of [-115, 115]) {
        const h = 95 + (115 - y) * 0.32;
        this.turn(bronze, x, y, 48, 21, 59, 21, 68, 13, h, 13, h, 0);
        this.globe(pale, x, y, h + 15, 26);
        if (x * y < 0) { this.globe(iron, x + 6, y + 6, h + 21, 24); }
      }
    }
    this.rod(gold, 5, [-99, -102, 126], [104, 107, 126]);
  }
  private frame(): void {
    this.angle -= 0.16;
    this.block(step, 0, 5, 0, 426, 203, 19); this.block(ivory, 0, 5, 19, 412, 181, 12);
    this.block(bronze, 0, 0, 31, 385, 117, 24); this.block(gold, 0, 0, 55, 389, 120, 6);
  }
  private reckoner(): void {
    this.frame();
    for (const x of [-173, 173]) {
      this.block(bronze, x, 0, 60, 19, 27, 185);
      this.globe(x < 0 ? gold : pale, x, 0, 251, 22);
    }
    this.block(brass, 0, 0, 227, 355, 19, 10);
    for (let i = 0; i < 5; i++) {
      const z = 83 + 31 * i;
      this.rod(brass, 3, [-174, 0, z], [174, 0, z]);
      for (let j = 0; j < 8; j++) {
        const x = -143 + j * 29 + (j < (3 * i + 4) % 9 ? 0 : 83);
        this.globe(j === 4 ? pale : i % 2 ? blue : red, x, 0, z, 11);
      }
    }
  }
  private meridian(): void {
    this.spindle(118);
    this.ring(gold, 150, 150, -0.59, -0.12, 8);
    this.ring(brass, 128, 150, 1.3, 1.13, 7);
    this.ring(gold, 95, 150, 0.24, 0.31, 5);
    this.rod(bronze, 6, [-134, -19, 66], [134, 19, 234]);
    this.planet(blue, 46, 0, 0, 150); this.globe(pale, 134, 19, 234, 17);
  }
  private pipes(): void {
    this.frame();
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 38, z = 254 - i * 18;
      this.turn(i % 2 ? gold : brass, x, -8, 60, 13, z - 9, 13, z, 17, z, 12, z - 18, 10);
      this.turn(iron, x, -8, z - 9, 11, z - 9, 0);
      this.block(i % 3 ? ivory : deep, x, 32, 61, 29, 47, 9);
    }
    this.rod(bronze, 5, [-168, 6, 94], [168, 6, 94]);
  }
}
