import type { Point, Pointed } from 'kyr-cartographer';
import { ArenaAside, type Shown } from './arena-aside';
import { ArenaBelow } from './arena-below';
import { ArenaCanvas } from './arena-canvas';
import { ArenaFrames } from './arena-frames';
import { ArenaLens } from './arena-lens';
import { ArenaOpened } from './arena-opened';
import { ArenaOutline } from './arena-outline';
import { ArenaOver } from './arena-over';
import type { ArenaPainter, Frame } from './arena-painter';
import { ArenaPainters } from './arena-painters';
import type { ArenaPlay } from './arena-play';
import { ArenaRests } from './arena-rests';
import { ArenaSpared } from './arena-spared';
import { ArenaStanding } from './arena-standing';
import { ArenaTiles } from './arena-tiles';

// An arena on the page. What is to be seen of it in each frame is told to its painter in plain values. It is drawn only
// while something of it changes.
export class ArenaView {
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly lens = new ArenaLens(this.still);
  private readonly page: ArenaCanvas;
  private readonly outline: ArenaOutline;
  private readonly painters: ArenaPainters;
  readonly frames: ArenaFrames;
  private shown?: Shown;
  private at?: Pointed;
  // Where it is pointed, in squares, beneath whatever hangs over it.
  private peeked?: Point;
  // The sizes its picture is kept at.
  private units: readonly number[] = [Infinity];
  private frame = 0;
  // Whether a picture may yet be handed to the painter in this frame.
  private room = true;
  private readonly rests = new ArenaRests();
  private readonly spared = new ArenaSpared();
  private last = 0;
  // How many times its own size the picture is drawn at the nearest, and does not yet look soft.
  private static readonly enlarged = 1.6;
  // How many bytes of picture are held at the most: less on a phone, which has less to give.
  private readonly small = matchMedia('(pointer: coarse)').matches;
  private get ceiling(): number { return (this.small ? 48 : 96) * 2 ** 20; }
  private readonly aside = new ArenaAside({ made: this.made.bind(this), next: this.next.bind(this),
    still: this.resting.bind(this),
    told: this.toldAside.bind(this) });
  // moved: told on every frame in which the view, or anything there, moves. painters: whoever draws it, and who does if
  // they cannot.
  constructor(readonly box: HTMLElement, private readonly moved: () => void,
    painters: readonly (() => ArenaPainter)[]) {
    this.page = new ArenaCanvas(box, this.sized.bind(this));
    this.outline = new ArenaOutline(box, this.lens);
    this.frames = new ArenaFrames(box);
    this.painters = new ArenaPainters(painters, by => { box.prepend(by.canvas); });
  }
  private sized(): void {
    this.sharpened();
    this.lens.fit(this.page.size);
    // With nothing to show there is no frame to size it in.
    if (!this.shown) { ArenaCanvas.sized(this.painters.now.canvas, this.page.dots); }
    this.wake();
  }
  // How near one may come: until a point of the picture is so many times its size on the canvas.
  private sharpened(): void {
    const { lens, page, units } = this;
    lens.points = page.points;
    lens.sharpest = Math.floor(units.at(-1)! * ArenaView.enlarged) / page.points;
  }
  // by: of one who comes by a way, what is done once all of it is ready and before any of it is seen, the last place
  // going on till then. It is then seen at once and from as near as they were, and not drawn in from the whole of it.
  async show(play: ArenaPlay, by?: () => Promise<void>): Promise<void> {
    const { arena } = play;
    await this.inTurn(async () => {
      const next = await this.made(play, this.painters.now);
      await by?.();
      this.put(next);
    });
    const near = this.lens.scale;
    [this.at, this.units] = [undefined, arena.picture.units];
    this.page.fit();
    this.sharpened();
    this.lens.of(arena.box, this.page.size);
    if (by) { this.stands(near); } else { this.lens.glide(play.walk.at, this.near, ArenaView.coming); }
    this.wake();
    setTimeout(() => void this.inTurn(async () => this.readied(play)), ArenaView.coming);
  }
  // What the best painter needs is made while the plain one draws, unless the arena has been left since; and not on a
  // phone, which has less to hold it in. spare: it is, in time that nobody waits for.
  private spare = false;
  private async readied(play: ArenaPlay): Promise<void> {
    const { painters, page, aside } = this;
    this.spare = true;
    try {
      await painters.ready({ arena: play.arena, canvas: page.dots }, this.resting.bind(this),
        () => this.unhurried);
      const best = this.small || painters.now.ahead ? undefined : painters.other();
      if (best && this.unhurried && this.shown?.standing.play === play) { await aside.make(play, best); }
    } finally { this.spare = false; }
  }
  // The page's next frame, whether or not it has anything to draw in it.
  private async next(): Promise<void> { await new Promise(done => { requestAnimationFrame(done); }); }
  // Over whoever walks there, at once.
  stands(scale = this.lens.scale): void {
    if (this.shown) { this.lens.stands(this.shown.standing.play.walk.at, scale); }
    this.wake();
  }
  // How evenly it is drawn told of, or no longer.
  measured(): void { this.frames.turned(); this.wake(); }
  // Until whoever walks here has stood for half a second, and the view with them. The card does nothing else while it
  // finishes a program, and the page stands with it for a tenth of a second up to a whole one: nobody feels it who has
  // their hand still, and nobody should who has not (OR-14214).
  private async resting(): Promise<void> {
    do { await new Promise(done => { setTimeout(done, this.unhurried ? 50 : 20); }); }
    while (this.unhurried && performance.now() - this.stirred < 500);
  }
  private get unhurried(): boolean { return this.spare && this.waiting < 2; }
  // When whoever walks here last went anywhere, or the view did.
  private stirred = 0;
  // Every effect put on, or off again, in place: another painter has the floor (ArenaPainters), once all that it needs
  // is ready. Until then the picture goes on as it was.
  turned(): void { void this.inTurn(this.turn.bind(this)); }
  private async turn(): Promise<void> {
    const { painters, shown, aside } = this, by = painters.other(), play = shown?.standing.play;
    // One that fails out of sight fails again as it is asked to draw, and is done without from then on.
    const next = by && play && await aside.taken(play, by).catch(() => undefined);
    painters.turned(by);
    this.spared.again();
    if (next) { this.put(next); }
    this.wake();
  }
  // One arena made ready at a time, and by one painter.
  private turns: Promise<unknown> = Promise.resolve();
  private waiting = 0;
  private async inTurn(work: () => Promise<void>): Promise<void> {
    this.waiting++;
    const done = this.turns.then(work).finally(() => { this.waiting--; });
    this.turns = done.catch(() => undefined);
    return done;
  }
  // Made ready for the painter there is, and then put in the place of what was shown.
  private async set(play: ArenaPlay): Promise<void> { this.put(await this.made(play, this.painters.now)); }
  private async made(play: ArenaPlay, painter: ArenaPainter,
    wait: () => Promise<unknown> = ArenaView.soon): Promise<Shown> {
    const { lens } = this, how = { ceiling: this.ceiling, painter, wait, wake: this.wake.bind(this),
      room: this.roomed.bind(this) };
    const next = { by: painter, tiles: new ArenaTiles(play.arena, how), over: new ArenaOver(play.arena, how),
      below: new ArenaBelow(play.arena, play.person.been(play.arena.below?.arena ?? ''), how),
      standing: new ArenaStanding(play, lens, painter, how.wake), opened: new ArenaOpened(play, how) };
    await Promise.all([next.tiles.ready(), next.over.ready(), next.below.ready(), next.opened.ready(),
      painter.ahead?.({ arena: play.arena, canvas: this.page.dots }, ArenaView.soon, () => false)]);
    return next;
  }
  private static async soon(this: void): Promise<void> { await new Promise(done => { setTimeout(done, 4); }); }
  private put(next: Shown): void {
    const { shown, aside, small } = this;
    // What the best painter shows is kept while the plain one has the same arena again.
    if (shown?.by.ahead && !small && shown.by !== next.by && shown.standing.play === next.standing.play) {
      aside.put(shown);
    } else if (shown) { ArenaAside.let(shown); }
    this.shown = next;
    this.wake();
  }
  // What the time is held at for one who asks for less motion.
  private static readonly still = 7.3;
  // How long it takes to be drawn in from the whole of an arena to whoever stands there, once, on coming in.
  private static readonly coming = 1500;
  // As near as one begins: so many squares across, fewer on a phone.
  private get near(): number { const [wide] = this.page.size; return this.lens.whole(wide / (wide < 600 ? 12 : 24)); }
  // The whole of it seen, or from there whoever walks in it.
  whole(): void {
    const { lens, shown } = this;
    if (lens.scale > lens.least * 1.05) { lens.glide(undefined, lens.least, 500); }
    else if (shown) { lens.glide(shown.standing.play.walk.at, this.near, 500); }
    this.wake();
  }
  // Something outlined, or nothing; and where the hand points, whether or not at anything.
  point(at?: Pointed): void { if (at !== this.at) { this.at = at; this.wake(); } }
  peek(at?: Point): void { if (at !== this.peeked) { this.peeked = at; this.wake(); } }
  // The one picture of this frame, for whichever layer asks first.
  private roomed(): boolean { const { room } = this; this.room = false; return room; }
  // The next frame asked for, if none is.
  wake(): void { this.frame ||= requestAnimationFrame(this.drawn.bind(this)); }
  private drawn(now: number): void {
    const { shown, lens } = this, ms = Math.min(50, this.last ? now - this.last : 16);
    [this.frame, this.room] = [0, true];
    if (!shown) { return; }
    if (this.rests.due(now, performance.now() - now)) { this.wake(); return; }
    const gap = this.last && now - this.last, { now: painter } = this.painters;
    this.spared.drawn(gap, painter.spares ?? 0);
    this.frames.drawn(now, gap, this.drawing.bind(this), painter);
    const { play } = shown.standing, lives = play.moving;
    if (lives) { play.on(ms); }
    const { acting } = play;
    if (lens.follow) { lens.follow = play.bearing.at; }
    const moved = lens.step(ms);
    if (moved || lives) { this.moved(); }
    lens.resting = !moved && !acting && !lens.moving;
    if (!lens.resting) { this.stirred = now; }
    const more = this.painted(now, ms, shown);
    // Once they stand and the view has come to them, it is the hand's again.
    if (lens.follow && !acting && !moved) { lens.follow = undefined; }
    this.last = more || moved || lives || lens.moving || lens.follow ? now : 0;
    this.rests.done(performance.now() - now, !!this.last);
    if (this.last) { this.wake(); }
  }
  private drawing(): string {
    const { dots: [wide, tall] } = this.page;
    return `${wide} by ${tall} points, ${this.painters.now.name}${
      this.painters.alone ? ', no card to be had' : ''}`;
  }
  // Told to the painter; one that fails is done without from then on, and the next has its own pictures made, the arena
  // being seen from where it was. Whether another frame is wanted.
  private painted(now: number, ms: number, shown: Shown): boolean {
    const { frame, more } = this.told(now, ms, shown);
    const { painters } = this, wants = painters.paint(frame);
    this.outline.drawn(painters.now.outlines ? undefined : frame.outlined, frame.canvas, frame.points);
    if (wants !== undefined) { return wants || more; }
    void this.inTurn(async () => this.set(shown.standing.play));
    return true;
  }
  // For whoever is not seen, and has a picture to a frame of their own.
  private toldAside(shown: Shown): { frame: Frame; more: boolean } {
    this.room = true;
    return this.told(performance.now(), 16, shown);
  }
  private told(now: number, ms: number, { tiles, below, over, standing, opened }: Shown): { frame: Frame;
    more: boolean } {
    const { lens, still, page: { points, size, dots }, at: outlined } = this, { play } = standing;
    const { bearing: { facing, swing = 0 } } = play;
    const floor = tiles.laid(lens, size, points), who = standing.who(points, size);
    const open = opened.laid(lens, size, points);
    const [{ at }] = who as [typeof who[number]], { walk: { goal }, arena, rats: { holes } } = play;
    const birds = standing.birds(size, still), { high } = ArenaStanding;
    const above = over.laid({ lens, size, points }, this.peeked ? [at, this.peeked] : [at], ms);
    return { more: floor.more || open.more || above.more, frame: { view: lens, points, size, still, arena, who, holes,
      seconds: still ? ArenaView.still : now / 1000, canvas: dots, outlined,
      spared: this.spared.gone, tiles: [...floor.tiles, ...open.tiles, ...below.laid()], over: above.tiles,
      things: [...who, ...standing.loose(size), ...standing.crystals(size), ...standing.letters(size),
        ...standing.flame(),
        ...birds.filter(b => b.up <= high)]
        .sort((a, b) => a.at[1] - b.at[1]), aloft: birds.filter(b => b.up > high),
      marks: play.flames.marks(play.bearing),
      rings: [{ at, wide: 0.55, through: 0.6 }, ...goal ? [{ at: goal, wide: 0.3 }] : []],
      ...swing && { swing: { at, facing, part: swing } } } };
  }
}
