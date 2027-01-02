import type { Point } from 'kyr-cartographer';

// A place seen from the eyes of whoever is played there, and not from over it (DR-754, OR-14337): which way they look,
// turned by the mouse or the arrows; and how a way to walk, as the keys tell it, goes by that. An experiment: V goes
// into it and out again, where the place is solid.
export class OwnEyes {
  // Kept on the window: what draws solids is a script by itself (solids.js), and has a class of its own of this name.
  // yaw: by the compass of the floor, where east is 0 and south a quarter more; pitch: up from level.
  private static get kept(): { on: boolean; yaw: number; pitch: number } {
    const all = window as unknown as { ownEyes?: { on: boolean; yaw: number; pitch: number } };
    return all.ownEyes ??= { on: false, yaw: -Math.PI / 2, pitch: -0.04 };
  }
  static get on(): boolean { return this.kept.on; }
  // How high their eyes are, in squares; and how much is seen, as an angle from the top of the view to its foot.
  private static readonly high = 1.5;
  private static readonly sees = 1.05;
  // Where they stood in the last frame, and how high, so that a step up is no jolt; and how long they have walked.
  private static was?: { up: number; at: Point; gone: number };
  static turn(aside: number, up: number): void {
    const { kept } = this;
    kept.yaw += aside;
    kept.pitch = Math.max(-1.2, Math.min(1.2, kept.pitch + up));
  }
  static toggle(): void { this.kept.on = !this.on; }
  static way([aside, down]: Point): Point {
    const [c, s] = [Math.cos(this.kept.yaw), Math.sin(this.kept.yaw)];
    return [-s * aside - c * down, c * aside - s * down];
  }
  // For the card. head: where the eyes are, and how many points of the canvas a square is that is one square off;
  // looks: which way, the same as a lens, and whether all this is so.
  static told([x, y, up]: readonly [number, number, number], tall: number): Record<'head' | 'looks', readonly number[]> {
    if (!this.on) { return { head: [0, 0, 0, 1], looks: [0, 0, 1, 0] }; }
    const { was } = this, near = was && Math.hypot(x - was.at[0], y - was.at[1]) < 2;
    const went = near ? Math.hypot(x - was.at[0], y - was.at[1]) : 0, gone = (was?.gone ?? 0) + went;
    const on = near ? was.up + (up - was.up) * 0.22 : up, lens = 1 / Math.tan(this.sees / 2);
    this.was = { up: on, at: [x, y], gone };
    return { head: [x, y, on + this.high + 0.022 * Math.sin(gone * 4.2), lens * tall / 2],
      looks: [this.kept.yaw, this.kept.pitch, lens, 1] };
  }
}
