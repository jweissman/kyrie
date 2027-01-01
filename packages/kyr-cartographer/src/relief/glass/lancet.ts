import { Glass, type Cut } from './glass';

// A tall opening with a pointed head, one wide: its line, and the strip of ruby and cobalt that goes about its glass.
export class Lancet {
  // How wide the strip is.
  static readonly strip = 0.085;
  constructor(readonly high: number) {}
  get spring(): number { return this.high - Math.sqrt(3) / 2; }
  // How far within the opening a point is, and less than nothing without it.
  within(x: number, y: number): number {
    const side = y < this.spring ? 0.5 - Math.abs(x) : 1 - Math.hypot(Math.abs(x) + 0.5, y - this.spring);
    return Math.min(side, y);
  }
  // The strip: mostly ruby, as seen from far it must be of one colour, with a cut of horn between each two.
  edge(x: number, y: number): Cut | undefined {
    const { strip } = Lancet, { spring } = this;
    if (this.within(x, y) > strip) { return undefined; }
    if (y < strip && Math.abs(x) < 0.5 - strip) { return Glass.cut(9000 + Math.floor((x + 0.5) * 6), ['garnet', 'ruby'], 0.7); }
    const along = (y < spring ? y : spring + Math.atan2(y - spring, Math.abs(x) + 0.5)) / 0.155, n = Math.floor(along);
    const id = 8000 + n * 4 + (x < 0 ? 0 : 1);
    if (along - n > 0.78) { return { id: id + 2000, light: Glass.hues.horn, tone: 0.2 }; }
    return Glass.cut(id, n % 4 ? ['ruby', 'garnet'] : ['cobalt', 'deep'], 0.6);
  }
}
