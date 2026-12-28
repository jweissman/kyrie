// What one campaign's forecasts keep (DangerSense), each by its key's name (ForecastKeys.id) and read only where the
// whole key is the same: a few hundred at most, the oldest let go first (a long game reckons many bands and many
// standings of each; none is wanted again once the company has moved on).
export class ForecastKept<T> {
  private readonly kept = new Map<string, { canon: string; value: T }>();
  // The key last kept under, written once for all that are kept under it: a forecast's 192 fights share theirs.
  private canon = '';
  constructor(private readonly most: number) {}
  get size(): number { return this.kept.size; }
  get(id: string, canon: string): T | undefined {
    const at = this.kept.get(id);
    return at && (at.canon === canon) ? at.value : undefined;
  }
  set(id: string, canon: string, value: T): T {
    this.kept.delete(id);
    if (this.kept.size >= this.most) { this.kept.delete(this.kept.keys().next().value!); }
    if (canon !== this.canon) { this.canon = canon; }
    this.kept.set(id, { canon: this.canon, value });
    return value;
  }
  delete(id: string): void { this.kept.delete(id); }
  // Everything kept, the oldest first, each with its whole key.
  all(): { canon: string; value: T }[] { return [...this.kept.values()]; }
}
