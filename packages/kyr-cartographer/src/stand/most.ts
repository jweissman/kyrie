// The greatest of some numbers, and no less than one that is given.
export class Most {
  static of(least: number, some: readonly number[]): number { return some.reduce((a, b) => b > a ? b : a, least); }
  // How long some lengths are together in a row, with a square of wall between each and the next.
  static row(some: readonly number[]): number { return some.reduce((sum, n) => sum + n + 1, -1); }
}
