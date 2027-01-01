import type { PlanFixture, Point } from '../plan-types';
import type { Placed, ThingBrush } from './thing-brush';
import type { Colour } from './brush';
import { Solid } from './solid';
import type { Vertex } from './surface';

const keel: Colour = [64, 40, 35], oak: Colour = [138, 79, 42], pine: Colour = [201, 137, 78];
const pale: Colour = [227, 182, 117], tar: Colour = [38, 55, 56], rope: Colour = [216, 174, 107];
const teal: Colour = [26, 113, 113], ruddy: Colour = [159, 55, 42], iron: Colour = [66, 73, 78];

// Sections of a shallow hull, from the transom to the stem. Build the two sides around an open hold.
const ribs = [[-274, 60, 12], [-222, 82, 2], [-175, 87, 0], [162, 87, 0], [219, 73, 5],
  [262, 43, 16], [291, 4, 28]] as const;
type Rib = typeof ribs[number];

export class Barge extends Solid {
  // The bow bitt and the post can be removed independently. A short line joins them only on the same floor.
  static line({ at: [x, y, w, h], facing }: PlanFixture, fixtures: readonly PlanFixture[]): [Point, Point] | undefined {
    const angle = (facing - 1) * Math.PI / 2;
    const a = x + w / 2 + 2.31 * Math.cos(angle), b = y + h / 2 + 2.31 * Math.sin(angle);
    let end: Point | undefined, reach = 1.75;
    for (const post of fixtures) {
      if (post.kind !== 'mooringpost') { continue; }
      const t = (post.facing - 1) * Math.PI / 2;
      const u = post.at[0] + 0.5 - 0.14 * Math.cos(t), v = post.at[1] + 0.5 - 0.14 * Math.sin(t);
      const gap = Math.hypot(u - a, v - b);
      if (gap < reach) { reach = gap; end = [u, v]; }
    }
    if (end) { return [[a, b], end]; }
  }
  static tie(it: Placed, by: ThingBrush, [[a, b], [u, v]]: [Point, Point]): void {
    const dx = u - a, dy = v - b;
    const line = new Barge({ ...it, cx: a, cy: b,
      box: [Math.min(a, u) - 0.1, Math.min(b, v) - 0.1, Math.abs(dx) + 0.2, Math.abs(dy) + 0.2] }, by);
    const mid: Vertex = [dx * 50, dy * 50, 48];
    line.rod(rope, 3, [0, 0, 71], mid);
    line.rod(rope, 3, mid, [dx * 100, dy * 100, 51]);
    line.finish();
  }
  paint(laden: boolean): void {
    const [w, d] = this.align();
    this.scale = Math.min(w / 600, d / 200);
    const trim = laden ? ruddy : teal;
    this.block(keel, -9, 0, 1, 480, 95, 8);
    for (let i = -11; i <= 10; i++) {
      this.block(i % 2 ? oak : pine, i * 21, 0, 9, 20, Math.abs(i) >= 10 ? 116 : 140, 6, 1);
    }
    for (const s of [-1, 1]) {
      for (let i = 1; i < ribs.length; i++) { this.side(ribs[i - 1]!, ribs[i]!, s, trim); }
      for (let x = -168; x <= 168; x += 56) {
        this.rod(keel, 5, [x, 69 * s, 14], [x, 79 * s, 53]);
      }
    }
    this.block(keel, -272, 0, 3, 10, 117, 62);
    this.block(oak, -251, 0, 10, 34, 96, 5);
    this.block(oak, -251, 0, 40, 31, 112, 8, 2);
    this.block(trim, -273, 0, 57, 12, 121, 10);
    this.block(pale, -273, 0, 67, 13, 123, 5);
    for (const x of [-209, 179]) { this.block(pine, x, 0, 41, 31, x > 0 ? 157 : 162, 9, 3); }
    this.deck();
    if (laden) { this.freight(); }
    else { this.poles(); }
    this.finish();
  }
  private section([x, y, z]: Rib, s: number): Vertex[] {
    const inside = Math.max(0, y - 9) * s;
    return [[x, Math.max(0, y - 12) * s, 2], [x, y * s, z + 35], [x, y * s, z + 44], [x, y * s, z + 56],
      [x, y * s, z + 60], [x, inside, z + 60], [x, inside, z + 44], [x, Math.max(0, y - 16) * s, 11]];
  }
  private side(a: Rib, b: Rib, s: number, trim: Colour): void {
    const left = this.section(a, s), right = this.section(b, s);
    for (const [i, colour] of [keel, oak, trim, tar, pale, trim, oak].entries()) {
      const p = this.point(...left[i]!), q = this.point(...right[i + 1]!);
      this.surface.triangle(colour, p, this.point(...right[i]!), q);
      this.surface.triangle(colour, p, this.point(...left[i + 1]!), q);
    }
  }
  private deck(): void {
    for (let i = 0; i < 5; i++) {
      this.block(i % 2 ? pine : oak, 210 + 17 * i, 0, 46 + i * 5, 18, [137, 124, 103, 72, 33][i]!, 7);
    }
    this.turn(keel, 231, 0, 55, 8, 84, 8, 84, 0);
    this.turn(rope, 231, 0, 65, 11, 74, 11, 74, 8);
    this.rod(rope, 3, [228, 9, 73], [204, 32, 57]);
    this.rod(rope, 3, [204, 32, 57], [183, 29, 51]);
    this.rod(tar, 5, [287, 0, 24], [287, 0, 103]);
    this.orb(pale, 287, 0, 104, 7);
  }
  private poles(): void {
    for (const s of [-1, 1]) {
      const y = 48 * s;
      this.rod(pale, 4, [-224, y, 55], [194, y, 55]);
      this.block(teal, -205, y, 52, 66, 18, 8, 3);
      this.block(pale, -215, y, 60, 7, 18, 1);
    }
  }
  private freight(): void {
    for (const x of [-138, -65]) {
      for (const y of [-34, 34]) { this.cask(x, y); }
    }
    for (const x of [16, 99]) {
      this.block(oak, x, 0, 15, 80, 125, 66);
      for (let i = -2; i <= 2; i++) { this.block(pine, x + i * 15, 0, 81, 14, 122, 4, 1); }
      for (const y of [-54, 54]) { this.block(keel, x, y, 85, 81, 9, 6); }
      this.rod(oak, 5, [x - 34, -47, 87], [x + 34, 47, 87]);
      for (const s of [-1, 1]) { this.rod(rope, 3, [x, s * 83, 60], [x, s * 56, 95]); }
      this.rod(rope, 3, [x, -56, 95], [x, 56, 95]);
    }
  }
  private cask(x: number, y: number): void {
    this.turn(oak, x, y, 15, 26, 52, 32, 91, 26, 91, 0);
    for (const z of [24, 79]) { this.turn(iron, x, y, z, 30, z + 6, 30, z + 6, 26); }
    this.turn(pine, x, y, 92, 24, 92, 0);
    this.block(keel, x, y, 92, 3, 48, 1);
    this.orb(keel, x + 11, y, 93, 5, 5, 2);
  }
}
