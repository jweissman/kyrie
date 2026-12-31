import type { Box, PlanDoor, PlanLeaving, Point, Side } from '../plan-types';
import type { Brush, Colour } from './brush';
import type { Sheet } from './sheet';

// The doors, with their posts, standing in their walls; and the stairs and the holes a floor is left by.
export class DoorsAndStairs {
  static of(sheet: Sheet, on: Brush, lies: Brush): void {
    const { plan, stone: { floor } } = sheet;
    for (const d of plan.doors) { this.door(sheet, d, on); }
    for (const w of plan.ways) {
      for (const s of w.over) { this.crossing(sheet, w.squares.includes(s + 1), s, { on, lies }); }
    }
    for (const l of plan.leaving) { if (l.inside) { this.hole(l, lies, floor); } else { this.stair(l, lies, floor); } }
  }
  // One way going over another: its floor carried across between two low walls, and the other coming to it on either
  // side going down into the dark. Nobody turns off from the one to the other there, and it is seen that nobody does.
  private static crossing({ plan: { width }, stone: { rock, floor } }: Sheet, level: boolean, square: number,
    { on, lies }: { on: Brush; lies: Brush }): void {
    const from: Point = [square % width, Math.floor(square / width)], steps = 9;
    for (let i = 0; i < steps; i++) {
      const deep = { colour: [6, 6, 8], dark: 0.88 * ((i + 1) / steps) ** 1.4 } as const, wide = 1 / steps;
      lies.box(this.along(from, level, [0, i * wide - 1, 1, wide]), deep, 0);
      lies.box(this.along(from, level, [0, 2 - (i + 1) * wide, 1, wide]), deep, 0);
    }
    lies.box(this.along(from, level, [-0.5, 0, 2, 1]), { colour: this.toned(floor, 1.12), dark: 0.8 }, 0);
    const [joint, stone] = [{ colour: this.toned(floor, 0.62) }, { colour: this.toned(rock, 1.9), high: 0.3 }];
    for (const q of [-0.5, 0, 0.5, 1, 1.5]) { lies.box(this.along(from, level, [q - 0.025, 0, 0.05, 1]), joint, 0); }
    for (const q of [-0.09, 0.91]) { on.box(this.along(from, level, [-0.42, q, 1.84, 0.18]), stone, 0.03); }
  }
  // A box told along a way and aside from it, on a way that runs level across the page or down it.
  private static along([x, y]: Point, level: boolean, [along, aside, long, wide]: Box): Box {
    return level ? [x + along, y + aside, long, wide] : [x + aside, y + along, wide, long];
  }
  private static toned([r, g, b]: Colour, by: number): Colour { return [r * by, g * by, b * by]; }
  private static door(sheet: Sheet, { square, side, kind, shut }: PlanDoor, on: Brush): void {
    const { plan: { width }, stone: { rock, floor } } = sheet, x = square % width, y = Math.floor(square / width);
    const edge = { x: side === 0 ? x + 1 : x, y: side === 1 ? y + 1 : y, upright: side % 2 === 0 };
    const post = { colour: this.toned(rock, 1.7), high: 0.96 };
    for (const from of [-0.04, 0.9]) { on.box(this.across(edge, [from, 0.14], 0.32), post, 0.02); }
    if (kind === 'arch' && !shut) { return; }
    if (kind === 'gate') {
      const bar = { colour: [120, 122, 126], high: 0.84 } as const;
      for (let i = 0; i < 5; i++) { on.box(this.across(edge, [0.16 + i * 0.16, 0.05], 0.07), bar, 0); }
      on.box(this.across(edge, [0.1, 0.8], 0.05), { colour: [104, 106, 110], high: 0.86 }, 0);
      return;
    }
    // One that was hidden is of the wall's own stone.
    const leaf = this.across(edge, [0.1, 0.8], 0.13);
    if (shut === 'hidden') { on.box(leaf, { colour: this.toned(floor, 0.8), high: 0.88 }, 0); return; }
    on.box(leaf, { colour: [118, 82, 51], high: 0.88 }, 0);
    for (const q of [0.3, 0.5, 0.7]) {
      on.box(this.across(edge, [q, 0.03], 0.14), { colour: [84, 57, 35], high: 0.88 }, 0);
    }
    if (shut === 'locked') { on.box(this.across(edge, [0.62, 0.12], 0.2), { colour: [150, 150, 154], high: 0.5 },
      0.02); }
    if (shut === 'barred') { on.box(this.across(edge, [0.02, 0.96], 0.24), { colour: [96, 70, 46], high: 0.5 }, 0.02); }
  }
  // So far from one jamb toward the other, and so long, and so thick through the wall.
  private static across({ x, y, upright }: { x: number; y: number; upright: boolean }, [from, long]: Point,
    thick: number): Box {
    return upright ? [x - thick / 2, y + from, thick, long] : [x + from, y - thick / 2, long, thick];
  }
  // Three steps to a square, going up into the light or down out of it; or a floor that runs on into the dark.
  private static stair({ at, side, goes }: PlanLeaving, on: Brush, floor: Colour): void {
    const long = side % 2 ? at[3] : at[2], n = long * 3;
    for (let i = 0; i < n; i++) {
      const [far, a, b] = [(i + 0.5) / n, i / 3, 1 / 3];
      const light = goes === 'up' ? 0.82 + 0.42 * far : goes === 'down' ? 1 - 0.84 * far : 0.95 - 0.88 * far;
      on.box(this.step(at, side, [a, b]), { colour: this.toned(floor, light) }, 0);
      if (goes === 'out') { continue; }
      const edge = goes === 'up' ? a : a + b - 0.07;
      on.box(this.step(at, side, [edge, 0.07]), { colour: this.toned(floor, light * 0.5) }, 0);
    }
  }
  // So much of a stair, so far up it.
  private static step([x, y, w, h]: Box, side: Side, [from, deep]: Point): Box {
    return side === 0 ? [x + from, y, deep, h] : side === 1 ? [x, y + from, w, deep]
      : side === 2 ? [x + w - from - deep, y, deep, h] : [x, y + h - from - deep, w, deep];
  }
  // A shaft with a stone rim, its far side lit, and the ladder in it.
  private static hole({ at: [x, y] }: PlanLeaving, on: Brush, floor: Colour): void {
    on.box([x + 0.04, y + 0.04, 0.92, 0.92], { colour: this.toned(floor, 1.22) }, 0.05);
    on.box([x + 0.15, y + 0.15, 0.7, 0.7], { colour: [9, 9, 10] }, 0.02);
    for (let i = 0; i < 4; i++) { on.box([x + 0.15, y + 0.15 + i * 0.08, 0.7, 0.085],
      { colour: this.toned(floor, 0.62 - 0.15 * i) }, 0); }
    for (const q of [0.34, 0.62]) { on.line([[x + q, y + 0.08], [x + q, y + 0.84]], 0.055, { colour: [132, 95, 60] }); }
    for (const q of [0.2, 0.36, 0.52, 0.68]) { on.line([[x + 0.34, y + q], [x + 0.62, y + q]], 0.045,
      { colour: this.toned([132, 95, 60], 1.1 - q) }); }
  }
}
