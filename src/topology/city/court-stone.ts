import type { Point, Quarter, StructureMark } from 'kyr-cartographer';

// Bands are set into the paving. A turn carries their endpoints with the flags underneath.
export class CourtStone {
  private readonly marks: StructureMark[] = [];
  static of(id: Quarter): StructureMark[] {
    const stone = new CourtStone();
    if (id !== 'market') { stone[id](); }
    return stone.marks;
  }
  static medallion(x: number, y: number, radius: number, points: number): StructureMark[] {
    const stone = new CourtStone();
    stone.round(x, y, radius, 1);
    stone.round(x, y, radius - 0.19);
    stone.star(x, y, radius - 0.34, points);
    return stone.marks;
  }
  private band(at: Point[], tone = 0, wide = 0.08): void {
    this.marks.push({ lies: 'inlay', line: true, at, tone, wide });
  }
  private ring(x: number, y: number, r: number, count = 32): Point[] {
    return Array.from({ length: count }, (_, i) =>
      [x + r * Math.cos(i * Math.PI * 2 / count), y + r * Math.sin(i * Math.PI * 2 / count)]);
  }
  private round(x: number, y: number, r: number, tone = 0): void {
    const ring = this.ring(x, y, r);
    this.band([...ring, ring[0]!], tone);
  }
  private star(x: number, y: number, r: number, n: number): void {
    const rays = this.ring(x, y, r, n * 2), core = this.ring(x, y, r * 0.32, n * 2);
    for (let i = 0; i < n * 2; i += 2) {
      for (const sign of [-1, 1]) {
        const j = (i + sign + 2 * n) % (2 * n);
        this.marks.push({ lies: 'inlay', tone: sign === 1 ? 0 : 1, at: [[x, y], core[j]!, rays[i]!] });
      }
    }
    this.round(x, y, r * 0.22, 2);
  }
  private gardens(): void {
    for (const y of [8.15, 9.85]) {
      this.band([[1, y], [9.03, y]], 1);
      this.band([[11.97, y], [20, y]], 1);
    }
    this.round(10.5, 9, 1.7, 1);
    this.round(10.5, 9, 1.56);
    this.star(10.5, 9, 1.46, 8);
    for (const x of [3.6, 17.4]) {
      const lawn = this.ring(x, 4.45, 2.25, 8);
      this.marks.push({ lies: 'grass', at: lawn });
      this.band([...lawn, lawn[0]!], 1, 0.13);
    }
    this.round(10.5, 12, 1.1);
    this.round(10.5, 12, 1.2, 1);
  }
  private schools(): void {
    this.round(16, 4, 2.74, 1);
    this.round(16, 4, 2.55);
    this.star(16, 4, 2.4, 12);
    for (const y of [8.25, 9.75]) { this.band([[1, y], [21, y]], 0, 0.12); }
    for (const x of [3, 8, 14, 19]) { this.star(x, 9, 0.65, 4); }
    this.band([[4, 15], [4, 11], [18, 11], [18, 15], [4, 15]], 0, 0.13);
    this.band([[4.2, 14.8], [4.2, 11.2], [17.8, 11.2], [17.8, 14.8], [4.2, 14.8]], 0, 0.04);
    for (const x of [5, 8, 11, 14, 17]) { this.star(x, 14.1, 0.38, 4); }
  }
  private poor(): void {
    this.band([[10, 2], [13, 2], [13, 5], [10, 5], [10, 2]], 0, 0.09);
    // Stones laid about the pump drain towards the grate.
    for (const r of [0.94, 1.17]) { this.round(3.5, 5.5, r, 1); }
    const p = this.ring(3.5, 5.5, 0.94, 8), q = this.ring(3.5, 5.5, 1.17, 8);
    p.forEach((a, i) => this.band([a, q[i]!], 1, 0.05));
  }
  private forges(): void {
    // The smith has the radii of a wheel laid out beside the trestles.
    this.round(8, 11, 1.64, 1);
    this.round(8, 11, 1.79);
    this.round(14, 3.5, 1.49, 1);
    this.round(14, 3.5, 1.35);
    for (const y of [7.12, 8.88]) { this.band([[1, y], [19, y]], 1, 0.14); }
  }
}
