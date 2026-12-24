export class Odds {
  // A blow's chance as people put it: "1 in 4", "2 in 3", "almost always".
  static said(p?: number): string {
    if (p === undefined) { return ''; }
    if (p >= 0.93) { return 'almost always'; }
    if (p <= 0.07) { return 'almost never'; }
    const fractions: [number, number][] = [[1, 10], [1, 6], [1, 5], [1, 4], [1, 3], [2, 5], [1, 2], [3, 5], [2, 3],
      [3, 4], [4, 5], [9, 10]];
    const [a, b] = fractions.reduce((best, f) => this.off(f, p) < this.off(best, p) ? f : best);
    return `${a} in ${b}`;
  }
  private static off(f: [number, number], p: number): number { return Math.abs(f[0] / f[1] - p); }
}
