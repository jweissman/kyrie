import type { Point } from 'kyr-cartographer';
import { ArenaEye } from './arena-eye';

type Both = [number, number];
type Box = readonly [left: number, top: number, wide: number, tall: number];
interface Aim { at: Both; scale: number; hold?: { square: Point; view: Point }; slow: number }

// What an arena is looked at through, with nothing drawn: the square at the middle of the view, and how many points of
// the page there are to a square. A hand moves it at once; let go, or asked by the wheel or a key, it eases to where it
// is going, and goes the other way as soon as it is asked to. What is under the hand stays under it. Taken past the
// picture's edge, or nearer or further than it goes, it gives less and less, and is drawn back when let go
// (BoardCamera's manners, for a flat picture).
export class ArenaLens {
  at: Both = [0, 0];
  scale = 1;
  // How many squares are seen across the shorter side of the view at the nearest; or fewer points to a square, where
  // the picture would be drawn past the size it is still sharp at (sharpest).
  static readonly nearest = 10;
  sharpest = Infinity;
  // How long, in milliseconds, it takes to go most of the way: when asked nearer or further, when let go, and to
  // somebody who walks.
  static readonly slow = { zoom: 80, coast: 160, follow: 70 };
  // How much of a hand's going past an edge is given.
  private static readonly give = 0.35;
  // How many points of the screen there are to one of the page's; and whether all is at rest, when the floor's corner
  // is put on a whole one of them, and its joints are crisp. While anything moves it goes by parts of them, or it would
  // jerk.
  points = 1;
  resting = false;
  private box: Box = [0, 0, 1, 1];
  private size: Both = [1, 1];
  private aim?: Aim;
  // A way to another view, taken evenly in so many milliseconds, unless a hand or a walk takes it over.
  // walks: it goes on to whoever is followed, wherever they have walked by then.
  private way?: { from: { at: Both; scale: number }; to: { at: Both; scale: number };
    long: number; gone: number; walks: boolean };
  // Somebody the view keeps near its middle while they walk, in squares.
  follow?: Point;
  constructor(private readonly still = false) {}
  // up: how high the squares are that it is told in from the first.
  of(box: Box, size: Both, up = 0): void {
    this.stop();
    [this.box, this.size, this.follow, this.up] = [box, size, undefined, up];
    this.at = [box[0] + box[2] / 2, box[1] + box[3] / 2];
    this.scale = this.least;
  }
  fit(size: Both): void {
    const whole = this.scale <= this.least * 1.001;
    [this.size, this.aim] = [size, undefined];
    this.scale = whole ? this.least : this.most(this.scale);
    this.at = this.kept(this.at, this.scale);
  }
  // For a view that says by itself how near it is, and has told of no box: a fit would be as near as one square.
  given(size: Both, scale: number): void { [this.size, this.aim, this.scale] = [size, undefined, scale]; }
  // The whole of it in view; and as near as it goes, which on a wide page is no nearer than on a square one.
  get least(): number { return Math.min(this.size[0] / this.box[2], this.size[1] / this.box[3]); }
  get greatest(): number {
    const [wide, tall] = this.size;
    return Math.max(this.least, this.whole(Math.min(this.sharpest, Math.min(wide, tall) / ArenaLens.nearest)));
  }
  // The size at or under one asked for that is a whole number of the screen's points to a square.
  whole(scale: number): number { return Math.floor(scale * this.points + 1e-6) / this.points; }
  // The size it is going to, for whoever has pictures to fetch.
  get going(): number { return this.way?.to.scale ?? this.aim?.scale ?? this.scale; }
  // And the part of the floor it will see there: its left, top, right and bottom.
  get ahead(): readonly [number, number, number, number] {
    const { aim, way, going } = this, held = aim?.hold ? this.kept(this.held(aim.hold, going), going) : aim?.at;
    const at = this.follow ? this.at : way?.to.at ?? held ?? this.at;
    return [...this.square([0, 0], at, going), ...this.square(this.size, at, going)];
  }
  get moving(): boolean { return !!this.aim || !!this.way; }
  private most(scale: number): number { return Math.max(this.least, Math.min(this.greatest, scale)); }
  square([x, y]: Point, at = this.at, scale = this.scale): Both {
    return [at[0] + (x - this.size[0] / 2) / scale, at[1] + (y - this.size[1] / 2) / scale];
  }
  view([x, y]: Point): Both {
    const { size, at, scale } = this;
    return [this.put(size[0] / 2 - at[0] * scale) + x * scale, this.put(size[1] / 2 - at[1] * scale) + y * scale];
  }
  // At rest, on the nearest whole point of the screen.
  put(n: number): number { return this.resting ? Math.round(n * this.points) / this.points : n;
  }
  // How far from the picture's middle the view may look, brought back to it: nowhere but the middle with the whole in
  // view, and as far as its edge from near. No further in than this, or a place pressed on would slip from under the
  // hand while the picture still has room to spare beside it.
  private kept(at: Point, scale: number): Both {
    const part = Math.max(0, 1 - this.least / scale) / 2;
    return ([0, 1] as const).map(i => {
      const middle = this.box[i]! + this.box[i + 2]! / 2, far = this.box[i + 2]! * part;
      return Math.max(middle - far, Math.min(middle + far, at[i]));
    }) as Both;
  }
  // The middle of the view at a size, so that a square of the floor stands at a point of the view.
  private held({ square, view }: NonNullable<Aim['hold']>, scale: number): Both {
    return [square[0] - (view[0] - this.size[0] / 2) / scale, square[1] - (view[1] - this.size[1] / 2) / scale];
  }
  // Nearer or further by so many times about a point of the view, eased. Asked the other way, it turns from where it
  // is.
  nearer(times: number, view: Point): void {
    this.way = undefined;
    const turned = this.aim && (this.aim.scale - this.scale) * (times - 1) < 0;
    const scale = this.most((turned ? this.scale : this.going) * times);
    this.aim = { at: this.at, scale, hold: { square: this.square(view), view }, slow: ArenaLens.slow.zoom };
  }
  // By the hand, at once: what was under one point of the view is now under another, so many times nearer.
  // Whoever is followed is let go by a drag, and held while two fingers only size the view.
  drag(from: Point, to: Point, times = 1): void {
    const square = this.square(from), past = times > 1 ? this.scale >= this.greatest : this.scale <= this.least;
    this.stop();
    if (times === 1) { this.follow = undefined; }
    this.scale *= times ** (past ? ArenaLens.give : 1);
    if (this.follow) { return; }
    const want = this.held({ square, view: to }, this.scale), out = this.out();
    this.at = this.at.map((a, i) => a + (want[i]! - a) * (out[i]! * (want[i]! - a) > 0 ? ArenaLens.give : 1)) as Both;
  }
  // How far past the picture's edge it has been taken, each way, in squares.
  private out(): Both {
    const kept = this.kept(this.at, this.scale);
    return [this.at[0] - kept[0], this.at[1] - kept[1]];
  }
  // To another view evenly, over a place or over the middle of the picture; at once, where less motion is asked for.
  glide(at: Point | undefined, scale: number, long: number, walks = false): void {
    const { box: [left, top, wide, tall] } = this, size = this.most(scale);
    const to = { at: this.kept(at ?? [left + wide / 2, top + tall / 2], size), scale: size };
    this.stop();
    if (!walks) { this.follow = undefined; }
    this.way = { from: { at: this.at, scale: this.scale }, to, long: this.still ? 1 : long, gone: 0, walks };
  }
  // How near it is going to be, while it goes there evenly; else how near it is.
  get nearing(): number { return this.way?.to.scale ?? this.scale; }
  // Over a place at once, at a size, and followed from there.
  stands(at: Point, scale: number): void {
    this.stop();
    this.scale = this.most(scale);
    this.at = this.kept(at, this.scale);
  }
  // How high the squares are that it is told in: as high as whoever plays there is, who goes up and down with the
  // floors of a building. Whatever is in the middle of the view stays there, and what is about that is a little nearer.
  private up = 0;
  lifts(up: number): void {
    const by = ArenaEye.rise * (up - this.up), { aim, way } = this;
    this.up = up;
    if (!by) { return; }
    this.at = [this.at[0], this.at[1] + by];
    if (aim) { aim.at = [aim.at[0], aim.at[1] + by]; }
    for (const end of way ? [way.from, way.to] : []) { end.at = [end.at[0], end.at[1] + by]; }
  }
  // The place it goes to comes nearer in the view at an even pace, as its size does.
  private glided(ms: number): boolean {
    const way = this.way!, { from, to } = way;
    way.gone += ms;
    const part = Math.min(1, way.gone / way.long), soft = part * part * (3 - 2 * part);
    this.scale = from.scale * (to.scale / from.scale) ** soft;
    const left = Math.abs(to.scale / from.scale - 1) < 1e-3 ? 1 - soft
      : (1 / this.scale - 1 / to.scale) / (1 / from.scale - 1 / to.scale);
    this.at = [to.at[0] + (from.at[0] - to.at[0]) * left, to.at[1] + (from.at[1] - to.at[1]) * left];
    if (part === 1) { [this.scale, this.at, this.way] = [to.scale, to.at, undefined]; }
    return true;
  }
  // Let go while going so many points of the page, and so many times nearer (its logarithm), in a millisecond.
  let([x, y]: Point, nearer = 0, view?: Point): void {
    const slow = ArenaLens.slow.coast, scale = this.most(this.scale * Math.exp(this.still ? 0 : nearer * slow));
    const far = this.still ? 0 : slow / this.scale;
    if (view && nearer) { this.aim = { at: this.at, scale, hold: { square: this.square(view), view }, slow }; return; }
    this.aim = { at: this.kept([this.at[0] - x * far, this.at[1] - y * far], scale), scale, slow };
  }
  // The next frame, so many milliseconds on. Whether anything moved.
  step(ms: number): boolean {
    const { aim } = this;
    if (this.follow && !this.way?.walks) { this.way = undefined; return this.after(this.follow, ms); }
    this.had = undefined;
    if (this.way) {
      if (this.follow) { this.way.to.at = this.kept(this.follow, this.way.to.scale); }
      return this.glided(ms);
    }
    if (!aim) { return false; }
    const part = this.eased(ms, aim.slow), out = this.out();
    const near = Math.abs(Math.log(aim.scale / this.scale)) * (1 - part) < 5e-4;
    this.scale = near ? aim.scale : this.scale * (aim.scale / this.scale) ** part;
    const to = aim.hold ? this.kept(this.held(aim.hold, this.scale), this.scale) : aim.at;
    const left = aim.hold ? out : [this.at[0] - to[0], this.at[1] - to[1]] as const;
    if (near && left.every(n => Math.abs(n) * (1 - part) * this.scale < 0.1)) {
      this.at = to; this.aim = undefined; return true;
    }
    this.at = [to[0] + left[0] * (1 - part), to[1] + left[1] * (1 - part)];
    return true;
  }
  // The next frame while somebody is followed: sized about them, and with them step for step, as in the hall's run.
  // What the view was off them by when it began to follow is made good by itself, and is never waited for (the owner, 1
  // January: "feels very soupy"; they went 91 points before it stirred, and it was a seventh of a second behind them).
  private after(who: Point, ms: number): boolean {
    const { aim } = this, was = [this.scale, ...this.at], from = this.about(this.had ?? who);
    const off = this.at.map((a, i) => (a - from[i]!) * (1 - this.eased(ms, ArenaLens.slow.follow)));
    if (aim) {
      this.scale *= (aim.scale / this.scale) ** this.eased(ms, aim.slow);
      if (Math.abs(Math.log(aim.scale / this.scale)) < 5e-4) { this.scale = aim.scale; this.aim = undefined; }
    }
    const to = this.about(who);
    this.had = [...who];
    this.at = to.map((a, i) => a + (Math.abs(off[i]!) * this.scale < 0.1 ? 0 : off[i]!)) as Both;
    return !!this.aim || [this.scale, ...this.at].some((n, i) => Math.abs(n - was[i]!) > 1e-4);
  }
  // Where whoever is followed was in the last frame, while they are.
  private had?: Point | undefined;
  // Over somebody, and within the picture; but never so held to it that they would leave the view.
  private about(who: Point): Both {
    const room = Math.min(80, this.scale * 1.5);
    return this.kept(who, this.scale).map((a, i) => {
      const most = Math.max(0, this.size[i]! / 2 - room) / this.scale;
      return Math.max(who[i]! - most, Math.min(who[i]! + most, a));
    }) as Both;
  }
  // How much of the way it goes in so many milliseconds: all of it for one who asks for less motion.
  private eased(ms: number, slow: number): number { return this.still ? 1 : 1 - Math.exp(-ms / slow); }
  // Where it looks over somebody who is never waited for, as in a fight: at them, but for what is past the edges of the
  // place. It comes to rest there evenly, over the last few squares; and over the middle of a place that is no wider
  // than the view.
  over(who: Point, [left, top, wide, tall]: Box): Both {
    const room = Math.min(80, this.scale * 1.5), box = [[left, wide], [top, tall]] as const;
    return box.map(([from, long], i) => {
      const half = this.size[i]! / 2 / this.scale, least = from + half, most = from + long - half, at = who[i]!;
      const over = least < most ? ArenaLens.rests(at, least, most) : from + long / 2, off = half - room / this.scale;
      return Math.max(at - off, Math.min(at + off, over));
    }) as Both;
  }
  // Within how many squares of an edge it begins to come to rest.
  private static readonly soft = 2.5;
  private static rests(at: number, least: number, most: number): number {
    const by = Math.min(ArenaLens.soft, (most - least) / 2), near = at - least, left = most - at;
    if (near < by) { return near <= -by ? least : least + (near + by) ** 2 / (4 * by); }
    return left >= by ? at : left <= -by ? most : most - (left + by) ** 2 / (4 * by);
  }
  // Left where it is.
  stop(): void { this.aim = undefined; this.way = undefined; }
}
