// How long the page's frames take, of the last few seconds: the middle one, one of the slowest in twenty, and how many
// of them came late.
export class FigureMeasure {
  private static readonly most = 400;
  private gaps: number[] = [];
  clear(): void { this.gaps = []; }
  frame(gap: number): void {
    this.gaps.push(gap);
    if (this.gaps.length > FigureMeasure.most) { this.gaps.shift(); }
  }
    private at(all: readonly number[], part: number): number {
    return Math.round((all[Math.floor(all.length * part)] ?? 0) * 10) / 10;
  }
  get told(): { middle: number; slow: number; late: number; of: number } {
    const all = [...this.gaps].sort((a, b) => a - b);
    return { middle: this.at(all, 0.5), slow: this.at(all, 0.95), late: all.filter(g => g > 20).length,
      of: all.length };
  }
}
