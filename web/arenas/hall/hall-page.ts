import type { Point } from 'kyr-cartographer';
import { ArenaCanvas } from '../arena-canvas';
import { ArenaFrames } from '../arena-frames';
import { ArenaLens } from '../arena-lens';
import type { ArenaPainter } from '../arena-painter';
import { ArenaPainters } from '../arena-painters';
import { ArenaPlain } from '../arena-plain';
import { ArenaRests } from '../arena-rests';
import { ArenaSpared } from '../arena-spared';
import { HallCarried } from './hall-carried';
import { HallFalls } from './hall-falls';
import { HallTiles, type HallFloor } from './hall-floor';
import { HallHands } from './hall-hands';
import { HallLights } from './hall-lights';
import { HallPlay } from './hall-play';
import type { Room } from './hall-room';
import { HallRules } from './hall-rules';
import { HallScene } from './hall-scene';
import { HallWords } from './hall-words';

// The plain hall on the page (OR-13983). In every frame the hand is read first, whoever it walks is moved, and the view
// with them, and only then is anything else thought of (OR-14205): they stand always at the middle of it, and the floor
// goes by.
export class HallPage {
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly lens = new ArenaLens(this.still);
  readonly play: HallPlay;
  private readonly page: ArenaCanvas;
  private readonly hands: HallHands;
  private readonly scene: HallScene;
  private readonly painters: ArenaPainters;
  private readonly frames: ArenaFrames;
  private readonly words: HallWords;
  readonly things: HallCarried;
  private readonly rests = new ArenaRests();
  private readonly spared = new ArenaSpared();
  private last = 0;
  // How many points of the page there are to a square, as it is, and as it is going to be.
  private nearer = 0;
  // How many squares are seen across the page at first, and how long it takes to be brought nearer, in milliseconds.
  private static readonly across = 28;
  private static readonly slow = 60;
  // The most squares that are seen across it, however great the hall is.
  private static readonly widest = 64;
  private readonly rules: HallRules;
  // The floor as each painter has it, by its name: a picture handed to one is no use to another.
  private readonly floors = new Map<string, HallFloor>();
  private readonly small = matchMedia('(pointer: coarse)').matches;
  private readonly lights = new HallLights({ ready: this.readies.bind(this), on: this.isLit.bind(this),
    turns: this.turns.bind(this), why: this.why.bind(this) });
  // others: whoever else can draw it, asked for by X; it begins with the plain painter, always (ArenaPainters).
  // leaves: how the page is left.
  constructor(readonly box: HTMLElement, { rules, room, others = [], leaves }: { rules: HallRules; room: Room;
    others?: readonly (() => ArenaPainter)[]; leaves(): void }) {
    this.rules = rules;
    this.page = new ArenaCanvas(box, this.sized.bind(this));
    this.frames = new ArenaFrames(box);
    this.play = new HallPlay(rules, room);
    this.scene = new HallScene(this.play, this.lens);
    this.painters = new ArenaPainters([...others, HallPage.plain], this.taken.bind(this));
    this.hands = new HallHands({ box, square: this.square.bind(this), stands: this.stands.bind(this),
      uses: this.play.uses.bind(this.play), nearer: this.zoomed.bind(this), other: this.other.bind(this),
      tabs: this.tabs.bind(this) });
    this.things = new HallCarried(rules, { stops: this.play.stops.bind(this.play), leaves, sound: this.play.sound });
    this.words = new HallWords({ takes: this.play.takes.bind(this.play), begins: this.begins.bind(this),
      opens: this.opens.bind(this) });
    box.after(this.words.box, this.lights.line);
    this.words.box.hidden = true;
    this.page.fit();
    this.sized();
    requestAnimationFrame(this.drawn.bind(this));
    // A phone is not asked for so much of its own accord.
    if (!this.small) { void this.lights.set(); }
  }
  private static plain(this: void): ArenaPainter { return new ArenaPlain(); }
  private taken({ canvas }: ArenaPainter): void { this.box.prepend(canvas); }
  private static async waits(this: void): Promise<void> { await new Promise(done => { setTimeout(done, 4); }); }
  private floor(by: ArenaPainter): HallFloor {
    const { floors, play: { room: { arena, indoors } }, lens, small } = this;
    const had = floors.get(by.name) ?? HallTiles.of(indoors && arena, lens, by, small);
    floors.set(by.name, had);
    return had;
  }
  // All that is needed before the hall can be drawn with its lights, the floor and the card's part of it side by side;
  // whether there is anybody to draw them. The rest of it comes in as it is made, and the play goes on meanwhile.
  private async readies(): Promise<boolean> {
    const { painters, page, play: { room: { arena } } } = this;
    const by = painters.other();
    await Promise.all([painters.ready({ arena, canvas: page.dots }, HallPage.waits, () => false),
      by && this.floor(by).ready?.()]);
    return !!painters.other();
  }
  private isLit(): boolean { return !!this.painters.now.ahead; }
  private why(): string { return this.painters.why; }
  private turns(): void {
    this.painters.turned();
    this.spared.again();
  }
  private square(view: Point): Point { return this.lens.square(view); }
  private stands(): Point { return this.play.walk.at; }
  // The things of whoever plays, from the floor and over a card, which waits; not once the run is at its end.
  private tabs(): boolean { return this.things.open || !this.play.over; }
  private opens(): boolean { return this.tabs() && this.things.turned(); }
  // Escape leaves no run: it opens their things, where the way out is, and shuts them. Whether there was a run.
  escapes(): boolean { return this.things.holds || this.opens(); }
  private other(key: string): void {
    if (key === 'KeyI' || key === 'Tab') { this.opens(); }
    if (key === 'KeyM') { this.play.sound.turned(); }
    if (this.things.open) { return; }
    if (key === 'KeyF') { this.frames.turned(); }
    if (key === 'KeyX') { void this.lights.turned(); }
    this.words.key(key);
  }
  // Fewer squares on a phone.
  private sized(): void {
    const { lens, page: { size, points } } = this, [wide] = size;
    lens.points = points;
    lens.fit(size);
    this.nearer ||= wide / (wide < 600 ? 13 : HallPage.across);
    this.zoomed(1);
    lens.scale = this.nearer;
    // Over whoever walks from the first, and not from the first frame: a press may come before the hall is lit.
    lens.at = [...this.play.walk.at];
  }
  private zoomed(times: number): void {
    const [wide, tall] = this.page.size, { room: { wide: across, tall: down } } = this.play,
      least = Math.max(wide / Math.min(across, HallPage.widest), tall / down), most = Math.min(wide, tall) / 6;
    this.nearer = this.lens.whole(Math.max(least, Math.min(most, this.nearer * times)));
  }
  // Whether it has been light yet, as it softly comes to be (HallLights.isDark).
  private readonly since = performance.now();
  private seen = false;
  private isOpen(): boolean {
    if (this.seen || this.lights.isDark(performance.now() - this.since)) { return this.seen; }
    this.words.box.hidden = false;
    if (!this.still) { this.box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'ease-out' }); }
    return this.seen = true;
  }
  private drawn(now: number): void {
    requestAnimationFrame(this.drawn.bind(this));
    if (!this.isOpen()) { return; }
    if (this.rests.due(now, performance.now() - now)) { return; }
    const gap = this.last && now - this.last, ms = Math.min(50, gap || 16);
    this.last = now;
    this.spared.drawn(gap, this.painters.now.spares ?? 0);
    this.play.on(ms, this.hands.read(now));
    this.looks(ms);
    const { page: { size, points, dots } } = this;
    this.scene.floor = this.floor(this.painters.now);
    if (this.painters.paint(this.scene.frame({ size, points, canvas: dots, seconds: now / 1000,
      still: this.still, spared: this.spared.gone, lit: this.isLit() })) === undefined) { this.lights.failed(); }
    this.frames.drawn(now, gap, () => `${dots.join(' by ')} points, ${this.painters.now.name}`, this.painters.now);
    this.says();
    this.rests.done(performance.now() - now, true);
  }
  // Over whoever walks, to the whole point of the screen, so that neither they nor the floor tremble.
  private looks(ms: number): void {
    const { lens, nearer, play: { walk: { at } } } = this, part = this.still ? 1 : 1 - Math.exp(-ms / HallPage.slow);
    lens.scale = Math.abs(lens.scale / nearer - 1) < 0.002 ? nearer : lens.scale + (nearer - lens.scale) * part;
    lens.resting = lens.scale === nearer;
    const unit = lens.scale * lens.points;
    const [shakes, pushes] = [HallFalls.shakes(this.play.rats.all, at, this.still), this.play.feel.pushes(this.still)];
    const [aside, down] = [shakes[0] + pushes[0], shakes[1] + pushes[1]];
    lens.at = [Math.round(at[0] * unit + aside) / unit, Math.round(at[1] * unit + down) / unit];
    // What is seen, told only once the view is at rest, and not on every frame of its coming nearer.
    const [wide, tall] = this.page.size;
    if (lens.resting) { this.play.shows([Math.floor(wide / 2 / nearer), Math.floor(tall / 2 / nearer)]); }
  }
  private begins(): void { this.play.opens(HallRules.key()); }
  private says(): void {
    const { rules: { none, you }, play } = this, { offers, taken, had, finds, over, learned } = play;
    const { done: { fell }, hurts: { edge } } = play;
    this.words.says({ none, you, offers, taken, had, finds: finds?.says, over, fell, edge,
      asks: { walk: learned.walked < 1, fan: !learned.fan && (you?.ready ?? 0) >= 1,
        things: !this.things.known && !!you?.things } });
  }
}
