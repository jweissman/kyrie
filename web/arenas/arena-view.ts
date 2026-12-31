import type { Point, Pointed } from 'kyr-cartographer';
import { ArenaFigure } from './arena-figure';
import { ArenaLens } from './arena-lens';
import { ArenaMarks } from './arena-marks';
import { ArenaTiles } from './arena-tiles';
import type { Arena } from './arena-types';
import type { ArenaWalk } from './arena-walk';

// An arena on the page: its picture as the lens sees it; whoever walks there, hidden by what stands before them; and
// over all of it the marks. It is drawn only while something of it changes.
export class ArenaView {
  readonly lens = new ArenaLens(matchMedia('(prefers-reduced-motion: reduce)').matches);
  private readonly canvas = document.createElement('canvas');
  private readonly on = this.canvas.getContext('2d', { alpha: false })!;
  private readonly marks = new ArenaMarks(this.on, this.lens);
  private tiles?: ArenaTiles;
  private walk?: ArenaWalk;
  // What stands tall enough to hide somebody.
  private tall: Pointed[] = [];
  private at?: Pointed;
  private size: [number, number] = [1, 1];
  // The screen's points to one of the page's: no more than two, past which nothing is seen but the cost.
  private points = 1;
  private frame = 0;
  private last = 0;
  // How many times its own size the picture is drawn at the nearest, and does not yet look soft.
  private static readonly enlarged = 1.6;
  // How many bytes of picture are held at the most: less on a phone, which has less to give.
  private static ceiling(): number { return (matchMedia('(pointer: coarse)').matches ? 48 : 96) * 2 ** 20; }
  // moved: told on every frame in which the view, or whoever walks there, moves.
  constructor(readonly box: HTMLElement, private readonly moved: () => void) {
    box.append(this.canvas);
    new ResizeObserver(() => { this.sized(); this.lens.fit(this.size); this.wake(); }).observe(box);
  }
  private sized(): void {
    this.size = [this.box.clientWidth, this.box.clientHeight];
    this.points = Math.min(2, window.devicePixelRatio || 1);
    [this.canvas.width, this.canvas.height] = [Math.round(this.size[0] * this.points), Math.round(this.size[1] * this.points)];
  }
  async show(arena: Arena, walk: ArenaWalk): Promise<void> {
    const tiles = new ArenaTiles(arena, ArenaView.ceiling(), this.wake.bind(this));
    await tiles.ready();
    this.tiles?.drop();
    [this.tiles, this.walk, this.at] = [tiles, walk, undefined];
    this.tall = (arena.pointed ?? []).filter(p => (p.high ?? (p.what === 'pier' ? 1.7 : 0)) >= 1);
    this.sized();
    this.lens.sharpest = arena.picture.units.at(-1)! * ArenaView.enlarged / this.points;
    this.lens.of(arena.box, this.size);
    this.lens.glide(walk.at, this.near, ArenaView.coming);
    this.wake();
  }
  // How long it takes to be drawn in from the whole of an arena to whoever stands there, once, on coming in.
  private static readonly coming = 1500;
  // As near as one begins: so many squares across, fewer on a phone.
  private get near(): number { return this.size[0] / (this.size[0] < 600 ? 12 : 24); }
  // The whole of it seen, or from there whoever walks in it.
  whole(): void {
    const { lens, walk } = this;
    if (lens.scale > lens.least * 1.05) { lens.glide(undefined, lens.least, 500); } else if (walk) { lens.glide(walk.at, this.near, 500); }
    this.wake();
  }
  // Something outlined, or nothing.
  point(at?: Pointed): void { if (at !== this.at) { this.at = at; this.wake(); } }
  // The next frame asked for, if none is.
  wake(): void { this.frame ||= requestAnimationFrame(this.drawn.bind(this)); }
  private drawn(now: number): void {
    const { walk, tiles, points } = this, ms = Math.min(50, this.last ? now - this.last : 16);
    this.frame = 0;
    if (!tiles || !walk) { return; }
    const walking = walk.moving;
    if (walking) { walk.on(ms); }
    if (this.lens.follow) { this.lens.follow = walk.drawn.at; }
    const moved = this.lens.step(ms);
    if (moved || walking) { this.moved(); }
    this.marks.cleared(this.canvas.width, this.canvas.height);
    const more = tiles.draw(this.on, this.lens, this.size, points);
    if (walk.goal) { this.marks.ring(walk.goal, points, { wide: 0.3 }); }
    this.figure(walk, tiles);
    if (this.at) { this.marks.outlined(this.at, points); }
    // Once they stand and the view has come to them, it is the hand's again.
    if (this.lens.follow && !walking && !moved) { this.lens.follow = undefined; }
    this.last = more || moved || walking || this.lens.moving || this.lens.follow ? now : 0;
    if (this.last) { this.wake(); }
  }
  // Whoever walks there, and the picture laid again over them wherever something tall stands between them and the eye.
  private figure(walk: ArenaWalk, tiles: ArenaTiles): void {
    const { at, gone, pace } = walk.drawn, { on, points, lens } = this, [x, y] = lens.view(at), { tall, wide } = ArenaFigure;
    // They stand in their ring; where something hides them it is seen faintly through that.
    ArenaFigure.shadow(on, [x * points, y * points], lens.scale * points);
    this.marks.ring(at, points);
    ArenaFigure.draw(on, [x * points, y * points], lens.scale * points, { facing: walk.facing, gone, pace });
    const box = [at[0] - wide - 0.3, at[1] - tall, at[0] + wide + 0.4, at[1] + 0.5] as const;
    for (const p of this.tall) {
      if (p.at[1] + p.at[3] / 2 <= at[1] || !ArenaView.meets(p.outline, box)) { continue; }
      on.save();
      this.marks.path(p, points);
      on.clip('evenodd');
      tiles.again(on, lens, box, points);
      this.marks.ring(at, points, { faint: 0.6 });
      on.restore();
    }
  }
  private static meets(line: readonly Point[], [l, t, r, b]: readonly [number, number, number, number]): boolean {
    const xs = line.map(p => p[0]), ys = line.map(p => p[1]);
    return Math.min(...xs) < r && Math.max(...xs) > l && Math.min(...ys) < b && Math.max(...ys) > t;
  }
}
