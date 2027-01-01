import type { Colour } from './brush';
import { Solid } from './solid';
import type { Vertex } from './surface';
import type { Placed } from './thing-brush';

const bronze: Colour = [129, 73, 39], brass: Colour = [201, 131, 49], gold: Colour = [242, 193, 84];
const iron: Colour = [55, 46, 47], coal: Colour = [42, 29, 35], copper: Colour = [182, 81, 44];
const stone: Colour = [145, 134, 121], marble: Colour = [203, 188, 156], teal: Colour = [32, 110, 112];
const oak: Colour = [112, 59, 35], ivory: Colour = [242, 218, 162], tau = Math.PI * 2;

export type Sacred = 'tripod' | 'fireBowl' | 'sunPool' | 'belfry' | 'lights' | 'censer' | 'ewers' | 'wheel'
  | 'steps' | 'gateway';

// Fittings for a two-square bay. Both the bowl and its stand use the same depth buffer.
export class Sanctuary extends Solid {
  part(kind: Sacred, placed: Placed, lift: number, angle: number): void {
    const width = placed.box[2];
    this.centre = [placed.cx, placed.cy];
    this.scale = width / 2;
    this.angle = angle - 0.12;
    this.lift = lift;
    this[kind]();
    if (kind === 'fireBowl' || kind === 'lights' || kind === 'censer') {
      const fire = kind === 'fireBowl';
      this.by.lamps.push({ x: placed.cx, y: placed.cy, bright: fire ? 1.15 : kind === 'censer' ? 0.25 : 0.52, reach: fire ? 7 : 3,
        ...fire && { bare: true, fire: { wide: 0.0047 * width * 50, high: lift + 0.66 * this.scale } } });
    }
  }
  private tripod(): void {
    this.turn(bronze, 0, 0, 25, 37, 31, 37, 32, 31, 25, 31);
    for (let i = 0; i < 3; i++) {
      const t = i * tau / 3 + 0.52, x = Math.cos(t), y = Math.sin(t);
      this.rod(iron, 6, [x * 56, y * 56, 4], [x * 31, y * 31, 51], 8);
      this.turn(brass, x * 56, y * 56, 0, 12, 5, 12, 10, 6, 10, 0);
      this.orb(gold, x * 33, y * 33, 33, 6);
    }
  }
  private flame(x: number, y: number, z: number, h: number): void {
    const d = h * 0.19;
    this.surface.glows = true;
    this.orb([235, 67, 18], x, y, z + d, d, d, d * 1.5);
    this.rod([253, 125, 21], d, [x, y, z + d], [x + d * 0.5, y, z + h], 0.4);
    this.rod([255, 234, 108], d * 0.63, [x, y + d, z], [x - d * 0.15, y + d, z + h * 0.6], 0.4);
    this.surface.glows = false;
  }
  private fireBowl(): void {
    this.turn(iron, 0, 0, 34, 18, 40, 37, 65, 64, 71, 65, 71, 57, 54, 36, 54, 0);
    this.turn(brass, 0, 0, 62, 61, 67, 68, 72, 68, 73, 57, 68, 55);
    this.turn(coal, 0, 0, 62, 50, 62, 0);
    for (let i = 0; i < 12; i++) {
      const t = i * tau / 12, x = Math.cos(t), y = Math.sin(t);
      this.rod(bronze, 3.4, [37 * x, 37 * y, 40], [64 * x, 64 * y, 65]);
      this.orb(i % 2 ? copper : coal, 47 * x, 47 * y, 64, 9, 9, 6);
    }
    // Coals: the hotter the nearer to the middle.
    this.surface.glows = true;
    for (let i = 0; i < 22; i++) {
      const t = i * 2.4, r = 9.6 * Math.sqrt(i), hot = 1 - r / 60;
      this.orb([150 + 105 * hot, 40 + 120 * hot, 16 + 50 * hot], r * Math.cos(t), r * Math.sin(t), 64, 8, 8, 6);
    }
    this.surface.glows = false;
  }
  private sunPool(): void {
    this.turn(stone, 0, 0, 0, 55, 9, 55, 15, 39, 24, 39, 28, 26, 53, 24, 64, 58, 73, 69, 82, 69);
    this.turn(marble, 0, 0, 74, 69, 81, 72, 85, 68, 85, 59, 72, 55, 72, 0);
    this.turn(teal, 0, 0, 78, 58, 78, 0);
    this.turn(gold, 0, 0, 79, 19, 79, 0);
    this.turn(brass, 0, 0, 17, 41, 21, 41, 21, 38);
    for (let i = 0; i < 16; i++) {
      const a = i * tau / 16, x = Math.cos(a), y = Math.sin(a), r = i % 2 ? 31 : 46;
      this.rod(gold, 3, [21 * x, 21 * y, 79], [r * x, r * y, 79], 0.35);
      this.orb(brass, 64 * x, 64 * y, 85, 3.3);
    }
  }
  private belfry(): void {
    for (const x of [-71, 71]) {
      this.block(oak, x, 0, 0, 20, 102, 12);
      this.block(oak, x, 0, 12, 15, 18, 111);
      for (const s of [-1, 1]) { this.rod(oak, 6, [x, s * 43, 11], [x, 0, 67]); }
      for (const z of [15, 108]) { this.block(bronze, x, 0, z, 19, 22, 8); }
    }
    this.block(oak, 0, 0, 116, 172, 21, 15);
    this.rod(iron, 6, [0, 0, 90], [0, 0, 127]);
    this.turn(brass, 0, 0, 39, 44, 46, 44, 56, 33, 89, 26, 99, 16, 99, 0);
    this.turn(gold, 0, 0, 41, 45, 47, 45, 48, 41);
    this.turn(bronze, 0, 0, 79, 29, 83, 29, 83, 26);
    this.rod(iron, 3, [0, 0, 50], [0, 33, 11]); this.orb(iron, 0, 33, 11, 10);
    this.block(copper, 0, 0, 131, 24, 22, 2);
    this.block(copper, 0, 11, 103, 24, 3, 29);
    this.orb(gold, 0, 13, 116, 5);
  }
  private lights(): void {
    this.turn(bronze, 0, 0, 0, 48, 7, 48, 10, 35, 15, 35, 20, 9, 92, 7, 92, 0);
    this.turn(gold, 0, 0, 10, 36, 14, 36, 14, 31);
    for (let i = -3; i <= 3; i++) {
      const x = i * 25, k = Math.abs(i), h = 97 - k * 9;
      if (i) {
        const a: Vertex = [0, 0, 74 - 16 * k], b: Vertex = [x * 0.9, 0, h - 19];
        this.rod(brass, 4, a, b); this.rod(brass, 4, b, [x, 0, h]);
      }
      this.turn(gold, x, 0, h - 7, 5, h, 11, h + 3, 11, h + 3, 0);
      this.turn(ivory, x, 0, h + 3, 6, h + 24, 6, h + 24, 0);
      this.flame(x, 0, h + 24, 20);
    }
  }
  private censer(): void {
    this.turn(bronze, 0, 0, 0, 34, 8, 34, 16, 19, 23, 23, 36, 47, 50, 52);
    this.turn(gold, 0, 0, 46, 52, 52, 54, 55, 45, 55, 0);
    this.turn(iron, 0, 0, 56, 44, 56, 0);
    for (let i = 0; i < 17; i++) {
      const d = Math.sqrt(i) * 8, x = Math.cos(i * 2.4) * d, y = Math.sin(i * 2.4) * d;
      this.orb(i % 3 ? coal : copper, x, y, 57, 10, 9, 6);
      if (i % 2) { this.orb([255, 137, 47], x + 3, y, 62, 4, 6, 2); }
    }
    for (let i = 0; i < 3; i++) {
      const a = tau * i / 3, x = Math.cos(a) * 54, y = Math.sin(a) * 54;
      this.orb(brass, x, y, 48, 7);
      this.rod(brass, 2.5, [x, y, 48], [0, 0, 132]);
    }
    this.orb(brass, 0, 0, 132, 7);
    this.halo(11, 147, 3);
  }
  private ewers(): void {
    this.steps();
    this.turn(teal, -28, -4, 17, 22, 25, 17, 49, 33, 70, 28, 86, 13, 105, 13, 108, 21);
    this.turn(brass, -28, -4, 104, 15, 108, 22, 112, 22, 112, 15, 102, 12);
    this.turn(iron, -28, -4, 105, 13, 105, 0);
    this.turn(gold, -28, -4, 62, 31, 67, 31, 67, 28);
    this.rod(bronze, 5, [-38, -4, 98], [-73, -4, 91]);
    this.rod(bronze, 5, [-73, -4, 91], [-53, -4, 58]);
    this.turn(brass, 43, 9, 17, 22, 21, 22, 26, 6, 48, 5, 57, 20, 76, 26, 76, 21, 65, 16);
    this.turn([109, 30, 43], 43, 9, 70, 22, 70, 0);
    this.turn(gold, 43, 9, 72, 26, 77, 27, 77, 23, 73, 23);
  }
  private halo(r: number, h: number, thick: number): void {
    let last: Vertex = [r, 0, h];
    for (let i = 1; i <= 32; i++) {
      const t = i * tau / 32, next: Vertex = [r * Math.cos(t), 0, h + r * Math.sin(t)];
      this.rod(gold, thick, last, next);
      last = next;
    }
  }
  private wheel(): void {
    this.steps();
    for (const x of [-68, 68]) {
      this.block(bronze, x, 0, 17, 11, 14, 80);
      this.orb(gold, x, 0, 97, 9);
    }
    this.rod(iron, 6, [-71, 0, 83], [71, 0, 83]);
    this.halo(54, 83, 6);
    for (let i = 0; i < 8; i++) {
      const t = i * tau / 8;
      this.rod(brass, 4, [0, 0, 83], [54 * Math.cos(t), 0, 83 + 54 * Math.sin(t)]);
      this.orb(teal, 54 * Math.cos(t), 0, 83 + 54 * Math.sin(t), 6);
    }
    this.orb(bronze, 0, 0, 83, 16); this.orb(gold, 0, 13, 83, 9);
  }
  private steps(): void {
    this.block(stone, 0, 0, 0, 184, 105, 9);
    this.block(marble, 0, 0, 9, 174, 96, 8);
    this.block(bronze, 0, 51, 4, 48, 5, 9);
  }
  private gateway(): void {
    this.angle += 0.12;
    for (const x of [-65, 65]) {
      this.block(stone, x, -21, 0, 49, 66, 11);
      this.block(marble, x, -21, 11, 42, 61, 9);
      this.block(stone, x, -21, 20, 33, 40, 89);
      for (const a of [-9, 0, 9]) { this.rod(marble, 4.2, [x + a, 0, 20], [x + a, 0, 107]); }
      this.block(marble, x, -21, 106, 43, 54, 11);
    }
    this.block(stone, 0, -21, 117, 170, 47, 16);
    this.block(marble, 0, -21, 133, 181, 53, 7);
    this.block(teal, 0, 3, 119, 150, 2, 11);
    this.block(stone, 0, -21, 140, 174, 45, 3);
    for (let i = -3; i <= 3; i++) {
      const x = i * 24;
      this.block(marble, x, -21, 143, 23, 40, 3);
      if (Math.abs(i) === 3) {
        this.turn(bronze, x, -21, 146, 8, 150, 8, 150, 0);
        this.orb(gold, x, -21, 155, 7);
      } else {
        this.block(teal, x, -21, 146, 18, 22, 1);
        for (const s of [-1, 1]) {
          this.rod(gold, 1.2, [x - 7, -21, 147], [x, -21 + 9 * s, 147]);
          this.rod(gold, 1.2, [x + 7, -21, 147], [x, -21 + 9 * s, 147]);
        }
        this.orb(gold, x, -21, 147, 3);
      }
    }
    this.rod(bronze, 18, [0, 5, 126], [0, 13, 126]);
    this.orb(gold, 0, 13, 126, 11);
  }
}
