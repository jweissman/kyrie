import { ActPrice, type Price } from './act-price';

// What is still to be read, the cheapest first (ActWays): a heap, as a country has some thousand places and the
// cheapest of them had been looked for through all of them each time.
export class PriceHeap<T extends { price: Price }> {
  private readonly all: T[] = [];
  put(one: T): void {
    let at = this.all.push(one) - 1;
    for (let up = (at - 1) >> 1; at && ActPrice.less(one.price, this.all[up]!.price); up = (at - 1) >> 1) {
      this.all[at] = this.all[up]!;
      at = up;
    }
    this.all[at] = one;
  }
  take(): T | undefined {
    const [first] = this.all, last = this.all.pop();
    if (!first || !last || !this.all.length) { return first; }
    const size = this.all.length;
    let at = 0;
    for (let next = 1; next < size; next = 2 * at + 1) {
      if (next + 1 < size && ActPrice.less(this.all[next + 1]!.price, this.all[next]!.price)) { next++; }
      if (!ActPrice.less(this.all[next]!.price, last.price)) { break; }
      this.all[at] = this.all[next]!;
      at = next;
    }
    this.all[at] = last;
    return first;
  }
}
