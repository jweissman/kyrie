import type { Point, Pointed } from 'kyr-cartographer';
import { ArenaCanvas } from './arena-canvas';
import { ArenaFigure, type Bearing } from './arena-figure';
import { ArenaLayers, type ArenaLayer, type LayerSight, type Stood } from './arena-layer';
import { ArenaLens } from './arena-lens';
import { ArenaMarks } from './arena-marks';
import { ArenaPicked } from './arena-picked';
import { ArenaTiles } from './arena-tiles';
import type { Arena } from './arena-types';
import type { ArenaWalk } from './arena-walk';

// An arena on the page: its picture as the lens sees it; whoever walks there, hidden by what stands before them; and
// over all of it the marks. It is drawn only while something of it changes.
export class ArenaView {
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly lens = new ArenaLens(this.still);
  private readonly layers: ArenaLayers;
  private arena?: Arena;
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
  // layers: laid under, among and over those who stand on the floor.
  constructor(readonly box: HTMLElement, private readonly moved: () => void, layers: readonly ArenaLayer[] = []) {
    this.layers = new ArenaLayers(layers);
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
    this.arena = arena;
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
    const wanted = this.floor(now, [this.stood('walker', walk.drawn.at, { ...walk.drawn, facing: walk.facing })]);
    if (this.at) { this.marks.outlined(this.at, points); }
    // Once they stand and the view has come to them, it is the hand's again.
    if (this.lens.follow && !walking && !moved) { this.lens.follow = undefined; }
    this.last = more || moved || walking || wanted || this.lens.moving || this.lens.follow ? now : 0;
    if (this.last) { this.wake(); }
  }
  private stood(id: string, at: Point, bearing: Bearing): Stood {
    const { lens, page: { points } } = this, [x, y] = lens.view(at);
    return { id, at, put: [lens.put(x) * points, lens.put(y) * points], unit: lens.scale * points,
      draw: ArenaFigure.as.bind(ArenaFigure, bearing) };
  }
  // All that is on the floor, with what the layers lay under, among and over it. Whether another frame is wanted.
  private floor(now: number, who: readonly Stood[]): boolean {
    const { layers, lens, still, arena, walk, page: { on, points, size } } = this;
    const sight: LayerSight = { view: lens, points, seconds: still ? ArenaLayers.still : now / 1000, still, size,
      arena: arena!, who, clear: this.clear.bind(this) };
    layers.each(on, l => l.see?.(sight));
    layers.each(on, l => l.under?.(on, sight));
    if (walk!.goal) { this.marks.ring(walk!.goal, points, { wide: 0.3 }); }
    for (const one of [...who].sort((a, b) => a.at[1] - b.at[1])) {
      layers.each(on, l => l.behind?.(on, sight, one));
      this.figure(one, sight);
    }
    layers.each(on, l => l.over?.(on, sight));
    return layers.moving;
  }
  private clear(on: CanvasRenderingContext2D, [x, y]: Point, reach: number): void {
    const box = [x - reach, y - reach, x + reach, y + reach] as const;
    for (const p of this.tall) { if (ArenaView.meets(p.outline, box)) { this.marks.off(p, this.page.points); } }
  }
  // Somebody in their ring, hidden by whatever tall thing stands between them and the eye, through which the ring is
  // seen faintly.
  private figure(one: Stood, sight: LayerSight): void {
    const { at: [x, y], put, unit, draw } = one, { page: { on, points }, marks, layers } = this;
    const { tall, wide } = ArenaFigure, box = [x - wide - 0.3, y - tall, x + wide + 0.4, y + 0.5] as const;
    const before = this.tall.filter(p => p.at[1] + p.at[3] / 2 > y && ArenaView.meets(p.outline, box));
    on.save();
    for (const p of before) { marks.off(p, points); }
    if (!layers.shades) { ArenaFigure.shadow(on, put, unit); }
    marks.ring(one.at, points);
    if (!layers.each(on, l => l.figure?.(on, sight, one))) { draw(on, put, unit); }
    on.restore();
    for (const p of before) {
      on.save();
      marks.only(p, points);
      marks.ring(one.at, points, { faint: 0.6 });
      on.restore();
    }
  }
  private static meets(line: readonly Point[], [l, t, r, b]: readonly [number, number, number, number]): boolean {
    const [left, top, right, bottom] = ArenaPicked.within(line);
    return left < r && right > l && top < b && bottom > t;
  }
}
