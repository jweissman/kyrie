import type { ArenaLens } from '../arena-lens';
import type { Frame } from '../arena-painter';
import type { HallFloor } from './hall-floor';
import type { HallPlay } from './hall-play';
import { HallReel } from './hall-reel';
import type { HallScene } from './hall-scene';
import type { Film } from './hall-told';

// How the page is while they are shown, and whoever draws the hall: what it paints is then on its canvas.
interface Shown { points: number; seconds: number; lit: boolean; still: boolean; floor: HallFloor;
  paints(frame: Frame): HTMLCanvasElement | undefined }

// The moving pictures of a level (HallReel), drawn by whoever draws the hall, and with its floor and its lights, while
// the hall itself stands still: one after another on the one canvas, where each is kept as it is drawn. Once all of
// them are, nothing more is drawn. What was last seen of the hall lies over that canvas meanwhile (held).
export class HallReels {
  // For how long they are drawn in a frame, in milliseconds: the last of them is begun before that is over. From how
  // long a picture the page is slow: then more are drawn in a frame, as nobody goes anywhere meanwhile, and each film
  // is a short one. How many pictures each that goes has before it; and the longest time that goes by at once.
  private static readonly is = { long: 9, slow: 5, most: 40, ahead: 4, gap: 200 } as const;
  // Kept from one level to the next: a play has much that it makes once.
  private readonly reels: HallReel[] = [];
  private readonly shown = new Set<HallReel>();
  // Which of them is pointed at.
  private chosen = 0;
  // How long the quickest picture took, in milliseconds.
  private took = Infinity;
  private seconds = 0;
  private last = -Infinity;
  readonly held = document.createElement('canvas');
  constructor(private readonly hall: HallPlay, private readonly lens: ArenaLens,
    private readonly scene: HallScene) {}
  get on(): boolean { return this.shown.size > 0; }
  get weighs(): number { return this.reels.reduce((all, reel) => all + reel.weighs, 0); }
  // The place of the one that is of no card: of a thing, on the page of their things, which may lie over a level.
  static readonly thing = 9;
  // The canvas that a film is seen on, which is the one for its place among them.
  shows(film: Film, n: number, still: boolean): HTMLCanvasElement {
    const reel = this.reels[n] ??= new HallReel(this.hall);
    reel.shows(film, still);
    this.shown.add(reel);
    return reel.canvas;
  }
  // The one that is pointed at never waits for another.
  first(n: number): void { this.chosen = n; }
  // The hall as it has just been drawn, to lie over the canvas that it was drawn on.
  holds(from: HTMLCanvasElement): void {
    Object.assign(this.held, { width: from.width, height: from.height });
    this.held.getContext('2d', { alpha: false })!.drawImage(from, 0, 0);
    from.after(this.held);
  }
  // The films of a level are done with; or that of a thing is, and no other.
  away(): void { for (const n of this.reels.keys()) { if (n !== HallReels.thing) { this.drops(n); } } }
  drops(n: number): void {
    const reel = this.reels[n];
    if (!reel || !this.shown.delete(reel)) { return; }
    reel.drops();
    if (this.chosen === n) { this.chosen = 0; }
  }
  // The hall is drawn again.
  lets(): void { if (this.held.isConnected) { this.held.remove(); } }
  private get slow(): boolean { return this.took < Infinity && this.took > HallReels.is.slow; }
  // They go on by what there is of them, and a little more of them is drawn.
  draws(how: Shown): void {
    const since = performance.now(), { long, most, gap } = HallReels.is, ms = Math.min(gap, since - this.last);
    this.last = since;
    this.seconds = Math.max(this.seconds, how.seconds);
    for (let next = this.next(); next && this.draw(next, how); next = this.next()) {
      if (performance.now() - since > (this.slow ? most : long)) { break; }
    }
    for (const reel of this.shown) { reel.plays(ms); }
    this.scene.play = this.hall;
  }
  // Which of them is drawn next: any that has no picture yet, so that none is black while another goes; then whichever
  // is pointed at, until it is well ahead of what is seen of it; then any that would have
  // to wait; and then one after another, until each is whole.
  private next(): HallReel | undefined {
    const { ahead } = HallReels.is, chosen = this.reels[this.chosen];
    const all = [...this.shown].filter(reel => !reel.done)
      .sort((a, b) => Number(b === chosen) - Number(a === chosen));
    return all.find(reel => !reel.begun) ?? all.find(reel => reel === chosen && reel.ahead < ahead)
      ?? all.find(reel => reel.goes && reel.ahead < ahead) ?? all[0];
  }
  // Whether there was anywhere to draw it.
  private draw(reel: HallReel, { points, lit, still, floor, paints }: Shown): boolean {
    const { lens, scene } = this, since = performance.now(), next = reel.next(points, this.slow);
    if (!next) { return false; }
    const { size, dots: canvas } = next, was = lens.points;
    Object.assign(scene, { play: reel.play, floor });
    lens.points = next.points;
    lens.given(size, lens.whole(next.scale));
    Object.assign(lens, { at: [...reel.at], resting: true });
    this.seconds += reel.every;
    const from = paints({ ...scene.frame({ size, canvas, points: next.points, seconds: this.seconds, still, lit,
      small: true }), part: true });
    lens.points = was;
    if (from) { reel.keeps(from); }
    this.took = Math.min(this.took, performance.now() - since);
    return !!from;
  }
}
