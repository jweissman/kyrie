// The least watches between every two exported places (by their ExportedPairs indices), in one flat table, and the
// pairs in the order each was first given a time (Geography.distances: the order the ledger keeps them in).
export class Distances {
  private readonly table: Float64Array;
  private readonly met: number[] = [];
  constructor(private readonly n: number) { this.table = new Float64Array(n * n).fill(Number.NaN); }
  // The pair's time, where this is less than it had (or it had none).
  least(a: number, b: number, ticks: number): void {
    const k = a * this.n + b, had = this.table[k]!;
    if (Number.isNaN(had)) { this.met.push(k); this.table[k] = ticks; } else if (ticks < had) { this.table[k] = ticks; }
  }
  // The pair's time, where it had none.
  unless(a: number, b: number, ticks: number): void {
    const k = a * this.n + b;
    if (Number.isNaN(this.table[k]!)) { this.met.push(k); this.table[k] = ticks; }
  }
  pairs(): [number, number, number][] {
    return this.met.map(k => [Math.floor(k / this.n), k % this.n, this.table[k]!]);
  }
}
