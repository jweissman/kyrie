import { Ground } from '../ground';
import { PlanMouths } from '../plan-mouths';
import type { Box, PlanDoor, PlanLeaving, Point } from '../plan-types';
import type { Brush, Colour, Paint } from './brush';
import type { Sheet } from './sheet';

type Hung = Pick<PlanDoor, 'kind' | 'shut'>;
type Part = readonly [from: number, long: number, thick: number];
// The same told by where it ends.
type Slab = readonly [from: number, to: number, thick: number];
// Where a door stands: the one end of it, which way it runs from there, and how wide it is. through: which way whoever
// goes through it goes.
interface Doorway { from: Point; along: Point; through: Point; wide: number }

// The doors, with their posts, standing in their walls at whatever angle those are. One that can be gone through stands
// open, its leaf turned back against the side of the way, and so does one that was hidden, once it is on the plan; one
// that cannot is across it, and barred or locked.
export class Doors {
  private static readonly wood: Colour = [118, 82, 51];
  private static readonly dark: Colour = [84, 57, 35];
  // A door told by its square stands on an edge of it.
  static edge({ square, side }: PlanDoor, width: number): Doorway {
    const x = square % width, y = Math.floor(square / width);
    return { from: [side === 0 ? x + 1 : x, side === 1 ? y + 1 : y], along: side % 2 ? [1, 0] : [0, 1],
      through: [Ground.dx[side], Ground.dy[side]], wide: 1 };
  }
  // Where a stair, or a way out, begins.
  static before({ at: [x, y, w, h], side }: PlanLeaving): Doorway {
    return { from: [side === 2 ? x + w : x, side === 3 ? y + h : y], along: side % 2 ? [1, 0] : [0, 1],
      through: [Ground.dx[side], Ground.dy[side]], wide: side % 2 ? w : h };
  }
  // One of a way told by where it goes through the wall stands in the middle of that, as wide as it is. toward: about
  // where the way goes.
  static hung(mouth: readonly (readonly Point[])[], toward: Point, [px, py]: Point): Doorway {
    const at = mouth.map(line => {
      const through = PlanMouths.heading(line, toward), [near, end] = PlanMouths.reach(line, through),
        middle = PlanMouths.middle(line, through, (near + end) / 2);
      return { line, through, middle, far: Math.hypot(middle[0] - px, middle[1] - py) };
    }).reduce((a, b) => b.far < a.far ? b : a);
    // Told from the left, or from the top.
    const across: Point = Math.abs(at.through[0]) > Math.abs(at.through[1])
      ? [-at.through[1] * Math.sign(at.through[0]),
      Math.abs(at.through[0])] : [Math.abs(at.through[1]), -at.through[0] * Math.sign(at.through[1])];
    const [low, high] = PlanMouths.reach(at.line, across), wide = high - low, [x, y] = at.middle;
    return { from: [x - across[0] * wide / 2, y - across[1] * wide / 2], along: across, through: at.through, wide };
  }
  static hang({ stone: { rock, floor } }: Sheet, { kind, shut }: Hung, edge: Doorway, on: Brush): void {
    if (shut && shut !== 'hidden' && Math.abs(edge.along[1]) > 0.5) { this.closed(on, edge, { kind, shut }); return; }
    const post = this.toned(rock, 1.7), [, down] = edge.along;
    // The post that is nearer than the leaf is cut low, as a wall is, so that it hides nothing of it.
    for (const [from, near] of [[-0.04, -down], [0.9, down]] as const) {
      this.part(on, edge, [from, 0.14, 0.32], { colour: post, high: 0.96 - 0.74 * Math.max(0, near) }, 0.02);
    }
    if (kind === 'arch' && !shut) { return; }
    const leaf = shut && shut !== 'hidden' ? edge : this.open(edge);
    // Laid first, so that it is seen before the leaf and behind it, and the leaf over it.
    if (leaf === edge) { this.held(on, edge, shut === 'locked'); }
    if (kind === 'gate') {
      const bar = { colour: [120, 122, 126], high: 0.84 } as const;
      for (let i = 0; i < 5; i++) { this.part(on, leaf, [0.16 + i * 0.16, 0.05, 0.07], bar); }
      this.part(on, leaf, [0.1, 0.8, 0.05], { colour: [104, 106, 110], high: 0.86 });
      return;
    }
    // One that was hidden is of the wall's own stone.
    if (shut === 'hidden') {
      this.part(on, leaf, [0.1, 0.8, 0.13], { colour: this.toned(floor, 0.8), high: 0.88 });
      return;
    }
    const thick = shut ? 0.3 : 0.13;
    this.part(on, leaf, [0.1, 0.8, thick], { colour: this.wood, high: 0.88 });
    for (const q of [0.3, 0.5, 0.7]) {
      this.part(on, leaf, [q, 0.03, thick + 0.01], { colour: this.dark, high: 0.88 });
    }
  }
  // One that is shut and seen from its end: it fills the gap in the wall from side to side, as broad as the wall is and
  // cut down toward whoever looks as the wall is, so that the whole length of it is seen from above.
  private static closed(on: Brush, edge: Doorway, { kind, shut }: Hung): void {
    const { wide, along: [, down] } = edge, slices = Math.round(24 * wide), middle = wide / 2;
    const [plain, line]: [Colour, Colour] = kind === 'gate' ? [[134, 137, 142], [40, 41, 46]] : [this.wood, this.dark];
    for (let k = 0; k < slices; k++) {
      // Laid from its far end to its near one, each over the rest of the one before, so that nothing shows between.
      const i = down > 0 ? k : slices - 1 - k, q = i / slices;
      this.slab(on, edge, down > 0 ? [q * wide, wide, 0.4] : [0, (q + 1 / slices) * wide, 0.4],
        { colour: i % 6 === 3 ? line : plain, high: this.falls(down, q + 0.5 / slices) });
    }
    // Told by what lies over it: a plate of iron with its keyhole, or the two beams that hold it.
    if (shut === 'locked') {
      const high = this.falls(down, 0.5);
      this.slab(on, edge, [middle - 0.12, middle + 0.12, 0.5], { colour: [128, 132, 140], high: high + 0.03 });
      this.slab(on, edge, [middle - 0.05, middle + 0.05, 0.12], { colour: [14, 14, 18], high: high + 0.04 });
      return;
    }
    for (const q of down > 0 ? [0.24, 0.76] : [0.76, 0.24]) {
      this.slab(on, edge, [q * wide - 0.07, q * wide + 0.07, 0.64], { colour: [164, 126, 84],
        high: this.falls(down, q) + 0.03 });
    }
  }
  // How high it stands so far along it: down, how much nearer whoever looks its other end is.
  private static falls(down: number, q: number): number {
    return 0.94 - 0.76 * Math.abs(down) * (down > 0 ? q : 1 - q);
  }
  // What keeps one shut: a lock of iron on it, or a beam across it from wall to wall. Whatever stands reaches down to
  // the floor, so the foot of the door is laid again before each, and the lock or the beam is a band across the leaf.
  private static held(on: Brush, edge: Doorway, locked: boolean): void {
    this.part(on, edge, [0.1, 0.8, 0.7], { colour: this.wood, high: 0.3 });
    for (const q of [0.3, 0.5, 0.7]) { this.part(on, edge, [q, 0.03, 0.71], { colour: this.dark, high: 0.3 }); }
    if (locked) {
      for (const [from, long, thick, high] of [[0.32, 0.36, 0.58, 0.4], [0.45, 0.1, 0.54, 0.53],
        [0.32, 0.36, 0.5, 0.68]] as const) {
        this.part(on, edge, [from, long, thick], { colour: long > 0.2 ? [156, 160, 168] : [14, 14, 18], high });
      }
    } else { this.part(on, edge, [-0.06, 1.12, 0.5], { colour: [186, 148, 102], high: 0.56 }); }
  }
  // Two beams crossed over a way that has no door to be shut, from its one corner to its other.
  static across({ from: [x, y], along: [u, v], through: [p, q], wide }: Doorway, on: Brush): void {
    const [near, far] = [0.08, 0.86].map(off => [0.06, wide - 0.06].map((aside): Point =>
      [x + u * aside + p * off, y + v * aside + q * off])) as [[Point, Point], [Point, Point]];
    on.line([near[0], far[1]], 0.2, { colour: this.wood, high: 0.34 });
    on.line([near[1], far[0]], 0.2, { colour: [140, 104, 68], high: 0.4 });
  }
  // A lid over a hole in the floor, and the beam that holds it down.
  static lid([x, y]: Box, on: Brush): void {
    on.box([x + 0.12, y + 0.12, 0.76, 0.76], { colour: this.wood, high: 0.12 }, 0.02);
    for (const q of [0.3, 0.49, 0.68]) { on.box([x + q, y + 0.12, 0.03, 0.76], { colour: this.dark, high: 0.12 }, 0); }
    on.box([x + 0.02, y + 0.4, 0.96, 0.2], { colour: [148, 112, 74], high: 0.24 }, 0.02);
  }
  // The same leaf turned most of the way back on its hinge, into where the way goes.
  private static open({ from: [x, y], along: [u, v], through, wide }: Doorway): Doorway {
    const [p, q] = through, [far, near] = [0.9, 0.44];
    return { from: [x + u * 0.1, y + v * 0.1], along: [p * far + u * near, q * far + v * near], through: [u, v], wide };
  }
  // So far from one jamb toward the other, and so long, and so thick through the wall.
  private static part(on: Brush, edge: Doorway, [from, long, thick]: Part,
    ...[paint, round = 0]: [paint: Paint, round?: number]): void {
    // Whatever is thin, as a post is, is no wider in a wide one.
    const { wide } = edge, at = from + long / 2, size = long > 0.5 ? long + wide - 1 : long,
      begin = (at < 0.3 ? at : at > 0.7 ? at + wide - 1 : at * wide) - size / 2;
    this.slab(on, edge, [begin, begin + size, thick], paint, round);
  }
  // From so many squares along it to so many.
  private static slab(on: Brush, { from: [x, y], along: [u, v] }: Doorway, [begin, end, thick]: Slab,
    ...[paint, round = 0]: [paint: Paint, round?: number]): void {
    const half = thick / 2, size = end - begin;
    const [a, b] = [Math.abs(u), Math.abs(v)];
    if (a < 1e-6 || b < 1e-6) {
      const [p, q] = [u + v < 0 ? -end : begin, size];
      on.box(a > b ? [x + p, y - half, q, thick] : [x - half, y + p, thick, q], paint, round);
      return;
    }
    on.shape([[begin, -half], [end, -half], [end, half], [begin, half]].map(([p, q]): Point => [x + u * p! - v * q!,
      y + v * p! + u * q!]), paint);
  }
  private static toned([r, g, b]: Colour, by: number): Colour { return [r * by, g * by, b * by]; }
}
