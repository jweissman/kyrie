// Places still to be gone on from, the cheapest first.
export class WayHeap {
  private readonly costs: number[] = [];
  private readonly items: number[] = [];
  get size(): number { return this.items.length; }
  push(item: number, cost: number): void {
    const { costs, items } = this;
    let i = items.length;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (costs[up]! <= cost) { break; }
      costs[i] = costs[up]!; items[i] = items[up]!; i = up;
    }
    costs[i] = cost; items[i] = item;
  }
  pop(): number {
    const { costs, items } = this, first = items[0]!, cost = costs.pop()!, item = items.pop()!, n = items.length;
    let i = 0;
    while (n) {
      let down = 2 * i + 1;
      if (down >= n) { break; }
      if (down + 1 < n && costs[down + 1]! < costs[down]!) { down++; }
      if (costs[down]! >= cost) { break; }
      costs[i] = costs[down]!; items[i] = items[down]!; i = down;
    }
    if (n) { costs[i] = cost; items[i] = item; }
    return first;
  }
}
