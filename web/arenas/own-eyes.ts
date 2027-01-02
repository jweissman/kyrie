import type { Point } from 'kyr-cartographer';

type Three = readonly [number, number, number];
interface Kept { on: boolean; yaw: number; pitch: number; part: number; asked: boolean; when: number; told?: Eyed }
// As the card is told of whoever looks. head: where the eyes are, and how many points of the canvas a square is that is
// one square off; looks: which way, by the floor's compass and up from level, the same as a lens, and whether all this
// is so.
export interface Eyed { head: readonly number[]; looks: readonly number[] }

// A place seen from the eyes of whoever is played there, and not from over it (DR-754, DR-756, OR-14337): the wheel
// goes down into them from as near as the view from above comes, and out again, as V does. It is turned by the mouse;
// and a way to walk, as the keys tell it, goes by where one looks.
export class OwnEyes {
  // How high their eyes are, in squares; and how much is seen, as an angle from the top of the view to its foot.
  private static readonly high = 1.5;
  private static readonly sees = 1.05;
  // Where the view comes down from, by the slant that a floor is seen at from above (ArenaEye); and how long that is.
  private static readonly over = { far: 13, way: [0, 0.7546, 0.6562], pitch: -0.716, yaw: -Math.PI / 2,
    lasts: 650 } as const;
  private static was?: { up: number; at: Point; gone: number };
  // Kept on the window: what draws solids is a script by itself (solids.js), and has a class of its own of this name.
  private static get kept(): Kept {
    const all = globalThis as unknown as { ownEyes?: Kept };
    return all.ownEyes ??= { on: false, yaw: this.over.yaw, pitch: -0.04, part: 0, asked: false, when: 0 };
  }
  // Seen so, or on the way in or out; and whether it is asked for.
  static get on(): boolean { return this.kept.on; }
  static get asked(): boolean { return this.kept.asked; }
  // What the card was last told, for whatever else is drawn in the same view.
  static get told(): Eyed | undefined { return this.on ? this.kept.told : undefined; }
  static turn(aside: number, up: number): void {
    const { kept } = this;
    kept.yaw += aside;
    kept.pitch = Math.max(-1.2, Math.min(1.2, kept.pitch + up));
  }
  // facing: which way whoever it is faces, and so which way they look first.
  static ask(asked: boolean, facing = this.over.yaw): void {
    const { kept } = this;
    if (asked === kept.asked) { return; }
    const anew = asked && !kept.on && { part: 0, pitch: -0.04, yaw: facing };
    Object.assign(kept, { asked, when: performance.now(), on: true, ...anew });
    if (asked) { this.was = undefined; }
  }
  static way([aside, down]: Point): Point {
    if (!this.asked) { return [aside, down]; }
    const { yaw } = this.kept, [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    return [-s * aside - c * down, c * aside - s * down];
  }
  // Where the eyes are, by the squares that the card was told them in, and which way they look.
  static get looking(): { from: Three; way: Three } | undefined {
    const { kept: { told, yaw, pitch }, asked } = this;
    return asked && told ? { from: [told.head[0]!, told.head[1]!, told.head[2]!],
      way: [Math.cos(yaw) * Math.cos(pitch), Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch)] } : undefined;
  }
  // How far it has come down, from 0 to 1, gently at both ends. When it is out again, all is seen from above.
  private static come(): number {
    const { kept } = this, now = performance.now(), by = Math.min(60, now - kept.when) / this.over.lasts;
    kept.when = now;
    kept.part = Math.max(0, Math.min(1, kept.part + (kept.asked ? by : -by)));
    if (!kept.asked && !kept.part) { kept.on = false; }
    return kept.part * kept.part * (3 - 2 * kept.part);
  }
  static tells([x, y, up]: Three, tall: number): Eyed {
    const { kept, over, over: { far, way } } = this;
    if (!this.on) { return { head: [0, 0, 0, 1], looks: [0, 0, 1, 0] }; }
    const { was } = this, went = was ? Math.hypot(x - was.at[0], y - was.at[1]) : 9, near = !!was && went < 2;
    const gone = (was?.gone ?? 0) + (near ? went : 0), on = near ? was.up + (up - was.up) * 0.22 : up;
    this.was = { up: on, at: [x, y], gone };
    const lens = 1 / Math.tan(this.sees / 2), part = this.come(), off = far * (1 - part);
    const turn = Math.atan2(Math.sin(kept.yaw - over.yaw), Math.cos(kept.yaw - over.yaw));
    const eye = on + this.high * part + 0.022 * Math.sin(gone * 4.2) * part;
    return kept.told = { head: [x + way[0] * off, y + way[1] * off, eye + way[2] * off, lens * tall / 2],
      looks: [over.yaw + turn * part, over.pitch + (kept.pitch - over.pitch) * part, lens, 1] };
  }
}
