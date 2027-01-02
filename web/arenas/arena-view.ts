import type { Point, Pointed } from 'kyr-cartographer';
import { ArenaAside, type Shown } from './arena-aside';
import { ArenaBelow } from './arena-below';
import { ArenaCanvas } from './arena-canvas';
import { ArenaFloors } from './arena-floors';
import { ArenaFrames } from './arena-frames';
import { ArenaLean } from './arena-lean';
import { ArenaLens } from './arena-lens';
import { ArenaLevel } from './arena-level';
import { ArenaNext } from './arena-next';
import { ArenaOpened } from './arena-opened';
import { ArenaOutline } from './arena-outline';
import { ArenaOver } from './arena-over';
import type { ArenaPainter, Frame } from './arena-painter';
import { ArenaPainters } from './arena-painters';
import type { ArenaPlay } from './arena-play';
import type { Bound } from './arena-route';
import type { Lending } from './arena-run';
import { ArenaRests } from './arena-rests';
import { ArenaSpared } from './arena-spared';
import { ArenaStanding } from './arena-standing';
import { ArenaPlaced } from './arena-placed';
import { ArenaStoreys } from './arena-storeys';
import { ArenaTurns } from './arena-turns';
import type { Arena } from './arena-types';
import { HallStage } from './hall/hall-stage';

