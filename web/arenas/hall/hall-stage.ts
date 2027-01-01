import { ArenaCanvas } from '../arena-canvas';
import { ArenaFrames } from '../arena-frames';
import { ArenaLens } from '../arena-lens';
import type { ArenaPainter } from '../arena-painter';
import { ArenaPainters } from '../arena-painters';
import { ArenaPlain } from '../arena-plain';
import { ArenaRests } from '../arena-rests';
import { ArenaSpared } from '../arena-spared';

// What is seen on a stage. sized: told as the stage comes to be of another size. isOpen: whether anything of it is to
// be seen yet. draws: its next frame, so many milliseconds after the last.
export interface OnStage { sized(): void; isOpen(): boolean; draws(ms: number, now: number): void }

// What a run is drawn on: a canvas, whoever can draw on it, the lens it is seen through, and one frame after another.
// It knows nothing of the run, and another page that has all of these may lend its own (OR-14349).
export class HallStage {
  readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly lens = new ArenaLens(this.still);
  readonly page: ArenaCanvas;
  readonly painters: ArenaPainters;
  readonly frames: ArenaFrames;
  readonly spared = new ArenaSpared();
  private readonly rests = new ArenaRests();
  private seen?: OnStage;
  private last = 0;
  // others: whoever else can draw on it, asked for by X; it begins with the plain painter, always (ArenaPainters).
  constructor(readonly box: HTMLElement, others: readonly (() => ArenaPainter)[] = []) {
    this.page = new ArenaCanvas(box, () => { this.seen?.sized(); });
    this.frames = new ArenaFrames(box);
    this.painters = new ArenaPainters([...others, HallStage.plain], this.taken.bind(this));
  }
  private static plain(this: void): ArenaPainter { return new ArenaPlain(); }
  private taken({ canvas }: ArenaPainter): void { this.box.prepend(canvas); }
  shows(seen: OnStage): void {
    this.seen = seen;
    this.page.fit();
    seen.sized();
    requestAnimationFrame(this.drawn.bind(this));
  }
  private drawn(now: number): void {
    requestAnimationFrame(this.drawn.bind(this));
    const { seen, painters, page } = this;
    if (!seen?.isOpen() || this.rests.due(now, performance.now() - now)) { return; }
    const gap = this.last && now - this.last, ms = Math.min(50, gap || 16);
    this.last = now;
    this.spared.drawn(gap, painters.now.spares ?? 0);
    seen.draws(ms, now);
    this.frames.drawn(now, gap, () => `${page.dots.join(' by ')} points, ${painters.now.name}`, painters.now);
    this.rests.done(performance.now() - now, true);
  }
}
