import { ArenaPresses } from './arena-presses';

// How evenly an arena is drawn on the screen it is on, for whoever asks by a key: of the frames of the last ten seconds
// that were asked for one after another, how many came late, and how late the latest was; and how long the last
// presses of a key were in being shown.
export class ArenaFrames {
  private static readonly long = 10_000;
  private gaps: { when: number; gap: number }[] = [];
  private since = 0;
  readonly presses = new ArenaPresses();
  private readonly told = document.createElement('p');
  constructor(box: HTMLElement) {
    this.told.className = 'arena-frames';
    this.told.hidden = true;
    box.append(this.told);
  }
  // Shown, or not shown any more.
  turned(): void { this.told.hidden = !this.told.hidden; }
  // A frame drawn, so long after the one before if that had asked for it; on a canvas of so many points, by whom.
  drawn(when: number, gap: number, by: () => string): void {
    if (gap) { this.gaps.push({ when, gap }); }
    if (this.told.hidden || when - this.since < 500) { return; }
    this.since = when;
    this.gaps = this.gaps.filter(g => when - g.when < ArenaFrames.long);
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
