import { Ground } from '../ground';
import type { Box, Point, Side } from '../plan-types';
import { Plot } from './plot';
import type { Standing } from './standing';

// Open ground among the rooms that is none of them: its squares, and the rooms that stand by it.
export interface Yard { squares: Point[]; by: string[] }

// A place as builders leave it once all of it stands: rooms gone out until they share their walls with what is beside
// them and stand in line with it, and what is shut in between them a yard.
export class Closing {
  // The least a yard is.
  private static readonly least = 12;
  // How much of an opening the ground outside comes in by, in squares to either side.
  private static readonly wide = 2;
  private constructor(private readonly standing: Standing, private readonly fixed: ReadonlySet<string>) {}
  static of(standing: Standing): Yard[] {
    const closing = new Closing(standing, new Set([...standing.blocks.values()].flatMap(b => [...b.at.keys()])));
    closing.grown(); closing.level(); closing.grown();
    return closing.yards();
  }
  // Each room that may be gone out from, on each side of it.
  private each(sides: readonly Side[], out: (id: string, at: Box, side: Side) => void): void {
    const { graph, at } = this.standing;
    for (const { id, round } of graph.rooms) {
      if (round || this.fixed.has(id)) { continue; }
      for (const side of sides) { out(id, at.get(id)!, side); }
    }
  }
  private free(id: string, strip: Box): boolean {
    const { plot, front } = this.standing;
    return strip[1] + strip[3] <= front && plot.free(strip, 1, this.standing.no(id));
  }
  private wider(id: string, side: Side, by: number): void {
    const { at, plot } = this.standing, wide = Plot.wider(at.get(id)!, side, by);
    plot.lay(wide, this.standing.no(id)); at.set(id, wide);
  }
  // A room goes out to what stands a little way off, so that the two have one wall and no slit is left between them.
  private grown(): void {
    for (let round = 0; round < 2; round++) {
      this.each([3, 0, 2, 1], (id, at, side) => {
        for (let d = 1; d <= 5 && this.free(id, Plot.strip(at, side, d)); d++) {
          if (this.met(Plot.strip(at, side, 1, d + 1)) * 2 >= (side % 2 ? at[2] : at[3])) {
            this.wider(id, side, d);
            return;
          }
        }
      });
    }
  }
  // How many squares of a strip are some room's.
  private met([x, y, w, h]: Box): number {
    let n = 0;
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) { if (this.standing.plot.at(i, j) > 0) { n++; } }
    }
    return n;
  }
  // A room goes out as far as the one beside it does, where there is but a little between their walls.
  private level(): void {
    this.each([1, 3, 0, 2], (id, own, side) => {
      const edge = Closing.edge(own, side), i = side % 2 ? 0 : 1;
      const beside = [...this.standing.at].filter(([k, b]) => k !== id && Closing.off(own, b, i) === 1
        && Closing.off(own, b, i ? 0 : 1) < 0);
      const by = beside.map(([, b]) => Closing.edge(b, side) - edge).filter(d => d > 0 && d <= 4).sort((p, q) => q - p)
        .find(d => this.free(id, Plot.strip(own, side, d)));
      if (by !== undefined) { this.wider(id, side, by); }
    });
  }
  // How many squares are between two boxes across the page, or down it.
  private static off(a: Box, b: Box, i: 0 | 1): number {
    return Math.max(b[i] - a[i] - a[i + 2 as 2], a[i] - b[i] - b[i + 2 as 2]);
  }
  // How far out a box goes on a side.
  private static edge([x, y, w, h]: Box, side: Side): number {
    return side === 0 ? x + w : side === 1 ? y + h : side === 2 ? -x : -y;
  }
  // What the ground outside does not come to: each stretch of it large enough to be a yard, a wall off every room.
  private yards(): Yard[] {
    const { plot, box: [l, t, r, f] } = this.standing, { on } = plot, n = Plot.across, found: Yard[] = [];
    for (let s = 0; s < on.length; s++) { if (on[s] === Plot.yard) { on[s] = 0; } }
    const done = this.outside();
    for (const [x, y, w, h] of this.standing.walled) {
      for (let j = y; j < y + h; j++) { done.fill(0, j * n + x, j * n + x + w); }
    }
    for (let y = t; y < f; y++) {
      for (let x = l; x < r; x++) {
        if (done[y * n + x] || !plot.free([x, y, 1, 1])) { continue; }
        const yard = this.stretch([x, y], done), own = new Set(yard.squares.map(([u, v]) => v * n + u));
        // One that is nowhere three squares broad is no more than a gap.
        const broad = yard.squares.some(([u, v]) => [0, 1, 2].every(i =>
          [0, 1, 2].every(j => own.has((v + j) * n + u + i))));
        if (yard.squares.length >= Closing.least && broad) { found.push(yard); }
      }
    }
    return found;
  }
  // Where the ground outside comes to, through openings that are wide enough.
  private outside(): Uint8Array {
    const { plot, box: [l, t, r, f] } = this.standing, n = Plot.across, { wide } = Closing, across = 2 * wide + 1;
    const out = new Uint8Array(n * n), seen = new Uint8Array(n * n), line: Point[] = [[l - 3, t - 3]];
    for (const [x, y] of line) {
      for (let j = y - wide; j <= y + wide; j++) { out.fill(1, j * n + x - wide, j * n + x + wide + 1); }
      for (const d of Ground.sides) {
        const [u, v] = [x + Ground.dx[d], y + Ground.dy[d]];
        if (u < l - 3 || v < t - 3 || u > r + 2 || v > f + 2 || seen[v * n + u]) { continue; }
        seen[v * n + u] = 1;
        if (plot.free([u - wide, v - wide, across, across], 0)) { line.push([u, v]); }
      }
    }
    return out;
  }
  private stretch(from: Point, done: Uint8Array): Yard {
    const { plot } = this.standing, n = Plot.across, squares = [from], by = new Set<string>();
    done[from[1] * n + from[0]] = 1;
    for (const [x, y] of squares) {
      for (const d of Ground.sides) {
        const [dx, dy] = [Ground.dx[d], Ground.dy[d]], beside = this.standing.of(plot.at(x + 2 * dx, y + 2 * dy));
        if (beside !== undefined) { by.add(beside); }
        const s = (y + dy) * n + x + dx;
        if (!done[s] && plot.free([x + dx, y + dy, 1, 1])) { done[s] = 1; squares.push([x + dx, y + dy]); }
      }
    }
    return { squares, by: [...by] };
  }
}
