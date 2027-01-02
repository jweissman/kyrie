import type { Point } from 'kyr-cartographer';
import { ArenaEye } from '../arena-eye';
import type { ArenaLeads } from '../arena-leads';
import type { ArenaPainter, Frame } from '../arena-painter';
import { HallCarried } from './hall-carried';
import { HallHigh } from './hall-high';
import { HallFalls } from './hall-falls';
import { HallTiles, type HallFloor } from './hall-floor';
import { HallHands } from './hall-hands';
import { HallLevel } from './hall-level';
import { HallLights } from './hall-lights';
import { HallOpens } from './hall-opens';
import { HallPlay } from './hall-play';
import type { Room } from './hall-room';
import { HallReels } from './hall-reels';
import { HallRules } from './hall-rules';
import { HallScene } from './hall-scene';
import type { HallStage, OnStage } from './hall-stage';
import { HallWords } from './hall-words';

// The plain hall on the page (OR-13983). In every frame the hand is read first, whoever it walks is moved, and the view
// with them, and only then is anything else thought of (OR-14205): they stand always at the middle of it, and the floor
// goes by. What it is drawn on is its stage's (HallStage).
// leaves: how it is left. near: how many points of the page there are to a square at first, where that is known. leads:
// the ways out of it that are walked on to, each of which leaves it too.
// floor: that, as a painter has it, where it was made while they came near.
export interface Floored { by: string; floor: HallFloor }
interface Given { rules: HallRules; room: Room; leaves(): void; near?: number; leads?: ArenaLeads;
  floor?: Floored | undefined }
