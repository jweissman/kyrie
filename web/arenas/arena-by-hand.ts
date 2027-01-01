import type { Stood } from './arena-painter';
import { ArenaShelves, type Laid } from './arena-shelves';

// Whoever walks an arena, and a few beside them, drawn by hand on one sheet in the page's own memory and laid from
// there on the canvas that is seen. A step has shapes of its own in every frame, and the browser keeps what it makes of
// each on the card: after eight seconds' walk the page stood for a second and a half as they were all let go
// (OR-14214). Where there are more than a few they are all drawn on that canvas itself: each takes the page longer so,
// and where some were laid and a hundred drawn, two frames in three were late.
export class ArenaByHand {
  private readonly on = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  private static readonly few = 4;
  // For how many frames a crowd is one still, once there are few: somebody may come and go at the edge of the view.
  private static readonly lasts = 60;
  private crowd = 0;
  private laid = new Map<Stood, Laid>();
  // who: all there are. Before any of them is laid.
  drawn(who: readonly Stood[]): void {
    this.crowd = who.length > ArenaByHand.few ? ArenaByHand.lasts : Math.max(0, this.crowd - 1);
    const { on, on: { canvas } } = this, shelves = new ArenaShelves(this.crowd ? [] : who);
    const { all, wide, tall } = shelves;
    this.laid = new Map(all.map(l => [l.one, l]));
    if (!all.length) { return; }
    // No smaller than it has been, so that it is seldom made.
    if (canvas.width < wide || canvas.height < tall) {
      [canvas.width, canvas.height] = [Math.max(canvas.width, wide), Math.max(canvas.height, tall)];
    }
    on.clearRect(0, 0, wide, tall);
    shelves.drawn(on);
  }
  onto(seen: CanvasRenderingContext2D, one: Stood): void {
    const laid = this.laid.get(one), { put, unit } = one;
    if (!laid) { one.draw(seen, put, unit); return; }
    const { room: { wide, tall, feet }, at: [x, y] } = laid, [left, top] = put.map(Math.floor) as [number, number];
    seen.drawImage(this.on.canvas, x, y, wide, tall, left - feet[0], top - feet[1], wide, tall);
  }
}
