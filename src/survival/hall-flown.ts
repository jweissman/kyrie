// How high and how long one flies who is thrown (HallThrown), which the page reckons as the rules do. It is by itself
// so that the page does not carry the rules with it.
export class HallFlown {
  // For how long one is in the air, in seconds: at the least, and for each square.
  private static readonly air = { least: 0.16, each: 0.055 } as const;
  // How high one goes that is thrown so far, in squares; and for how long it is off the floor, in seconds.
  static high(far: number): number { return 0.25 + 0.14 * far; }
  static lasts(far: number): number { return this.air.least + this.air.each * far; }
}
