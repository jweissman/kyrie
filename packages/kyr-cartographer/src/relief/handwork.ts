import type { Motif } from '../prop-patterns';
import type { Colour } from './brush';
import { Solid } from './solid';
import type { Vertex } from './surface';

const oak: Colour = [163, 95, 43], walnut: Colour = [97, 51, 28], brass: Colour = [211, 149, 64];
const ivory: Colour = [230, 212, 171], steel: Colour = [143, 169, 182], edge: Colour = [219, 234, 232];
const dark: Colour = [43, 39, 42], red: Colour = [176, 46, 42];

export class Handwork extends Solid {
  protected implement(kind: Motif): boolean {
    switch (kind) {
      case 'lute': case 'fiddle': this.strings(kind === 'lute'); break;
      case 'knife': case 'sword': case 'dagger': case 'blade': this.edge(kind); break;
      case 'shears': case 'tongs': this.pivot(kind === 'shears'); break;
      case 'anchor': case 'basket': case 'bow': case 'arrows': case 'dice': case 'mortar': case 'shield':
      case 'hourglass': case 'hat': case 'saw': case 'flute': case 'barrel': case 'fish': this[kind](); break;
      default: return false;
    }
    return true;
  }
  private edge(kind: Motif): void {
    this.angle += 0.72;
    const end = kind === 'dagger' ? -28 : -48, half = kind === 'sword' ? 8 : 11;
    this.rod(walnut, 5, [0, 16, 6], [0, 42, 6]);
    this.orb(kind === 'dagger' ? red : brass, 0, 41, 6, 7);
    if (kind !== 'knife') { this.rod(brass, 4, [-18, 17, 7], [18, 17, 7]); }
    for (const s of [-1, 1]) {
      const x = half * s;
      this.relief(s > 0 ? steel : edge, [[0, end, 0], [x, end + 17, 0], [x, 14, 0], [0, 14, 0]], 8, 5);
    }
    this.rod([93, 121, 142], 1.5, [0, 13, 8], [0, end + 10, 8], 0);
  }
  private pivot(shears: boolean): void {
    for (const s of [-1, 1]) {
      this.rod(steel, 4, [s * 13, 19, 7], [0, -3, 8]);
      if (shears) {
        this.turn(brass, s * 16, 26, 1, 14, 9, 14, 10, 9, 1, 9);
        this.rod(edge, 6, [0, -3, 7], [-s * 19, -38, 7], 0);
      } else {
        this.rod(walnut, 5, [s * 22, 39, 7], [s * 10, 13, 7]);
        this.rod(steel, 4, [0, -3, 8], [-s * 17, -24, 7]);
        this.rod(steel, 5, [-s * 17, -24, 7], [-s * 7, -39, 7], 2);
      }
    }
    this.orb(brass, 0, -3, 12, 5);
  }
  private saw(): void {
    this.angle -= 0.46;
    this.relief(steel, [[-39, -3, 0], [20, -14, 0], [20, 10, 0], [-39, 10, 0]], 6, 4);
    for (let i = -35; i < 17; i += 8) {
      this.carve(edge, [[i - 4, 8, 0], [i, 16, 0], [i + 4, 8, 0]], 7);
    }
    this.turn(oak, 28, 0, 0, 17, 10, 17, 12, 14, 12, 9, 0, 9);
    this.orb(brass, 16, -6, 12, 3);
  }
  private bow(): void {
    this.rod(ivory, 1.7, [-21, -39, 4], [-21, 39, 4]);
    for (const s of [-1, 1]) {
      this.rod(oak, 5, [18, 0, 5], [11, s * 21, 5], 4);
      this.rod(oak, 4, [11, s * 21, 5], [-21, s * 39, 4], 2);
      this.orb(brass, -21, s * 39, 5, 3);
    }
    this.rod(walnut, 6, [16, -8, 5], [16, 8, 5]);
  }
  private arrows(): void {
    this.angle += 0.55;
    for (const x of [-12, 12]) {
      this.rod(oak, 2.5, [x, -31, 5], [x, 41, 5]);
      this.rod(steel, 9, [x, -21, 5], [x, -44, 5], 0);
      for (const s of [-1, 1]) {
        this.rod(s > 0 ? red : ivory, 4, [x, 18, 5], [x + s * 7, 37, 6], 2);
      }
    }
  }
  private strings(lute: boolean): void {
    this.angle += 0.69;
    this.orb(oak, 0, 18, 10, 22, 22, 10);
    this.orb(oak, 0, lute ? 6 : -5, 10, 17, 15, 9);
    this.orb(brass, 0, 18, 15, 21, 21, 6);
    this.orb(dark, 0, 12, 21, 7, 7, 2);
    this.block(walnut, 0, -24, 12, 12, 46, 8);
    for (const s of [-1, 1]) {
      this.rod(ivory, 1, [s * 3, -45, 21], [s * 3, 28, 22]);
      for (const y of [-44, -34]) { this.orb(brass, 8 * s, y, 16, 4); }
    }
    this.block(walnut, 0, 27, 20, 20, 4, 3);
    if (!lute) { this.rod(ivory, 1.8, [-28, -11, 24], [29, 10, 24]); }
  }
  private flute(): void {
    this.angle -= 0.68;
    this.rod(oak, 7, [-47, 0, 8], [47, 0, 8]);
    for (const x of [-39, 37]) { this.rod(brass, 8, [x, 0, 8], [x + 4, 0, 8]); }
    for (const x of [-28, -7, 4, 15, 26]) { this.orb(dark, x, 0, 15, 3.6, 3.6, 1); }
  }
  private mortar(): void {
    this.turn(steel, -5, 6, 0, 23, 5, 25, 8, 19, 20, 29, 34, 34, 34, 27, 14, 14, 14, 0);
    this.turn(ivory, -5, 6, 29, 34, 34, 35, 36, 28, 34, 27);
    this.rod(oak, 8, [-8, 7, 25], [30, -3, 65], 6);
    this.orb(walnut, -8, 7, 24, 12);
  }
  private hourglass(): void {
    for (const z of [0, 56]) { this.turn(walnut, 0, 0, z, 24, z + 5, 24, z + 7, 21, z + 7, 0); }
    for (const x of [-21, 21]) { this.rod(brass, 3, [x, 0, 4], [x, 0, 58]); }
    this.turn([137, 186, 190], 0, 0, 7, 15, 17, 16, 31, 3, 45, 16, 56, 15);
    this.turn(brass, 0, 0, 8, 16, 16, 17, 23, 12);
    this.turn(ivory, 0, 0, 42, 14, 46, 17);
    this.orb(brass, 0, 0, 63, 7, 7, 2);
  }
  private hat(): void {
    this.turn([53, 69, 79], 0, 0, 2, 39, 5, 41, 8, 22, 27, 20, 32, 16, 32, 0);
    this.turn(red, 0, 0, 10, 23, 17, 22);
    this.orb(brass, 0, 22, 14, 6, 3, 5);
  }
  private shield(): void {
    for (const [r, c, z] of [[36, steel, 6], [29, [37, 78, 118], 9]] as const) {
      this.relief(c, [[-r, -r, 0], [r, -r, 0], [r * 0.8, r * 0.33, 0], [0, r, 0], [-r * 0.8, r * 0.33, 0]], z, 4);
    }
    this.orb(brass, 0, -5, 9, 14, 14, 9);
    for (const x of [-27, 27]) { this.orb(ivory, x, -26, 9, 3); }
  }
  private anchor(): void {
    this.turn(steel, 0, -30, 2, 11, 9, 11, 9, 6, 2, 6);
    this.rod(steel, 5, [0, -22, 5], [0, 31, 5]);
    this.rod(oak, 5, [-27, -13, 8], [27, -13, 8]);
    for (const s of [-1, 1]) {
      this.rod(steel, 5, [0, 32, 5], [s * 32, 16, 5]);
      this.rod(edge, 10, [s * 30, 21, 6], [s * 36, 0, 6], 0);
    }
  }
  private barrel(): void {
    this.turn(oak, 0, 0, 0, 22, 22, 27, 48, 22, 48, 0);
    for (const z of [7, 34]) { this.turn(dark, 0, 0, z, 26, z + 6, 26); }
    this.turn(brass, 0, 0, 47, 23, 49, 23, 49, 20);
    for (const x of [-8, 8]) { this.block(walnut, x, 0, 48, 2, 36, 1); }
  }
  private basket(): void {
    this.turn(oak, 0, 0, 0, 21, 29, 35, 30, 30, 9, 20, 9, 0);
    for (let i = 0; i < 3; i++) { this.turn(brass, 0, 0, i * 10 + 6, 25 + i * 5, i * 10 + 10, 27 + i * 5); }
    let last: Vertex = [32, 0, 28];
    for (let i = 1; i <= 8; i++) {
      const a = Math.PI * i / 8, next: Vertex = [32 * Math.cos(a), 0, 28 + 25 * Math.sin(a)];
      this.rod(walnut, 3, last, next);
      last = next;
    }
  }
  private dice(): void {
    for (const s of [-1, 1]) {
      const x = s * 18, y = s * 13;
      this.block(ivory, x, y, 0, 31, 31, 28, 4);
      this.orb(s < 0 ? red : dark, x, y, 28, 4, 4, 2);
      for (const t of [-1, 1]) {
        this.orb(dark, x + t * 7, y + 15, 14, 3);
        if (s > 0) { this.orb(dark, x + t * 8, y + t * 8, 28, 3); }
      }
    }
  }
  private fish(): void {
    this.rod(steel, 15, [-12, 0, 16], [31, 0, 9], 5);
    this.orb(steel, -15, 0, 14, 20, 21, 14);
    this.relief([74, 115, 119], [[24, 0, 0], [42, -20, 0], [39, 0, 0], [42, 20, 0]], 10, 4);
    this.orb(dark, -23, -4, 27, 4);
    this.orb(edge, -24, -5, 30, 2);
  }
}