export class HallPage implements OnStage {
  private readonly still: boolean;
  readonly lens: HallStage['lens'];
  readonly play: HallPlay;
  private readonly box: HTMLElement;
  private readonly page: HallStage['page'];
  private readonly hands: HallHands;
  private readonly scene: HallScene;
  private readonly painters: HallStage['painters'];
  private readonly frames: HallStage['frames'];
  private readonly reels: HallReels;
  private readonly words: HallWords;
  readonly things: HallCarried;
  private readonly spared: HallStage['spared'];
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
  // When all there is to see of it at first can be drawn.
  readonly ready: Promise<unknown>;
  constructor(private readonly stage: HallStage, private readonly given: Given) {
    const { box } = stage, { rules, room, leaves, near = 0 } = given;
    this.nearer = near;
    this.begun = false;
    this.rules = rules;
    if (given.floor) { this.floors.set(given.floor.by, given.floor.floor); }
    [this.still, this.lens, this.page] = [stage.still, stage.lens, stage.page];
    [this.painters, this.frames, this.spared] = [stage.painters, stage.frames, stage.spared];
    // Come to by a way it has that way's own dark, and none besides (DR-744).
    this.opening = given.leads ? undefined : new HallOpens(box);
    this.box = box;
    this.play = new HallPlay(rules, room, undefined, this.still);
    this.scene = new HallScene(this.play, this.lens);
    this.hands = new HallHands({ box, square: this.square.bind(this), stands: this.stands.bind(this),
      uses: this.play.uses.bind(this.play), nearer: this.zoomed.bind(this), other: this.other.bind(this),
      tabs: this.tabs.bind(this) });
    const reels = this.reels = new HallReels(this.play, this.lens, this.scene);
    this.things = new HallCarried(rules, { stops: this.play.stops.bind(this.play), leaves, sound: this.play.sound,
      reels });
    const level = this.level = new HallLevel(reels, { takes: this.chosen.bind(this),
      films: rules.films.bind(rules), deaf: this.deaf.bind(this) });
    this.words = new HallWords({ level, takes: this.play.takes.bind(this.play), begins: this.begins.bind(this),
      opens: this.opens.bind(this), ...given.leads && { leaves } });
    rules.filmed = this.filmed.bind(this);
    rules.offered = this.offered.bind(this, level);
    box.after(this.words.box, this.lights.line);
    this.words.box.hidden = true;
    stage.shows(this);
    // A phone is not asked for so much of its own accord.
    this.ready = this.small || this.isLit() ? this.readies() : this.lights.set();
  }
  private readonly level: HallLevel;
  private filmed(said: Parameters<NonNullable<HallRules['filmed']>>[0]): void {
    if ('thing' in said) { this.things.shows(said); } else { this.level.shows(said); }
  }
  private chosen(which: number, into?: number): void { this.words.takes(which, into); }
  // Their things lie over the page of a level, and have the keys.
  private deaf(): boolean { return this.things.open; }
  private offered(level: HallLevel, { level: told, offers }: Parameters<NonNullable<HallRules['offered']>>[0]): void {
    if (this.play.offers) { this.play.offers = offers; }
    level.hears(told);
  }
  private static async waits(this: void): Promise<void> { await new Promise(done => { setTimeout(done, 4); }); }
  private floor(by: ArenaPainter): HallFloor {
    const { floors, play: { room: { arena, indoors, find } }, lens, small } = this;
    const had = floors.get(by.name) ?? HallTiles.of({ arena: indoors && arena, find }, lens, by, small);
    floors.set(by.name, had);
    return had;
  }
  // All that is needed before the hall can be drawn with its lights, the floor and the card's part of it side by side;
  // whether there is anybody to draw them. The rest of it comes in as it is made, and the play goes on meanwhile.
  private async readies(): Promise<boolean> {
    const { painters, page, play: { room: { arena } } } = this;
    const by = this.small || painters.now.ahead ? painters.now : painters.other();
    await Promise.all([painters.ready({ arena, canvas: page.dots, fought: true }, HallPage.waits, () => false),
      this.floor(by ?? painters.now).ready?.()]);
    return !!painters.other();
  }
  private isLit(): boolean { return !!this.painters.now.ahead; }
  private why(): string { return this.painters.why; }
  private turns(): void {
    this.painters.turned();
    this.spared.again();
  }
  private square(view: Point): Point {
    const { lens, page: { size }, play: { walk: { floor }, room: { ground } } } = this;
    if (!ground || floor === undefined) { return lens.square(view); }
    return HallHigh.heights(ground).met(up => ArenaEye.storey(lens, size, up - floor).square(view));
  }
  private stands(): Point { return this.play.walk.at; }
  // The things of whoever plays, from the floor and over a card, which waits; not once the run is at its end.
  private tabs(): boolean { return this.things.open || !this.play.over; }
  private opens(): boolean { return this.tabs() && this.things.turned(); }
  // Escape leaves no run: it opens their things, where the way out is, and shuts them. Whether there was a run.
  escapes(): boolean { return this.things.holds || (!this.things.open && this.level.holds) || this.opens(); }
  private other(key: string): void {
    if (key === 'KeyI' || key === 'Tab') { this.opens(); }
    if (key === 'KeyM') { this.play.sound.turned(); }
    if (this.things.open) { return; }
    if (key === 'KeyF') { this.frames.turned(); }
    if (key === 'KeyX') { void this.lights.turned(); }
    this.words.key(key);
  }
  // Fewer squares on a phone.
  sized(): void {
    const { lens, page: { size, points } } = this, [wide] = size;
    lens.points = points;
    this.nearer ||= wide / (wide < 600 ? 13 : HallPage.across);
    this.zoomed(1);
    lens.given(size, this.nearer);
    // Over whoever walks from the first, and not from the first frame: a press may come before the hall is lit.
    lens.at = this.over();
  }
  // Over whoever walks, but for what is past the edges of a place that is made of solids.
  private over(): [number, number] {
    const { lens, play: { walk: { at }, room: { arena: { storeyed, wide, tall } } } } = this, solids = storeyed?.solids;
    return solids ? lens.over(at, solids.seen ?? [0, 0, wide, tall]) : [at[0], at[1]];
  }
  private zoomed(times: number): void {
    const [wide, tall] = this.page.size, { room: { wide: across, tall: down } } = this.play,
      least = Math.max(wide / Math.min(across, HallPage.widest), tall / down), most = Math.min(wide, tall) / 6;
    this.nearer = this.lens.whole(Math.max(least, Math.min(most, this.nearer * times)));
  }
  // Whether it has been light yet, as it softly comes to be (HallLights.isDark).
  private readonly since = performance.now();
  private seen = false;
  isOpen(): boolean {
    const { arena: { storeyed } } = this.play.room;
    if (this.seen || this.lights.isDark(performance.now() - this.since, !!storeyed?.solids)) { return this.seen; }
    this.words.box.hidden = !!this.opening;
    return this.seen = true;
  }
  // Nothing goes on in the dark of a stair, where nobody sees what comes for them: whoever brought them there says when
  // it is light. On a slow card the run had gone three seconds by then, and they had been bitten.
  begun: boolean;
  private readonly opening: HallOpens | undefined;
  draws(ms: number, now: number): void {
    if (!this.begun && this.opening) {
      const { painters: { now: by }, opening, scene, page: { points } } = this;
      if (opening.fresh) { scene.ahead(by, points); }
      // What nobody sees holds up no frame: a slow card was given four seconds of them, and then stood for nine more.
      const through = by.through?.() ?? true;
      if (opening.on(now, through, this.still)) { [this.begun, this.words.box.hidden] = [true, false]; }
      if (!this.begun && !through) { return; }
    }
    if (this.begun) { this.play.on(ms, this.hands.read(now)); }
    if (this.reels.on) { this.films(ms, now); } else { this.hall(ms, now); }
    this.says();
  }
  private hall(ms: number, now: number): void {
    const { page: { size, points, dots }, lens } = this;
    if (this.reels.held.isConnected) { lens.given(size, this.nearer); }
    this.looks(ms);
    this.scene.floor = this.floor(this.painters.now);
    if (this.painters.paint(this.scene.frame({ size, points, canvas: dots, seconds: now / 1000,
      still: this.still, spared: this.spared.gone, lit: this.isLit() })) === undefined) { this.lights.failed(); }
    this.reels.lets();
    const { given: { leads, leaves }, play: { walk } } = this;
    if (!this.play.still && leads?.at(walk.at, walk.pace < 0.05)) { leaves(); }
  }
  // Over and done with, and nothing of it is left on the page; what it came to, in a line.
  ends(): string {
    const { stage, hands, things, rules, words, lights, floors, play: { done: { fell }, over } } = this;
    for (const one of [stage, things, rules, lights, this.play.sound]) { one.ends(); }
    hands.lets();
    words.box.remove();
    for (const floor of floors.values()) { floor.drop?.(); }
    return rules.you ? HallWords.came(rules.you, fell, !!over && over.by !== 'won') : '';
  }
  // While a level is chosen: the hall as it was left, and the films of what can be had.
  private films(ms: number, now: number): void {
    const { reels, painters, page: { points }, still } = this;
    if (!reels.held.isConnected) { this.hall(ms, now); reels.holds(painters.now.canvas); }
    reels.draws({ points, seconds: now / 1000, lit: this.isLit(), still, floor: this.floor(painters.now),
      paints: this.paints.bind(this) });
  }
  private paints(frame: Frame): HTMLCanvasElement | undefined {
    return this.painters.paint(frame) === undefined ? undefined : this.painters.now.canvas;
  }
  // Over whoever walks, to the whole point of the screen, so that neither they nor the floor tremble.
  private looks(ms: number): void {
    const { lens, nearer, play: { walk: { at } } } = this, part = this.still ? 1 : 1 - Math.exp(-ms / HallPage.slow);
    lens.scale = Math.abs(lens.scale / nearer - 1) < 0.002 ? nearer : lens.scale + (nearer - lens.scale) * part;
    lens.resting = lens.scale === nearer;
    const unit = lens.scale * lens.points, over = this.over();
    const [shakes, pushes] = [HallFalls.shakes(this.play.rats.all, at, this.still), this.play.feel.pushes(this.still)];
    const [aside, down] = [shakes[0] + pushes[0], shakes[1] + pushes[1]];
    lens.at = [Math.round(over[0] * unit + aside) / unit, Math.round(over[1] * unit + down) / unit];
    // What is seen, told only once the view is at rest, and not on every frame of its coming nearer.
    const [wide, tall] = this.page.size;
    if (!lens.resting) { return; }
    // As far as on the side that they are furthest from.
    this.play.shows([Math.floor(wide / 2 / nearer + Math.abs(over[0] - at[0])),
      Math.floor(tall / 2 / nearer + Math.abs(over[1] - at[1]))]);
  }
  private begins(): void { this.play.opens(HallRules.key()); }
  private says(): void {
    const { rules: { none, you }, play } = this, { offers, taken, had, finds, over, learned } = play;
    const { done: { fell }, hurts: { edge } } = play;
    this.words.says({ none, you, offers, taken, had, finds: finds?.says, over, fell, edge,
      asks: { arms: play.calling === 'warrior', walk: learned.walked < 1, fan: !learned.fan && (you?.ready ?? 0) >= 1,
        things: !this.things.known && !!you?.things } });
  }
}
