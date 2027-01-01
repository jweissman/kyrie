// What a step costs, as an order and never as weights (DR-704): first how many times it may end the company, then how
// much of it rests on hope, then how many times it is at a risk, then how long it takes. Of two ways the one that is
// less in the first thing in which they differ is the cheaper, however much more it is in the rest: a way known to give
// comes before any room not yet seen, unless the known one is deadly.
export type Price = readonly [deadly: number, hope: number, risky: number, minutes: number];
export class ActPrice {
  static readonly none: Price = [0, 0, 0, 0];
  static readonly hope: Price = [0, 1, 0, 0];
  static readonly deadly: Price = [1, 0, 0, 0];
  static readonly risky: Price = [0, 0, 1, 0];
  static minutes(n: number): Price { return [0, 0, 0, n]; }
  static plus(a: Price, b: Price): Price { return [a[0] + b[0], a[1] + b[1], a[2] + b[2], a[3] + b[3]]; }
  static less(a: Price, b: Price): boolean {
    const at = a.findIndex((n, i) => n !== b[i]);
    return at >= 0 && a[at]! < b[at]!;
  }
  // The cheapest of several, the first of two that cost the same; none of none.
  static least<T>(all: readonly T[], of: (one: T) => Price): T | undefined {
    return all.reduce<T | undefined>((best, one) => (best && !this.less(of(one), of(best)) ? best : one), undefined);
  }
}
