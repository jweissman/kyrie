import type { Point } from 'kyr-cartographer';
import { HallClock } from '../../../src/survival/hall-clock';
import { ArenaCanvas } from '../arena-canvas';
import { HallFilmed } from './hall-filmed';
import { HallPlay } from './hall-play';
import type { Film } from './hall-told';

// One moving picture of something that can be chosen (DR-725), in small: the hall's own play of a film in place of a
// run, on a canvas of its own that it is copied to. It begins again when it is over.
export class HallReel {
  // The longest step it takes at once; and which moment of it is shown to one who asks for less motion, in
  // milliseconds.
  private static readonly is = { step: 40, still: 1400 } as const;
  readonly canvas = document.createElement('canvas');
  readonly play: HallPlay;
  private readonly filmed: HallFilmed;
  private across = 1;
  // How many milliseconds have gone by since it was last drawn; and whether it has been.
  private due = 0;
  private drawn = false;
  constructor(hall: HallPlay, private readonly still: boolean) {
    this.filmed = new HallFilmed(hall.calling);
    this.play = new HallPlay(this.filmed, hall.room, hall);
  }
  shows({ across, all }: Film): void {
    [this.across, this.filmed.all, this.drawn, this.due] = [across, all, false, 0];
    this.play.opens('');
    this.play.walk.at = [...all[0]!.at];
  }
  waits(ms: number): void { this.due += ms; }
  // As it is now: its size, and how many of its points there are to a square. Nothing, where there is nothing to draw.
  next(): { size: [number, number]; scale: number } | undefined {
    const { canvas: { clientWidth: wide, clientHeight: tall }, filmed, play, due, still } = this;
    if (!filmed.all.length || !wide || (still && this.drawn)) { return undefined; }
    for (let left = still ? HallReel.is.still : due; left > 0; left -= HallReel.is.step) {
      this.steps(Math.min(left, HallReel.is.step));
    }
    [this.due, this.drawn] = [0, true];
    if (filmed.over) { play.opens(''); play.walk.at = [...filmed.all[0]!.at]; }
    return { size: [wide, tall], scale: wide / this.across };
  }
  private steps(ms: number): void {
    const { filmed, filmed: { heading }, play } = this, went = heading && Math.hypot(...heading) * HallClock.ticks;
    // No faster than they go in the film.
    if (filmed.you && went) { filmed.you = { ...filmed.you, pace: went }; }
    play.on(ms, { asked: [], ...heading && { heading } });
  }
  // What was drawn on the lower left of another canvas, which may be larger.
  copies(from: HTMLCanvasElement, [wide, tall]: readonly [number, number]): void {
    ArenaCanvas.sized(this.canvas, [wide, tall]);
    const on = this.canvas.getContext('2d', { alpha: false })!;
    on.drawImage(from, 0, from.height - tall, wide, tall, 0, 0, wide, tall);
  }
  get at(): Point { return this.play.walk.at; }
}
