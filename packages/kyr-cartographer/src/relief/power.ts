// A power of a number, read off a table of it: for what is asked for at every point of a picture. root: whether it is
// a root, which goes up steeply from nothing, and so is told by the square root of what is asked.
export class Power {
  private static readonly fine = 512;
  // Light as it is, of light as a screen says it; that of a flame, which is softer; and a screen's again.
  static readonly up = new Power(2.2);
  static readonly flame = new Power(1.75);
  static readonly down = new Power(1 / 2.2, true);
  private readonly table: Float32Array;
  private constructor(by: number, private readonly root = false) {
    this.table = Float32Array.from({ length: 6 * Power.fine }, (_, i) => (i / Power.fine) ** (root ? by * 2 : by));
  }
  of(light: number): number {
    if (light <= 0) { return 0; }
    const at = Math.min(6 * Power.fine - 2, (this.root ? Math.sqrt(light) : light) * Power.fine), i = Math.floor(at);
    const low = this.table[i]!;
    return low + (this.table[i + 1]! - low) * (at - i);
  }
}