// An arena on the page. What is to be seen of it in each frame is told to its painter in plain values. It is drawn only
// while something of it changes.
export class ArenaView {
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly lens = new ArenaLens(this.still);
  // The floor of what is shown, as that sees it.
  readonly level = new ArenaLevel(this.lens);
  private readonly page: ArenaCanvas;
  private readonly outline: ArenaOutline;
  private readonly painters: ArenaPainters;
  readonly frames: ArenaFrames;
  private shown?: Shown | undefined;
  // What is played here instead, for as long as the page is lent to that.
  private lent?: HallStage | undefined;
  private at?: Pointed;
  // Where it is pointed, in squares, beneath whatever hangs over it.
  private peeked?: Point;
  // The sizes its picture is kept at.
  private units: readonly number[] = [Infinity];
  private frame = 0;
  // Whether a picture may yet be handed to the painter in this frame.
  private room = true;
  private readonly rests = new ArenaRests();
  private readonly turns = new ArenaTurns();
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
  // The arena that is likeliest to be next, made a little in each frame, or as fast as may be once it is asked for.
  private readonly beyond = new ArenaNext(async (play, by) => {
    let shown: Shown | undefined;
    await this.turns.take(async () => { shown = await this.made(play, by, this.spares.bind(this)); });
    return shown;
  });
  private async spares(): Promise<void> { await (this.turns.waiting > 1 ? ArenaView.soon() : this.next()); }
  // They come near to a way that leads to another, which is got ready: not on a phone, which has less to hold it in.
  readies(play: ArenaPlay): void {
    const { small, painters: { now }, effects, shown, lent } = this;
    if (small || lent || !shown || !!now.ahead !== (effects || ArenaView.town(play.arena))) { return; }
    this.beyond.nears(play, now);
  }
  // What a run is lent, for it to make its floor ready by.
  private readonly under = new ArenaLens(this.still);
  get lending(): Lending | undefined {
    const { small, painters: { now: painter }, under: lens, page: { dots } } = this;
    return small || !painter.ahead ? undefined : { painter, lens, dots };
  }
  // moved: told on every frame in which the view, or anything there, moves. painters: whoever draws it, and who does if
  // they cannot. find: any arena by its kind.
  constructor(readonly box: HTMLElement, private readonly moved: () => void,
    painters: readonly (() => ArenaPainter)[], private readonly find: (kind: string) => Arena | undefined) {
    this.page = new ArenaCanvas(box, this.sized.bind(this));
    this.outline = new ArenaOutline(box, this.level);
    this.frames = new ArenaFrames(box);
    this.painters = new ArenaPainters(painters, by => { box.prepend(by.canvas); });
  }
  // Lent to a run, with its canvas and whoever draws on it. What was shown is let go: nothing of it is drawn, ticked or
  // held until the page is taken back and something is shown again.
  async lends(): Promise<HallStage> {
    await this.turns.take(async () => {
      cancelAnimationFrame(this.frame);
      if (this.shown) { this.left(this.shown); }
      this.aside.drop();
      [this.frame, this.last, this.shown, this.at, this.nearing] = [0, 0, undefined, undefined, undefined];
      this.outline.drawn(undefined, this.page.dots, this.page.points);
      return Promise.resolve();
    });
    const { box, page, painters, frames, spared, under: lens } = this;
    return this.lent = new HallStage({ box, page, painters, frames, spared, lens });
  }
  // What was shown, kept by for as long as nothing likelier is made, or let go.
  private left(shown: Shown): void {
    if (this.small || shown.by !== this.painters.now) { ArenaAside.let(shown); } else { this.beyond.put(shown); }
  }
  // Taken back. Lights that were put out there are out here too.
  takes(): void {
    this.lent?.ends();
    this.lent = undefined;
    this.effects &&= !!this.painters.now.ahead;
  }
  private sized(): void {
    if (this.lent) { this.lent.sized(); return; }
    this.sharpened();
    this.lens.fit(this.page.size);
    this.laid = false;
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
    const near = this.lens.nearing, first = !by && !this.shown && !ArenaView.town(arena) && !this.painters.now.ahead;
    await this.turns.take(async () => {
      const next = first ? await this.made(play, this.painters.now)
        : await this.beyond.take(play, this.painters.now) ?? await this.drawnBy(play);
      await by?.();
      this.put(next, !!by);
    });
    [this.at, this.units] = [undefined, arena.picture.units];
    this.page.fit();
    this.sharpened();
    const { floors } = this.shown!;
    this.lens.of(arena.storeyed?.solids?.seen ?? floors.box, this.page.size, arena.storeyed?.up);
    // Whoever set off before there was anything to see is gone with all the same.
    if (!by && play.acting) { this.lens.follow = play.walk.at; }
    this.lifted();
    floors.well.again();
    if (by) { this.stands(near); } else if (first && this.effects) { void this.lit(play); } else { this.nearer(play); }
    this.wake();
    setTimeout(() => void this.turns.take(async () => this.readied(play)), ArenaView.coming);
  }
  private nearer(play: ArenaPlay): void {
    [this.far, this.laid] = [undefined, false];
    this.lens.glide(this.towards(play), this.near, ArenaView.coming, true);
    this.wake();
  }
  // The first arena of the page is seen whole and plain as soon as its floor is there; its lights come up over that,
  // and then whoever stands in it is drawn near (OR-14349). Nobody waits for lights longer than so many milliseconds.
  private static readonly dark = 12000;
  private far?: ArenaPlay | undefined;
  // That first picture is laid once, and stands until the best painter has all that it needs: while a card makes its
  // programs it does nothing else, and whoever walked there meanwhile went by fits and starts for six seconds
  // (OR-14392: over fifty frames of them late, the longest half a second). Whoever holds a key down walks from the
  // first frame there is.
  private laid = false;
  private here(play: ArenaPlay): boolean { return this.shown?.standing.play === play; }
  private async lit(play: ArenaPlay): Promise<void> {
    this.far = play;
    const turned = this.turns.take(async () => {
      // Seen first: the page stands still while a card is had.
      for (let i = 0; i < 2; i++) { await this.next(); }
      if (!this.here(play) || this.painters.now.ahead || !this.painters.other()) { return; }
      await this.turn(true);
    });
    await Promise.race([turned, new Promise(done => { setTimeout(done, ArenaView.dark); })]).catch(() => undefined);
    if (this.here(play) && this.far) { this.nearer(play); }
  }
  // Whether the effects are asked for, as they are from the first but on a phone: whoever walks in the hall is the same
  // lit person who fights under it (OR-14349). A town is drawn by the card with them or without, and is as still as a
  // picture without: five floors and all between them are too much for a plain canvas, and cost a card little.
  private effects = !this.small;
  private static town({ storeyed }: Arena): boolean { return !!storeyed?.masses?.length; }
  // One that is come into, made ready for whoever is to draw it: the card, where there is one and effects are asked for
  // or it is a town; and the plain one otherwise.
  private async drawnBy(play: ArenaPlay): Promise<Shown> {
    const { painters, effects } = this, { now } = painters, best = effects || ArenaView.town(play.arena);
    const other = best !== !!now.ahead ? painters.other() : undefined;
    const next = other && await this.made(play, other).catch(() => undefined);
    if (!next) { return this.made(play, now); }
    painters.turned(other);
    return next;
  }
  // The storey at the other end of the stair they are on, made ready as they go: whether it is.
  private nearing?: undefined | { play: ArenaPlay; by: ArenaPainter; shown?: Shown };
  nears(play: ArenaPlay): boolean {
    const { nearing, painters: { now: by } } = this;
    if (nearing?.play === play && nearing.by === by) { return !!nearing.shown; }
    this.nearing = { play, by };
    void this.turns.take(async () => {
      const shown = await this.made(play, by), { nearing: now } = this;
      if (now?.play === play && now.by === by) { now.shown = shown; } else { ArenaAside.let(shown); }
    });
    return false;
  }
  // They are on that one now, and were on the other. All is where it was on the page, and nothing of it is seen.
  onto(): void {
    const { shown } = this.nearing!;
    [this.nearing, this.at, this.peeked] = [undefined, undefined, undefined];
    this.units = shown!.standing.play.arena.picture.units;
    this.sharpened();
    this.put(shown!);
    this.lifted();
  }
  // The lens, and the floor that is seen through it, as high as whoever plays is.
  private lifted(): void {
    const { lens, level, page: { size }, shown } = this;
    if (!shown) { return; }
    const { play } = shown.standing, lift = play.stairs.lift(play.bearing.at);
    lens.lifts((play.arena.storeyed?.up ?? 0) + lift);
    level.at(lift, size, play.stairs.ground);
  }
  // What the best painter needs is made while the plain one draws, unless the arena has been left since; and not on a
  // phone, which has less to hold it in. spare: it is, in time that nobody waits for.
  private spare = false;
  private async readied(play: ArenaPlay): Promise<void> {
    const { painters, page, aside } = this;
    this.spare = true;
    try {
      await painters.ready({ arena: play.arena, canvas: page.dots, waited: !this.waits }, this.resting.bind(this),
        () => this.unhurried);
      const best = this.small || painters.now.ahead ? undefined : painters.other();
      if (best && this.unhurried && this.shown?.standing.play === play) { await aside.make(play, best); }
    } finally { this.spare = false; }
  }
  // The page's next frame, whether or not it has anything to draw in it.
  private async next(): Promise<void> { await new Promise(done => { requestAnimationFrame(done); }); }
  // Over whoever walks there, at once.
  stands(scale = this.lens.scale): void {
    const { shown, lens } = this;
    if (shown) {
      this.lifted();
      lens.stands(this.towards(shown.standing.play), scale);
      shown.floors.well.again();
    }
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
  private get unhurried(): boolean { return this.spare && this.turns.waiting < 2; }
  // When whoever walks here last went anywhere, or the view did.
  private stirred = 0;
  // Every effect put on, or off again, in place: another painter has the floor (ArenaPainters), once all that it needs
  // is ready. Until then the picture goes on as it was.
  turned(): void {
    const { shown, painters } = this;
    this.effects = !this.effects;
    if (shown && ArenaView.town(shown.standing.play.arena) && painters.now.ahead) { this.wake(); return; }
    void this.turns.take(this.turn.bind(this));
  }
  // softly: what was there is seen to go.
  private async turn(softly = false): Promise<void> {
    const { painters, shown, aside } = this, by = painters.other(), play = shown?.standing.play;
    // One that fails out of sight fails again as it is asked to draw, and is done without from then on.
    const next = by && play && await aside.taken(play, by).catch(() => undefined);
    if (softly && next && !this.still) { ArenaCanvas.fades(painters.now.canvas, this.box); }
    painters.turned(by);
    this.spared.again();
    if (next) { this.put(next); }
    this.wake();
  }
  // Made ready for the painter there is, and then put in the place of what was shown.
  private async set(play: ArenaPlay): Promise<void> { this.put(await this.made(play, this.painters.now)); }
  private async made(play: ArenaPlay, painter: ArenaPainter,
    wait: () => Promise<unknown> = ArenaView.soon): Promise<Shown> {
    const how = { ceiling: this.ceiling, painter, wait, wake: this.wake.bind(this),
      room: this.roomed.bind(this) };
    // Another storey of the same building goes on with the pictures that there are.
    const had = this.shown?.floors, goes = !!had?.has(play.arena, painter);
    const floors = goes ? had! : new ArenaFloors(play.arena, this.find, how);
    const storeys = ArenaStoreys.of(play.arena, floors);
    const next = { by: painter, floors, ...storeys && { storeys },
      over: new ArenaOver(storeys ? { ...play.arena, overhead: [] } : play.arena, how),
      below: new ArenaBelow(play.arena, play.person.been(play.arena.below?.arena ?? ''), how),
      standing: new ArenaStanding(play, this.level, painter, how.wake), opened: new ArenaOpened(play, how) };
    await Promise.all([next.floors.ready(), next.over.ready(), next.below.ready(), next.opened.ready(),
      painter.ahead?.({ arena: play.arena, canvas: this.page.dots, waited: !this.waits },
        ArenaView.soon, () => this.far === play)]);
    return next;
  }
  private static async soon(this: void): Promise<void> { await new Promise(done => { setTimeout(done, 4); }); }
  // by: it is come to by a way, which may be gone back by.
  private put(next: Shown, by = false): void {
    const { shown, aside, small } = this;
    // What the best painter shows is kept while the plain one has the same arena again.
    if (shown?.by.ahead && !small && shown.by !== next.by && shown.standing.play === next.standing.play) {
      aside.put(shown);
    } else if (shown && by) { this.left(shown); } else if (shown) { ArenaAside.let(shown); }
    // Whoever comes in is taken to walk: nobody has rested there yet (resting).
    [this.shown, this.laid, this.stirred] = [next, false, performance.now()];
    this.wake();
  }
  // What the time is held at for one who asks for less motion.
  private static readonly still = 7.3;
  // How long it takes to be drawn in from the whole of an arena to whoever stands there, once, on coming in.
  private static readonly coming = 1500;
  // As near as one begins: so many squares across, fewer on a phone.
  private get near(): number {
    const [wide] = this.page.size, across = this.shown?.standing.play.arena.storeyed?.solids?.across ?? 24;
    return this.lens.whole(wide / (wide < 600 ? across / 2 : across));
  }
  // Gone over to where whoever plays is now, who has not walked there.
  over(play: ArenaPlay): void { this.lens.glide(this.towards(play), this.lens.going, 260, true); this.wake(); }
  // What the view is over when whoever plays is at a place.
  private readonly lean = new ArenaLean();
  private towards({ arena: { kind, storeyed }, walk }: ArenaPlay, [x, y]: Point = walk.at, ms = 0): Point {
    const { page: { size }, lens } = this;
    return [x, y - this.lean.at(kind, storeyed?.solids?.ahead ?? 0, size[1] / lens.going, ms)];
  }
  // The whole of it seen, or from there whoever walks in it.
  whole(): void {
    const { lens, shown } = this;
    if (lens.scale > lens.least * 1.05) { lens.glide(undefined, lens.least, 500); }
    else if (shown) { lens.glide(this.towards(shown.standing.play), this.near, 500); }
    this.wake();
  }
  // Something outlined, or nothing; and where the hand points, whether or not at anything.
  point(at?: Pointed): void { if (at !== this.at) { this.at = at; this.wake(); } }
  peek(at?: Point): void { if (at !== this.peeked) { this.peeked = at; this.wake(); } }
  // The other storey that is pointed at, and where on it, if one is.
  storey(point: Point): Bound | undefined {
    const { shown, lens, page: { size } } = this;
    if (!shown?.storeys) { return undefined; }
    const { stairs, walk, arena: { storeyed } } = shown.standing.play;
    return shown.storeys.pressed({ lens, size }, point, storeyed!.up + stairs.lift(walk.at));
  }
  // The one picture of this frame, for whichever layer asks first.
  private roomed(): boolean { const { room } = this; this.room = false; return room; }
  // The next frame as a picture of its own, for a page that tells something over it (ArenaLife). Taken as it is drawn:
  // a card keeps nothing of a frame after.
  private asked?: ((picture: Blob) => void) | undefined;
  pictured(asked: (picture: Blob) => void): void { this.asked = asked; this.wake(); }
  private pictures(): void {
    const { asked } = this;
    this.asked = undefined;
    if (asked) { this.painters.now.canvas.toBlob(made => { if (made) { asked(made); } }, 'image/jpeg', 0.9); }
  }
  // Nobody sees it yet: it is made ready, and not a frame of it is drawn.
  waits = false;
  begins(): void { this.waits = false; this.wake(); }
  // The next frame asked for, if none is.
  wake(): void { if (!this.waits && !this.laid) { this.frame ||= requestAnimationFrame(this.drawn.bind(this)); } }
  private drawn(now: number): void {
    const { shown, lens } = this, ms = Math.min(50, this.last ? now - this.last : 16);
    [this.frame, this.room] = [0, true];
    if (!shown) { return; }
    if (this.rests.due(now, performance.now() - now)) { this.wake(); return; }
    const gap = this.last && now - this.last, { now: painter } = this.painters;
    this.spared.drawn(gap, painter.spares ?? 0);
    this.frames.drawn(now, gap, this.drawing.bind(this), painter);
    if (this.far === shown.standing.play && !painter.ahead) { this.lays(now, shown); return; }
    const { play } = shown.standing, lives = play.moving;
    if (lives) { play.on(ms); }
    this.lifted();
    const { acting } = play;
    if (lens.follow) { lens.follow = this.towards(play, play.bearing.at, ms); }
    const moved = lens.step(ms);
    if (moved || lives) { this.moved(); }
    if (this.far && lens.follow) { this.nearer(this.far); }
    lens.resting = !moved && !acting && !lens.moving;
    if (!lens.resting) { this.stirred = now; }
    // By a stair, they may be on another storey since.
    const more = this.painted(now, ms, this.shown ?? shown);
    this.pictures();
    // Once they stand and the view has come to them, it is the hand's again.
    if (lens.follow && !acting && !moved) { lens.follow = undefined; }
    this.last = more || moved || lives || lens.moving || lens.follow ? now : 0;
    this.rests.done(performance.now() - now, !!this.last);
    if (this.last) { this.wake(); }
  }
  private lays(now: number, shown: Shown): void {
    this.painters.paint(this.told(now, 0, shown).frame);
    [this.laid, this.last] = [true, 0];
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
    this.outline.drawn(ArenaOutline.of(frame, painters.now), frame.canvas, frame.points);
    if (wants !== undefined) { return wants || more; }
    void this.turns.take(async () => this.set(shown.standing.play));
    return true;
  }
  // For whoever is not seen, and has a picture to a frame of their own.
  private toldAside(shown: Shown): { frame: Frame; more: boolean } {
    this.room = true;
    return this.told(performance.now(), 16, shown);
  }
  private told(now: number, ms: number, { floors, storeys, below, over, standing, opened }: Shown): { frame: Frame;
    more: boolean } {
    const { lens, level, page: { points, size, dots }, at: outlined } = this, { play } = standing;
    const quiet = !this.effects && ArenaView.town(play.arena), still = this.still || quiet;
    const { bearing: { facing, swing = 0 } } = play, who = standing.who(points, size);
    const floor = storeys ? undefined : floors.of(play.arena).laid(level, size, points);
    const open = opened.laid(level, size, points), laid = [...open.tiles, ...below.laid()];
    const [{ at, row = at[1] }] = who as [typeof who[number]], { walk: { goal }, arena, rats: { holes } } = play;
    const on = level.on(play.treads.seen(at)), wide = lens.scale / level.scale * 0.55;
    const birds = standing.birds(size, this.still), { high } = ArenaStanding;
    const above = over.laid({ lens: level, size, points }, this.peeked ? [at, this.peeked] : [at], ms);
    const about = ArenaPlaced.laid({ storeys, standing }, { lens, size, points, at }, ms, laid);
    const more = [floor, open, above, about].some(s => s?.more);
    return { more, frame: { ...about.place, ...quiet && { quiet }, view: level.flat, points, size,
      still, arena, who, holes,
      seconds: still ? ArenaView.still : now / 1000, canvas: dots, outlined,
      spared: this.spared.gone, tiles: floor ? [...floor.tiles, ...laid] : [], over: above.tiles,
      things: [...who, ...standing.loose(size), ...standing.crystals(size), ...standing.letters(size),
        ...standing.flame(),
        ...birds.filter(b => b.up <= high)]
        .sort((a, b) => a.at[1] - b.at[1]), aloft: birds.filter(b => b.up > high),
      marks: play.flames.marks({ ...play.bearing, at: on }),
      rings: [...play.treads.clear(at, wide) ? [{ at: on, row, wide, through: 0.6 }] : [],
        ...goal ? [{ at: goal, wide: 0.3 }] : []],
      ...swing && { swing: { at: on, facing, part: swing } } } };
  }
}
