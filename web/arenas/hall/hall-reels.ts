import type { ArenaLens } from '../arena-lens';
import type { Frame } from '../arena-painter';
import type { HallFloor } from './hall-floor';
import type { HallPlay } from './hall-play';
import { HallReel } from './hall-reel';
import { HallScene } from './hall-scene';
import type { Film } from './hall-told';

// How the page is while they are shown, and whoever draws the hall: what it paints is then on its canvas.
interface Shown { points: number; seconds: number; lit: boolean; still: boolean; floor: HallFloor;
  paints(frame: Frame): HTMLCanvasElement | undefined }

// The moving pictures of a level (HallReel), drawn by whoever draws the hall, and with its floor and its lights, while
// the hall itself stands still: one in a frame, each in its turn on the one canvas, and copied to its own.
// What was last seen of the hall lies over that canvas meanwhile (held).
export class HallReels {
  // From how long a frame on it is slow, in milliseconds; and how many it waits at the most between two pictures.
  private static readonly is = { slow: 26, most: 6 } as const;
  private rests = 0;
  private gone = 0;
  // Kept from one level to the next: a play has much that it makes once.
  private readonly reels: HallReel[] = [];
  private shown: HallReel[] = [];
  private scene?: HallScene;
  private turn = 0;
  readonly held = document.createElement('canvas');
  constructor(private readonly hall: HallPlay, private readonly lens: ArenaLens) {}
  get on(): boolean { return this.shown.length > 0; }
  // The canvas that a film is seen on, which is the one for its place among them.
  shows(film: Film, n: number, still: boolean): HTMLCanvasElement {
    const reel = this.reels[n] ??= new HallReel(this.hall, still);
    reel.shows(film);
    if (!this.shown.includes(reel)) { this.shown.push(reel); }
    return reel.canvas;
  }
  // The hall as it has just been drawn, to lie over the canvas that it was drawn on.
  holds(from: HTMLCanvasElement): void {
    Object.assign(this.held, { width: from.width, height: from.height });
    this.held.getContext('2d', { alpha: false })!.drawImage(from, 0, 0);
    from.after(this.held);
  }
  away(): void { this.shown = []; }
  // The hall is drawn again.
  lets(): void { if (this.held.isConnected) { this.held.remove(); } }
  // One more is drawn in the next frame, or a few frames on, where the last was slow to come: the hand on the page goes
  // before any picture.
  draws(ms: number, how: Shown): void {
    const { shown } = this, { slow, most } = HallReels.is;
    for (const reel of shown) { reel.waits(ms); }
    this.rests = ms > slow ? Math.min(most, this.rests + 1) : Math.max(0, this.rests - 0.1);
    if (!shown.length || ++this.gone <= this.rests) { return; }
    this.gone = 0;
    this.draw(shown[this.turn++ % shown.length]!, how);
  }
  private draw(reel: HallReel, { points, seconds, lit, still, floor, paints }: Shown): void {
    const { lens } = this, next = reel.next();
    if (!next) { return; }
    const { size } = next, scene = this.scene ??= new HallScene(reel.play, lens);
    Object.assign(scene, { play: reel.play, floor });
    lens.given(size, lens.whole(next.scale));
    Object.assign(lens, { at: [...reel.at], resting: true });
    const dots = [Math.round(size[0] * points), Math.round(size[1] * points)] as const;
    const canvas = paints({ ...scene.frame({ size, canvas: dots, points, seconds, still, lit }), part: true });
    if (canvas) { reel.copies(canvas, dots); }
  }
}
