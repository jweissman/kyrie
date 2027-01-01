// The least and the greatest of some numbers, in one pass and with no array spread as arguments (OR-9662).
export class Extent {
  static of(numbers: Iterable<number>): [least: number, most: number] {
    let least = Infinity, most = -Infinity;
    for (const n of numbers) { least = Math.min(least, n); most = Math.max(most, n); }
    return [least, most];
  }
}
