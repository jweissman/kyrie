import type { Point, Pointed } from 'kyr-cartographer';
import { ArenaCanvas } from './arena-canvas';
import { ArenaFigure } from './arena-figure';
import { ArenaLens } from './arena-lens';
import { ArenaMarks } from './arena-marks';
import { ArenaPicked } from './arena-picked';
import { ArenaTiles } from './arena-tiles';
import type { Arena } from './arena-types';
import type { ArenaWalk } from './arena-walk';

// An arena on the page: its picture as the lens sees it; whoever walks there, hidden by what stands before them; and
// over all of it the marks. It is drawn only while something of it changes.
export class ArenaView {
  readonly lens = new ArenaLens(matchMedia('(prefers-reduced-motion: reduce)').matches);
  private readonly page: ArenaCanvas;
  private readonly marks: ArenaMarks;
  private tiles?: ArenaTiles;
  private walk?: ArenaWalk;
  // What stands tall enough to hide somebody.
  private tall: Pointed[] = [];
  private at?: Pointed;
  // The sizes its picture is kept at.
  private units: readonly number[] = [Infinity];
  private frame = 0;
  private last = 0;
  // How many times its own size the picture is drawn at the nearest, and does not yet look soft.
  private static readonly enlarged = 1.6;
  // How many bytes of picture are held at the most: less on a phone, which has less to give.
  private static ceiling(): number { return (matchMedia('(pointer: coarse)').matches ? 48 : 96) * 2 ** 20; }
  // moved: told on every frame in which the view, or whoever walks there, moves.
  constructor(readonly box: HTMLElement, private readonly moved: () => void) {
    this.page = new ArenaCanvas(box, () => { this.sharpened(); this.lens.fit(this.page.size); this.wake(); });
    this.marks = new ArenaMarks(this.page.on, this.lens);
  }
  // How near one may come: until a point of the picture is so many times its size on the canvas.
  private sharpened(): void {
    const { lens, page, units } = this;
    lens.points = page.points;
    lens.sharpest = Math.floor(units.at(-1)! * ArenaView.enlarged) / page.points;
  }
  async show(arena: Arena, walk: ArenaWalk): Promise<void> {
    const tiles = new ArenaTiles(arena, ArenaView.ceiling(), this.wake.bind(this));
    await tiles.ready();
    this.tiles?.drop();
    [this.tiles, this.walk, this.at] = [tiles, walk, undefined];
    this.tall = (arena.pointed ?? []).filter(p => (p.high ?? (p.what === 'pier' ? 1.7 : 0)) >= 1);
    this.units = arena.picture.units;
    this.page.fit();
    this.sharpened();
    this.lens.of(arena.box, this.page.size);
    this.lens.glide(walk.at, this.near, ArenaView.coming);
    this.wake();
  }
  // How long it takes to be drawn in from the whole of an arena to whoever stands there, once, on coming in.
  private static readonly coming = 1500;
  // As near as one begins: so many squares across, fewer on a phone.
  private get near(): number { const [wide] = this.page.size; return this.lens.whole(wide / (wide < 600 ? 12 : 24)); }
  // The whole of it seen, or from there whoever walks in it.
  whole(): void {
    const { lens, walk } = this;
    if (lens.scale > lens.least * 1.05) { lens.glide(undefined, lens.least, 500); }
    else if (walk) { lens.glide(walk.at, this.near, 500); }
    this.wake();
  }
  // Something outlined, or nothing.
  point(at?: Pointed): void { if (at !== this.at) { this.at = at; this.wake(); } }
  // The next frame asked for, if none is.
  wake(): void { this.frame ||= requestAnimationFrame(this.drawn.bind(this)); }
  private drawn(now: number): void {
    const { walk, tiles, page: { points, on, size, canvas } } = this;
    const ms = Math.min(50, this.last ? now - this.last : 16);
    this.frame = 0;
    if (!tiles || !walk) { return; }
    const walking = walk.moving;
    if (walking) { walk.on(ms); }
    if (this.lens.follow) { this.lens.follow = walk.drawn.at; }
    const moved = this.lens.step(ms);
    if (moved || walking) { this.moved(); }
    this.lens.resting = !moved && !walking && !this.lens.moving;
    this.marks.cleared(canvas.width, canvas.height);
    const more = tiles.draw(on, this.lens, size, points);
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
    const { at, gone, pace } = walk.drawn, { lens, page: { on, points } } = this;
    const [x, y] = lens.view(at).map(n => lens.put(n) * points) as [number, number];
    const { tall, wide } = ArenaFigure;
    // They stand in their ring; where something hides them it is seen faintly through that.
    ArenaFigure.shadow(on, [x, y], lens.scale * points);
    this.marks.ring(at, points);
    ArenaFigure.draw(on, [x, y], lens.scale * points, { facing: walk.facing, gone, pace });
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
    const [left, top, right, bottom] = ArenaPicked.within(line);
    return left < r && right > l && top < b && bottom > t;
  }
}
