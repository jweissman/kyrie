// A light in a timber or stone frame. The same outline clips the drawing and cuts the reveal.
export class Head {
  constructor(readonly high: number, private readonly arch: boolean) {}
  within(x: number, y: number): number {
    const rise = y - (this.high - 0.5);
    if (this.arch && rise > 0) { return 0.5 - Math.hypot(x, rise); }
    return Math.min(0.5 - Math.abs(x), y, this.high - y);
  }
}
