import { ArenaCosts } from './arena-costs';
import type { ArenaPainter } from './arena-painter';
import { ArenaPresses } from './arena-presses';

// How evenly an arena is drawn on the screen it is on, for whoever asks by a key: of the frames of the last ten seconds
// that were asked for one after another, how many came late, and how late the latest was; and how long the last
// presses of a key were in being shown; and what each part of the picture costs, where its painter can tell.
export class ArenaFrames {
  private static readonly long = 10_000;
  private gaps: { when: number; gap: number }[] = [];
  private since = 0;
  readonly presses = new ArenaPresses();
  private readonly told = document.createElement('p');
  private readonly costs = new ArenaCosts();
  private readonly all = document.createElement('div');
  private timing?: ArenaPainter;
  constructor(box: HTMLElement) {
    this.all.className = 'arena-frames';
    this.all.hidden = true;
    this.all.append(this.told, this.costs.told);
    box.append(this.all);
  }
  // Shown, or not shown any more.
  turned(): void { this.all.hidden = !this.all.hidden; }
  // Whoever draws takes note of what it costs for as long as that is shown, and no longer.
  private timed(by?: ArenaPainter): void {
    const now = this.all.hidden ? undefined : by;
    if (now === this.timing) { return; }
    this.timing?.timed?.(false);
    this.timing = now;
    now?.timed?.(true);
  }
  // A frame drawn, so long after the one before if that had asked for it; on a canvas of so many points, by whom.
  drawn(when: number, gap: number, by: () => string, painter?: ArenaPainter): void {
    this.timed(painter);
    if (gap) { this.gaps.push({ when, gap }); }
    if (when - this.since < 500) { return; }
    this.since = when;
    this.gaps = this.gaps.filter(g => when - g.when < ArenaFrames.long);
    if (this.all.hidden) { return; }
    this.costs.shown(painter?.costs?.() ?? []);
    const { late, longest, rate } = ArenaFrames.late(this.gaps.map(g => g.gap));
    this.told.textContent = `${rate} a second; ${late} of ${this.gaps.length} frames late, the longest ${longest} ms`
      + `${this.presses.told(when)}; ${by()}`;
  }
  // Late is more than half as long again as the usual gap between two.
  static late(gaps: readonly number[]): { late: number; longest: number; rate: number } {
    const usual = [...gaps].sort((a, b) => a - b)[gaps.length >> 1] ?? 0;
    const longest = Math.round(gaps.reduce((a, b) => Math.max(a, b), 0));
    return { late: gaps.filter(g => g > usual * 1.5).length, longest, rate: usual ? Math.round(1000 / usual) : 0 };
  }
}
