import { Pointing, type Point, type Pointed } from 'kyr-cartographer';

type Three = readonly [number, number, number];
export interface Looking { from: Three; way: Three; far: number }

// Which of the things on a drawn floor answers. From far off a room does; a thing does once it is drawn large enough to
// be pointed at, so that what is pointed at follows the zoom and a small thing never takes the answer from under a hand
// that could not have meant it.
export class ArenaPicked {
  // How long the longer side of a thing must be in the view, in points of the page, before it answers.
  static readonly large = 28;
  // How far off a thing may be, in squares, and still be what somebody stands by.
  private static readonly near = 1.6;
  // Where the arena is one room, that room is the arena, and nothing answers for it.
  static at<T extends Pointed>(all: readonly T[], at: Point, scale: number): T | undefined {
    const large = all.filter(p => p.what !== 'room' && this.long(p) * scale >= this.large);
    return this.one(large, at) ?? this.room(all, at);
  }
  private static room<T extends Pointed>(all: readonly T[], at: Point): T | undefined {
    const rooms = all.filter(p => p.what === 'room');
    // One with no name of its own has nothing to say.
    return rooms.length > 1 ? this.one(rooms.filter(p => p.kind !== 'plain'), at) : undefined;
  }
  // The one of them that answers, as it was given.
  private static one<T extends Pointed>(all: readonly T[], at: Point): T | undefined {
    const one = Pointing.at(all, at);
    return all.find(p => p === one);
  }
  // What an outline lies within: its left, top, right and bottom.
  static within(outline: readonly Point[]): [number, number, number, number] {
    const out: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of outline) {
      out[0] = Math.min(out[0], x); out[1] = Math.min(out[1], y);
      out[2] = Math.max(out[2], x); out[3] = Math.max(out[3], y);
    }
    return out;
  }
  private static long({ outline }: Pointed): number {
    const [l, t, r, b] = this.within(outline);
    return Math.max(r - l, b - t);
  }
  // What one sees first who looks out from a place, by how each thing stands and not by its line on the page: the one
  // thing that answers from one's own eyes. Where a wall comes first, nothing does. from: in squares, and over the
  // floor; way: any length; stopped: whether what is at a place of the floor stops a body.
  private static readonly step = 0.08;
  // What is flat on the floor, and how much higher a thing is on the page than it stands.
  private static readonly flat = 0.15;
  private static readonly rise = 1.15;
  // Somebody is drawn so many times as tall for one's own eyes (CrowdWords).
  private static readonly grown = 1.3;
  private static up({ kind, high = 0 }: Pointed): number {
    return Math.max(this.flat, high / this.rise * (kind === 'somebody' ? this.grown : 1));
  }
  static before<T extends Pointed>(all: readonly T[], stopped: (at: Point) => boolean,
    { from: [x, y, up], way: [dx, dy, rises], far }: Looking): T | undefined {
    const long = Math.hypot(dx, dy, rises), by = this.step / long, things = all.filter(p => p.what !== 'room'
      && Math.hypot(this.across(p, x), this.down(p, y)) < far);
    for (let n = 1; n * this.step < far; n++) {
      const at: Point = [x + dx * by * n, y + dy * by * n], high = up + rises * by * n;
      const here = things.filter(p => Math.hypot(this.across(p, at[0]), this.down(p, at[1])) < 1e-6);
      const hit = here.find(p => high <= this.up(p));
      if (hit || high < 0 || (!here.length && stopped(at))) { return hit; }
    }
    return undefined;
  }
  static middle({ at: [x, y, w, h] }: Pointed): Point { return [x + w / 2, y + h / 2]; }
  // Whether somebody at a place stands by a thing.
  static close(at: Pointed | undefined, from: Point): boolean {
    return !!at && Math.hypot(this.across(at, from[0]), this.down(at, from[1])) < this.near;
  }
  // How far off a thing's nearest edge is, across and down.
  private static across({ at }: Pointed, x: number): number { return Math.max(at[0], Math.min(at[0] + at[2], x)) - x; }
  private static down({ at }: Pointed, y: number): number { return Math.max(at[1], Math.min(at[1] + at[3], y)) - y; }
  // What somebody at a place stands by: the nearest thing before them or beside them, or the room they are in. Asked on
  // every frame of all there is, three hundred things, and so makes nothing for any of them.
  static by<T extends Pointed>(all: readonly T[], [x, y]: Point, facing: number): T | undefined {
    let best: T | undefined, least = this.near;
    for (const p of all) {
      if (p.what === 'room') { continue; }
      const dx = this.across(p, x), dy = this.down(p, y);
      if (Math.abs(dx) >= least || Math.abs(dy) >= least) { continue; }
      const far = Math.hypot(dx, dy), along = dx * Math.cos(facing) + dy * Math.sin(facing);
      if (!(far > 0.1 && along / far < -0.3) && far < least) { [best, least] = [p, far]; }
    }
    return best ?? this.room(all, [x, y]);
  }
}
