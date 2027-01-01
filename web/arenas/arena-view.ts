import type { Point, Pointed } from 'kyr-cartographer';
import { ArenaCanvas } from './arena-canvas';
import { ArenaFigure } from './arena-figure';
import { ArenaLayers, type ArenaLayer, type LayerSight, type Stood } from './arena-layer';
import { ArenaLens } from './arena-lens';
import { ArenaMarks } from './arena-marks';
import { ArenaPicked } from './arena-picked';
import type { ArenaPlay } from './arena-play';
import { ArenaTiles } from './arena-tiles';
import { ArenaRatFigure } from './arena-rat-figure';
import { ArenaStanding, type Laid } from './arena-standing';

type Within = readonly [left: number, top: number, right: number, bottom: number];

// An arena on the page: its picture as the lens sees it; whoever walks there, hidden by what stands before them; and
// over all of it the marks. It is drawn only while something of it changes.
export class ArenaView {
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly lens = new ArenaLens(this.still);
  private readonly layers: ArenaLayers;
  private readonly page: ArenaCanvas;
  private readonly marks: ArenaMarks;
  private tiles?: ArenaTiles;
  private standing?: ArenaStanding;
  // What stands tall enough to hide somebody, and what each lies within, reckoned once.
  private tall: { thing: Pointed; within: Within }[] = [];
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
  // once: at once, with no drawing in from the whole of it, for one who came by a way.
  async show(play: ArenaPlay, once = false): Promise<void> {
    const { arena } = play;
    const tiles = new ArenaTiles(arena, ArenaView.ceiling(), this.wake.bind(this));
    await tiles.ready();
    this.tiles?.drop();
    this.standing?.drop();
    [this.tiles, this.at] = [tiles, undefined];
    this.standing = new ArenaStanding(play, this.lens, this.wake.bind(this));
    const loose = new Set((arena.loose ?? []).map(l => l.name));
    this.tall = (arena.pointed ?? []).filter(p => !loose.has(p.name) && (p.high ?? (p.what === 'pier' ? 1.7 : 0)) >= 1)
      .map(thing => ({ thing, within: ArenaPicked.within(thing.outline) }));
    this.units = arena.picture.units;
    this.page.fit();
    this.sharpened();
    this.lens.of(arena.box, this.page.size);
    this.lens.glide(play.walk.at, this.near, once ? 1 : ArenaView.coming);
    this.wake();
  }
  // How long it takes to be drawn in from the whole of an arena to whoever stands there, once, on coming in.
  private static readonly coming = 1500;
  // As near as one begins: so many squares across, fewer on a phone.
  private get near(): number { const [wide] = this.page.size; return this.lens.whole(wide / (wide < 600 ? 12 : 24)); }
  // The whole of it seen, or from there whoever walks in it.
  whole(): void {
    const { lens, standing } = this;
    if (lens.scale > lens.least * 1.05) { lens.glide(undefined, lens.least, 500); }
    else if (standing) { lens.glide(standing.play.walk.at, this.near, 500); }
    this.wake();
  }
  // Something outlined, or nothing.
  point(at?: Pointed): void { if (at !== this.at) { this.at = at; this.wake(); } }
  // The next frame asked for, if none is.
  wake(): void { this.frame ||= requestAnimationFrame(this.drawn.bind(this)); }
  private drawn(now: number): void {
    const { standing, tiles, lens, page: { points, on, size, canvas } } = this;
    const ms = Math.min(50, this.last ? now - this.last : 16);
    this.frame = 0;
    if (!tiles || !standing) { return; }
    const { play } = standing, lives = play.moving;
    if (lives) { play.on(ms); }
    const acting = play.acting;
    if (lens.follow) { lens.follow = play.bearing.at; }
    const moved = lens.step(ms);
    if (moved || lives) { this.moved(); }
    lens.resting = !moved && !acting && !lens.moving;
    this.marks.cleared(canvas.width, canvas.height);
    const more = tiles.draw(on, lens, size, points), wanted = this.floor(now, standing);
    if (this.at) { this.marks.outlined(this.at, points); }
    // Once they stand and the view has come to them, it is the hand's again.
    if (lens.follow && !acting && !moved) { lens.follow = undefined; }
    this.last = more || moved || lives || wanted || lens.moving || lens.follow ? now : 0;
    if (this.last) { this.wake(); }
  }
  // All that is on the floor, with what the layers lay under, among and over it. Whether another frame is wanted.
  private floor(now: number, standing: ArenaStanding): boolean {
    const { layers, lens, still, page: { on, points, size } } = this, { play } = standing;
    const who = standing.who(points, size), loose = standing.loose(points, size), { bearing: { at, facing, swing } } = play;
    const sight: LayerSight = { view: lens, points, seconds: still ? ArenaLayers.still : now / 1000, still, size,
      arena: play.arena, who, clear: this.clear.bind(this) };
    layers.each(on, l => l.see?.(sight));
    for (const hole of play.rats.holes) { ArenaRatFigure.hole(on, lens.view(hole).map(n => n * points) as [number, number], lens.scale * points); }
    for (const one of loose) { one.shade(on); }
    layers.each(on, l => l.under?.(on, sight));
    const { goal } = play.walk;
    if (goal) { this.marks.ring(goal, points, { wide: 0.3 }); }
    if (swing) { this.marks.swept(at, points, { facing, swing }); }
    for (const one of [...who, ...loose].sort((a, b) => a.at[1] - b.at[1])) {
      if (!('id' in one)) { this.lays(one); continue; }
      layers.each(on, l => l.behind?.(on, sight, one));
      this.figure(one, sight);
    }
    layers.each(on, l => l.over?.(on, sight));
    return layers.moving;
  }
  // What stands tall between something and the eye.
  private before([x, y]: Point, [l, t, r, b]: readonly [number, number, number, number]): Pointed[] {
    const box = [x - l, y - t, x + r, y + b] as const;
    return this.tall.filter(({ thing: { at }, within }) => at[1] + at[3] / 2 > y && ArenaView.meets(within, box))
      .map(({ thing }) => thing);
  }
  // Something loose, hidden by what stands before it.
  private lays(one: Laid): void {
    const { on, points } = this.page, by = one.wide + 0.1, before = this.before(one.at, [by, 1.2, by, by]);
    if (!before.length) { one.draw(on); return; }
    on.save();
    for (const p of before) { this.marks.off(p, points); }
    one.draw(on);
    on.restore();
  }
  private clear(on: CanvasRenderingContext2D, [x, y]: Point, reach: number): void {
    const box = [x - reach, y - reach, x + reach, y + reach] as const;
    for (const { thing, within } of this.tall) { if (ArenaView.meets(within, box)) { this.marks.off(thing, this.page.points); } }
  }
  // Somebody in their ring, hidden by whatever tall thing stands between them and the eye, through which the ring is
  // seen faintly.
  private figure(one: Stood, sight: LayerSight): void {
    const { at, put, unit, draw, tall, wide, id } = one, { page: { on, points }, marks, layers } = this;
    const before = this.before(at, [wide + 0.3, tall, wide + 0.4, 0.5]), walker = id === 'walker';
    on.save();
    for (const p of before) { marks.off(p, points); }
    if (walker && !layers.shades) { ArenaFigure.shadow(on, put, unit); }
    if (walker) { marks.ring(at, points); }
    if (!layers.each(on, l => l.figure?.(on, sight, one))) { draw(on, put, unit); }
    on.restore();
    for (const p of walker ? before : []) {
      on.save();
      marks.only(p, points);
      marks.ring(at, points, { faint: 0.6 });
      on.restore();
    }
  }
  private static meets([left, top, right, bottom]: Within, [l, t, r, b]: Within): boolean {
    return left < r && right > l && top < b && bottom > t;
  }
}
