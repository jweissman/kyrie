// A grid of open and stopped points written short: how many are open, then how many are stopped, and so on by turns,
// row after row with no break between the rows. It begins with those that are open, which may be none.
export class Runs {
  static of(grid: Uint8Array): number[] {
    const out: number[] = [];
    let as = 0, since = 0;
    for (let s = 0; s <= grid.length; s++) {
      if (s < grid.length && (grid[s] ? 1 : 0) === as) { continue; }
      out.push(s - since); since = s; as = 1 - as;
    }
    return out;
  }
  // The grid again, of so many points.
  static laid(runs: readonly number[], size: number): Uint8Array {
    const grid = new Uint8Array(size);
    let at = 0;
    for (const [i, n] of runs.entries()) { if (i % 2) { grid.fill(1, at, at + n); } at += n; }
    if (at !== size) { throw new Error(`The runs are of ${at} points, and the grid has ${size}`); }
    return grid;
  }
}
