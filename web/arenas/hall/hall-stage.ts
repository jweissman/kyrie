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

// What a stage is made of: where it is on the page, its canvas, whoever can draw on it, and how evenly they do.
interface Parts { box: HTMLElement; page: ArenaCanvas; painters: ArenaPainters; frames: ArenaFrames;
  spared: ArenaSpared; lens?: ArenaLens }

// What a run is drawn on: a canvas, whoever can draw on it, the lens it is seen through, and one frame after another.
// It knows nothing of the run. A page of its own makes all of it (own); the arenas' lends what it has (OR-14349).
export class HallStage {
  readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly lens: ArenaLens;
  readonly box: HTMLElement;
  readonly page: ArenaCanvas;
  readonly painters: ArenaPainters;
  readonly frames: ArenaFrames;
  readonly spared: ArenaSpared;
  private readonly rests = new ArenaRests();
  private seen?: OnStage | undefined;
  private last = 0;
  private frame = 0;
  constructor({ box, page, painters, frames, spared, lens }: Parts) {
    this.lens = lens ?? new ArenaLens(this.still);
    [this.box, this.page, this.painters, this.frames, this.spared] = [box, page, painters, frames, spared];
  }
  // others: whoever else can draw on it, asked for by X; it begins with the plain painter, always (ArenaPainters).
  static own(box: HTMLElement, others: readonly (() => ArenaPainter)[] = []): HallStage {
    const page = new ArenaCanvas(box, () => { stage.sized(); }), frames = new ArenaFrames(box);
    const painters = new ArenaPainters([...others, HallStage.plain], ({ canvas }) => { box.prepend(canvas); });
    const stage: HallStage = new HallStage({ box, page, painters, frames, spared: new ArenaSpared() });
    return stage;
  }
  private static plain(this: void): ArenaPainter { return new ArenaPlain(); }
  sized(): void { this.seen?.sized(); }
  shows(seen: OnStage): void {
    this.seen = seen;
    this.page.fit();
    seen.sized();
    this.frame = requestAnimationFrame(this.drawn.bind(this));
  }
  // Nothing is drawn on it any more.
  ends(): void {
    cancelAnimationFrame(this.frame);
    this.seen = undefined;
  }
  private drawn(now: number): void {
    this.frame = requestAnimationFrame(this.drawn.bind(this));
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
