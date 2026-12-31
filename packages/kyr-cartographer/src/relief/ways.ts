import type { Box, PlanDoor, PlanLeaving, Point, Side } from '../plan-types';
import type { Brush, Colour } from './brush';
import type { Sheet } from './sheet';

// Where a door stands: the one end of it, whether it runs down the page, and how wide it is.
interface Doorway { x: number; y: number; upright: boolean; wide: number }

// The doors, with their posts, standing in their walls; and the stairs and the holes a floor is left by.
export class DoorsAndStairs {
  static of(sheet: Sheet, on: Brush, lies: Brush): void {
    const { plan, stone: { floor } } = sheet;
    const mouths = new Map(plan.ways.map(w => [w.id, w.mouth]));
    for (const d of plan.doors) {
      const mouth = mouths.get(d.way),
        middle: Point = [d.square % plan.width + 0.5, Math.floor(d.square / plan.width) + 0.5];
      this.door(sheet, d, mouth ? this.hung(mouth, d, middle) : this.edge(d, plan.width), on);
    }
    for (const w of plan.ways) {
      // On to what is not known it goes off into the dark.
      if (w.open !== undefined && w.mouth) {
        this.stair({ at: this.last(w.mouth.at(-1)!, w.open, sheet), side: w.open, goes: 'out' }, lies, floor);
      }
      for (const s of w.over) { this.crossing(sheet, w.squares.includes(s + 1), s, { on, lies }); }
    }
    for (const l of plan.leaving) {
      if (l.inside) { this.hole(l, lies, floor); }
      else if (!l.mouth) { this.stair(l, lies, floor); }
      else if (l.by !== 'passage') { this.flight(l, lies, floor); }
      else if (l.door) { this.door(sheet, { kind: l.door }, this.hung(l.mouth, l, [l.at[0] + 0.5, l.at[1] + 0.5]),
        on); }
      else if (plan.shapes?.land === 'under') { this.stair(l, lies, floor); }
    }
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
  // A door told by its square stands on an edge of it.
  private static edge({ square, side }: PlanDoor, width: number): Doorway {
    const x = square % width, y = Math.floor(square / width), upright = side % 2 === 0;
    return { x: side === 0 ? x + 1 : x, y: side === 1 ? y + 1 : y, upright, wide: 1 };
  }
  // One of a way told by where it goes through the wall stands in the middle of that, as wide as it is.
  private static hung(mouth: readonly (readonly Point[])[], { side }: Pick<PlanDoor, 'side'>,
    [px, py]: Point): Doorway {
    const upright = side % 2 === 0;
    const [l, t, w, h] = mouth.map(line => this.bounds(line)).reduce((a, b) => this.off(b, px, py) < this.off(a, px, py)
      ? b : a);
    return upright ? { x: l + w / 2, y: t, upright, wide: h } : { x: l, y: t + h / 2, upright, wide: w };
  }
  private static off([x, y, w, h]: Box, px: number, py: number): number {
    return Math.hypot(x + w / 2 - px, y + h / 2 - py);
  }
  // What of a way is in the wall, the last of it to a side.
  private static last(line: readonly Point[], side: Side, { wall: { thick } }: Sheet): Box {
    const at = this.bounds(line), long = at[side % 2 ? 3 : 2];
    return this.step(at, side, [Math.max(0, long - thick), Math.min(long, thick)]);
  }
  private static bounds(line: readonly Point[]): Box {
    const [l, t, r, f] = line.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x),
      Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity]);
    return [l!, t!, r! - l!, f! - t!];
  }
  private static door(sheet: Sheet, { kind, shut }: Pick<PlanDoor, 'kind' | 'shut'>, edge: Doorway, on: Brush): void {
    const { stone: { rock, floor } } = sheet;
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
  private static across({ x, y, upright, wide }: Doorway, [from, long]: Point, thick: number): Box {
    // Whatever is thin, as a post is, is no wider in a wide one.
    const at = from + long / 2, size = long > 0.5 ? long + wide - 1 : long,
      begin = (at < 0.3 ? at : at > 0.7 ? at + wide - 1 : at * wide) - size / 2;
    return upright ? [x - thick / 2, y + begin, thick, size] : [x + begin, y - thick / 2, size, thick];
  }
  // A stair told by where it goes through the wall: steps from its room on, all the way of it.
  private static flight({ mouth, side, goes }: PlanLeaving, on: Brush, floor: Colour): void {
    const [x, y, w, h] = this.bounds(mouth![0]!), n = Math.max(3, Math.round((side % 2 ? h : w) * 3));
    for (let i = 0; i < n; i++) {
      const far = (i + 0.5) / n, light = goes === 'up' ? 0.82 + 0.42 * far : 1 - 0.84 * far, long = side % 2 ? h : w;
      on.box(this.step([x, y, w, h], side, [i * long / n, long / n]), { colour: this.toned(floor, light) }, 0);
      on.box(this.step([x, y, w, h], side, [goes === 'up' ? i * long / n : (i + 1) * long / n - 0.07, 0.07]),
        { colour: this.toned(floor, light * 0.5) }, 0);
    }
  }
  // Three steps to a square, going up into the light or down out of it; or a floor that runs on into the dark.
  private static stair({ at, side, goes }: Pick<PlanLeaving, 'at' | 'side' | 'goes'>, on: Brush, floor: Colour): void {
    const long = side % 2 ? at[3] : at[2], n = Math.max(3, Math.round(long * 3));
    for (let i = 0; i < n; i++) {
      const [far, a, b] = [(i + 0.5) / n, i * long / n, long / n];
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
